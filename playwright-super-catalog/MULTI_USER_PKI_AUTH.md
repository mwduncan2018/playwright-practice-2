# Multiple users with Keycloak, by PKI or password

How `playwright-super-catalog` signs in several users at once when the apps sit behind `oauth2-proxy` and Keycloak, with
client certificates (PKI) or passwords, why, and when to change it.

## The design

Every user in a scenario is a fixture built fresh for it: their own browser context, signed in by certificate or
password. By default every test signs in, and nothing is saved between tests: see "Reusing a sign-in" below. Two
well-known patterns describe it:

- **Actor** (from the Screenplay pattern): each user is one object, such as `standardUser`, holding their own page and
  page objects. Steps ask for users by name. Only this idea comes from Screenplay; the tests keep their page objects.
- **Fresh Fixture** (from Gerard Meszaros's _xUnit Test Patterns_): each test builds its own fixture, here a signed-in
  user, instead of sharing one. Playwright injects it into the steps and closes it when the scenario ends.

## How it works

Each app sits behind `oauth2-proxy` (cookie sessions), which sends the browser to Keycloak to sign in:

- **With PKI on,** Keycloak reads the client certificate, takes the username from its Common Name, and sends the browser
  straight back. The realm turns off the confirmation page Keycloak shows by default.
- **With PKI off,** the user types a username and password on Keycloak's login page.

`TEST_KEYCLOAK_SIGN_IN_METHOD`, `pki` (the default) or `password`, says which one the environment uses, for the whole
run.

The test package, `our-test-package`, does the signing in. This repo's `fixtures.ts` gives its `testWithUsers()` each
user's certificate file, username and password, the app's page objects, and the user menu, which shows that someone is
signed in (`visibleWhenSignedIn`). Each user fixture:

1. Opens a browser context. With `pki`, it has the user's `.p12` file, through Playwright's `clientCertificates` option,
   for Keycloak's address only (`TEST_KEYCLOAK_URL`). With `password`, it's a plain context.
2. Opens a page, creates the page objects on it, and goes to `/`. `oauth2-proxy` sends the browser to Keycloak, which
   reads the certificate or gets its login page filled in by the fixture, then sends the browser back signed in.
3. Waits up to 60 seconds for the user menu. With `pki`, the test stops at once if Keycloak shows its login page,
   because it got no certificate. Any other failure is the wait's, with the user's name, such as `adminUser is signed
   in.` The failure's screenshot, and its trace if `TEST_TRACE` keeps one, show where the browser stopped: at Keycloak,
   `oauth2-proxy` or the app. The wait checks that someone is signed in, not who, so a certificate or username under the
   wrong user shows up as a scenario failing.
4. Hands the user, every page object plus `page`, to the steps with `use`, then closes the context after the scenario.

bddgen lists every fixture a scenario's steps use, so each scenario signs in only the users it needs, all before its
first step. The trace shows every user's page.

## Users and accounts

`users` in `fixtures.ts` lists each user's certificate file, username and password. The usernames and names steps check
for are in `support/accounts.ts`, such as `accounts.adminUser.name`.

| Fixture | Username | Certificate file | Use it for |
| --- | --- | --- | --- |
| `standardUser` | `standard1` | `Test User T001.p12` | Most tests: shared by many at the same time |
| `adminUser` | `admin1` | `Test Admin T001.p12` | Admin tests: also shared |
| `standardSideUser` | `standard2` | `Test User T002.p12` | A test that changes the user's own data. Tag it `@side-account` |

## Parallel runs

- **Browsers share nothing.** Each user has their own browser context, so cookies and storage never mix between users or
  tests.
- **Tests running at the same time never share a session.** Each browser has its own Keycloak session, and two signed in
  as the same account don't affect each other. With sign-ins reused, only tests in the same worker share one, and a
  worker runs one test at a time.
- **No test changes a shared account.** Tests on `standard1` and `admin1` run at the same time, so they create records
  with unique values, check only those, and never change what's stored for the user, such as settings. (Meszaros calls
  this an Immutable Shared Fixture.)
- **A test that changes the user's own data** uses `standardSideUser`, is tagged `@side-account`, and runs in the
  `side-accounts` project, one test at a time. Super Portal keeps settings by username, so two tests changing
  `standard1`'s at once would collide. Nothing checks the tag: every test that uses `standardSideUser` must have it.
- **One at a time only holds within one run.** When sharding, run the `side-accounts` project as its own job. Give every
  job that runs it against the same environment the same GitLab `resource_group`, a plain name such as
  `side-accounts-staging`, so they take turns across pipelines and browser matrices. GitLab keeps resource groups per
  project, so another project's pipeline testing the same environment needs its own arrangement, such as triggering this
  project's pipeline. Or give each worker its own account from a pool.

The whole suite passes with 8 workers running fully in parallel.

## Reusing a sign-in

