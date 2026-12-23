import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';

import { defineConfig, devices, type PlaywrightTestConfig, type Project, type TraceMode } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const BROWSERS: Record<string, Project['use']> = {
  chromium: { ...devices['Desktop Chrome'] },
  firefox: { ...devices['Desktop Firefox'] },
  webkit: { ...devices['Desktop Safari'] },
  msedge: { ...devices['Desktop Edge'], channel: 'msedge' },
  chrome: { ...devices['Desktop Chrome'], channel: 'chrome' },
};

// Every path here is the consumer repo's, worked out from repoDir, the folder its playwright.config.ts
// is in: definePlaywrightConfig(__dirname). Playwright isn't always started from that folder: VS Code's
// Playwright extension starts it from the workspace folder, which may be a parent. Only the reporter is
// the package's own file.
export function definePlaywrightConfig(repoDir: string): PlaywrightTestConfig {
  const repoName = path.basename(repoDir);

  const envFile = path.join(repoDir, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  // The certificate folder is relative to the repo. Sign-in reads it in the workers, which may have been
  // started from another folder, so it's made absolute here; the workers inherit it.
  if (process.env.TEST_CERTIFICATE_FOLDER) {
    process.env.TEST_CERTIFICATE_FOLDER = path.resolve(repoDir, process.env.TEST_CERTIFICATE_FOLDER);
  }

  // Every worker loads the config again, so the run ID is made once, in the main process, and the
  // workers inherit it through the environment. The time first makes run folders sort by age.
  process.env.TEST_RUN_ID ??= `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID()}`;

  const historyDir = path.join(repoDir, 'playwright-history');
  // Each run's report title says what was tested, with the variables as they're set.
  const reportTitle = [repoName, process.env.TEST_BROWSER || 'browser not set', process.env.TEST_APP_URL || 'URL not set'].join(' - ');

  const browserName = process.env.TEST_BROWSER ?? '';
  const browser = BROWSERS[browserName];

  // Every consumer repo has the same layout: features/*.feature, steps/*.steps.ts and fixtures.ts.
  // bddgen writes each feature's spec file beside it, such as features/dashboard.feature.spec.js, and
  // deletes every .spec.js file in features/ before writing. Run bddgen before playwright test: npm test
  // does both.
  const featuresDir = path.join(repoDir, 'features');
  defineBddConfig({
    featuresRoot: featuresDir,
    features: path.join(featuresDir, '*.feature'),
    steps: [path.join(repoDir, 'steps', '*.steps.ts'), path.join(repoDir, 'fixtures.ts')],
    outputDir: featuresDir,
    // Steps use the package's Given, When and Then, which don't know the consumer's test, so the
    // generated spec files are told to import it from the consumer's fixtures.ts.
    importTestFrom: path.join(repoDir, 'fixtures.ts'),
    disableWarnings: { importTestFrom: true },
  });

  return defineConfig({
    testDir: featuresDir,
    // Shared by every run, not one per run: each run's HTML report keeps its own copy of every trace and
    // screenshot. Two runs at the same time in this folder clear each other's test-results.
    outputDir: path.join(repoDir, 'test-results'),
    fullyParallel: process.env.TEST_FULLY_PARALLEL === 'true',
    retries: Number(process.env.TEST_RETRIES || 0),
    workers: Number(process.env.TEST_WORKERS) || undefined,
    forbidOnly: !!process.env.CI,
    // Locally, each run's report goes into playwright-history. Listing tests (--list) doesn't run them,
    // so it only prints the list.
    reporter:
      process.env.GITLAB_CI === 'true'
        ? 'html'
        : process.argv.includes('--list')
          ? 'list'
          : [
              ['html', { outputFolder: path.join(historyDir, process.env.TEST_RUN_ID, 'html'), open: 'on-failure', title: reportTitle }],
              [
                path.join(__dirname, '..', 'reporters', 'run-history-reporter.js'),
                {
                  historyDir,
                  runId: process.env.TEST_RUN_ID,
                  keep: Number(process.env.TEST_HISTORY_KEEP) || 20,
                  appFolder: repoName,
                  appUrl: process.env.TEST_APP_URL,
                  browser: process.env.TEST_BROWSER,
                },
              ],
            ],
    use: {
      baseURL: process.env.TEST_APP_URL,
      trace: (process.env.TEST_TRACE || 'on-first-retry') as TraceMode,
      // A failing test gets a screenshot of each page it has open, one per user.
      screenshot: 'only-on-failure',
      // Keycloak's HTTPS certificate comes from the local test CA, which the browsers don't trust.
      ignoreHTTPSErrors: true,
    },

    // Both run in the browser TEST_BROWSER names. Without a known browser there are no projects,
    // so Playwright says "No tests found".
    projects: browser
      ? [
          // The tests on shared accounts: fully parallel when TEST_FULLY_PARALLEL is true.
          { name: browserName, use: browser, grepInvert: /@side-account/ },
          // The tests on side accounts change the user's own data, so they run one at a time.
          { name: 'side-accounts', use: browser, grep: /@side-account/, workers: 1 },
        ]
      : [],
  });
}
