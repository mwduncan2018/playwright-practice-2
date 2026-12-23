# Keycloak sign-in: building it in another package

How to add Keycloak sign-in, with a client certificate (PKI) or a username and password, to a different test package,
such as one that has its own config and environment variables but no sign-in yet. The package's part is five
small files: one makes the package's own `test`, one attaches a certificate to a browser, one is the page object for
Keycloak's login page, one builds each consumer's user fixtures, and one makes the `Given`, `When` and `Then` that every
consumer's step files import. Each consumer repo's part is in [USER_FIXTURES_EXAMPLE.md](USER_FIXTURES_EXAMPLE.md).

The code below is copied from this package's `src/`. The same files are on GitHub, in `playwright-package/src/` of
the `playwright-practice-2` repo.

## How it works

1. The consumer calls the package's `testWithUsers()` with its users, its page objects and what's visible once a user
   is signed in. The package returns `test` with one fixture per user.
2. Each user fixture opens a browser context. For PKI, the user's certificate is attached, offered only to Keycloak's
   address.
3. It goes to the app, and oauth2-proxy sends the browser to Keycloak. With PKI, Keycloak reads the certificate and there
   is no page to fill in. Without PKI, the fixture types the user's username and password on Keycloak's login page.
   Keycloak then sends the browser back signed in.
4. It waits for what the consumer named, such as the app's user menu, and hands the user to the steps.

One environment variable, `TEST_KEYCLOAK_SIGN_IN_METHOD`, picks `pki` or `password` for the whole run, because it depends on the
environment, not on the test. The features, steps and page objects are the same either way.

Every test signs its users in, unless `TEST_REUSE_SIGN_IN_MINUTES` is set. Then tests that run in the same Playwright
worker share a sign-in: see "Reusing a sign-in" below.

## 1. Find out first

| Question | What it changes |
| --- | --- |
| Which environments sign in with certificates, and which with passwords? | `TEST_KEYCLOAK_SIGN_IN_METHOD` in each environment |
| In a password environment, does Keycloak still ask the browser for a certificate before the login page? | If so, password sign-in may hang, as Chrome and Edge do here, on Windows with certificates installed: see "A password environment that still asks for a certificate" below |
| Do passwords need a second step, such as a one-time code? | This code doesn't cover one: `testWithUsers()` would need a step for it |
| Are the usernames the same in every environment? | If not, they belong in environment variables, like the passwords, not in each consumer's `fixtures.ts` |
| Are the certificates `.pfx` (or `.p12`) files, or PEM files (a certificate and a separate key)? | `Certificate` and `newCertificateContext()`: see "PEM files" below |
| One passphrase for every certificate in a repo, or one per certificate? | `certificate()` reads one passphrase variable |
| Does only Keycloak's address ask for the certificate, or the apps' addresses too? | `newCertificateContext()`: one `clientCertificates` entry per address |
| What does an app show once someone is signed in, such as a user menu? | Each consumer's `visibleWhenSignedIn` |
| Does Keycloak show a "You will be logged in as …" page? | `testWithUsers()` needs a step that selects Continue |
| Is Keycloak's HTTPS certificate trusted by the test machines? | If not, the config needs `use.ignoreHTTPSErrors: true` |
| Which Playwright version do the repos use? | `clientCertificates` needs Playwright 1.46 or later |
| Does Keycloak limit how many sessions one user can have at once? | Every test signs its users in afresh, so tests running at the same time sign the same account in many times. With a limit, run fewer tests at once, give them different accounts, or reuse sign-ins. |
| Is signing in slow enough that tests should share a sign-in? | `TEST_REUSE_SIGN_IN_MINUTES`, after the checks in "Before you turn on reuse" below |

## 2. This repo's names, and yours

| What | Here | Yours |
| --- | --- | --- |
| The package's npm name | `our-test-package` | |
| How users sign in | `TEST_KEYCLOAK_SIGN_IN_METHOD`: `pki` or `password` | |
| How long tests share a sign-in | `TEST_REUSE_SIGN_IN_MINUTES`, or not set | |
| Each user's password | `TEST_ADMIN_USER_PASSWORD` and so on, read in each consumer's `fixtures.ts` | |
| Keycloak's address | `TEST_KEYCLOAK_URL` | |
| The certificate folder, relative to a consumer repo | `TEST_CERTIFICATE_FOLDER` | |
| The certificates' passphrase | `TEST_CERTIFICATE_PASSPHRASE` | |
| The app's address, Playwright's `baseURL` | `TEST_APP_URL` | |
| The function that makes a repo's config | `definePlaywrightConfig(repoDir)` | |
| Where each consumer keeps its certificates | `certs/` | |

