# playwright-super-catalog

Playwright end-to-end tests for Super Catalog, written as Gherkin scenarios and run with playwright-bdd.

## The app

This repo tests Super Catalog. Super Portal's tests are in `playwright-super-portal`, and what both share is
the test package in `playwright-package`.

Super Catalog runs in the repo's local Docker environment at `http://localhost:3001/` and signs in
through its Keycloak, with a client certificate (PKI) or a password. Start it from the repo root with
`docker compose up -d --wait`, which also creates the certificates (see `pki/README.md` at the repo
root). The tests follow the manual test plan, `SUPER_CATALOG_TEST_PLAN.md`. It's Markdown, so GitHub
shows it as a page, and each ID in its Cases table links to its case.

## The test package

This repo is a consumer of `our-test-package`, built in `playwright-package` (see its README).
It's installed from a packed version, `playwright-package/releases/our-test-package-<version>.tgz`,
the way a repo installs a published package, and imported by name, never by a path.

- **`playwright.config.ts` is two lines:** it calls the package's `definePlaywrightConfig(__dirname)`,
  passing this repo's folder. The config sets everything from the environment variables below, and
  expects this repo's layout: `features/*.feature`, `steps/*.steps.ts` and `fixtures.ts`. Its paths come
  from that folder, not from where Playwright was started, so it works from VS Code's Playwright
  extension when VS Code has the whole practice repo open.
- **The package builds the users:** `fixtures.ts` calls the package's `testWithUsers()` with this app's users and
  their certificate files, usernames and passwords, its page objects, and the user menu, which shows that someone is
  signed in. The package opens each user's browser, signs them in, waits for the user menu, hands the user to the
  steps, and closes the browser afterwards.
- **`fixtures.ts` extends the `test` it gets back** with this app's test data, the `testProduct` fixture.
- **`Given`, `When` and `Then` come from the package,** and can ask for any fixture in this repo's `test`. The
  `declare module` block at the end of `fixtures.ts` gives TypeScript those fixtures. The specs bddgen generates import
  `test` from `fixtures.ts`, so it has to stay at this folder's root and export `test`.
- **What only this app needs stays here:** its page objects, its test data and `uniqueSku()`.

To take a new version of the package, release it in `playwright-package`, then point this repo's
`package.json` at the new `.tgz` and run `npm install`.

## Gherkin scenarios

