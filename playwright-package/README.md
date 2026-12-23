# playwright-package

`our-test-package`: what every Super Apps test repo shares. `playwright-super-catalog` (Super Catalog) and
`playwright-super-portal` (Super Portal) install it the way a repo installs a published package.

## What's in it

| Folder in `src/` | What it holds |
| --- | --- |
| `config/` | `definePlaywrightConfig()`, which makes every repo's Playwright config, driven by the `TEST_*` environment variables |
| `reporters/` | The run history reporter, which keeps each local run's report in the repo's `playwright-history` |
| `fixtures/` | `testWithUsers()`, which builds a consumer's user fixtures; `Given`, `When`, `Then` and `After` for its steps; `test` and `expect`; and `ScenarioContext` |
| `auth/` | `certificate()` and `newCertificateContext()`, which `testWithUsers()` uses to sign in with a certificate. Not exported |
| `pages/` | `BasePage`, which every page object extends, and `KeycloakPage`, Keycloak's login page, which `testWithUsers()` uses to sign in with a password. `KeycloakPage` isn't exported |
| `test-data/` | `uniqueSuffix()` and `dateFromToday()` |

Consumers import everything from `our-test-package`, apart from the config, which is at
`our-test-package/playwright.config`. `src/index.ts` lists what's exported.

The package knows no users, roles, apps or test data. Each consumer repo supplies its own users,
certificates, page objects and test data. Anything only one app needs stays in that app's repo.

## How a consumer uses it

Apart from its features, steps and page objects, a consumer sets up four files and its `certs/` folder.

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

Everything a consumer needs comes from the package. `@playwright/test` and `playwright-bdd` are the package's own
dependencies, so a consumer gets both, with their `playwright` and `bddgen` commands, and never adds its own copy of
either. The package re-exports the Playwright types consumers use, such as `Page` and `Locator`, and playwright-bdd's
`createBdd`, so consumers import nothing straight from `@playwright/test` or `playwright-bdd`.

### `playwright.config.ts`

It's two lines, and passes the repo's own folder:

```ts
import { definePlaywrightConfig } from 'our-test-package/playwright.config';

export default definePlaywrightConfig(__dirname);
```

The config expects this layout: `features/*.feature`, `steps/*.steps.ts`, and `fixtures.ts` at the repo's root.
Every path in it, including `TEST_CERTIFICATE_FOLDER`, is worked out from the folder the repo passes in, never from the
folder Playwright was started from. That matters because VS Code's Playwright extension starts Playwright from the
workspace folder, which can be a parent of the repo. Only the reporter is the package's own file.

### `.env`

It sets the `TEST_*` variables for local runs. Each consumer's `.env.example` lists them, and its README says what each
one does. `TEST_KEYCLOAK_SIGN_IN_METHOD` picks how users sign in: `pki`, with their certificates, or `password`, on Keycloak's login
page. The certificates are in `certs/`, the folder `TEST_CERTIFICATE_FOLDER` names. `TEST_REUSE_SIGN_IN_MINUTES` lets
tests share a sign-in: see "Reusing a sign-in" below.

### `fixtures.ts`

It gives the package the app's users and page objects, and adds any fixtures of the app's own:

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

- **`users`:** each user fixture's name, with its certificate file, username and password. The password always comes from
  an environment variable.
- **`pageObjects`:** every page object the consumer's steps use, each as its class. One that needs more than the page
  can be an arrow function instead: `(page) => …`.
- **`visibleWhenSignedIn`:** a locator the app shows once someone is signed in, such as the user menu.
- **`.extend()`:** the app's own fixtures, such as test data. Leave it out, with its type, if there are none.
- **`declare module`:** tells TypeScript which fixtures the package's `Given`, `When` and `Then` can ask for. It's the
  same in every consumer, and the name in quotes must be exactly the package's name.