## 3. The package code

### `src/fixtures/fixtures.ts`

```ts
import { expect } from '@playwright/test';
import { test as base } from 'playwright-bdd';

import { ScenarioContext } from './scenario-context';

const test = base.extend<{ scenarioContext: ScenarioContext }>({
  scenarioContext: async ({}, use) => {
    await use(new ScenarioContext());
  },
});

export { expect, test };
```

It imports one line from `src/fixtures/scenario-context.ts`:

```ts
export class ScenarioContext extends Map<string, unknown> {}
```

- `users.ts` and `steps.ts`, below, import `test` and `expect` from this file. If your package already has a file like
  it, keep yours, and point their imports at it.
- `test` must start from the one playwright-bdd exports. With the one from `@playwright/test`, everything still compiles,
  but bddgen stops with `createBdd() should use 'test' extended from "playwright-bdd"`.
- `scenarioContext` is a place for a scenario to keep values for its later steps. Signing in doesn't use it, so you can
  leave it out.

### `src/auth/certificate.ts`

```ts
import path from 'node:path';

import type { Browser, BrowserContext } from '@playwright/test';

export interface Certificate {
  pfxPath: string;
  passphrase: string;
}

export function certificate(fileName: string): Certificate {
  const { TEST_KEYCLOAK_URL, TEST_CERTIFICATE_FOLDER, TEST_CERTIFICATE_PASSPHRASE } = process.env;
  if (!TEST_KEYCLOAK_URL || !TEST_CERTIFICATE_FOLDER || !TEST_CERTIFICATE_PASSPHRASE) {
    throw new Error('Certificate settings are missing. Set TEST_KEYCLOAK_URL, TEST_CERTIFICATE_FOLDER and TEST_CERTIFICATE_PASSPHRASE in .env');
  }
  return {
    pfxPath: path.join(TEST_CERTIFICATE_FOLDER, fileName),
    passphrase: TEST_CERTIFICATE_PASSPHRASE,
  };
}

export function newCertificateContext(browser: Browser, userCertificate: Certificate): Promise<BrowserContext> {
  const keycloakOrigin = new URL(process.env.TEST_KEYCLOAK_URL!).origin;
  return browser.newContext({
    clientCertificates: [{ origin: keycloakOrigin, pfxPath: userCertificate.pfxPath, passphrase: userCertificate.passphrase }],
  });
}
```

- `certificate()` turns a certificate's file name, such as `Test Admin T001.p12`, into its full path and passphrase.
  Each consumer passes the name its file was issued with, so the package assumes nothing about how files are named.
  `.p12` and `.pfx` are the same format, and Playwright's `pfxPath` takes either.
- `newCertificateContext()` opens a new browser context, a private browser with its own cookies, with the certificate
  attached. Playwright offers it only to Keycloak's origin (scheme, host and port). Playwright opens the file here,
  so a wrong path or passphrase fails here.
- `certificate()` stops the test if any of the three variables is missing or blank. It runs only when users sign in with
  certificates, so a password environment doesn't need them. If your certificates have no passphrase, take it out of the
  check.
- Change the variable names to yours, in the message too.

### `src/pages/keycloak.page.ts`

```ts
import type { Locator, Page } from '@playwright/test';

import { BasePage } from './base.page';

export class KeycloakPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.locator('[name="username"]');
    this.passwordInput = page.locator('[name="password"]');
    this.signInButton = page.locator('[name="login"]');
  }
}
```

- Keycloak's own login page names its fields `username` and `password`, and its button `login`. If yours has a
  customized page, check them there. If your package already has a page object for this page, use that one.
- `BasePage` is this package's base page object. If yours has none, take out its import, `extends BasePage` and
  `super(page);`.

### `src/fixtures/users.ts`

