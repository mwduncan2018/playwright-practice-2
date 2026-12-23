# playwright-package

`our-test-package`: what every Super Apps test repo shares. `playwright-super-catalog` and `playwright-super-portal`
install it the way a repo installs a published package.

## What's in it

| Folder in `src/` | What it holds |
| --- | --- |
| `config/` | `definePlaywrightConfig()`, which makes every repo's config from the `TEST_*` environment variables |
| `reporters/` | The run history reporter: see "Run history" below |
| `fixtures/` | `testWithUsers()`, which builds a consumer's user fixtures; `Given`, `When`, `Then` and `After`; `test` and `expect`; `ScenarioContext` |
| `auth/` | `certificate()` and `newCertificateContext()`, for signing in with a certificate. Not exported |
| `pages/` | `BasePage`, which every page object extends, and `KeycloakPage`, Keycloak's login page, for signing in with a password. `KeycloakPage` isn't exported |
| `test-data/` | `uniqueSuffix()` and `dateFromToday()` |

Consumers import everything from `our-test-package`, except the config, from `our-test-package/playwright.config`.
`src/index.ts` lists the exports.

The package knows no users, roles, apps or test data: each consumer supplies its own users, certificates, page objects
and test data. Anything only one app needs stays in that app's repo.

## How a consumer uses it

Apart from features, steps and page objects, a consumer sets up four files and `certs/`. For a new repo, follow
[USER_FIXTURES_EXAMPLE.md](USER_FIXTURES_EXAMPLE.md). To build the same sign-in into another package, follow
[CERTIFICATE_SIGN_IN_GUIDE.md](CERTIFICATE_SIGN_IN_GUIDE.md).

### `package.json`

It installs a packed version of the package, and runs bddgen before the tests:

```json
"scripts": {
  "test": "bddgen && playwright test"
},
"devDependencies": {
  "our-test-package": "file:../playwright-package/releases/our-test-package-<version>.tgz"
}
```

`@playwright/test` and `playwright-bdd` are the package's own dependencies, so consumers get both, with the `playwright`
and `bddgen` commands, and never add their own copy. The package re-exports the Playwright types consumers use, such as
`Page` and `Locator`, and playwright-bdd's `createBdd`, so consumers import nothing from those two.

### `playwright.config.ts`

Two lines, passing the repo's own folder:

```ts
import { definePlaywrightConfig } from 'our-test-package/playwright.config';

export default definePlaywrightConfig(__dirname);
```

The config expects `features/*.feature`, `steps/*.steps.ts`, and `fixtures.ts` at the repo's root. Its paths, including
`TEST_CERTIFICATE_FOLDER`, come from the folder passed in, not from where Playwright started: VS Code's Playwright
extension starts it from the workspace folder, which can be a parent of the repo. Only the reporter is the package's own
file.

### `.env`

The `TEST_*` variables for local runs. Each consumer's `.env.example` lists them, and its README explains them.

### `fixtures.ts`

The app's users and page objects, plus any fixtures of its own:

```ts
import { type FixturesOf, testWithUsers } from 'our-test-package';

import { NavbarPage } from './pages/navbar.page';
import { ProductsPage } from './pages/products.page';
import { newTestProduct, type TestProduct } from './test-data';

type SuperCatalogFixtures = {
  testProduct: TestProduct;
};

export const test = testWithUsers({
  users: {
    standardUser: { certificate: 'Test User T001.p12', username: 'standard1', password: process.env.TEST_STANDARD_USER_PASSWORD },
    adminUser: { certificate: 'Test Admin T001.p12', username: 'admin1', password: process.env.TEST_ADMIN_USER_PASSWORD },
  },
  pageObjects: {
    navbarPage: NavbarPage,
    productsPage: ProductsPage,
  },
  visibleWhenSignedIn: (user) => user.navbarPage.userMenuButton,
}).extend<SuperCatalogFixtures>({
  testProduct: async ({}, use) => {
    await use(newTestProduct());
  },
});

declare module 'our-test-package' {
  interface ConsumerFixtures extends FixturesOf<typeof test> {}
}
```

- **`users`:** each user fixture's name, certificate file, username and password. The password always comes from an
  environment variable.
- **`pageObjects`:** every page object the steps use, as its class. One that needs more than the page can be an arrow
  function: `(page) => …`.
- **`visibleWhenSignedIn`:** a locator the app shows once someone is signed in, such as the user menu.
- **`.extend()`:** the app's own fixtures, such as test data. Leave it out, with its type, if there are none.
- **`declare module`:** tells TypeScript which fixtures `Given`, `When` and `Then` can ask for. It's the same in every
  consumer, and the name in quotes must be exactly the package's name.