The full versions are [Super Catalog's](../playwright-super-catalog/fixtures.ts), which adds a fixture, and
[Super Portal's](../playwright-super-portal/fixtures.ts), which doesn't. To set up a new consumer repo, follow
[USER_FIXTURES_EXAMPLE.md](USER_FIXTURES_EXAMPLE.md). To build the same sign-in into another package, follow
[CERTIFICATE_SIGN_IN_GUIDE.md](CERTIFICATE_SIGN_IN_GUIDE.md).

## User fixtures

`testWithUsers()` returns `test` with one fixture per user. When a scenario asks for a user, the fixture:

1. Opens a browser context. With `TEST_KEYCLOAK_SIGN_IN_METHOD=pki`, or when it isn't set, the context has the user's certificate,
   offered only to Keycloak: `certificate()` finds the file in `TEST_CERTIFICATE_FOLDER`, with
   `TEST_CERTIFICATE_PASSPHRASE`, and `newCertificateContext()` opens the context. With `TEST_KEYCLOAK_SIGN_IN_METHOD=password`, it's a
   plain context.
2. Creates every page object on a new page, and goes to the app, which sends the browser to Keycloak.
3. Signs in. With a certificate, Keycloak does that by itself. With a password, the fixture fills in Keycloak's login
   page.
4. Waits up to 60 seconds for the `visibleWhenSignedIn` locator.
5. Hands the steps the user: every page object, such as `adminUser.productsPage`, plus `page`.
6. Closes the browser context when the scenario ends.

Mistakes in the settings stop at once, with a message that says what to fix:

| The mistake | The message |
| --- | --- |
| `TEST_KEYCLOAK_SIGN_IN_METHOD` is misspelled. No test runs | `TEST_KEYCLOAK_SIGN_IN_METHOD must be pki or password` |
| `TEST_REUSE_SIGN_IN_MINUTES` isn't a number above 0. No test runs | `TEST_REUSE_SIGN_IN_MINUTES must be a number above 0, such as 10` |
| `password`: the user's password is missing, blank or only spaces | `User has no password. Set the password in .env` |
| `pki`: a certificate setting is missing or blank | `Certificate settings are missing. Set TEST_KEYCLOAK_URL, TEST_CERTIFICATE_FOLDER and TEST_CERTIFICATE_PASSPHRASE in .env` |
| `pki`: Keycloak shows its login page, because it got no certificate | `User was not signed in by certificate. Check TEST_KEYCLOAK_SIGN_IN_METHOD and TEST_KEYCLOAK_URL in .env` |

Each user fixture has a 90-second timeout of its own, apart from the test's, for apps that take a long time to sign in.

### Reusing a sign-in

Reuse is off by default, and every test signs its users in. Where signing in is slow, a team can set
`TEST_REUSE_SIGN_IN_MINUTES` to a number of minutes, after checking its own environment's limits. Then:

- **Each worker signs a user in once** and keeps that user's cookies in memory. Later tests in the same worker get a new
  browser context with those cookies in it. Nothing is written to disk, and nothing is shared between workers, pods or
  runs.
- **A session is renewed before it can expire.** When a test starts and the sign-in is older than that many minutes, the
  package drops the saved cookies and signs in again before the first step. It also signs in again if oauth2-proxy no
  longer accepts the saved cookies.
- **Every cookie carries over,** not only the sign-in ones. Local and session storage start empty.

**The rule for the minutes:** they, plus the longest test, must be less than the shortest limit in Keycloak and
oauth2-proxy. If oauth2-proxy doesn't renew its sessions, that includes how long an access token lasts. If you don't know
your limits, leave reuse off. "Before you turn on reuse" in [CERTIFICATE_SIGN_IN_GUIDE.md](CERTIFICATE_SIGN_IN_GUIDE.md)
lists what to find out.

A test can still lose its session if someone ends it from outside, such as by restarting Keycloak, or if the test itself
runs longer than the session has left. A session ended in Keycloak can look fine when a test starts, until oauth2-proxy
next checks it. The package never signs in again in the middle of a test, because that reloads the page. A failed test
ends its worker, so the next test signs in again.

## Steps

Step files import `Given`, `When`, `Then`, `After` and `expect` from the package:

```ts
import { expect, Given, Then, When } from 'our-test-package';
```

A step can ask for any fixture in the consumer's `test`: its users, its own fixtures, and `scenarioContext`, which the
package gives every scenario. `scenarioContext` is a `ScenarioContext`, a `Map` that starts empty in each scenario, for
values one step makes and a later step needs.

Two things connect the package's steps to the consumer's fixtures:

- **When the tests run,** the spec files bddgen generates import `test` from the consumer's `fixtures.ts`. The config
  sets this with playwright-bdd's `importTestFrom`, so `fixtures.ts` has to be at the repo's root and export `test`.
  playwright-bdd warns that the setting isn't needed anymore, but without it bddgen stops with
  `Can't guess test instance`, so the config turns the warning off. Run both consumers' scenarios after upgrading
  playwright-bdd, in case the setting changes.
- **For TypeScript,** the `declare module` block fills in the package's empty `ConsumerFixtures` interface.

## Releasing a version

Playwright doesn't compile TypeScript inside `node_modules`, so the package ships JavaScript: `tsc`
builds `src/` into `dist/`, with `.d.ts` files so consumers keep their types.

1. Change `src/`, then run `npm run typecheck` and `npm run lint`.
2. Raise `version` in `package.json`.
3. Update this README. The release includes a copy of it.
4. `npm run release` builds `dist/` and packs it into `releases/our-test-package-<version>.tgz`.
5. In each consumer, point `package.json` at the new `.tgz`, run `npm install`, and run its scenarios.

There's no package registry here: `releases/` plays its part, and each consumer pins a version by
its `.tgz` file name.

The package's config file is named `define-playwright-config.ts`, not `playwright.config.ts`, so VS Code's Playwright
extension doesn't mistake it for a repo's config: the extension loads every `*playwright*.config.*` file outside
`node_modules`.