```ts
import type { Browser, Cookie, Fixtures, Locator, Page } from '@playwright/test';

import { certificate, newCertificateContext } from '../auth/certificate';
import { KeycloakPage } from '../pages/keycloak.page';
import { expect, test } from './fixtures';

type PageObjectClass<PageObject> = new (page: Page) => PageObject;
type PageObjectFunction<PageObject> = (page: Page) => PageObject;
type PageObjectList<PageObjects> = { [Name in keyof PageObjects]: PageObjectClass<PageObjects[Name]> | PageObjectFunction<PageObjects[Name]> };

export interface UserAccount {
  certificate: string;
  username: string;
  password: string | undefined;
}

export type User<PageObjects> = PageObjects & { page: Page };

export interface UsersOptions<UserName extends string, PageObjects> {
  users: Record<UserName, UserAccount>;
  pageObjects: PageObjectList<PageObjects>;
  visibleWhenSignedIn: (user: User<PageObjects>) => Locator;
}

interface SavedSession {
  cookies: Cookie[];
  signedInAt: number;
}

// A class is created with new; an arrow function, which has no prototype, is called.
function createPageObjects<PageObjects>(pageObjects: PageObjectList<PageObjects>, page: Page): PageObjects {
  const created: Partial<PageObjects> = {};
  for (const name in pageObjects) {
    const pageObject = pageObjects[name];
    created[name] = pageObject.prototype
      ? new (pageObject as PageObjectClass<PageObjects[typeof name]>)(page)
      : (pageObject as PageObjectFunction<PageObjects[typeof name]>)(page);
  }
  return created as PageObjects;
}

export function testWithUsers<UserName extends string, PageObjects>(options: UsersOptions<UserName, PageObjects>) {
  // Without this, a misspelled value would quietly mean pki.
  if (!['pki', 'password'].includes(process.env.TEST_KEYCLOAK_SIGN_IN_METHOD || 'pki')) throw new Error('TEST_KEYCLOAK_SIGN_IN_METHOD must be pki or password');
  const signInWithPassword = process.env.TEST_KEYCLOAK_SIGN_IN_METHOD === 'password';
  const reuseMinutes = Number(process.env.TEST_REUSE_SIGN_IN_MINUTES || 0);
  if (process.env.TEST_REUSE_SIGN_IN_MINUTES && !(reuseMinutes > 0)) throw new Error('TEST_REUSE_SIGN_IN_MINUTES must be a number above 0, such as 10');
  // Each worker is a process of its own that runs one test at a time, so two tests never use a saved session at once.
  const savedSessions = new Map<string, SavedSession>();
  const userFixtures: Record<string, unknown> = {};
  for (const [userName, account] of Object.entries<UserAccount>(options.users)) {
    userFixtures[userName] = [async ({ browser }: { browser: Browser }, use: (user: User<PageObjects>) => Promise<void>) => {
      const password = account.password ?? '';
      if (signInWithPassword && !password.trim()) throw new Error('User has no password. Set the password in .env');
      const browserContext = signInWithPassword
        ? await browser.newContext()
        : await newCertificateContext(browser, certificate(account.certificate));
      const savedSession = savedSessions.get(userName);
      const reusing = savedSession !== undefined && Date.now() - savedSession.signedInAt < reuseMinutes * 60_000;
      // Only cookies carry over, so what a test leaves in the browser's storage, such as a theme, doesn't reach the next.
      if (reusing) await browserContext.addCookies(savedSession.cookies);
      let signedInAt = reusing ? savedSession.signedInAt : Date.now();
      const page = await browserContext.newPage();
      const user = { ...createPageObjects(options.pageObjects, page), page };
      const signedIn = options.visibleWhenSignedIn(user);
      const keycloakPage = new KeycloakPage(page);
      await page.goto('/');
      // A new password sign-in always gets Keycloak's login page. A saved session gets it only if it has ended, and a
      // certificate only if Keycloak didn't receive it.
      let onLoginPage = signInWithPassword;
      if (reusing || !signInWithPassword) {
        await expect(signedIn.or(keycloakPage.passwordInput).first(), `${userName} is signed in.`).toBeVisible({ timeout: 60_000 });
        onLoginPage = await keycloakPage.passwordInput.isVisible();
      }
      if (onLoginPage) {
        if (!signInWithPassword) throw new Error('User was not signed in by certificate. Check TEST_KEYCLOAK_SIGN_IN_METHOD and TEST_KEYCLOAK_URL in .env');
        signedInAt = Date.now();
        await keycloakPage.usernameInput.fill(account.username);
        await keycloakPage.passwordInput.fill(password);
        await keycloakPage.signInButton.click();
      }
      await expect(signedIn, `${userName} is signed in.`).toBeVisible({ timeout: 60_000 });
      await use(user);
      // Saved after the test, because the app may have replaced its cookies during it.
      if (reuseMinutes > 0) savedSessions.set(userName, { cookies: await browserContext.cookies(), signedInAt });
      await browserContext.close();
    }, { timeout: 90_000 }];
  }
  return test.extend<Record<UserName, User<PageObjects>>>(userFixtures as Fixtures<Record<UserName, User<PageObjects>>>);
}
```

