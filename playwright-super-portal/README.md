# playwright-super-portal

Playwright end-to-end tests for Super Portal, written as Gherkin scenarios and run with playwright-bdd.

## The app

This repo tests Super Portal. Super Catalog's tests are in `playwright-super-catalog`, and what both share is
the test package in `playwright-package`.

Super Portal runs in the repo's local Docker environment at `http://localhost:3002/` and signs in
through its Keycloak, with a client certificate (PKI) or a password. Start it from the repo root with
`docker compose up -d --wait`, which also creates the certificates (see `pki/README.md` at the repo
root). The tests follow the manual test plan, `SUPER_PORTAL_TEST_PLAN.md`. It's Markdown, so GitHub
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
- **`fixtures.ts` exports the `test` it gets back** as it is, because Super Portal has no fixtures of its own. One
  would be added with `.extend()`, the way Super Catalog adds `testProduct`.
- **`Given`, `When` and `Then` come from the package,** and can ask for any fixture in this repo's `test`. The
  `declare module` block at the end of `fixtures.ts` gives TypeScript those fixtures. The specs bddgen generates import
  `test` from `fixtures.ts`, so it has to stay at this folder's root and export `test`.
- **What only this app needs stays here:** its page objects, and its test data.

To take a new version of the package, release it in `playwright-package`, then point this repo's
`package.json` at the new `.tgz` and run `npm install`.

## Gherkin scenarios

