# Multiple users with Keycloak, by PKI or password

How `playwright-super-catalog` signs in several users at once when the apps sit behind `oauth2-proxy` and
Keycloak, with client certificates (PKI) or passwords, why it works this way, and when to change it.

## The design

Every user in a scenario is a fixture built fresh for that scenario: a browser context of its own,
signed in by the user's certificate or password. By default every test signs in for itself, and nothing is saved between
tests. `TEST_SESSION_REUSE_MINUTES` lets tests in the same worker share a sign-in: see "Reusing a sign-in" below.

Two well-known patterns describe it:

- **Actor** (from the Screenplay pattern): each user is one object, such as `standardUser` or
  `adminUser`, holding its own page and page objects, in a browser context of its own. Steps ask for the
  users they need by name. Only this idea comes from Screenplay; the tests keep their page objects.
- **Fresh Fixture** (from Gerard Meszaros's _xUnit Test Patterns_): each test builds its own fixture
  instead of sharing one. Here the fixture is a signed-in user. Playwright's fixtures inject it into
  the steps and close it when the scenario ends.

## How it works

The stack: each app sits behind `oauth2-proxy` (cookie sessions), which sends the browser to Keycloak to sign in:

- **With PKI on,** Keycloak reads the client certificate, takes the username from its Common Name and sends the browser
  straight back, with no form and no confirmation page (the realm turns off the confirmation page Keycloak shows by
  default).
- **With PKI off,** Keycloak shows its login page, and the user types a username and password.

`TEST_KEYCLOAK_SIGN_IN_METHOD`, `pki` or `password`, tells the tests which one the environment uses. It's one setting for the whole run,
because it depends on the environment, not on the test.

Sign-in lives in the test package, `our-test-package`, built in `playwright-package` (see the README's
"The test package"). The package builds the user fixtures: the app's `fixtures.ts` calls its `testWithUsers()` with
what only the app knows: each user's certificate file, username and password, the app's page objects, and the user menu, which the app shows
once someone is signed in (`visibleWhenSignedIn`). Each user fixture:

1. Opens a browser context. With `pki`, it has the user's `.p12` file, through Playwright's `clientCertificates` option,
   for Keycloak's address only (`TEST_KEYCLOAK_URL`). With `password`, it's a plain context.
2. Opens a page, creates the app's page objects on it, and goes to `/`. `oauth2-proxy` sends the browser to Keycloak,
   which reads the certificate. With `password`, the fixture fills in Keycloak's login page instead. Keycloak then sends
   the browser back signed in.
3. Waits up to 60 seconds for the user menu. With `pki`, the test stops at once if Keycloak shows its login page,
   because that means Keycloak got no certificate. If sign-in fails in another way, the wait fails with the user's name,
   and the failure's trace in the HTML report shows where the browser stopped: Keycloak's page, `oauth2-proxy`'s, or the
   app's.
4. Hands the user, every page object plus `page`, to the steps with `use`, then closes the context after
   the scenario.

When bddgen writes a scenario's test, it lists every fixture the scenario's steps use. So each
scenario signs in only the users its steps ask for, and all of them before its first step.

## Users and accounts

The users are in `users` in `fixtures.ts`, each with its certificate, username and password. The certificate is a `.p12`
file in `TEST_CERTIFICATE_FOLDER`, which is `certs/` in this repo, and the password comes from an environment variable,
such as `TEST_ADMIN_USER_PASSWORD`. The file names don't follow the usernames. The usernames and names
the steps check for are in `support/accounts.ts`.

| Fixture            | Username    | Certificate file      | Use it for                                                      |
| ------------------ | ----------- | --------------------- | --------------------------------------------------------------- |
| `standardUser`     | `standard1` | `Test User T001.p12`  | Most tests: shared by many tests at the same time               |
| `adminUser`        | `admin1`    | `Test Admin T001.p12` | Admin tests: also shared                                        |
| `standardSideUser` | `standard2` | `Test User T002.p12`  | A test that changes the user's own data. Tag it `@side-account` |

## Parallel runs

- **Browsers don't share anything.** Each user has a browser context of its own, so cookies and
  storage never mix between users or tests.
- **Tests running at the same time never share a session.** Each browser has its own Keycloak session, and two
  browsers signed in as the same account don't affect each other. With sign-ins reused, only tests in the same worker
  share one, and a worker runs one test at a time.
- **Shared accounts are never changed by a test.** Tests on `standard1` and `admin1` run at the same
  time, so they create records with unique values and check only those. They never change what's
  stored for the user, such as settings. (Meszaros calls this an Immutable Shared Fixture.)
- **A test that changes the user's own data uses its own account.** It uses `standardSideUser`, is
  tagged `@side-account`, and runs in the `side-accounts` project, one test at a time. Super Portal
  keeps settings by username, so two tests changing `standard1`'s settings at once would collide.
- **`workers: 1` only holds within one run.** When you shard, run the `side-accounts` project as a
  job of its own. Give every job that runs it against the same environment the same GitLab
  `resource_group`, with a plain name such as `side-accounts-staging`, so those jobs take turns
  across pipelines and across a browser matrix. GitLab keeps resource groups per project, so a
  pipeline in another project that tests the same environment needs its own arrangement, such as
  triggering this project's pipeline. The other way is an account of its own for each worker, from a
  pool.

The whole suite passes with 8 workers running fully in parallel.

## Reusing a sign-in

Signing in takes a second or two here, so every test does it. Where it's slow, a team can set
`TEST_SESSION_REUSE_MINUTES` to a number of minutes, after checking its own environment's limits. Then:

- **Each worker signs a user in once** and keeps the user's cookies in memory. Later tests in that worker open a new
  browser context with those cookies in it. Every cookie carries over, not only the sign-in ones. What's in the browser's
  storage doesn't.
- **An old session is renewed before the first step.** If the sign-in is older than the setting when a test starts, the
  user signs in again and gets a new Keycloak session. The same happens if oauth2-proxy no longer accepts the cookies.
- **The minutes plus the longest test must be less than the shortest limit.** If oauth2-proxy doesn't renew its sessions,
  that includes how long an access token lasts. If you don't know the limits, leave reuse off. "Before you turn on reuse"
  in the test package's `CERTIFICATE_SIGN_IN_GUIDE.md` lists what to find out.
- **On this local stack, 10 is safe.** oauth2-proxy renews its sessions every 4 minutes, before the 5-minute access tokens
  run out, so the shortest limit is Keycloak's 30 minutes without use. Other environments differ.
- **Shards and Kubernetes pods work the same way.** Each pod's workers have their own sessions, so pods need no shared
  storage. At the start, every worker in every pod signs its users in at about the same time.

What it gives up: tests in the same worker are less independent, because they share a session. A test still fails if
someone ends its session from outside, such as by restarting Keycloak, or if it runs longer than the session has left.
A session ended in Keycloak can look fine when a test starts, until oauth2-proxy next checks it. The package never signs in again during a test, because that reloads the page. After a failed test, Playwright starts a
new worker, which signs in again.

Playwright's usual way, a setup project that saves `storageState` to a file for every test, isn't used, because:

- **The file goes stale.** On this stack, a saved session stopped working 30 minutes after it was saved, even while tests
  kept using it. Browsers renew their own copy, but the file keeps the original.
- **Many tests use one session at once,** in every worker, so a problem with it fails them all.
- **There's more to keep in step.** A setup project runs again for every filtered run and every shard, VS Code and UI
  mode run it only when it's ticked, and the file holds a live sign-in that has to be protected.

## When to change it

Keep the features, steps and user fixtures as they are. Change only the test package (release a new version and install it in each repo) and `fixtures.ts`
if one of these turns up in an environment you test:

- **Test accounts have no `.p12` or `.pfx` files** (certificates on smart cards only): nothing can sign in
  unattended where PKI is on. Ask for certificate files for the test accounts.
- **Keycloak asks for a one-time code after the password:** the test package's `testWithUsers()` needs a step for
  it.
- **Keycloak asks for a certificate even where people sign in with passwords:** password sign-in may hang before the
  login page. It does here with PKI on, in Chrome and Edge on Windows. The
  test package's `CERTIFICATE_SIGN_IN_GUIDE.md` has a fix, which needs Playwright 1.66.0 or later.
- **A page comes between choosing the certificate and the app:** Keycloak's "You will be logged in
  as …" confirmation, which Keycloak shows unless it's turned off, or an oauth2-proxy "Sign in with"
  page. Add a step to `testWithUsers()` in the test package that clicks through it. Without it, every sign-in fails
  its wait for the user menu.
- **The app's own address asks for the certificate too** (Chrome's certificate dialog names the
  address that asks): add that origin to `newCertificateContext()` in the test package. Playwright
  answers a certificate request only for the origins listed there.