- `testWithUsers()` makes one fixture per entry in `users`, named by its key, such as `adminUser`. Each consumer names
  its own users and gives each one's certificate file, username and password, so the package assumes no roles or users.
- `TEST_KEYCLOAK_SIGN_IN_METHOD` decides between the two ways to sign in. Leaving it out means certificates. A misspelled value stops the
  run before any test starts, because bddgen loads each consumer's `fixtures.ts`, which calls `testWithUsers()`. Your
  config has to load the consumer's `.env` first, as this repo's does.
- With passwords, a user whose password is missing, blank or only spaces stops the test. Only the users a scenario asks
  for are checked.
- With certificates, the fixture also watches for Keycloak's login page. It only appears when Keycloak got no
  certificate, so the test stops there at once instead of waiting 60 seconds.
- `savedSessions` holds each user's cookies and the time they signed in, when sign-ins are reused: see "Reusing a
  sign-in" below.
- `createPageObjects()` creates every page object in the consumer's list, for one user's page. An entry is a class, or
  an arrow function for a page object that needs more than the page. Both test repos here list only classes.
- The generics (`UserName`, `PageObjects`) carry each consumer's own names and page objects into the types, so a
  step's `adminUser.productsPage` is type-checked and autocompleted.
- The fixtures are built in a loop, which TypeScript can't check against Playwright's fixture types, so the last line
  tells it what they are (`as Fixtures<…>`).
- Each fixture's first parameter must stay `{ browser }`, written out like that: Playwright reads it to know which
  fixtures this one needs.
- `{ timeout: 90_000 }` gives each user fixture its own 90 seconds, apart from the test's 30, and the wait for
  `visibleWhenSignedIn` gets up to 60 of them, for apps that take long to sign in. Change both to suit yours.

### `src/fixtures/steps.ts`

```ts
import type { TestType } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

import { test } from './fixtures';

// Empty here. Each consumer fills it with its own fixtures in fixtures.ts:
// declare module 'our-test-package' { interface ConsumerFixtures extends FixturesOf<typeof test> {} }
export interface ConsumerFixtures {}

export type FixturesOf<Test> = Test extends TestType<infer TestFixtures, infer WorkerFixtures> ? TestFixtures & WorkerFixtures : never;

type PackageTest = typeof test;
type PackageTestFixtures = PackageTest extends TestType<infer TestFixtures, object> ? TestFixtures : never;
type PackageWorkerFixtures = PackageTest extends TestType<object, infer WorkerFixtures> ? WorkerFixtures : never;

// The cast only changes the types, so steps know the consumer's fixtures. At run time this is
// the package's own test; the generated spec files import the consumer's test instead (importTestFrom).
const consumerTest = test as unknown as TestType<PackageTestFixtures & ConsumerFixtures, PackageWorkerFixtures>;

export const { Given, When, Then, After } = createBdd(consumerTest);
```

- This lets step files import `Given`, `When` and `Then` from the package, and still ask for users only their own repo
  has, such as `adminUser`.
- `ConsumerFixtures` starts empty. Each consumer's `declare module` block adds its own fixtures to it, and `FixturesOf`
  takes those fixtures from the consumer's `test`. Change the package name in the comment to yours.
- The cast changes only the types. When the tests run, the consumer's `test` comes from the config: see "The config:
  where the generated specs get `test`" below.
- typescript-eslint's recommended rules report the empty interface (`@typescript-eslint/no-empty-object-type`). If your
  package uses them, turn that rule off for this file.