The tests are written in Gherkin with [playwright-bdd](https://vitalets.github.io/playwright-bdd/), which runs them
with Playwright's own test runner.

- **Features** are in the `features` folder, such as `features/dashboard.feature`, and follow
  [GHERKIN_BEST_PRACTICES.md](../GHERKIN_BEST_PRACTICES.md): each scenario shows one behavior, so a plan case
  becomes one or more scenarios. Each is named after its behavior, briefly, and tagged with its case's plan tag and
  ID, such as `@smoke @SC-002`. Scenarios that illustrate one business rule sit under `Rule:`, such as
  "Category names are unique".
- **Step definitions** are in the `steps` folder, one file per feature. They import `Given`, `When`, `Then`
  and `expect` from `our-test-package`, and ask for users by name, the same way a test does:
  `When('the standard user opens the Dashboard', async ({ standardUser }) => { ... })`. Steps never go in page objects.
- **Givens are facts, set up through the API**: `Given the admin user has added a product` creates the product
  with `addProduct()` in `support/catalog-api.ts`, through the admin's own signed-in browser, so it passes the
  same `oauth2-proxy` sign-in the pages do. A Given goes through the pages only for what the API can't set up,
  such as a filter on the Products page.
- **One When per scenario, saying what the user does, not which button they click**:
  `When the admin user deletes the product`.
  Moving between pages and clicking controls is the step definition's job, written out there.
- **Every step names its user**: the standard user or the admin user.
  A Given that only makes data names none, such as
  `Given a category name no other category uses`.
- **Then steps say what the user observes, and the exact text is in the check**: `Then the admin user is told the
  SKU is taken` checks for "Another product already uses SKU ELE-1001."
- **Steps have fixed text.** A parameter such as `{string}` or `{word}` comes in only when two scenarios need the
  same step with different values, such as a Scenario Outline's rows, and the check's message then uses it:
  `Then('the standard user sees {string} at {word} first', …)` checks with the message
  `` `The standard user sees "${productName}" at ${productPrice} first.` ``.
- **A step asks only for the user its text names.** Playwright opens a browser for every user a step asks for, so a
  Then step that asked for a different user would check that user's empty page.
- **Checks keep their messages**: the Then step's text as a sentence, inside `expect(`.
- **Test data several scenarios need from the start is a fixture**, such as `testProduct`, written out in
  `fixtures.ts`. Every step in a scenario that asks for one gets the same one. Test data for one scenario is
  made by its Given step, which keeps it in `scenarioContext`: `Given the admin user has added a category` keeps
  the category in `scenarioContext` as `testCategory`.
- **A value one step makes for a later step goes in `scenarioContext`**, the package's `Map`, which starts empty in each scenario. The
  When step that exports the products keeps the download in `scenarioContext` as `csvDownload`, and the Then steps
  check its name and rows.
- **Brackets and slashes are escaped in a step definition's text**, because Cucumber expressions use `(` and `)`
  for optional text and `/` for alternatives. The feature says `goes to the address /products/new` and the step
  definition says `'… goes to the address \\/products\\/new'`.
- **The ID tag links scenarios to their case**: every scenario tagged `@SC-002` shows that tag in the HTML
  report, and `--grep @SC-002` runs all of that case's scenarios.

Playwright runs specs that bddgen generates from the features, so generate them before each run. `npm test` does
both, and passes anything after `--` to `playwright test`:

```bash
npm test
npm test -- --grep @SC-002
```

`npx bddgen` on its own regenerates them, after a change to a feature or a step, before running with
`npx playwright test` or from VS Code's Playwright extension. Each one goes beside its feature, such as
`features/dashboard.feature.spec.js`. Git and ESLint ignore them, and they're never edited by hand. Before writing
them, bddgen deletes every `.spec.js` file in `features`, so never keep a hand-written one there.

## Environment variables

Every setting is an environment variable. For local runs, copy `.env.example` to `.env` and put in
your values. Git ignores `.env`.

A variable set in the shell overrides `.env`. A pipeline has no `.env`, so it must set these itself.

| Variable               | What it sets                                   | Values                                              | If not set                       |
| ---------------------- | ---------------------------------------------- | --------------------------------------------------- | -------------------------------- |
| `TEST_APP_URL`         | The app's address, which `page.goto('/')` uses | A full URL, like `http://localhost:3001/`           | `page.goto('/')` doesn't work    |
| `TEST_BROWSER`         | The browser to run in                          | `chromium`, `firefox`, `webkit`, `msedge`, `chrome` | "No tests found"                 |
| `TEST_PARALLEL`        | Whether tests in the same file run at one time | `true` turns it on; anything else is off            | Off                              |
| `TEST_RETRIES`         | How many times a failing test is retried       | A whole number                                      | `0`                              |
| `TEST_WORKERS`         | How many tests run at once                     | A whole number, not a percentage                    | Half the CPU cores               |
| `TEST_TRACE`           | When a test's trace is recorded and kept       | A trace mode, listed in `.env.example`              | `on-first-retry`                 |
| `TEST_HISTORY_KEEP`    | How many local runs `playwright-history` keeps | A whole number                                      | `20`                             |
| `TEST_KEYCLOAK_SIGN_IN_METHOD` | How users sign in to Keycloak                  | `pki` or `password`                                 | `pki`                            |
| `TEST_REUSE_SIGN_IN_MINUTES` | How long tests in the same worker share a sign-in | A number of minutes, such as `10`        | Every test signs in              |
| `TEST_KEYCLOAK_URL`    | Keycloak's address, which asks for certificates | A full URL, like `https://localhost:8443`          | Signing in with `pki` fails      |
| `TEST_CERTIFICATE_FOLDER` | The folder of the accounts' `.p12` files    | A path from this folder: `certs`                     | Signing in with `pki` fails      |
| `TEST_CERTIFICATE_PASSPHRASE` | The passphrase of the `.p12` files      | The local one is in `.env.example`                  | Signing in with `pki` fails      |
| `TEST_ADMIN_USER_PASSWORD` | admin1's password                          | The local one is in `.env.example`                  | Signing in with `password` fails |
| `TEST_STANDARD_USER_PASSWORD` | standard1's password                    | The local one is in `.env.example`                  | Signing in with `password` fails |
| `TEST_STANDARD_SIDE_USER_PASSWORD` | standard2's password               | The local one is in `.env.example`                  | Signing in with `password` fails |

- `TEST_KEYCLOAK_SIGN_IN_METHOD` has to match how the environment's Keycloak signs people in. Locally that's `pki`, unless you turn PKI
  off: see "Turn PKI off or on" in the README at the repo root. A misspelled value stops the run. A
  password or certificate setting that's missing or blank stops the tests that need it, with a message that says what to
  set.
- With `pki`, each test account signs in with its own client certificate, a `.p12` file in
  `TEST_CERTIFICATE_FOLDER`, such as `Test Admin T001.p12` for admin1. Super Catalog's users are admin1,
  standard1 and standard2. The browser presents the certificate to `TEST_KEYCLOAK_URL` and to no other
  site. Keycloak's own HTTPS certificate comes from the local test CA, so the package's config sets
  `ignoreHTTPSErrors`.
- `msedge` and `chrome` run the Microsoft Edge and Google Chrome installed on the machine. The other
  three are browsers Playwright downloads, which aren't digitally signed, so Windows Smart App Control
  can block them. Where it's turned on, use `msedge` or `chrome`.
- The accounts' `.p12` files are committed in `certs/`, each encrypted with its passphrase. Only the local
  Docker environment's passphrase is written down, in `.env.example`; any other environment's never goes
  in the repo: it's in `.env` locally, and a masked variable in a pipeline. The files are copies of
  the `.pfx` files the local Docker environment creates in `pki/certs`, under names of their own: `admin1.pfx`
  is `Test Admin T001.p12`, and `fixtures.ts` gives each user's file name. If
  that folder is made again, copy the new files into `certs/` under those names and commit them.
- The passphrase is only passed to the browser context, never typed into a page. A trace records what
  sign-in types with `password`, and each signed-in user's access token, in `/api/me`'s response and each
  API call's `Authorization` header, and their sign-in cookies: the app's `oauth2-proxy` cookie, and
  Keycloak's own, which signs in as that user to every app in the realm by itself.
  Closing the browser doesn't sign out, so the cookies keep working until the sessions time out (30
  minutes after their last use, with Keycloak's defaults). Keep traces and HTML reports out of public
  places and give pipeline artifacts a short expiry.
- `CI` isn't set by you: most pipelines set it automatically. When it's set, a run that contains
  `test.only` fails.

## Run history

Each local run saves its HTML report in a folder of its own under `playwright-history`, with a
`summary.json` of the results. `playwright-history/index.html` lists the saved runs, newest first.
Each run also deletes the oldest runs beyond `TEST_HISTORY_KEEP`. `npx playwright test --list` only
lists the tests, so it isn't saved.

Each report's title shows the repo's name and the run's `TEST_BROWSER` and `TEST_APP_URL` as they were
set, and the list shows them in its App and Browser columns.

The list uses the same light or dark theme as Playwright's reports: the one picked with the gear icon
in any run's report, or else the system's.

To see the list and open a run's report:

```bash
npm run report:history
```

Open reports this way, not from the files on disk: traces only load when the report is served.

It serves on port 9432 (http://localhost:9432), not Playwright's usual 9323, so it can run while
`npx playwright show-report` serves another report.

In a GitLab pipeline, where `GITLAB_CI` is `true`, none of this happens. The run writes one HTML report
to `playwright-report` instead.

## Linting

ESLint checks every `.ts` file with three rules:

- `no-floating-promises`, from typescript-eslint: any Playwright call that isn't awaited, such as a
  `click()` with no `await`. Playwright's
  [Lint your tests](https://playwright.dev/docs/best-practices#lint-your-tests) recommends it. It reads
  the TypeScript project (`tsconfig.json`) to know which calls return promises.
- `missing-playwright-await`, from `eslint-plugin-playwright`: a retrying check or a `test.step` that
  isn't awaited, with a clearer message for those two. Without the `await` in front, the test moves on
  without waiting.
- `prefer-web-first-assertions`, from `eslint-plugin-playwright`: a check on a value read from the
  page, such as `expect(await locator.isVisible()).toBe(true)`. Use the retrying check, `toBeVisible()`,
  instead.

```bash
npm run lint
```

`npx eslint . --fix` fixes what it can. The settings are in `eslint.config.mjs`.

## Page objects

Every page object class extends `BasePage` from the test package: pages, and components such as
the navbar, alerts and dialogs. The base page gives each one:

- `getCurrentUrl()`: the address the browser is on now. It reads the address once, without waiting, so
  to check where a test ended up, use `await expect(adminUser.page).toHaveURL(...)`, which waits for it.
- `getTabTitle()`: the browser tab's title now. It reads the title once, without waiting, so to check
  it, use `await expect(adminUser.page).toHaveTitle(...)`, which waits for it.
- `takeScreenshot(name)`: a full-page screenshot, added to the test's report under that name. It only
  works while a test is running.

Page objects go in the `pages` folder. For example, `pages/products.page.ts` is the Products page. Parts that aren't
a page, such as the menu or a dialog, are component classes in the same folder. `fixtures.ts` lists every page and
component a user has.

### What goes in a page object

Page objects hold locators, and tests act on them with Playwright directly, so every click, fill and
check shows up in the test and its report. Each line names the user first:
`<user>.<pageObject>.<locator>.<playwrightMethod>`.

```ts
await adminUser.navbarPage.productsLink.click();
await adminUser.productsPage.newProductLink.click();
await adminUser.productFormPage.nameInput.fill(testProduct.name);
await adminUser.productFormPage.createButton.click();
```

- **Locators are properties**: buttons, fields, headings, and fixed sets of values such as a product's
  `priceValue` and `statusValue`.
- **Location strategies belong in page objects, not tests.** `getByRole`, `getByLabel`, `getByText`,
  `filter`, `first()` and the like are written in the page object, and the test only names the
  locator. Anything that's the same on every run gets a property of its own, even one of a set: each
  radio button (`activeStatusRadio`, `draftStatusRadio`), each number on the Dashboard
  (`productsCardNumber`, `lowStockCardNumber`), a product from the sample data
  (`adjustableDumbbellsLink`), the first row (`firstProductRow`).
- **Pages are opened from the navbar**, the way a person moves around the app:
  `await adminUser.navbarPage.productsLink.click()`. The `NavbarPage` has a property for every link in
  its menu that the tests use. A page the menu doesn't link to is opened from the page that does: the New product form
  from Products, and a product's page from its name on Products. Page objects have no `path`.
  `page.goto` is only for a step that goes to an address, such as
  `When the standard user goes to the address /products/new`.
- **A dialog that's still open blocks the navbar**, so a step finishes or cancels it before the user moves on.
- **Methods only for dynamic tables and lists**: rows that come and go, found by a value a test
  creates or loops over, such as `adminUser.productsPage.productRow(sku)`,
  `adminUser.categoriesPage.editButton(name)` or `adminUser.categoriesPage.productCountLink(name)`.
- **Lookup methods never read the page**: they build a locator and return it, so they're never
  `async`. A method that read the page first, such as finding a column's position from its headings,
  would fix what it read into the locator, and Playwright's retrying couldn't correct it.
- **No methods for flows**, such as filling in a form. Those steps go in the step definition, even
  when they're long. The one method that acts on the page is `productsPage.sortBy(column)`, which clicks the sort
  button in a column's heading.
- **No nested page objects**: a page object holds locators, never another page object or component.
  Dialogs sit beside the pages on each user, named for what they're for:
  `adminUser.newCategoryDialog.nameInput` or `adminUser.deleteProductDialog.confirmButton`. Only one dialog is open at
  a time, so a dialog titled with a name, such as "Edit Electronics", matches whichever is open:
  `adminUser.editCategoryDialog`.
- **One class per file, and one class per page object**: every page, dialog or other component has a class and a file
  of its own, named after it and ending in what it is: `products.page.ts` for a page and `delete-product.dialog.ts`
  for a dialog.
- **Text that depends on the test's own data is checked, not searched for.** A message that names
  what the test created is the newest message on the page, so the test checks its text with
  ``toContainText(`Created the ${testCategory.name} category.`)`` on `adminUser.alertsPage.newestAlertMessage`.
  Playwright keeps retrying, and a failure shows the message that appeared instead. New messages
  stack at the end, so `newestAlertMessage` is right whenever the check comes straight after the
  action that shows the message. Rows found by the test's data, such as a new product's Updated
  entries in the activity log, come from a lookup method, `updatedEntryRows(itemName)`, and the test
  checks that one of them has the expected text: `toContainText(['Price: 19.99 → 24.50; Stock: 25 → 3'])`.
  Page objects never return true or false.
- **The user is written out every time**: `adminUser.productFormPage.nameInput`, not a shortcut
  such as `const form = adminUser.productFormPage`, so every line says whose browser it acts in.
- **Every locator says what it is**, by the element it finds, or for a plain `div` or `span`, by what
  it is to the person using the app:

  | It finds                                              | Its name ends in       | For example                                   |
  | ----------------------------------------------------- | ---------------------- | --------------------------------------------- |
  | an `<input>`: text, number, search or file            | `Input`                | `skuInput`, `searchInput`, `imageInput`       |
  | a `<textarea>`                                        | `Textarea`             | `descriptionTextarea`                         |
  | a `<select>`                                          | `Select`               | `categorySelect`, `rowsPerPageSelect`         |
  | a checkbox or a radio button                          | `Checkbox`, `Radio`    | `lowStockOnlyCheckbox`, `draftStatusRadio`    |
  | a button or a link                                    | `Button`, `Link`       | `exportCsvButton`, `newProductLink`           |
  | a heading, table or image                             | `Heading`, `Table`…    | `newProductHeading`, `productsTable`, `photoImage` |
  | a row, or several                                     | `Row`, `Rows`          | `firstProductRow`, `productRows`              |
  | a table's column heading                              | `Header`               | `columnHeader(name)`                          |
  | the value beside a label, such as Price: $19.99       | `Value`                | `priceValue`, `statusValue`                   |
  | an alert, or its message                              | `Alert`, `AlertMessage` | `problemAlert`, `newestAlertMessage`         |
  | a line of text, such as "Showing 1–10 of 60 products" | `Text`                 | `summaryText`, `welcomeText`                  |
  | the number on a dashboard card                        | `CardNumber`           | `productsCardNumber`                          |

  Methods that find a locator are named the same way: `productRow(sku)`, `productCountLink(name)`.

- **Every name says what it is**: users end in `User` (`standardUser`, `adminUser`), page objects in
  `Page` (`productsPage`, `navbarPage`) and dialogs in `Dialog`. A test's own
  variables say what they hold, such as `testProduct`, `testCategory` or `csvDownload`.
- **Assertions keep Playwright's shape**:
  `await expect(adminUser.productPage.statusValue).toHaveText('Draft')`.
- **A check's message is written inside `expect(`**: it's the Then step's text as a sentence, as the second
  argument:
  `await expect(standardUser.dashboardPage.suppliersCardNumber, 'The standard user sees 8 suppliers counted.').toHaveText('8')`.
  It's never kept in a variable. When several checks share an expected result, each one repeats it.
- **A value read from the page is checked first**: when a step needs a value the page shows, it first checks that
  the page shows it, then reads it. A read such as `innerText()` waits for the element, not for its text.

The base page's three methods are the team's agreed exception.

Helpers outside page objects are only for tricks, test data and setup: `test-data.ts`, which makes products and
categories with unique names, `support/test-data.ts`, which makes unique SKUs, and `support/catalog-api.ts`, which
Given steps use to set up categories and products through the API.

To check a download, start waiting for it before the click that starts it:

```ts
const downloadPromise = standardUser.page.waitForEvent('download');
await standardUser.productsPage.exportCsvButton.click();
const csvDownload = await downloadPromise;
```

## Signing in

Each user signs in on demand in a fresh browser context of their own. By default every test signs in, and nothing is
saved between tests. Where signing in is slow, `TEST_REUSE_SIGN_IN_MINUTES` lets tests in the same worker share a sign-in:
see "Reusing a sign-in" in [MULTI_USER_PKI_AUTH.md](MULTI_USER_PKI_AUTH.md). `oauth2-proxy`, in front of the app, sends the browser to Keycloak. With
`TEST_KEYCLOAK_SIGN_IN_METHOD=pki`, Keycloak reads the user's certificate and sends the browser straight back. With
`TEST_KEYCLOAK_SIGN_IN_METHOD=password`, the package types the username and password on Keycloak's login page. Before the first step
runs, the fixture waits up to 60 seconds for the user menu, the `visibleWhenSignedIn` locator in `fixtures.ts`.

With `pki`, a test stops at once if Keycloak shows its login page, because that means Keycloak got no certificate. If
sign-in fails in another way, that wait fails with the user's name, such as `adminUser is signed in.`. The failure's screenshot,
and its trace if `TEST_TRACE` keeps one, show where the browser stopped: on Keycloak's page, `oauth2-proxy`'s or
the app's. The wait checks that someone is signed in, not who, so a certificate or username listed under the wrong user shows up as
a scenario failing. See [MULTI_USER_PKI_AUTH.md](MULTI_USER_PKI_AUTH.md) for why the tests sign in this way, how it
runs in parallel, and when to change it.

A step asks for the users it needs by name, the same way it asks for any fixture:

<!-- prettier-ignore -->
```ts
When('the admin user adds a new product', async ({ adminUser, testProduct }) => {
```

Each user has every page object for the app, plus their `page`. A signed-in user's browser opens on the app's home
page, the Dashboard, so the navbar is there from the first step. The names and usernames steps check for are in
`support/accounts.ts`, such as `accounts.adminUser.name`. Playwright only opens browsers for the users a scenario asks
for, and the trace shows every user's page.

| User               | Account   | Use it for                                                                        |
| ------------------ | --------- | --------------------------------------------------------------------------------- |
| `standardUser`     | standard1 | Most tests: shared by many tests at the same time                                 |
| `adminUser`        | admin1    | Admin tests: also shared                                                          |
| `standardSideUser` | standard2 | A test that changes the user's own data. Tag it `@side-account`. No scenario uses it |

Tests on a shared account run at the same time as each other, so they mustn't change anything stored
for the user, such as settings or preferences. They create records with unique names and check only
those. Two tests never use the same Keycloak session at the same time, so tests on the same account don't affect each
other's sign-in.

A test that has to change the user's own data uses `standardSideUser` and is tagged `@side-account`, which runs it in
the `side-accounts` project, one test at a time. Nothing checks the tag: every test that uses `standardSideUser` must
have it. One at a time only holds within one run: when you shard, run the `side-accounts` project as a job of its own,
and give every job that runs it against the same environment the same GitLab `resource_group` (a plain name, such as
`side-accounts-staging`), so pipelines and browser matrices take turns. See
[MULTI_USER_PKI_AUTH.md](MULTI_USER_PKI_AUTH.md) for pipelines in other projects.