The tests are written in Gherkin with [playwright-bdd](https://vitalets.github.io/playwright-bdd/), which runs them
with Playwright's own test runner.

- **Features** are in the `features` folder, such as `features/approvals.feature`, and follow
  [GHERKIN_BEST_PRACTICES.md](../GHERKIN_BEST_PRACTICES.md): each scenario shows one behavior, so a plan case
  becomes one or more scenarios. Each is named after its behavior, briefly, and tagged with its case's plan tag and
  ID, such as `@smoke @SP-006`. Scenarios that illustrate one business rule sit under `Rule:`, such as
  "Admins can't decide on their own requests".
- **Step definitions** are in the `steps` folder, one file per feature. They import `Given`, `When`, `Then`
  and `expect` from `our-test-package`, and ask for users by name, the same way a test does:
  `When('the admin user opens the approvals list', async ({ adminUser }) => { ... })`. Steps never go in page objects.
- **Givens are facts, set up through the API**: `Given the standard user has a software request awaiting
  approval` submits the request with `submitRequest()` in `support/portal-api.ts`, through the standard user's own
  signed-in browser, so it passes the same `oauth2-proxy` sign-in the pages do. A Given goes through the pages only
  for what the API can't set up, such as a half-filled wizard.
- **One When per scenario, saying what the user does, not which button they click**:
  `When the admin user approves the request with a note`.
  Moving between pages and clicking controls is the step definition's job, written out there.
- **Every step names its user**: the standard user, the admin user or the standard side user.
  A Given that only makes data names none, such as
  `Given a new announcement for standard users, scheduled for a later date`.
- **Then steps say what the user observes, and the exact text is in the check**: `Then the admin user is told
  another admin will decide on it` checks for "You can't approve or reject your own request. Another admin will
  decide on it."
- **Steps have fixed text.** A parameter such as `{string}` or `{word}` comes in only when two scenarios need the
  same step with different values, such as a Scenario Outline's rows, and the check's message then uses it.
  Super Portal's steps have none.
- **A step asks only for the user its text names.** Playwright opens a browser for every user a step asks for, so a
  Then step that asked for a different user would check that user's empty page.
- **Checks keep their messages**: the Then step's text as a sentence, inside `expect(`.
- **Test data several scenarios need from the start is a fixture,** written out in `fixtures.ts`; Super Portal has
  none. Test data for one scenario is made by its Given step, which keeps what later steps
  need in `scenarioContext`, which starts empty in each scenario: `Given the standard user has a software request
  awaiting approval` keeps the request's number in `scenarioContext` as `requestNumber`. The requests the Givens
  submit are in `test-data.ts`, such as `TABLEAU_REQUEST`.
- **Cleanup is in `After` hooks, never in the Gherkin**: SP-009's hook deletes the scenario's announcement, and
  SP-010's sets the side account's default priority back to Normal.
- **Brackets and slashes are escaped in a step definition's text**, because Cucumber expressions use `(` and `)`
  for optional text and `/` for alternatives. The feature says `goes to the address /all-requests` and the step
  definition says `'… goes to the address \\/all-requests'`.
- **The ID tag links scenarios to their case**: every scenario tagged `@SP-006` shows that tag in the HTML
  report, and `--grep @SP-006` runs all of that case's scenarios.

Playwright runs specs that bddgen generates from the features, so generate them before each run. `npm test` does
both, and passes anything after `--` to `playwright test`:

```bash
npm test
npm test -- --grep @SP-006
```

`npx bddgen` on its own regenerates them, after a change to a feature or a step, before running with
`npx playwright test` or from VS Code's Playwright extension. Each one goes beside its feature, such as
`features/approvals.feature.spec.js`. Git and ESLint ignore them, and they're never edited by hand. Before writing
them, bddgen deletes every `.spec.js` file in `features`, so never keep a hand-written one there.

## Environment variables

Every setting is an environment variable. For local runs, copy `.env.example` to `.env` and put in
your values. Git ignores `.env`.

A variable set in the shell overrides `.env`. A pipeline has no `.env`, so it must set these itself.

| Variable               | What it sets                                   | Values                                              | If not set                       |
| ---------------------- | ---------------------------------------------- | --------------------------------------------------- | -------------------------------- |
| `TEST_APP_URL`         | The app's address, which `page.goto('/')` uses | A full URL, like `http://localhost:3002/`           | `page.goto('/')` doesn't work    |
| `TEST_BROWSER`         | The browser to run in                          | `chromium`, `firefox`, `webkit`, `msedge`, `chrome` | "No tests found"                 |
| `TEST_FULLY_PARALLEL`  | Whether tests in the same file run at one time | `true` turns it on; anything else is off            | Off                              |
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
  `TEST_CERTIFICATE_FOLDER`, such as `Test Admin T001.p12` for admin1. Super Portal's users are admin1,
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
the navbar, alerts, wizards and dialogs. The base page gives each one:

- `getCurrentUrl()`: the address the browser is on now. It reads the address once, without waiting, so
  to check where a test ended up, use `await expect(adminUser.page).toHaveURL(...)`, which waits for it.
- `getTabTitle()`: the browser tab's title now. It reads the title once, without waiting, so to check
  it, use `await expect(adminUser.page).toHaveTitle(...)`, which waits for it.
- `takeScreenshot(name)`: a full-page screenshot, added to the test's report under that name. It only
  works while a test is running.

Page objects go in the `pages` folder. For example, `pages/approvals.page.ts` is the Approvals page. Parts that aren't
a page, such as the menu, a dialog or a wizard, are component classes in the same folder. `fixtures.ts` lists every page
and component a user has.

### What goes in a page object

Page objects hold locators, and tests act on them with Playwright directly, so every click, fill and
check shows up in the test and its report. Each line names the user first:
`<user>.<pageObject>.<locator>.<playwrightMethod>`.

```ts
await standardUser.navbarPage.newRequestLink.click();
await standardUser.newRequestPage.requestSoftwareButton.click();
await standardUser.softwareWizard.nextButton.click();
```

- **Locators are properties**: buttons, fields, headings, and fixed sets of values such as a request's `statusValue`.
- **Location strategies belong in page objects, not tests.** `getByRole`, `getByLabel`, `getByText`,
  `filter`, `first()` and the like are written in the page object, and the test only names the
  locator. Anything that's the same on every run gets a property of its own, even one of a set: each
  radio button (`highPriorityRadio`, `urgentPriorityRadio`), each Review step section
  (`softwareReviewRegion`), each fixed message (`settingsSavedAlert`).
- **Pages are opened from the navbar**, the way a person moves around the app:
  `await adminUser.navbarPage.approvalsLink.click()`. The `NavbarPage` has a property for every link in
  its menu. A page the menu doesn't link to is opened from the page that does: a request's page from
  its number on My requests or Approvals. Page objects have no `path`. `page.goto` is only for a step that goes to an
  address, such as `When the standard user goes to the address /all-requests`.
- **A dialog that's still open blocks the navbar.** A submitted request wizard stays open until
  View request or Done is selected, so a step closes it before the user moves on.
- **Methods only for dynamic tables and lists**: rows that come and go, found by a value a test
  creates or loops over, such as `adminUser.approvalsPage.approveButton(requestNumber)`.
- **Lookup methods never read the page**: they build a locator and return it, so they're never
  `async`. A method that read the page first, such as finding a column's position from its headings,
  would fix what it read into the locator, and Playwright's retrying couldn't correct it.
- **No methods for flows**, such as filling in a form. Those steps go in the step definition, even
  when they're long.
- **No nested page objects**: a page object holds locators, never another page object or component.
  Wizards and dialogs sit beside the pages on each user, named for what they're for:
  `adminUser.announcementWizard.titleInput`, `adminUser.rejectDialog.confirmButton` or
  `adminUser.deleteAnnouncementDialog.confirmButton`. Only one dialog is open at a time, so a dialog titled
  with a name or number, such as "Reject REQ-1016", matches whichever is open:
  `adminUser.rejectDialog`. In the same way, `standardUser.requestWizard` is whichever request wizard is
  open, for steps that are the same in all three, such as submitting the request.
- **One class per file, and one class per page object**: every page, dialog, wizard or other component has a class and a
  file of its own, named after it and ending in what it is: `home.page.ts` for a page, `announcement.wizard.ts` for a
  wizard, and `reject.dialog.ts` for a dialog.
- **Text that depends on the test's own data is checked, not searched for.** A message that names
  what the test created is the newest message on the page, so the test checks its text with
  ``toContainText(`Approved ${requestNumber}.`)`` on `adminUser.alertsPage.newestAlertMessage`.
  Playwright keeps retrying, and a failure shows the message that appeared instead. New messages
  stack at the end, so `newestAlertMessage` is right whenever the check comes straight after the
  action that shows the message. Page objects never return true or false.
- **A table cell is found by its column's heading, not its position.** All requests lets people hide
  and reorder its columns, so `allRequestsPage.statusCell(requestNumber, requesterName)` is the cell
  under the Status heading in the row whose Number and Requester cells hold those values. Each value
  is matched in its own column: REQ-1093 is Admin Two's request and Admin One decided it, so a row
  match that looked for "Admin One" in any cell would find it. ARIA doesn't tie a cell to its
  heading, so the page object uses XPath that counts the headings before the named one each time
  Playwright looks. It follows the columns when they move, finds nothing when the column is hidden,
  and retries like any other locator.
- **The user is written out every time**: `standardUser.equipmentWizard.itemSelect`, not a shortcut
  such as `const wizard = standardUser.equipmentWizard`, so every line says whose browser it acts in.
- **Every locator says what it is**, by the element it finds, or for a plain `div` or `span`, by what
  it is to the person using the app:

  | It finds                                              | Its name ends in      | For example                                           |
  | ----------------------------------------------------- | --------------------- | ----------------------------------------------------- |
  | an `<input>`: text, number, date or search            | `Input`               | `titleInput`, `quantityInput`, `publishOnInput`       |
  | a `<textarea>`                                        | `Textarea`            | `reasonTextarea`, `messageTextarea`                   |
  | a `<select>`                                          | `Select`              | `itemSelect`, `requesterSelect`                       |
  | a checkbox or a radio button                          | `Checkbox`, `Radio`   | `pinnedCheckbox`, `highPriorityRadio`                 |
  | a button or a link                                    | `Button`, `Link`      | `columnsButton`, `newRequestLink`                     |
  | a heading, table or list                              | `Heading`, `Table`…   | `submittedHeading`, `allRequestsTable`, `historyList` |
  | a row or list item, or several                        | `Row(s)`, `ListItems` | `requestRows`, `historyListItems`                     |
  | a table's column headings, or a cell in one column    | `Headers`, `Cell`     | `columnHeaders`, `statusCell(requestNumber, …)`       |
  | a section of a wizard's Review step                   | `ReviewRegion`        | `softwareReviewRegion`, `audienceReviewRegion`        |
  | the value beside a label, such as Status: Approved    | `Value`               | `statusValue`, `usernameValue`                        |
  | a badge or an alert                                   | `Badge`, `Alert`      | `audienceBadge`, `decisionAlert`                      |
  | a line of text, such as "Showing 1–10 of 13 requests" | `Text`                | `summaryText`, `progressText`, `bylineText`           |

  Methods that find a locator are named the same way: `requestRow(requestNumber)`, `announcementLink(title)`.

- **Every name says what it is**: users end in `User` (`standardUser`, `adminUser`), page objects in
  `Page` (`approvalsPage`, `navbarPage`), wizards in `Wizard` and dialogs in `Dialog`. A test's own
  variables say what they hold, such as `requestNumber`, `rejectionReason` or `testAnnouncement`.
- **Assertions keep Playwright's shape**:
  `await expect(adminUser.requestPage.statusValue).toHaveText('Rejected')`.
- **A check's message is written inside `expect(`**: it's the Then step's text as a sentence, as the second
  argument:
  `await expect(adminUser.requestPage.statusValue, 'The admin user sees the request as Rejected, with the reason.').toHaveText('Rejected')`.
  It's never kept in a variable. When several checks share an expected result, each one repeats it.
- **A value read from the page is checked first**: when a step needs a value the page shows, it first checks that
  the page shows it, then reads it. A read such as `innerText()` waits for the element, not for its text.

The base page's three methods are the team's agreed exception.

Helpers outside page objects are only for tricks, test data and setup, such as `test-data.ts`, which makes
unique announcements and holds the requests Given steps submit, and `support/portal-api.ts`, which Given steps and
cleanup hooks use to submit and approve requests, schedule and delete announcements, and change settings through
the API.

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
When('the admin user approves the request with a note', async ({ adminUser, scenarioContext }) => {
```

Each user has every page object for the app, plus their `page`. A signed-in user's browser opens on the app's home
page, Home, so the navbar is there from the first step. The names and usernames steps check for are in
`support/accounts.ts`, such as `accounts.adminUser.name`. Playwright only opens browsers for the users a scenario asks
for, and the trace shows every user's page.

| User               | Account   | Use it for                                                                        |
| ------------------ | --------- | --------------------------------------------------------------------------------- |
| `standardUser`     | standard1 | Most tests: shared by many tests at the same time                                 |
| `adminUser`        | admin1    | Admin tests: also shared                                                          |
| `standardSideUser` | standard2 | A test that changes the user's own data, such as Settings. Tag it `@side-account` |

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