### `src/index.ts`

Export the functions and their types, alongside whatever your package already exports:

```ts
export { expect, test } from './fixtures/fixtures';
export { ScenarioContext } from './fixtures/scenario-context';
export { After, type ConsumerFixtures, type FixturesOf, Given, Then, When } from './fixtures/steps';
export { type User, type UserAccount, type UsersOptions, testWithUsers } from './fixtures/users';
```

Consumers' step files import `expect` from the package, so it has to be exported. Leave out the `ScenarioContext` line if
you left out `scenarioContext`.

`certificate()`, `newCertificateContext()` and `KeycloakPage` are used only inside the package, so they aren't exported.

### Reusing a sign-in

Reuse is off by default, and every test signs in. Where signing in is slow, a team can set `TEST_REUSE_SIGN_IN_MINUTES`
to a number of minutes, after the checks in "Before you turn on reuse" below. The code is all in `users.ts`, so consumers
change nothing else.

1. The first test in a worker that asks for a user signs them in. When it ends, the package keeps the user's cookies in
   the worker's memory, then closes the browser context as usual.
2. A later test in that worker opens a new browser context with those cookies in it, and is already signed in.
3. If the sign-in is older than the setting when a test starts, the package leaves the saved cookies out, Keycloak's
   included, so the user signs in from nothing and gets a new session.
4. If oauth2-proxy no longer accepts the saved cookies, it sends the browser to Keycloak, and the user signs in again.

**What can still fail a test:** someone ends the session from outside, such as by restarting Keycloak, or one test runs
longer than the session has left. A session ended in Keycloak can look fine when a test starts, until oauth2-proxy next
checks it. The package never signs in again during a test, because that reloads the page and loses what was typed.

**What carries over:** every cookie in the user's browser, not only the sign-in ones. An app that keeps something else in
a cookie, such as a theme, brings it into the next test. Local and session storage start empty. If your apps keep the
sign-in there and don't fill it in again when a page loads, cookies alone aren't enough, and this needs to save that
storage too.

**In Kubernetes,** it works the same. Each pod's workers keep their own sessions in memory, so pods need no shared
storage. When a run starts, every worker in every pod signs its users in at about the same time, so check that Keycloak
can take pods × workers × users sign-ins at once.

A failed test costs one more sign-in per user, because Playwright starts a new worker after it.

### Before you turn on reuse

The package can't tell whether a number of minutes is safe, because every environment sets its own limits. So each team
checks these first, for each environment, with whoever runs its Keycloak and oauth2-proxy:

| Find out | Why |
| --- | --- |
| Does oauth2-proxy renew its sessions (`--cookie-refresh`), and how often? | It doesn't unless it's told to. Without renewal, it keeps passing the app the access token from the sign-in, even after that token has expired |
| How long do Keycloak's access tokens last? | 5 minutes by default. Without renewal, this is a limit. With renewal, oauth2-proxy has to renew more often than this |
| How long do sessions last in Keycloak and oauth2-proxy, both without use and in total? Do the apps' own Keycloak clients have shorter limits? | Each one is a limit |
| Can a Keycloak refresh token be used only once? | If so, two requests made at the moment oauth2-proxy renews may both use the same one, and one is refused. Try reuse in one environment before relying on it |
| Does Keycloak limit how many sessions one user can have at once? | Each worker has a session of its own for each user, and after a renewal the old one stays open until it times out |

**The rule:** the minutes plus your longest test must be less than the shortest limit. If oauth2-proxy doesn't renew its
sessions, that includes how long an access token lasts. If you don't know your limits, leave reuse off.

Count the longest test from its first user's sign-in to its end, with the other users' sign-ins included. For example, if
the shortest limit is 30 minutes and the longest test takes 5, the minutes must be less than 25. They count from the
sign-in, not from the last use, because some limits do too.

### PEM files

If the certificates are a certificate file and a key file instead of one `.p12` or `.pfx` file:

```ts
export interface Certificate {
  certPath: string;
  keyPath: string;
  passphrase?: string;
}
```

```ts
clientCertificates: [{ origin: keycloakOrigin, certPath: userCertificate.certPath, keyPath: userCertificate.keyPath, passphrase: userCertificate.passphrase }],
```

and have `certificate()` return both paths.

### A password environment that still asks for a certificate