Full versions: [Super Catalog's](../playwright-super-catalog/fixtures.ts), which adds a fixture, and [Super
Portal's](../playwright-super-portal/fixtures.ts), which doesn't.

## User fixtures

When a scenario asks for a user, that user's fixture:

1. Opens a browser context. With `TEST_KEYCLOAK_SIGN_IN_METHOD=pki`, or not set, it has the user's certificate, offered
   only to Keycloak: `certificate()` finds the file in `TEST_CERTIFICATE_FOLDER`, with `TEST_CERTIFICATE_PASSPHRASE`,
   and `newCertificateContext()` opens the context. With `password`, it's a plain context.
2. Creates every page object on a new page and goes to the app, which sends the browser to Keycloak.
3. Signs in. With a certificate, Keycloak does it alone. With a password, the fixture fills in Keycloak's login page.
4. Waits up to 60 seconds for `visibleWhenSignedIn`.
5. Hands the steps the user: every page object, such as `adminUser.productsPage`, plus `page`.
6. Closes the browser context when the scenario ends.

Each fixture has its own 90-second timeout, apart from the test's, for apps that are slow to sign in. Mistakes in the
settings stop at once, with a message that says what to fix: see "When sign-in fails" in
[USER_FIXTURES_EXAMPLE.md](USER_FIXTURES_EXAMPLE.md).

### Reusing a sign-in

By default every test signs in. Where that's slow, `TEST_SESSION_REUSE_MINUTES` lets tests in the same worker share a
sign-in for that many minutes. First read "Before you turn on reuse" in
[CERTIFICATE_SIGN_IN_GUIDE.md](CERTIFICATE_SIGN_IN_GUIDE.md): the right number depends on each environment's limits.
"Reusing a sign-in" there says how it works.

## Steps

Step files import from the package:

```ts
import { expect, Given, Then, When } from 'our-test-package';
```

A step can ask for any fixture in the consumer's `test`: its users, its own fixtures, and `scenarioContext`, a `Map`
that starts empty in each scenario, for values one step makes and a later step needs.

Two things connect the package's steps to the consumer's fixtures:

- **When the tests run,** the specs bddgen generates import `test` from the consumer's `fixtures.ts`, so that file must
  be at the repo's root and export `test`. The config sets this with playwright-bdd's `importTestFrom`. playwright-bdd
  warns that it isn't needed anymore, but without it bddgen stops with `Can't guess test instance`, so the config turns
  the warning off. Run both consumers' scenarios after upgrading playwright-bdd, in case the setting changes.
- **For TypeScript,** the `declare module` block fills in the package's empty `ConsumerFixtures` interface.

## Run history

Each local run saves its HTML report in its own folder in the repo's `playwright-history`, with a `summary.json` of the
results, and deletes the oldest runs beyond `TEST_HISTORY_KEEP`. `npx playwright test --list` isn't saved.

To see the list of runs, newest first, and open a report:

```bash
npm run report:history
```

- Don't open reports from disk: traces only load when the report is served. It serves on http://localhost:9432, not
  Playwright's usual 9323, so `npx playwright show-report` can run at the same time.
- Report titles show the repo's name and the run's `TEST_BROWSER` and `TEST_APP_URL`, as they were set. The list
  (`playwright-history/index.html`) has them in its App and Browser columns.
- The list's light or dark theme is the one picked with the gear icon in any run's report, or else the system's.
- In a GitLab pipeline (`GITLAB_CI` is `true`), the run writes one HTML report to `playwright-report` instead.

## Releasing a version

Playwright doesn't compile TypeScript inside `node_modules`, so the package ships JavaScript: `tsc` builds `src/` into
`dist/`, with `.d.ts` files so consumers keep their types.

1. Change `src/`, then run `npm run typecheck` and `npm run lint`.
2. Raise `version` in `package.json`.
3. Update this README. The release includes a copy.
4. Run `npm run release`, which builds `dist/` and packs `releases/our-test-package-<version>.tgz`.
5. In each consumer, point `package.json` at the new `.tgz`, run `npm install`, and run its scenarios.

There's no package registry here: `releases/` plays its part, and consumers pin a version by its file name.

The config's file is `define-playwright-config.ts`, not `playwright.config.ts`, because VS Code's Playwright extension
loads every `*playwright*.config.*` file outside `node_modules` as a repo's config.
