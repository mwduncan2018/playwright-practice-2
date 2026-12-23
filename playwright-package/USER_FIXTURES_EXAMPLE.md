# User fixtures: the code a consumer repo writes

The package builds each consumer's user fixtures, but it doesn't know any app's users, roles or page objects. So
each consumer repo gives it three things: its users, its page objects, and what's visible once a user is signed in.
This file is the code to copy into a new consumer repo, and what to change in it. The repo's `playwright.config.ts` and
folder layout are in the package's [README](README.md).

The package gives you:

| From the package | What it does |
| --- | --- |
| `testWithUsers({ users, pageObjects, visibleWhenSignedIn })` | Returns `test` with one fixture per user in `users`. Each fixture opens a browser context, creates the page objects, goes to the app, signs the user in with their certificate or password, waits for the `visibleWhenSignedIn` locator, and hands the user to the steps |
| `Given`, `When`, `Then`, `After` | What step files import. A step can ask for any fixture in your `test` |
| `FixturesOf`, `ConsumerFixtures` | Types, for the `declare module` block that tells TypeScript which fixtures your steps can ask for |

Signing in needs nothing more. The fixture goes to the app, and oauth2-proxy sends the browser to Keycloak. With PKI,
Keycloak reads the certificate; without it, the fixture fills in Keycloak's login page. Either way, Keycloak sends the
browser back signed in. `TEST_KEYCLOAK_SIGN_IN_METHOD` picks which, for the whole run. For a working example, see
`playwright-super-catalog/fixtures.ts` and `playwright-super-portal/fixtures.ts`.

## Names in this example

The example uses this repo's names. Swap in yours:

| What | Here |
| --- | --- |
| The package's npm name | `our-test-package` |
| The app's address and the browser to run in | `TEST_APP_URL`, `TEST_BROWSER` |
| How users sign in | `TEST_KEYCLOAK_SIGN_IN_METHOD`: `pki` or `password` |
| How long tests share a sign-in | `TEST_REUSE_SIGN_IN_MINUTES` |
| Keycloak's address, the certificate folder and the passphrase | `TEST_KEYCLOAK_URL`, `TEST_CERTIFICATE_FOLDER`, `TEST_CERTIFICATE_PASSPHRASE` |
| Each user's password | `TEST_STANDARD_USER_PASSWORD`, `TEST_ADMIN_USER_PASSWORD` |
| The page object with the signed-in user menu | `NavbarPage`, with `userMenuButton` |

If your package doesn't have this sign-in yet, or doesn't export `Given`, `When` and `Then`, start with
[CERTIFICATE_SIGN_IN_GUIDE.md](CERTIFICATE_SIGN_IN_GUIDE.md), which builds the package's side.

## 1. `package.json`, `tsconfig.json`, the certificates and `.env`

To run the tests, the repo's `package.json` needs only the package, which brings Playwright and playwright-bdd with it,
along with the `playwright` and `bddgen` commands. Don't add your own `@playwright/test` or `playwright-bdd`. Import
everything from the package too, including `expect` and types such as `Page`.

To type-check the repo, add `typescript`, and `@types/node`, which tells TypeScript about `process.env` and `__dirname`:

```json
"devDependencies": {
  "@types/node": "^26.6.6",
  "our-test-package": "your package's version",
  "typescript": "^6.0.3"
}
```

and a `tsconfig.json` at the repo's root:

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "NodeNext",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["node"]
  }
}
```

It has no `include`, so it covers every TypeScript file in the repo. If yours has one, it must include `fixtures.ts`. No
step file imports that file, so without it TypeScript never sees which fixtures your steps can ask for.

Commit each user's encrypted certificate in `certs/` under the name it was issued with, such as
`certs/Test Admin T001.p12`, and set these variables. Locally they go in
`.env`; in a pipeline they're CI variables, with the passphrase and passwords masked.

```bash
TEST_APP_URL=https://app.example.com/
# chromium, firefox, webkit, msedge or chrome
TEST_BROWSER=chromium

# pki or password
TEST_KEYCLOAK_SIGN_IN_METHOD=pki

# Blank: every test signs in. A number of minutes: tests share a sign-in for that long
TEST_REUSE_SIGN_IN_MINUTES=

# For pki
TEST_KEYCLOAK_URL=https://keycloak.example.com
TEST_CERTIFICATE_FOLDER=certs
TEST_CERTIFICATE_PASSPHRASE=the certificates' passphrase