The code above expects a Keycloak that doesn't ask for a certificate where people sign in with passwords. If yours asks
anyway and the browser hangs before the login page, use Playwright 1.66.0 or later, and give the plain context a
certificate for an address nobody uses. Playwright then offers Keycloak nothing, and the login page appears:

```ts
// In users.ts, in place of await browser.newContext()
await browser.newContext({
  clientCertificates: [{ origin: 'https://no-certificate.invalid', ...certificate(account.certificate) }],
})
```

Password environments then need the certificate files and all three certificate variables too. This worked here in Chrome with
Playwright 1.66.0; with 1.65.2, which this package uses, the browser still hung.

### More addresses

If the apps' addresses ask for the certificate too, add one entry per address to `clientCertificates`, each with the
same file and passphrase.

### The config: make the certificate folder a full path

Consumers set the certificate folder relative to their repo, such as `certs`. Playwright doesn't always start from
the repo's folder (VS Code's Playwright extension starts from the workspace folder), so the config makes it a full
path once, and the test workers inherit it. In the function that makes a consumer's config, after loading the
consumer's `.env`, where `repoDir` is the consumer's folder:

```ts
if (process.env.TEST_CERTIFICATE_FOLDER) {
  process.env.TEST_CERTIFICATE_FOLDER = path.resolve(repoDir, process.env.TEST_CERTIFICATE_FOLDER);
}
```

If your config works out the repo's folder from `process.cwd()`, have each consumer pass its own folder instead
(`yourConfigFunction(__dirname)`), or runs started from VS Code look in the wrong folder.

### The config: where the generated specs get `test`

bddgen writes a spec file for each feature, and each spec imports a `test`. It has to be the consumer's, which has the
users, not the package's. In the config's `defineBddConfig()`, name the consumer's `fixtures.ts`:

```ts
defineBddConfig({
  // your features, steps and outputDir, as they are
  importTestFrom: path.join(repoDir, 'fixtures.ts'),
  disableWarnings: { importTestFrom: true },
});
```

