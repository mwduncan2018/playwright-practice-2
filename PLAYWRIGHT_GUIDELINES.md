# Playwright test automation guidelines

How Playwright test automation is written in this repo: the test plans, the tests, the page objects and how the work is done. The tests are Gherkin scenarios, run with [playwright-bdd](https://vitalets.github.io/playwright-bdd/) on Playwright's own test runner. A rule that comes from Playwright's or playwright-bdd's documentation links to it; the rest are this repo's choices.

Each app has a test repo of its own, `playwright-super-catalog` and `playwright-super-portal`, and what both share is in the test package, `playwright-package`. Paths below are from a test repo's root.

## Test plans

- Every automated scenario traces to a case in the app's manual test plan. Never write a test with no case in the plan. When a new test is needed, write its case into the plan first, then automate it.
- Plans are Markdown files at the test repo's root (`<APP>_TEST_PLAN.md`, such as `SUPER_CATALOG_TEST_PLAN.md`), so GitHub shows them.
- When a plan changes, bump its version and date.
- In a plan, escape placeholders such as `<number>` as `\<number>`, or GitHub hides them.
- **A plan is a procedure; Gherkin isn't.** A case becomes one or more scenarios, one for each behavior it checks, and together they cover every expected result in the case, apart from ones that only confirm a page or step opened along the way. Tag each one `@smoke` or `@regression` to match the plan, and with the case's ID, such as `@SP-006`, which the HTML report shows on the test and `--grep @SP-006` can select.
- **Smoke and regression:** smoke cases are the short check that runs in every environment, staging included. Regression cases run in dev, test and locally. Picking which ones run is the pipeline's job (`--grep @smoke`), not the framework's. See Playwright's [Tag tests](https://playwright.dev/docs/test-annotations#tag-tests).

## Gherkin

Scenarios follow [GHERKIN_BEST_PRACTICES.md](GHERKIN_BEST_PRACTICES.md). In this repo that means:

- **One behavior per scenario,** named after it, briefly: "An admin deletes a product", not the case's title. Each feature starts with a one-line description, and scenarios that illustrate one business rule sit under `Rule:`, such as "Admins can't decide on their own requests". A feature's own scenarios come before its first `Rule:`, because every scenario after a `Rule:` belongs to a rule.
- **Given is a fact that's already true,** such as `Given the standard user has a software request awaiting approval`. Its step definition sets it up through the app's API (`support/catalog-api.ts`, `support/portal-api.ts`), through that user's own signed-in browser, so the request passes the same `oauth2-proxy` sign-in the pages do. It goes through the pages only for what the API can't set up, such as a filter or a half-filled wizard.
- **One When,** the action the scenario is about, saying what the user does, not which button they click: `When the admin user approves the request with a note`. Name a control or quote the page only when the wording is the requirement, such as the address in `When the standard user goes to the address /products/new`.
- **Then is what the user observes:** `Then the admin user is told the SKU is taken`. The exact message is in the step definition's check, not in the Gherkin, and each check's message is the Then step's text as a sentence. No Then step only confirms that a page opened on the way.
- **Who acts:** every step names its user, the same way everywhere (see [Naming](#naming)). A Given that only makes data, such as `Given a category name no other category uses`, names none.
- **3 to 5 steps is ideal, 8 at most.** A step never joins two actions with "and" or "then".
- **Scenario Outlines** cover variations of one rule, such as sorting by price highest or lowest first.
- **Independent scenarios:** each sets up its own starting state, and none relies on another's data or order. Cleanup, such as deleting an announcement or setting a setting back, goes in an `After` hook in the step file, never in the Gherkin.

## Features and step definitions

- **Features** go in `features/`, one for each area of the app, with the scenarios for that area's cases. **Step definitions** go in `steps/`, one file per feature, such as `approvals.steps.ts`. A step that several features use lives with the first one.
- **Playwright style:** steps are `Given(...)`, `When(...)` and `Then(...)` from the package, `our-test-package`, and they get fixtures from the repo's `fixtures.ts` as their first argument, as in playwright-bdd's [Playwright-style steps](https://vitalets.github.io/playwright-bdd/#/writing-steps/playwright-style). No decorators, and no steps in page objects.
- Every statement goes on one line, however long, including the `When(...)` or `Then(...)` declaration. Only callback bodies span lines.

  <!-- prettier-ignore -->
  ```ts
  When('the admin user approves the request with a note', async ({ adminUser, scenarioContext }) => {
  ```

- **A step asks only for the user its text names.** Playwright opens a browser for every user a step asks for, so a Then step that asked for another user would check that user's empty page.
- Every line names the user first: `<user>.<pageObject>.<locator>.<playwrightMethod>`, as in `await adminUser.productFormPage.createButton.click();`. Never use a shortcut such as `const wizard = standardUser.equipmentWizard`.
- **No location strategies in steps:** no `getByRole`, `getByLabel`, `getByText`, `locator`, `filter`, `first()` or `last()`. A step only names locators from page objects.
- **Act on locators with Playwright directly** (`click`, `fill`, `check`, `selectOption`, `setInputFiles`), so every action shows in the step and its report.
- **Flows are written out in the step**, such as filling in a form, even when they're long.
- **Open pages from the navbar,** the way a person moves around the app: `await adminUser.navbarPage.productsLink.click()`. A page the navbar doesn't link to is opened from the page that does, such as the New product form from Products, or a request's page from its number on My requests or Approvals. `page.goto` is only for a step whose requirement is the address, such as `When the standard user goes to the address /products/new`.
- **Close what's still open before using the navbar.** A dialog such as a submitted request wizard blocks the rest of the page, so a step that goes on from one closes it first.
- **Fixed text first:** a step's text is fixed. A parameter such as `{string}` or `{word}` comes in only when two scenarios need the same step with different values, such as a Scenario Outline's rows, and no other step's text would match it too.
- **Escape brackets and slashes** in a step definition's text, because Cucumber expressions use `(` and `)` for optional text and `/` for alternatives. The feature's `goes to the address /products/new` is `'… goes to the address \\/products\\/new'` in the step definition.
- **Test data:** values that are the same on every run, such as an address or a reason, are constants at the top of the step file, or in `test-data.ts` when several step files use them, such as the requests Super Portal's Givens submit. Data made fresh for each run is a fixture, such as `testProduct`, so every step in a scenario gets the same one, or, for one scenario's data, made by its Given step and kept in `scenarioContext`, such as `Given the admin user has added a category`.
- **Values for later steps** go in the `scenarioContext` fixture, a `ScenarioContext` from the package: a `Map` that starts empty in each scenario. A step keeps a value with `set`, and a later step reads it with `get` and names its type, such as the request number a Given gets back from the API:

  <!-- prettier-ignore -->
  ```ts
  Given('the standard user has a software request awaiting approval', async ({ standardUser, scenarioContext }) => {
    const requestNumber = await submitRequest(standardUser.page.request, TABLEAU_REQUEST);
    scenarioContext.set('requestNumber', requestNumber);
  });

  When('the admin user approves the request with a note', async ({ adminUser, scenarioContext }) => {
    const requestNumber = scenarioContext.get('requestNumber') as string;
  ```

  A value read from the page is checked first, because a read waits for the element, not for its text.

- **No comments** in features, step files, page objects, fixtures or helpers. Explanations go in the README.
- **Downloads:** to check one, start waiting before the click, as Playwright's [Downloads](https://playwright.dev/docs/downloads) page shows, and keep the download in `scenarioContext` for the Then steps:

  ```ts
  const downloadPromise = standardUser.page.waitForEvent('download');
  await standardUser.productsPage.exportCsvButton.click();
  const csvDownload = await downloadPromise;
  scenarioContext.set('csvDownload', csvDownload);
  ```

- **Generate, then run:** `npm test` runs `bddgen`, which writes a `*.feature.spec.js` beside each feature, then `playwright test`. The generated files are git-ignored and never edited, and `bddgen` deletes every `.spec.js` file in `features/` before writing them.

## Assertions

Checks follow Playwright's advice to [use web-first assertions](https://playwright.dev/docs/best-practices#use-web-first-assertions). Its [auto-retrying assertions](https://playwright.dev/docs/test-assertions#auto-retrying-assertions), such as `toHaveText` and `toBeVisible`, keep checking until the page matches or their timeout runs out (5 seconds by default), so a slow page isn't a failure. When one does fail, it shows what it expected, what it found and the locator it used. A value read from the page is read once, sometimes before the page has caught up, so checking it can make a test flaky.

- **Use Playwright's checks on locators** (`toHaveText`, `toContainText`, `toHaveCount`, `toBeVisible`, `toBeChecked`, `toHaveValue`) and rely on their retrying. Keep Playwright's shape, `await expect(locator, message).toHaveText(...)`, with the `await` in front of `expect(`, not inside it.
- **Messages go inside `expect(`** as written text, never in a variable:

  ```ts
  await expect(standardUser.requestPage.statusValue, 'The standard user sees the request as Approved.').toHaveText('Approved');
  ```

  When several checks share one expected result, each repeats the text. A step with a parameter is the one exception: its message uses the parameter, as in `` `The standard user sees "${productName}" at ${productPrice} first.` ``.

- **Don't read a value from the page to check it,** as in `expect(await locator.innerText()).toBe(...)`. Playwright's [Don't use manual assertions](https://playwright.dev/docs/best-practices#dont-use-manual-assertions) gives the same example with `isVisible()`, which returns straight away without waiting. Read a value only to pass it to a later step, or inside `expect.poll`. Each read has a check to use instead, and the [Locator API](https://playwright.dev/docs/api/class-locator#locator-text-content) points `textContent()`, `count()` and `allTextContents()` to the same ones:

  | Instead of reading…                                 | Check with…                            |
  | --------------------------------------------------- | -------------------------------------- |
  | `isVisible()`                                       | `toBeVisible()` / `toBeHidden()`       |
  | `textContent()`, `innerText()`, `allTextContents()` | `toHaveText()` / `toContainText()`     |
  | `inputValue()`                                      | `toHaveValue()`                        |
  | `isChecked()`                                       | `toBeChecked()`                        |
  | `isEnabled()` / `isDisabled()`                      | `toBeEnabled()` / `toBeDisabled()`     |
  | `getAttribute()`                                    | `toHaveAttribute()`                    |
  | `count()`                                           | `toHaveCount()`                        |
  | `page.url()`, `getCurrentUrl()`                     | `expect(adminUser.page).toHaveURL()`   |
  | `page.title()`, `getTabTitle()`                     | `expect(adminUser.page).toHaveTitle()` |

- **Plain checks are only for things that aren't on the page,** such as a downloaded file's name or lines. A finished file has nothing to wait for, so one of Playwright's [non-retrying assertions](https://playwright.dev/docs/test-assertions#non-retrying-assertions), such as `toBe`, is right, and the check has no `await`:

  ```ts
  expect(csvDownload.suggestedFilename(), '...').toBe(`products-${todaysDate}.csv`);
  ```

- **When no matcher can make the comparison,** such as more than or in order, read the value inside [`expect.poll`](https://playwright.dev/docs/test-assertions#expectpoll), so the read is retried:

  <!-- prettier-ignore -->
  ```ts
  await expect.poll(async () => Number(await adminUser.dashboardPage.productsCardNumber.innerText()), 'The Products count is more than 60.').toBeGreaterThan(60);
  ```

  For several steps that must pass together, use [`expect(...).toPass()`](https://playwright.dev/docs/test-assertions#expecttopass). By default it has no timeout and doesn't use the assertion timeout, so give it a `timeout` of its own.

- **Page objects never return true or false.**
- **Where the browser is, and the tab title:** check them with `expect(page).toHaveURL(...)` and `toHaveTitle(...)`. The base page's `getCurrentUrl()` and `getTabTitle()` read once, without waiting.
- **Text that includes the test's own data is checked, not searched for.** A message about what the test just did is the newest one:

  <!-- prettier-ignore -->
  ```ts
  await expect(adminUser.alertsPage.newestAlertMessage, '...').toContainText(`Approved ${requestNumber}.`);
  ```

  Rows found by the test's data come from a lookup method, and `toContainText([...])` checks that one of them has the text.

- **Never branch on what the page shows.** The test set up its data, so it knows what to expect. Check the value the result depends on, then the result.
- **Before checking that something isn't there** (`toHaveCount(0)`), check that something which should be there is visible. Otherwise the check can pass on a page that hasn't loaded.

## Page objects

- **Every page object class extends the base page,** `BasePage` from `our-test-package`, pages and components alike: navbar, alerts, wizards, dialogs.
- **The base page stays small:** `getCurrentUrl()`, `getTabTitle()` and `takeScreenshot(name)`. No wrappers around click, fill or waiting.
- **One class per file, and one class per page object**, dialogs included. The file is named after the class and ends in what it is: `home.page.ts`, `announcement.wizard.ts`, `reject.dialog.ts`.
- **Where they live:** page objects go in `pages/`. The repo's `fixtures.ts` puts every page and component on each user.
- **Shared parts are their own components,** such as `NavbarPage` for the menu and `AlertsPage` for messages, not an abstract layout base class.
- **Locators are `readonly` properties** set in the constructor. Every location strategy lives in page objects.
- **Everything that's the same on every run gets its own property,** whole sets included: each radio button (`lowPriorityRadio` to `urgentPriorityRadio`), each review section, each fixed message (`settingsSavedAlert`), each column checkbox and move button.
- **No `path` properties:** steps reach pages through the app. Each app's `NavbarPage` has a property for every link in its menu that the tests use.
- **Methods are only for dynamic tables and lists:** rows found by a value the test creates or loops over, such as `productRow(sku)` or `approveButton(requestNumber)`. They return a `Locator`.
- **Lookup methods never read the page:** they build a locator and return it, so they're never `async`. A method that read the page first, such as a column's position from its headings, would fix what it read into the locator, and retrying couldn't correct it.
- **No methods for flows.** The one method that acts on the page is Super Catalog's `productsPage.sortBy(column)`, which clicks the sort button in a column's heading.
- **No checks in page objects:** a page object never calls `expect(`. It gives the step the locator to check, as a property or from a lookup method, and the step checks it.
- **No step definitions in page objects:** playwright-bdd's decorator style, which turns page object methods into steps, isn't used.
- **No nested page objects:** a page object never holds another page object. Wizards and dialogs sit beside pages on each user, as in `adminUser.rejectDialog.confirmButton`.
- **Dialogs with a name or number in their title:** only one dialog is open at a time, so such a dialog's locator matches whichever is open. In the same way, `requestWizard` matches whichever of the three request wizards is open, for steps that are the same in all three, such as submitting the request. A step only one wizard has uses that wizard.
- **Scope each locator to its container:** radios inside their named group, controls inside their dialog or form. Check the app's source for the real structure.
- **Tables whose columns can be hidden or reordered:**
  - Find a cell by its column's heading, not its position: `allRequestsPage.statusCell(requestNumber, requesterName)`.
  - Match a row by values that are each in their own column.

## Naming

- **Every name says what it is:**
  - Users end in `User`: `standardUser`, `adminUser`, `standardSideUser`.
  - Page objects end in `Page`, wizards in `Wizard`, dialogs in `Dialog`.
  - Fixtures, constants and `scenarioContext` values say what they hold: `testProduct`, `rejectionReason`, `deliveryAddress`, `scenarioContext`'s `requestNumber`.
  - Never short names like `wizard`, `dialog`, `name` or `note`.
- **Users in step text** are the standard user, the admin user and the standard side user, for `standardUser`, `adminUser` and `standardSideUser`.
- **Locators end in what they find:**

  | It finds                                  | Name ends in                                  |
  | ----------------------------------------- | --------------------------------------------- |
  | an input, textarea or select              | `Input`, `Textarea`, `Select`                 |
  | a checkbox or radio button                | `Checkbox`, `Radio`                           |
  | a button or link                          | `Button`, `Link`                              |
  | a heading, table, list, region or image   | `Heading`, `Table`, `List`, `Region`, `Image` |
  | rows, list items, column headings, a cell | `Row(s)`, `ListItems`, `Headers`, `Cell`      |
  | the value beside a label, a line of text  | `Value`, `Text`                               |
  | a badge, an alert, a dashboard number     | `Badge`, `Alert`, `CardNumber`                |

  Name a plain `div` or `span` by what it is to the person using the app, never `Div`. Lookup methods are named the same way: `productRow(sku)`, `statusCell(...)`.

## Users, sign-in and certificates

- **Steps ask for users by name,** as fixtures. Each user has their own browser, signed in as their account, with every page object on it, plus `page`. The package's `testWithUsers()` builds the user fixtures: each repo's `fixtures.ts` gives it the users with their certificate files, usernames and passwords, the repo's page objects, and the user menu, which shows that someone is signed in. Its `declare module` block tells TypeScript which fixtures steps can ask for. The package goes to the app, signs each user in and waits for the user menu. The names and usernames steps check for are in `support/accounts.ts`. A new consumer repo starts from [playwright-package/USER_FIXTURES_EXAMPLE.md](playwright-package/USER_FIXTURES_EXAMPLE.md). A user's browser opens on the app's home page, so the navbar is there from the first step. If sign-in fails, that wait fails with the user's name, and the failure's trace shows why. See Playwright's [Testing multiple roles with POM fixtures](https://playwright.dev/docs/auth#testing-multiple-roles-with-pom-fixtures).
- **Sign in for every test, unless signing in is slow.** Each scenario signs in the users it uses, in browser contexts of its own. Where that's slow, `TEST_REUSE_SIGN_IN_MINUTES` lets tests in the same worker share a sign-in, which the package renews between tests before it gets too old. No setup project and no saved `storageState` files. See [MULTI_USER_PKI_AUTH.md](playwright-super-catalog/MULTI_USER_PKI_AUTH.md) in either test repo.
- **Shared accounts** (`standardUser`, `adminUser`) run in many tests at once. Those tests never change the user's stored data, such as settings.
- **A scenario that changes the user's own data** uses `standardSideUser` and is tagged `@side-account`, which runs it on its own. Nothing checks the tag, so every scenario that uses `standardSideUser` must have it. Running on its own only holds within one run: when sharding, run the `side-accounts` project as a job of its own, and give every job that runs it against the same environment the same GitLab `resource_group` (a plain name, such as `side-accounts-staging`), so pipelines and browser matrices take turns. GitLab keeps resource groups per project.
- **Sign in with PKI or a password, whichever the environment uses.** `TEST_KEYCLOAK_SIGN_IN_METHOD` picks for the whole run. With `pki`, or when it isn't set, each browser context gets its account's `.p12` file through Playwright's `clientCertificates` option, for Keycloak's address only (`TEST_KEYCLOAK_URL`), and nothing is typed. With `password`, the package types the username and password on Keycloak's login page. Features, steps and page objects never check which one it is. Any other value stops the run, and in `password` mode a user with no password stops the test.
- **Certificates are in the repo, encrypted; other environments' passphrases and passwords never are:** each test repo commits its accounts' encrypted `.p12` files in `certs/` (`TEST_CERTIFICATE_FOLDER`, relative to the test repo), with names such as `Test Admin T001.p12`. Each user's file name is in `users` in `fixtures.ts`, and the package takes that name as it is. The passphrase is `TEST_CERTIFICATE_PASSPHRASE`, and each user's password has a variable of its own, such as `TEST_ADMIN_USER_PASSWORD`, which `fixtures.ts` reads. They're in `.env` locally and masked variables in a pipeline; only the local Docker environment's are written down, in `.env.example`. The local Docker environment makes the certificates in the git-ignored `pki/certs`; each test repo keeps copies of the ones its accounts use, and when they're made again, the copies are replaced and committed.
- **Failures:** screenshots, traces and Playwright's text copy of the page are all kept. A trace records what sign-in types, and each signed-in user's access token and sign-in cookies, the app's and Keycloak's, and Keycloak's signs in to every app in the realm by itself until the session times out, so keep traces and reports out of public places and give pipeline artifacts a short expiry.

## Test data and parallel runs

- Tests run side by side in one environment. Each scenario creates its own records with unique values, using the package's `uniqueSuffix()` and `dateFromToday()`, the repo's own `test-data.ts`, and test data fixtures such as `testProduct`, and checks only those.
- Rely on sample data only where no test changes it. Never check totals that other tests change.
- Find a test's row by searching or filtering for its unique value, not by paging or position.

## Configuration

- **Every setting is an environment variable,** kept in `.env` locally. A pipeline sets its own.
- **The config comes from the package:** each test repo's `playwright.config.ts` is `export default definePlaywrightConfig(__dirname);`. Every path in it is worked out from that folder, never from `process.cwd()`, because VS Code's Playwright extension starts Playwright from the workspace folder.
- **One app per test repo:** `TEST_APP_URL` is its address.
- **No named environments** (no `TEST_ENV`): set each app's URL.
- **Sharding:** keep runs ready to split across machines with Playwright's own `--shard` and blob reports. See Playwright's [Sharding](https://playwright.dev/docs/test-sharding).

## Formatting and linting

- Prettier with single quotes.
- Page objects, the package's code and the READMEs use a print width of 120.
- Step files use `--print-width 1000 --object-wrap collapse`, so each statement stays on one line. Never re-wrap them at 120. Prettier doesn't format feature files.
- **Lint with `npm run lint`** in each Playwright folder. It runs typescript-eslint's `no-floating-promises`, which Playwright's [Lint your tests](https://playwright.dev/docs/best-practices#lint-your-tests) recommends, so every Playwright call is awaited. It also runs two rules from `eslint-plugin-playwright`: `missing-playwright-await`, for retrying checks and `test.step`, and `prefer-web-first-assertions`, so no check reads a value from the page.

## Working on this project

- **"Discuss":** answer with options and a recommendation, then wait. Change no files until there's a go-ahead.
- **Which framework:** "Playwright" means the three Playwright folders: `playwright-super-catalog` (Super Catalog), `playwright-super-portal` (Super Portal) and `playwright-package`, the test package both install.
- **Everything Playwright comes from the package.** A test repo's `package.json` lists the package, not `@playwright/test` or `playwright-bdd`, and its code imports `Given`, `When`, `Then`, `After`, `expect` and types such as `Page` and `Locator` from the package, never straight from those two. Step files import nothing from the repo's `fixtures.ts`: its fixtures reach them as step arguments.
- **Shared code goes in the package; what one app needs stays in its repo.** A package change is a new release: raise its `version`, run `npm run release`, then in each test repo point `package.json` at the new `.tgz`, run `npm install` and run its scenarios.
- **Git:** branch off `master` before committing. Commit, merge, push and delete the branch only when asked. No pull requests.
- **`.env`:** don't edit it. The user keeps it.
- **Example apps:** no deliberate gaps or planted bugs.