- **A certificate file won't load even with the right passphrase:** older tools export `.pfx` and
  `.p12` files with encryption that current Node no longer reads. Export the file again with AES
  encryption.
- **Keycloak limits sessions per user,** or signing in is slow there: consider `TEST_SESSION_REUSE_MINUTES`. It makes far
  fewer sessions, but each worker still has its own for each user. After a renewal the old session also stays open until
  it times out, so on this stack, with 10 minutes, a worker can have about four open per user.
- **Many tests change a user's own data:** move from the single side account to an account pool, one
  account per worker. A pool keyed on the worker's index is only safe within one run; across shards
  or pipelines it needs the shard number too, or an account lease.

## Certificates, passwords, traces and reports

- Certificates are in the repo, encrypted, and other environments' passphrases and passwords never are: the `.p12`
  files are committed in `certs/`, and `TEST_CERTIFICATE_PASSPHRASE` and the users' passwords come from `.env` locally,
  and from masked variables in a pipeline. Only the local Docker environment's are in `.env.example`. The passphrase is
  only passed to the browser context, never typed into a page.
- A trace records what sign-in types with `password`, each signed-in user's access token in its network requests, and their sign-in
  cookies: the app's `oauth2-proxy` cookie, and Keycloak's own, which signs in as that user to every
  app in the realm by itself. Closing the browser doesn't sign out, so the cookies keep
  working until the sessions time out (30 minutes after their last use, with Keycloak's defaults).
  Keep traces and HTML reports out of public places, and give pipeline artifacts a short expiry.

## Adding a user

1. Create the user in Keycloak, with a password and a certificate whose Common Name is the username. Put its
   `.p12` file in this repo's `certs/` folder, and its password in a variable of its own in `.env`, such as
   `TEST_APPROVER_USER_PASSWORD`.
2. Add the user to `users` in the app's `fixtures.ts`, with that file's name, the username and the variable:
   `approverUser: { certificate: 'Test Approver T001.p12', username: 'approver1', password: process.env.TEST_APPROVER_USER_PASSWORD }`.
3. If a step checks the user's name or username, add them to `support/accounts.ts`.
4. If tests change the user's own data, give the user a tag and a project of its own in the test package's
   config, like `@side-account` and `side-accounts`. Nothing checks the tag, so put it on every scenario that uses
   the user.