So every consumer keeps `fixtures.ts` in the same place and exports `test` from it. playwright-bdd warns that
`importTestFrom` isn't needed anymore, but it is here: without it, bddgen stops with `Can't guess test instance`.
`disableWarnings` turns the warning off. Run a consumer's scenarios after each playwright-bdd upgrade, in case the
setting changes.

### The config: what sign-in relies on

```ts
use: {
  baseURL: process.env.TEST_APP_URL,
  trace: 'retain-on-failure',
},
```

- `baseURL`: each user fixture goes to `/`, so this must be the app's address.
- `trace`: a failed sign-in is diagnosed from the failure's trace, which shows every page the user's browser visited,
  so keep traces of failed tests. This repo sets
  `TEST_TRACE=retain-on-failure` in `.env`; its config's default, `on-first-retry`, records nothing without retries.
- `ignoreHTTPSErrors: true`, only if Keycloak's HTTPS certificate isn't trusted by the test machines.

### `package.json`

Everything a consumer needs comes from the package. The package lists `@playwright/test` and `playwright-bdd` as
regular dependencies, so installing the package installs them, along with their `playwright` and `bddgen` commands:

```json
"dependencies": {
  "@playwright/test": "^1.46.0",
  "playwright-bdd": "^9.2.1"
}
```

Use your versions, at least 1.46 for Playwright. A consumer's `package.json` lists only the package, and must never
add its own `@playwright/test` or `playwright-bdd`: a second, different copy of Playwright causes errors such as
"Requiring @playwright/test second time".

The package also re-exports the Playwright types consumers would otherwise import from `@playwright/test`, so consumers
import only from the package:

```ts
export type { APIRequestContext, APIResponse, BrowserContext, Download, Locator, Page } from '@playwright/test';
```

Add any other Playwright type your consumers use. Consumers don't need `createBdd`, because `Given`, `When` and `Then`
come from the package already made.

If the package is TypeScript built into JavaScript, ship the `.d.ts` files too: set `"declaration": true` in the
build's tsconfig, and point `"types"` in `package.json` at the built `index.d.ts`. If `package.json` has `"exports"`, put
`"types"` there too, first in the entry. Without them, consumers lose type
checking and autocomplete for these functions.

## 4. The order to build it in

1. **The package:** `fixtures.ts`, `certificate.ts`, `keycloak.page.ts`, `users.ts`, `steps.ts`, the exports and the
   config lines. Type-check and lint.
2. **One consumer:** its `package.json`, `tsconfig.json`, certificates and `.env`, its page object with the user menu, and `fixtures.ts`, from
   [USER_FIXTURES_EXAMPLE.md](USER_FIXTURES_EXAMPLE.md). In its pipeline, set the sign-in variables as CI
   variables, with the passphrase and passwords masked.
3. **One scenario:** a step that asks for one user and does one thing. Run it alone.
4. **The other way to sign in:** run that scenario again in an environment that uses it, with `TEST_KEYCLOAK_SIGN_IN_METHOD` changed.
5. **Then the rest:** more users, then more scenarios.
6. **Reusing sign-ins, if signing in is slow:** once everything passes without it, go through "Before you turn on
   reuse" above, then set `TEST_REUSE_SIGN_IN_MINUTES`.

## 5. Commands, with Yarn

In the package:

```bash
yarn tsc --noEmit -p .
yarn eslint .
```

Then build and publish it the way your package already does. In a consumer, after installing the new version:

```bash
yarn tsc --noEmit -p .
yarn bddgen
yarn playwright test --grep "@smoke"
```

## 6. Reading the first failures

| The error | What it usually means |
| --- | --- |
| `ENOENT: no such file or directory, open '…\Test Admin T001.p12'` | The file isn't there: check the certificate folder variable, and the file name in the consumer's `users` |
| `browser.newContext: Failed to load client certificate: mac verify failure` | The passphrase is wrong, or the file is PEM rather than `.p12` or `.pfx` |
| `page.goto: net::ERR_ABORTED`, after 90 seconds | Keycloak asked for a certificate and the browser stopped there, as Chrome and Edge do on Windows with certificates installed: check `TEST_KEYCLOAK_URL`, and that `TEST_KEYCLOAK_SIGN_IN_METHOD` isn't `password` where PKI is on |
| `page.goto: net::ERR_HTTP2_PROTOCOL_ERROR` | Keycloak refused the certificate, such as one another CA signed |
| `adminUser is signed in.` failed | Sign-in didn't finish within 60 seconds. Open the failure's trace in the HTML report: "Invalid username or password." means one of those is wrong, oauth2-proxy's error page means the proxy failed, the app's own page means the app refused the user, and a confirmation page means `testWithUsers()` needs to select Continue. If the app is signed in, `visibleWhenSignedIn` names the wrong locator. |
| `TEST_KEYCLOAK_SIGN_IN_METHOD must be pki or password` | `TEST_KEYCLOAK_SIGN_IN_METHOD` is misspelled |
| `TEST_REUSE_SIGN_IN_MINUTES must be a number above 0, such as 10` | Give it a number of minutes, or leave it blank for a sign-in in every test |
| A test gets 401 errors or is sent to Keycloak partway through, with `TEST_REUSE_SIGN_IN_MINUTES` set | The session or its access token ran out during the test: turn reuse off, and check the limits in "Before you turn on reuse" |
| `User has no password. …` | A user the scenario asks for has a password variable that's missing or blank, or the consumer's `fixtures.ts` reads a different one |
| `Certificate settings are missing. …` | Keycloak's address, the certificate folder or the passphrase is missing or blank |
| `User was not signed in by certificate. …` | Keycloak showed its login page, so it got no certificate: `TEST_KEYCLOAK_SIGN_IN_METHOD` is `pki` where PKI is off, or `TEST_KEYCLOAK_URL` is wrong |
| A scenario fails because a user has the wrong access | The user's certificate file or username may belong to someone else: check the consumer's `users` |
| A type error on `clientCertificates` | Playwright is older than 1.46 |
| `Can't guess test instance for: …` from bddgen | The config has no `importTestFrom` |
| `createBdd() should use 'test' extended from "playwright-bdd"` from bddgen | The package's `fixtures.ts` starts from `@playwright/test`'s `test` |
| `Property 'adminUser' does not exist` in every step file | The consumer's `fixtures.ts` has no `declare module` block, its `tsconfig.json` doesn't include `fixtures.ts`, or the block names the wrong package, which also gives `Invalid module name in augmentation` |