Signing in takes a second or two here, so every test does it. Where it's slow, `TEST_SESSION_REUSE_MINUTES` lets tests
in the same worker share a sign-in for that many minutes. "Reusing a sign-in" in the test package's
`CERTIFICATE_SIGN_IN_GUIDE.md` says how it works and what can go wrong; "Before you turn on reuse" there says what to
check in each environment first.

- **On this local stack, 10 is safe.** oauth2-proxy renews its sessions every 4 minutes, before the 5-minute access
  tokens run out, so the shortest limit is Keycloak's 30 minutes without use.
- **What it gives up:** tests in the same worker share a session, so they're less independent.

Playwright's usual way, a setup project that saves `storageState` to a file for every test, isn't used, because:

- **The file goes stale.** On this stack, a saved session stopped working after 30 minutes, even while tests kept using
  it. Browsers renew their own copy, but the file keeps the original.
- **Many tests use one session at once,** in every worker, so a problem with it fails them all.
- **There's more to keep in step.** A setup project runs again for every filtered run and shard, VS Code and UI mode run
  it only when it's ticked, and the file holds a live sign-in to protect.

## When to change it

Keep the features, steps and user fixtures as they are. Change only the test package (release and install a new version)
and `fixtures.ts` if an environment you test has one of these:

- **No `.p12` or `.pfx` files for the test accounts** (certificates on smart cards only): nothing can sign in unattended
  where PKI is on. Ask for certificate files.
- **A one-time code after the password:** `testWithUsers()` needs a step for it.
- **Keycloak asks for a certificate even where people use passwords:** sign-in may hang before the login page, as it
  does here with PKI on, in Chrome and Edge on Windows. The test package's `CERTIFICATE_SIGN_IN_GUIDE.md` has a fix,
  which needs Playwright 1.66.0 or later.
- **A page between choosing the certificate and the app:** Keycloak's "You will be logged in as …" confirmation, shown
  unless it's turned off, or an oauth2-proxy "Sign in with" page. `testWithUsers()` must click through it, or every
  sign-in fails its wait for the user menu.
- **The app's own address asks for the certificate too** (Chrome's certificate dialog names the address): add that
  origin to `newCertificateContext()`. Playwright answers certificate requests only for origins listed there.
- **A certificate file won't load even with the right passphrase:** older tools export `.pfx` and `.p12` files with
  encryption current Node no longer reads. Export it again with AES encryption.
- **Keycloak limits sessions per user,** or signing in is slow: consider `TEST_SESSION_REUSE_MINUTES`. It makes far
  fewer sessions, but each worker still has its own per user, and after a renewal the old one stays open until it times
  out. On this stack, with 10 minutes, a worker can have about four open per user.
- **Many tests change a user's own data:** use an account pool, one account per worker. A pool keyed on the worker's
  index is only safe within one run; across shards or pipelines it needs the shard number too, or an account lease.

## Certificates, passwords, traces and reports

- **Certificates are in the repo, encrypted.** Each account's `.p12` file is committed in `certs/`
  (`TEST_CERTIFICATE_FOLDER`), and `fixtures.ts` names it. The files are copies of the `.pfx` files the local Docker
  environment makes in `pki/certs`: `admin1.pfx` is `Test Admin T001.p12`. If those are made again, replace the copies,
  under the same names, and commit them.
- **Passphrases and passwords aren't.** `TEST_CERTIFICATE_PASSPHRASE` and the users' passwords, such as
  `TEST_ADMIN_USER_PASSWORD`, come from `.env` locally and masked variables in a pipeline. Only the local Docker
  environment's are written down, in `.env.example`. The passphrase only goes to the browser context, never into a page.
- **Keep traces and HTML reports out of public places,** and give pipeline artifacts a short expiry. A trace records
  what sign-in types with `password`; each user's access token, in `/api/me`'s response and each API call's
  `Authorization` header; and their sign-in cookies, the app's `oauth2-proxy` one and Keycloak's, which by itself signs
  in as that user to every app in the realm. Closing the browser doesn't sign out, so the cookies keep working until the
  sessions time out (30 minutes after their last use, by Keycloak's defaults).

## Adding a user

1. Create the user in Keycloak, with a password and a certificate whose Common Name is the username. Put its `.p12` file
   in `certs/`, and its password in its own variable in `.env`, such as `TEST_APPROVER_USER_PASSWORD`.
2. Add the user to `users` in `fixtures.ts`: `approverUser: { certificate: 'Test Approver T001.p12', username:
   'approver1', password: process.env.TEST_APPROVER_USER_PASSWORD }`.
3. If a step checks the user's name or username, add them to `support/accounts.ts`.
4. If tests change the user's own data, give the user a tag and project of its own in the test package's config, like
   `@side-account` and `side-accounts`, and tag every scenario that uses the user. Nothing checks the tag.
