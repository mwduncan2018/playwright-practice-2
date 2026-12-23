# playwright-super-portal

Playwright end-to-end tests for Super Portal, written as Gherkin scenarios and run with playwright-bdd.

## The app

Super Portal runs in the repo's local Docker environment at `http://localhost:3002/`. Start it from the repo root with
`docker compose up -d --wait`, which also creates the certificates (see `pki/README.md` there).

The tests follow the manual test plan, `SUPER_PORTAL_TEST_PLAN.md`, where each ID in the Cases table links to its case.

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

`fixtures.ts` gives `testWithUsers()` this app's users, page objects and user menu. It has no fixtures of its own; one
would be added with `.extend()`, as Super Catalog adds `testProduct`. Page objects and test data stay here, because only
this app needs them.

To take a new version, release it in `playwright-package`, then point `package.json` at the new `.tgz` and run `npm
install`.

## Running the tests

```bash
npm test
npm test -- --grep @SP-006
npm run report:history
npm run lint
```

- `npm test` generates specs from the features, then runs them. Before `npx playwright test` or a run from VS Code, run
  `npx bddgen` yourself if a feature or step changed.
- `--grep @SP-006` runs all of that case's scenarios.
- `npm run report:history` shows the saved local runs and their reports.

## In this repo

- **Setup through the API:** Givens and cleanup hooks use `support/portal-api.ts` to submit and approve requests,
  schedule and delete announcements, and change settings. `Given the standard user has a software request awaiting
  approval` calls `submitRequest()`, in the standard user's own signed-in browser. Only things the API can't set up go
  through the pages, such as a half-filled wizard.
- **Test data:** `test-data.ts` makes unique announcements and holds the requests Givens submit, such as
  `TABLEAU_REQUEST`.
- **Kept in `scenarioContext`:** `requestNumber`, from the Given that submits the request.
- **Cleanup:** SP-009's `After` hook deletes the scenario's announcement. SP-010's sets the side account's default
  priority back to Normal.
- **A check's exact text:** `Then the admin user is told another admin will decide on it` checks for "You can't approve
  or reject your own request. Another admin will decide on it."
- **Parameters:** no step has one.
- **An open wizard:** a submitted request wizard stays open, blocking the navbar, until View request or Done is
  selected.
- **Users:** scenarios use the standard user, the admin user, and the standard side user for Settings. A signed-in user
  starts on Home.
- **Cells on All requests:** people can hide and reorder its columns, so `allRequestsPage.statusCell(requestNumber,
  requesterName)` finds the cell under the Status heading, in the row whose Number and Requester cells hold those
  values. Each value is matched in its own column: REQ-1093 is Admin Two's request and Admin One decided it, so looking
  for "Admin One" in any cell would find it. ARIA doesn't tie a cell to its heading, so the page object uses XPath that
  counts the headings before the named one each time Playwright looks. It follows columns that move, finds nothing when
  the column is hidden, and retries like any other locator.

## Environment variables

Every setting is an environment variable. Locally, copy `.env.example` to `.env`, which Git ignores, and put in your
values. A variable set in the shell overrides `.env`. A pipeline has no `.env`, so it must set these itself.

| Variable | What it sets | Values | If not set |
| --- | --- | --- | --- |
| `TEST_APP_URL` | The app's address, which `page.goto('/')` uses | A full URL, like `http://localhost:3002/` | `page.goto('/')` doesn't work |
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
