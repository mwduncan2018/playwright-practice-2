# playwright-super-catalog

Playwright end-to-end tests for Super Catalog, written as Gherkin scenarios and run with playwright-bdd.

## The app

Super Catalog runs in the repo's local Docker environment at `http://localhost:3001/`. Start it from the repo root with
`docker compose up -d --wait`, which also creates the certificates (see `pki/README.md` there).

The tests follow the manual test plan, `SUPER_CATALOG_TEST_PLAN.md`, where each ID in the Cases table links to its case.

| Document | What it covers |
| --- | --- |
| [PLAYWRIGHT_GUIDELINES.md](../PLAYWRIGHT_GUIDELINES.md) | How features, steps, checks and page objects are written, what they're named, and the lint rules |
| [GHERKIN_BEST_PRACTICES.md](../GHERKIN_BEST_PRACTICES.md) | What makes a good scenario |
| [MULTI_USER_PKI_AUTH.md](MULTI_USER_PKI_AUTH.md) | How users sign in, the accounts, parallel runs, reusing a sign-in, and keeping certificates, passwords and traces safe |
| [playwright-package/README.md](../playwright-package/README.md) | The test package: its config, user fixtures, steps, run history and releases |

## The test package

This repo is a consumer of `our-test-package`, installed from
`playwright-package/releases/our-test-package-<version>.tgz` and imported by name, never by a path. It supplies the
config, the users' sign-in, and `Given`, `When` and `Then`.

`fixtures.ts` gives `testWithUsers()` this app's users, page objects and user menu, and adds the `testProduct` fixture.
Page objects, test data and `uniqueSku()` stay here, because only this app needs them.

To take a new version, release it in `playwright-package`, then point `package.json` at the new `.tgz` and run `npm
install`.

## Running the tests

```bash
npm test
npm test -- --grep @SC-002
npm run report:history
npm run lint
```

- `npm test` generates specs from the features, then runs them. Before `npx playwright test` or a run from VS Code, run
  `npx bddgen` yourself if a feature or step changed.
- `--grep @SC-002` runs all of that case's scenarios.
- `npm run report:history` shows the saved local runs and their reports.

## In this repo

- **Setup through the API:** Givens use `support/catalog-api.ts`. `Given the admin user has added a product` calls
  `addProduct()`, in the admin's own signed-in browser. Only things the API can't set up go through the pages, such as a
  filter on Products.
- **Test data:** `test-data.ts` makes products and categories with unique names, and `support/test-data.ts` makes unique
  SKUs. Several scenarios need `testProduct` from the start, so it's a fixture.
- **Kept in `scenarioContext`:** `testCategory`, from `Given the admin user has added a category`, and `csvDownload`,
  from the When that exports the products. The Then steps check its name and rows.
- **A check's exact text:** `Then the admin user is told the SKU is taken` checks for "Another product already uses SKU
  ELE-1001."
- **A step with parameters:** `Then('the standard user sees {string} at {word} first', …)`, for a Scenario Outline's
  rows.
- **Dialogs titled with a name,** such as "Edit Electronics": `adminUser.editCategoryDialog` matches whichever is open.
- **Users:** scenarios use the standard user and the admin user. None uses `standardSideUser`. A signed-in user starts
  on the Dashboard.

## Environment variables

Every setting is an environment variable. Locally, copy `.env.example` to `.env`, which Git ignores, and put in your
values. A variable set in the shell overrides `.env`. A pipeline has no `.env`, so it must set these itself.

| Variable | What it sets | Values | If not set |
| --- | --- | --- | --- |
| `TEST_APP_URL` | The app's address, which `page.goto('/')` uses | A full URL, like `http://localhost:3001/` | `page.goto('/')` doesn't work |
| `TEST_BROWSER` | The browser | `chromium`, `firefox`, `webkit`, `msedge`, `chrome` | "No tests found" |
| `TEST_FULLY_PARALLEL` | Whether tests in the same file run at one time | `true` turns it on; anything else is off | Off |
| `TEST_RETRIES` | How many times a failing test is retried | A whole number | `0` |
| `TEST_WORKERS` | How many tests run at once | A whole number, not a percentage | Half the CPU cores |
| `TEST_TRACE` | When a trace is recorded and kept | A trace mode, listed in `.env.example` | `on-first-retry` |
| `TEST_HISTORY_KEEP` | How many local runs `playwright-history` keeps | A whole number | `20` |
| `TEST_KEYCLOAK_SIGN_IN_METHOD` | How users sign in to Keycloak | `pki` or `password` | `pki` |
| `TEST_SESSION_REUSE_MINUTES` | How long tests in the same worker share a sign-in | A number of minutes, such as `10` | Every test signs in |
| `TEST_KEYCLOAK_URL` | Keycloak's address, the only site given the certificates | A full URL, like `https://localhost:8443` | Signing in with `pki` fails |
| `TEST_CERTIFICATE_FOLDER` | The folder of the accounts' `.p12` files | A path from this folder: `certs` | Signing in with `pki` fails |
| `TEST_CERTIFICATE_PASSPHRASE` | The `.p12` files' passphrase | The local one is in `.env.example` | Signing in with `pki` fails |
| `TEST_ADMIN_USER_PASSWORD` | admin1's password | The local one is in `.env.example` | Signing in with `password` fails |
| `TEST_STANDARD_USER_PASSWORD` | standard1's password | The local one is in `.env.example` | Signing in with `password` fails |
| `TEST_STANDARD_SIDE_USER_PASSWORD` | standard2's password | The local one is in `.env.example` | Signing in with `password` fails |

- `TEST_KEYCLOAK_SIGN_IN_METHOD` must match how the environment's Keycloak signs people in. Locally that's `pki`, unless
  you turn PKI off: see "Turn PKI off or on" in the README at the repo root. A misspelled value stops the run. A missing
  or blank password or certificate setting stops the tests that need it, with a message that says what to set.
- Keycloak's own HTTPS certificate comes from the local test CA, so the package's config sets `ignoreHTTPSErrors`.
- `msedge` and `chrome` are the installed Microsoft Edge and Google Chrome. Playwright downloads the other three, which
  aren't digitally signed, so Windows Smart App Control can block them. Where it's on, use `msedge` or `chrome`.
- Most pipelines set `CI` themselves. When it's set, a run that contains `test.only` fails.