# For password
TEST_STANDARD_USER_PASSWORD=the standard user's password
TEST_ADMIN_USER_PASSWORD=the admin user's password
```

- **`TEST_APP_URL` and `TEST_BROWSER`** are always needed. Without a browser, Playwright says "No tests found".
- **`TEST_KEYCLOAK_SIGN_IN_METHOD`** matches how the environment's Keycloak signs people in. Leaving it out means `pki`, and a misspelled
  value stops the run.
- **For sign-in, an environment needs only its own group:** the certificate variables for `pki`, or the passwords for
  `password`. If one it needs is missing or blank, the test stops with a message that says what to set.
- **`TEST_REUSE_SIGN_IN_MINUTES`** is for environments where signing in is slow. Leave it blank until you've gone through
  "Before you turn on reuse" in [CERTIFICATE_SIGN_IN_GUIDE.md](CERTIFICATE_SIGN_IN_GUIDE.md) for that environment.
- **`TEST_CERTIFICATE_FOLDER`** is relative to the repo: the package's config turns it into a full path.

Two lines keep this safe in git:

- `.gitignore`: `.env`, so the passphrase and passwords are never committed.
- `.gitattributes`: `*.p12 binary`, so line-ending conversion can never change a certificate file.

## 2. `fixtures.ts`

It goes at the repo's root and exports `test`, because the specs bddgen generates import `test` from it.

```ts
import { type FixturesOf, testWithUsers } from 'our-test-package';

import { NavbarPage } from './pages/navbar.page';

export const test = testWithUsers({
  users: {
    standardUser: { certificate: 'Test User T001.p12', username: 'standard1', password: process.env.TEST_STANDARD_USER_PASSWORD },
    adminUser: { certificate: 'Test Admin T001.p12', username: 'admin1', password: process.env.TEST_ADMIN_USER_PASSWORD },
  },
  pageObjects: {
    navbarPage: NavbarPage,
  },
  visibleWhenSignedIn: (user) => user.navbarPage.userMenuButton,
});

declare module 'our-test-package' {
  interface ConsumerFixtures extends FixturesOf<typeof test> {}
}
```

- **`users`** names each user fixture, and gives its certificate file, username and password. The package finds the file
  in `TEST_CERTIFICATE_FOLDER`. Always read the password from an environment variable: never write it in this file.
- **`pageObjects`** lists every page object your steps use. The package creates each one for each user, so a step
  writes `adminUser.navbarPage.userMenuButton`.
- **`visibleWhenSignedIn`** is a locator the app shows only once someone is signed in. The package goes to the app's
  home page (`/`, from the config's `baseURL`), signs the user in on the way, and waits up to 60 seconds for this
  locator.
- **`declare module`** tells TypeScript which fixtures `Given`, `When` and `Then` can ask for: everything in your
  `test`. It changes nothing when the tests run. The name in quotes must be exactly the package's name.

Each user fixture has a 90-second timeout of its own, set by the package, so a slow sign-in doesn't use up the test's
time.

If ESLint reports the empty `ConsumerFixtures` interface, turn off `@typescript-eslint/no-empty-object-type` for
`fixtures.ts`. The rule is in typescript-eslint's recommended set, which this repo doesn't use.

### Fixtures of your own

Every scenario already gets `scenarioContext` from the package: a `ScenarioContext`, which is a `Map` that starts
empty, for values one step makes and a later step needs. To add other fixtures, such as test data, extend the `test`
that `testWithUsers()` returns:

```ts
type AppFixtures = {
  testProduct: TestProduct;
};

