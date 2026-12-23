# Playwright test automation guidelines

How the test plans, tests and page objects are written here, and how the work is done. Tests are Gherkin scenarios, run with [playwright-bdd](https://vitalets.github.io/playwright-bdd/) on Playwright's own test runner. Rules from Playwright's or playwright-bdd's documentation link to it; the rest are this repo's choices.

Each app has its own test repo, `playwright-super-catalog` or `playwright-super-portal`. What both share is in the test package, `playwright-package`. Paths below are from a test repo's root.

## Test plans

- Every scenario traces to a case in the app's manual test plan. For a new test, write its case first, then automate it.
- Plans are Markdown at the test repo's root (`<APP>_TEST_PLAN.md`, such as `SUPER_CATALOG_TEST_PLAN.md`), so GitHub shows them.
- When a plan changes, raise its version and date.
- Escape placeholders such as `<number>` as `\<number>`, or GitHub hides them.
- **A plan is a procedure; Gherkin isn't.** A case becomes one or more scenarios, one per behavior. Together they cover every expected result, apart from ones that only confirm a page or step opened along the way. Tag each `@smoke` or `@regression`, as in the plan, and with the case's ID, such as `@SP-006`. The HTML report shows the tags, and `--grep @SP-006` runs the case's scenarios.
- **Smoke and regression:** smoke is the short check that runs in every environment, staging included. Regression runs in dev, test and locally. The pipeline picks (`--grep @smoke`), not the framework. See Playwright's [Tag tests](https://playwright.dev/docs/test-annotations#tag-tests).

## Gherkin

Scenarios follow [GHERKIN_BEST_PRACTICES.md](GHERKIN_BEST_PRACTICES.md). Here that means:

- **One behavior per scenario,** named briefly after it: "An admin deletes a product", not the case's title. Each feature starts with a one-line description. Scenarios that illustrate one business rule sit under `Rule:`, such as "Admins can't decide on their own requests". The feature's own scenarios come first, because everything after a `Rule:` belongs to a rule.
- **Given is a fact that's already true,** such as `Given the standard user has a software request awaiting approval`. Its step definition sets it up through the app's API (`support/catalog-api.ts`, `support/portal-api.ts`) in that user's own signed-in browser, so it passes the same `oauth2-proxy` sign-in as the pages. It uses the pages only for what the API can't set up, such as a filter or a half-filled wizard.
- **One When,** saying what the user does, not which button they click: `When the admin user approves the request with a note`. Name a control or quote the page only when the wording is the requirement, such as the address in `When the standard user goes to the address /products/new`.
- **Then is what the user observes:** `Then the admin user is told the SKU is taken`. The exact message is in the step definition's check. No Then only confirms that a page opened on the way.
- **Every step names its user,** the same way everywhere (see [Naming](#naming)). A Given that only makes data, such as `Given a category name no other category uses`, names none.
- **3 to 5 steps is ideal, 8 at most.** No step joins two actions with "and" or "then".
- **Scenario Outlines** cover variations of one rule, such as sorting by price highest or lowest first.
- **Scenarios are independent:** each sets up its own starting state. Cleanup, such as deleting an announcement or restoring a setting, goes in an `After` hook in the step file, never in the Gherkin.

## Features and step definitions

- **Features** go in `features/`, one per area of the app. **Step definitions** go in `steps/`, one file per feature, such as `approvals.steps.ts`. A step several features use lives with the first one.
- **Playwright style:** `Given(...)`, `When(...)` and `Then(...)` come from `our-test-package` and get fixtures from the repo's `fixtures.ts` as their first argument, as in playwright-bdd's [Playwright-style steps](https://vitalets.github.io/playwright-bdd/#/writing-steps/playwright-style). No decorators, and no steps in page objects.
- **Every statement goes on one line,** however long, including the `When(...)` or `Then(...)` declaration. Only callback bodies span lines.

  <!-- prettier-ignore -->
  ```ts
  When('the admin user approves the request with a note', async ({ adminUser, scenarioContext }) => {
  ```

- **A step asks only for the user its text names.** Playwright opens a browser for every user a step asks for, so a Then that asked for another user would check that user's empty page.
- **Every line names the user first:** `<user>.<pageObject>.<locator>.<playwrightMethod>`, as in `await adminUser.productFormPage.createButton.click();`. No shortcuts such as `const wizard = standardUser.equipmentWizard`, so every line says whose browser it acts in.
- **No location strategies in steps:** no `getByRole`, `getByLabel`, `getByText`, `locator`, `filter`, `first()` or `last()`. Steps only name locators from page objects.
- **Act on locators with Playwright directly** (`click`, `fill`, `check`, `selectOption`, `setInputFiles`), so every action shows in the step and its report.
- **Write flows out in the step,** such as filling in a form, even long ones.
- **Open pages from the navbar,** as a person would: `await adminUser.navbarPage.productsLink.click()`. Open a page the navbar doesn't link to from the page that does: New product, or a product's page, from Products; a request's page from its number on My requests or Approvals. `page.goto` is only for a step about the address, such as `When the standard user goes to the address /products/new`.
- **Close what's open before using the navbar.** A dialog, such as a submitted request wizard, blocks the rest of the page.
- **Step text is fixed.** Use a parameter such as `{string}` or `{word}` only when two scenarios need the same step with different values, such as a Scenario Outline's rows, and no other step's text would match it too.
- **Escape brackets and slashes** in a step definition's text: in Cucumber expressions, `(` and `)` mark optional text and `/` alternatives. The feature's `goes to the address /products/new` is `'… goes to the address \\/products\\/new'` in the step definition.
- **Test data:** values that never change, such as an address or a reason, are constants at the top of the step file, or in `test-data.ts` when several step files use them. Data made fresh for each run is a fixture, such as `testProduct`, so every step in a scenario gets the same one. Data for one scenario is made by its Given step, such as `Given the admin user has added a category`, and kept in `scenarioContext`.
- **Values for later steps** go in the `scenarioContext` fixture, the package's `ScenarioContext`: a `Map` that starts empty in each scenario. Keep a value with `set`; read it with `get` and name its type:

  <!-- prettier-ignore -->
  ```ts
  Given('the standard user has a software request awaiting approval', async ({ standardUser, scenarioContext }) => {
    const requestNumber = await submitRequest(standardUser.page.request, TABLEAU_REQUEST);
    scenarioContext.set('requestNumber', requestNumber);
  });

  When('the admin user approves the request with a note', async ({ adminUser, scenarioContext }) => {
    const requestNumber = scenarioContext.get('requestNumber') as string;
  ```

  Check a value on the page before reading it: a read such as `innerText()` waits for the element, not for its text.

- **No comments** in features, step files, page objects, fixtures or helpers. Explanations go in the README.
- **Downloads:** start waiting before the click, as in Playwright's [Downloads](https://playwright.dev/docs/downloads), and keep the download in `scenarioContext` for the Then steps:

  ```ts
  const downloadPromise = standardUser.page.waitForEvent('download');
  await standardUser.productsPage.exportCsvButton.click();
  const csvDownload = await downloadPromise;
  scenarioContext.set('csvDownload', csvDownload);
  ```

- **Generate, then run:** `npm test` runs `bddgen`, then `playwright test`, and passes on anything after `--`. `bddgen` writes a `*.feature.spec.js` beside each feature. Git and ESLint ignore these files; never edit them. Before `npx playwright test` or a run from VS Code, run `npx bddgen` yourself if a feature or step changed. It first deletes every `.spec.js` in `features/`, so never keep a hand-written one there.

## Assertions

Checks [use web-first assertions](https://playwright.dev/docs/best-practices#use-web-first-assertions), as Playwright advises. Its [auto-retrying assertions](https://playwright.dev/docs/test-assertions#auto-retrying-assertions), such as `toHaveText` and `toBeVisible`, retry until the page matches or time runs out (5 seconds by default), so a slow page isn't a failure. A failure shows what was expected, what was found and the locator. A value read from the page is read once, sometimes too early, so checking it can make a test flaky.

- **Use Playwright's checks on locators** (`toHaveText`, `toContainText`, `toHaveCount`, `toBeVisible`, `toBeChecked`, `toHaveValue`), in Playwright's shape: `await expect(locator, message).toHaveText(...)`, with `await` in front of `expect(`, not inside it.
- **Every check has a message,** the Then step's text as a sentence, written inside `expect(`, never in a variable:

  ```ts
  await expect(standardUser.requestPage.statusValue, 'The standard user sees the request as Approved.').toHaveText('Approved');
  ```

  When several checks share one expected result, each repeats the text. The one exception is a step with a parameter, whose message uses it: `` `The standard user sees "${productName}" at ${productPrice} first.` ``.

- **Don't read a value from the page to check it,** as in `expect(await locator.innerText()).toBe(...)`. Playwright's [Don't use manual assertions](https://playwright.dev/docs/best-practices#dont-use-manual-assertions) shows the same with `isVisible()`, which returns without waiting. Read a value only to pass it to a later step, or inside `expect.poll`. The [Locator API](https://playwright.dev/docs/api/class-locator#locator-text-content) also points `textContent()`, `count()` and `allTextContents()` to these checks:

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

- **Plain checks are only for things not on the page,** such as a downloaded file's name or lines. A finished file has nothing to wait for, so use a [non-retrying assertion](https://playwright.dev/docs/test-assertions#non-retrying-assertions), such as `toBe`, without `await`:

  ```ts
  expect(csvDownload.suggestedFilename(), '...').toBe(`products-${todaysDate}.csv`);
  ```

- **When no matcher can make the comparison,** such as more than or in order, read the value inside [`expect.poll`](https://playwright.dev/docs/test-assertions#expectpoll), which retries the read:

  <!-- prettier-ignore -->
  ```ts
  await expect.poll(async () => Number(await adminUser.dashboardPage.productsCardNumber.innerText()), 'The Products count is more than 60.').toBeGreaterThan(60);
  ```

  For several steps that must pass together, use [`expect(...).toPass()`](https://playwright.dev/docs/test-assertions#expecttopass) with a `timeout` of its own: by default it has none, and ignores the assertion timeout.

- **Check text that includes the test's own data; don't search for it.** A message about what the test just did is the newest one, because messages stack at the end, so check it straight after the action:

  <!-- prettier-ignore -->
  ```ts
  await expect(adminUser.alertsPage.newestAlertMessage, '...').toContainText(`Approved ${requestNumber}.`);
  ```

  Rows found by the test's data come from a lookup method, such as `updatedEntryRows(itemName)` in the activity log. `toContainText(['Price: 19.99 → 24.50; Stock: 25 → 3'])` checks that one of them has the text.

- **Never branch on what the page shows.** The test set up its data, so it knows what to expect. Check the value the result depends on, then the result.
- **Before checking that something isn't there** (`toHaveCount(0)`), check that something that should be there is visible. Otherwise the check can pass on a page that hasn't loaded.

## Page objects

- **Every page object class extends `BasePage`** from `our-test-package`: pages, and components such as the navbar, alerts, wizards and dialogs.
- **The base page stays small:** `getCurrentUrl()`, `getTabTitle()` and `takeScreenshot(name)`, the agreed exceptions to the rules below. The first two read once, without waiting, so don't use them in checks. `takeScreenshot(name)` adds a full-page screenshot to the report under that name, and only works while a test is running. No wrappers around click, fill or waiting.
- **One class per file, one class per page object,** dialogs included, in `pages/`. The file is named after the class and ends in what it is: `home.page.ts`, `announcement.wizard.ts`, `reject.dialog.ts`. `fixtures.ts` puts every page and component on each user.
- **Shared parts are their own components,** such as `NavbarPage` and `AlertsPage`, not an abstract layout base class.
- **Locators are `readonly` properties** set in the constructor. Every location strategy lives in page objects.
- **Everything that's the same on every run gets its own property,** even one of a set: each radio button (`lowPriorityRadio` to `urgentPriorityRadio`), dashboard number (`productsCardNumber`), review section (`softwareReviewRegion`), fixed message (`settingsSavedAlert`), column checkbox and move button, a product from the sample data (`adjustableDumbbellsLink`), the first row (`firstProductRow`).
- **No `path` properties:** steps reach pages through the app. `NavbarPage` has a property for every menu link the tests use.
- **Methods are only for dynamic tables and lists:** rows found by a value the test creates or loops over, such as `productRow(sku)` or `approveButton(requestNumber)`. They return a `Locator`.
- **Lookup methods never read the page,** so they're never `async`. One that did, such as finding a column's position from its headings, would fix what it read into the locator, and retrying couldn't correct it.
- **No methods for flows.** The one method that acts on the page is Super Catalog's `productsPage.sortBy(column)`, which clicks the sort button in a column's heading.
- **No checks:** a page object never calls `expect(` and never returns true or false. It gives the step the locator to check.
- **No step definitions:** playwright-bdd's decorator style isn't used.
- **No nested page objects:** wizards and dialogs sit beside pages on each user, as in `adminUser.rejectDialog.confirmButton`.
- **Dialogs with a name or number in their title:** only one is open at a time, so `adminUser.rejectDialog` matches whichever is open, such as "Reject REQ-1016". In the same way, `requestWizard` matches any of the three request wizards, for steps all three share, such as submitting. A step only one wizard has uses that wizard.
- **Scope each locator to its container:** radios inside their named group, controls inside their dialog or form. Check the app's source for the real structure.
- **Tables whose columns can be hidden or reordered:** find a cell by its column's heading, not its position, and match a row by values each in their own column: `allRequestsPage.statusCell(requestNumber, requesterName)`.
- **Helpers outside page objects** are only for tricks, test data and setup.

## Naming

- **Every name says what it is:**
  - Users end in `User`: `standardUser`, `adminUser`, `standardSideUser`. Step text says the standard user, the admin user and the standard side user.
  - Page objects end in `Page`, `Wizard` or `Dialog`.
  - Fixtures, constants, variables and `scenarioContext` values say what they hold: `testProduct`, `rejectionReason`, `deliveryAddress`, `requestNumber`, `csvDownload`.
  - Never short names like `wizard`, `dialog`, `name` or `note`.
- **Locators end in what they find:**

  | It finds | Name ends in | For example |
  | --- | --- | --- |
  | an `<input>`: text, number, date, search or file | `Input` | `skuInput`, `publishOnInput`, `imageInput` |
  | a `<textarea>` or `<select>` | `Textarea`, `Select` | `reasonTextarea`, `categorySelect` |
  | a checkbox or radio button | `Checkbox`, `Radio` | `pinnedCheckbox`, `draftStatusRadio` |
  | a button or link | `Button`, `Link` | `exportCsvButton`, `newRequestLink` |
  | a heading, table, list, region or image | `Heading`, `Table`, `List`, `Region`, `Image` | `newProductHeading`, `allRequestsTable`, `historyList`, `photoImage` |
  | a section of a wizard's Review step | `ReviewRegion` | `audienceReviewRegion` |
  | rows or list items | `Row(s)`, `ListItems` | `firstProductRow`, `requestRows`, `historyListItems` |
  | column headings, or a cell | `Header(s)`, `Cell` | `columnHeader(name)`, `statusCell(requestNumber, …)` |
  | the value beside a label, such as Price: $19.99 | `Value` | `priceValue`, `statusValue` |
  | a line of text, such as "Showing 1–10 of 60 products" | `Text` | `summaryText`, `bylineText` |
  | a badge | `Badge` | `audienceBadge` |
  | an alert, or its message | `Alert`, `AlertMessage` | `problemAlert`, `newestAlertMessage` |
  | a dashboard number | `CardNumber` | `productsCardNumber` |

  Name a plain `div` or `span` by what it is to the person using the app, never `Div`. Lookup methods follow the same rule: `productRow(sku)`, `announcementLink(title)`.

## Users, sign-in and certificates

- **Steps ask for users by name,** as fixtures. Each has their own browser, signed in as their account and open on the app's home page, with every page object, plus `page`. The package's `testWithUsers()` builds them from what `fixtures.ts` gives it. The usernames and names steps check for are in `support/accounts.ts`. See Playwright's [Testing multiple roles with POM fixtures](https://playwright.dev/docs/auth#testing-multiple-roles-with-pom-fixtures). A new consumer repo starts from [playwright-package/USER_FIXTURES_EXAMPLE.md](playwright-package/USER_FIXTURES_EXAMPLE.md).
- **Sign in for every test, unless signing in is slow.** Then `TEST_SESSION_REUSE_MINUTES` lets tests in the same worker share a sign-in, which the package renews between tests before it gets too old. No setup project and no saved `storageState` files. See [MULTI_USER_PKI_AUTH.md](playwright-super-catalog/MULTI_USER_PKI_AUTH.md), the same in either test repo.
- **Shared accounts** (`standardUser`, `adminUser`) run in many tests at once. Those tests never change the user's stored data, such as settings.
- **A scenario that changes the user's own data** uses `standardSideUser` and is tagged `@side-account`, which runs it on its own. Nothing checks the tag, so every scenario that uses `standardSideUser` must have it. For sharding and pipelines, see "Parallel runs" in [MULTI_USER_PKI_AUTH.md](playwright-super-catalog/MULTI_USER_PKI_AUTH.md).
- **PKI or a password, whichever the environment uses:** `TEST_KEYCLOAK_SIGN_IN_METHOD` picks for the whole run. Features, steps and page objects never check which.
- **Certificates are in the repo, encrypted; other environments' passphrases and passwords never are.** See "Certificates, passwords, traces and reports" in [MULTI_USER_PKI_AUTH.md](playwright-super-catalog/MULTI_USER_PKI_AUTH.md).
- **Failures:** screenshots, traces and Playwright's text copy of the page are all kept. Traces hold passwords, tokens and sign-in cookies, so keep traces and reports out of public places and give pipeline artifacts a short expiry.

## Test data and parallel runs

- Tests run side by side in one environment. Each scenario creates its own records with unique values, using the package's `uniqueSuffix()` and `dateFromToday()`, the repo's `test-data.ts` and fixtures such as `testProduct`, and checks only those.
- Rely on sample data only where no test changes it. Never check totals that other tests change.
- Find a test's row by searching or filtering for its unique value, not by paging or position.

## Configuration

- **Every setting is an environment variable,** in `.env` locally. A pipeline sets its own.
- **The config comes from the package:** `playwright.config.ts` is `export default definePlaywrightConfig(__dirname);`. Its paths come from that folder, never from `process.cwd()`, because VS Code's Playwright extension starts Playwright from the workspace folder.
- **One app per test repo,** at `TEST_APP_URL`. No named environments (no `TEST_ENV`).
- **Sharding:** keep runs ready to split across machines with Playwright's own `--shard` and blob reports. See Playwright's [Sharding](https://playwright.dev/docs/test-sharding).

## Formatting and linting

- Prettier with single quotes. Page objects, the package's code and the READMEs use a print width of 120.
- Step files use `--print-width 1000 --object-wrap collapse`, so each statement stays on one line. Never re-wrap them at 120. Prettier doesn't format feature files.
- **Lint with `npm run lint`** in each Playwright folder. `npx eslint . --fix` fixes what it can. The settings are in `eslint.config.mjs`. Three rules check every `.ts` file:
  - `no-floating-promises`, from typescript-eslint: any Playwright call that isn't awaited, which Playwright's [Lint your tests](https://playwright.dev/docs/best-practices#lint-your-tests) recommends. It reads `tsconfig.json` to know which calls return promises.
  - `missing-playwright-await`, from `eslint-plugin-playwright`: a retrying check or `test.step` that isn't awaited, with a clearer message. Without `await`, the test moves on without waiting.
  - `prefer-web-first-assertions`, from `eslint-plugin-playwright`: a check on a value read from the page, such as `expect(await locator.isVisible()).toBe(true)`. Use `toBeVisible()`.

## Working on this project

- **"Discuss":** answer with options and a recommendation, then wait. Change no files until there's a go-ahead.
- **"Playwright"** means the three Playwright folders: both test repos and `playwright-package`.
- **Everything Playwright comes from the package.** A test repo's `package.json` lists the package, not `@playwright/test` or `playwright-bdd`, and its code imports `Given`, `When`, `Then`, `After`, `expect` and types such as `Page` and `Locator` only from the package. Step files import nothing from `fixtures.ts`: its fixtures reach them as step arguments.
- **Shared code goes in the package; what one app needs stays in its repo.** A package change is a new release: see "Releasing a version" in [playwright-package/README.md](playwright-package/README.md).
- **Git:** branch off `master` before committing. Commit, merge, push and delete the branch only when asked. No pull requests.
- **`.env`:** don't edit it. The user keeps it.
- **Example apps:** no deliberate gaps or planted bugs.