export const test = testWithUsers({ /* as above */ }).extend<AppFixtures>({
  testProduct: async ({}, use) => {
    await use(newTestProduct());
  },
});
```

The `declare module` block stays as it is, and steps see the new fixtures too.

The same `extend` can also override a user, under the user's own name, to add a rule on top of the package's sign-in.
Super Catalog and Super Portal don't.

### Page objects that need more than the page

Give every page object a class of its own that takes only `page`, dialogs included, so `pageObjects` stays a list of
classes. For one that has to take something else, such as a shared dialog class with a title, the package also accepts
a function:

```ts
pageObjects: {
  navbarPage: NavbarPage,
  deleteProductDialog: (page) => new ConfirmDialog(page, 'Delete product'),
},
```

It has to be an arrow function: the package creates a class with `new`, and calls an arrow function.

### Names the app shows

The package doesn't know what the app calls each user. If your steps check that, keep the names in a file of your own,
such as `support/accounts.ts`, under the same names as the fixtures:

```ts
export const accounts = {
  standardUser: { username: 'standard1', name: 'Standard One' },
  adminUser: { username: 'admin1', name: 'Admin One' },
};
```

A step then reads `accounts.adminUser.name`. Leave this file out if no step needs it.

## 3. What to change

| In the example | Change it to |
| --- | --- |
| `our-test-package`, in the import and in `declare module` | Your package's name, the same in both |
| The users in `users` | One line per user your scenarios use: the fixture's name, its certificate file, its username, and the variable its password is in |
| The page objects in `pageObjects` | Every page and component your app has |
| `user.navbarPage.userMenuButton` | A locator your app shows once someone is signed in, such as the user menu |

## How a scenario uses a user

Step files import `Given`, `When`, `Then` and `expect` from the package, and nothing from `fixtures.ts`. A step asks
for a user by its fixture's name. Playwright then runs that fixture, which signs the user in, before the scenario's
first step:

```ts
import { When } from 'our-test-package';

When('the admin user opens the Products page', async ({ adminUser }) => {
  await adminUser.navbarPage.productsLink.click();
});
```

Each user has their own browser, so a step can ask for two users and act as each of them in turn. When the scenario
ends, each fixture closes its browser.

## When sign-in fails

The failure says which user it was, such as `adminUser is signed in.`, after waiting 60 seconds for the
`visibleWhenSignedIn` locator. Open the failure's trace in the HTML report to see where the browser stopped:

| The page it stopped on | What it means |
| --- | --- |
| Keycloak's login page, with "Invalid username or password." | The user's `username` or password is wrong |
| oauth2-proxy's error page | The proxy failed |
| The app's own page | The app refused the user, or `visibleWhenSignedIn` names the wrong locator |

Other mistakes fail with an error of their own:

| The error | What it means |
| --- | --- |
| `ENOENT: no such file or directory` | The certificate's file name is wrong |
| `Failed to load client certificate` | The passphrase is wrong |
| `page.goto: net::ERR_HTTP2_PROTOCOL_ERROR` | Keycloak refused the certificate, such as one another CA signed |
| `TEST_KEYCLOAK_SIGN_IN_METHOD must be pki or password` | `TEST_KEYCLOAK_SIGN_IN_METHOD` is misspelled |
| `TEST_REUSE_SIGN_IN_MINUTES must be a number above 0, such as 10` | It's set to something else. Leave it blank for a sign-in in every test |
| `User has no password. Set the password in .env` | A user the scenario asks for has a password variable that's missing or blank, or `fixtures.ts` reads a different one |
| `Certificate settings are missing. …` | At least one of the three certificate variables the message names is missing or blank |
| `User was not signed in by certificate. …` | Keycloak showed its login page, so it got no certificate. Either `TEST_KEYCLOAK_SIGN_IN_METHOD` is `pki` but this Keycloak has PKI off, or `TEST_KEYCLOAK_URL` is wrong |
| `Fixture "adminUser" timeout of 90000ms exceeded`, with `page.goto: net::ERR_ABORTED` | Keycloak asked for a certificate, and the browser stopped there, as Chrome and Edge do on Windows with certificates installed. Either `TEST_KEYCLOAK_SIGN_IN_METHOD` is `password` but this Keycloak has PKI on, or `TEST_KEYCLOAK_URL` is wrong |

The wait doesn't check who is signed in, only that someone is. A certificate or username listed under the wrong user
shows up as a scenario failing, such as an admin user with no admin links.

## When TypeScript doesn't know a fixture

`Property 'adminUser' does not exist` in every step file means the `declare module` block isn't working. If there's also
`Invalid module name in augmentation` in `fixtures.ts`, the name in quotes isn't the package's name. If there isn't, check
that `tsconfig.json` includes `fixtures.ts`.

## Keeping this file right

This file isn't compiled or tested, so it's updated with every change to the package's user fixtures or steps. See
[UPDATING_USER_FIXTURES_EXAMPLE.md](UPDATING_USER_FIXTURES_EXAMPLE.md) for when and how. If it ever disagrees with
`playwright-super-catalog/fixtures.ts`, that file is right.
