# Keeping USER_FIXTURES_EXAMPLE.md current

[USER_FIXTURES_EXAMPLE.md](USER_FIXTURES_EXAMPLE.md) is the code a new consumer repo copies to set up its users. It's
Markdown, so nothing compiles or runs it, and it goes out of date without anyone noticing. This file says when to
update it and how to check it before a release.

## When it needs updating

Update it in the same change, before the release, whenever one of these changes:

| What changed | Where |
| --- | --- |
| `testWithUsers()`: its options, what it hands the steps, or what it does for each user | `src/fixtures/users.ts` |
| `Given`, `When`, `Then` and `After`, or the `ConsumerFixtures` and `FixturesOf` types behind them | `src/fixtures/steps.ts` |
| `certificate()`: how it finds the file | `src/auth/certificate.ts` |
| Keycloak's login page | `src/pages/keycloak.page.ts` |
| The environment variables sign-in reads: `TEST_KEYCLOAK_SIGN_IN_METHOD`, `TEST_SESSION_REUSE_MINUTES`, `TEST_KEYCLOAK_URL`, `TEST_CERTIFICATE_FOLDER`, `TEST_CERTIFICATE_PASSPHRASE` | `src/fixtures/users.ts`, `src/auth/certificate.ts`, `src/config/define-playwright-config.ts` |
| What the package exports, such as `testWithUsers`, `Given` or `expect` | `src/index.ts` |
| The way the consumer repos write their user fixtures | `playwright-super-catalog/fixtures.ts`, `playwright-super-portal/fixtures.ts` |

A change inside a function that consumers don't see doesn't need it. A new or reworded error message does, because the
example lists them.

## Steps

1. Make the change in `src/`, then run `npm run typecheck` and `npm run lint`.
2. Update both consumers' `fixtures.ts` to match, and run their scenarios. They're the working reference.
3. Make the same change in `USER_FIXTURES_EXAMPLE.md`: the code blocks, the table of what the package gives you, the
   `.env` lines and the "What to change" table. The [README](README.md) has a `fixtures.ts` example too.
4. Check that the example's code compiles, as below.
5. Release the package as usual (see the README's "Releasing a version"), in the same commit as the example.

## Checking that the example compiles

The example's `fixtures.ts` imports a `NavbarPage`. Super Catalog has one, so the check
runs inside `playwright-super-catalog`, against the package it has installed. Install the new release there first.

1. In `playwright-super-catalog`, make a scratch folder: `example-check/`, with `pages/` inside it.
2. Copy the example's first `fixtures.ts` code block into `example-check/fixtures.ts`.
3. Point the page object at Super Catalog's own, with one line in `example-check/pages/navbar.page.ts`:
   `export { NavbarPage } from '../../pages/navbar.page';`
4. Copy the example's step, under "How a scenario uses a user", into `example-check/users.steps.ts`.
5. Give the folder its own `example-check/tsconfig.json`, so Super Catalog's `declare module` block isn't mixed in with
   the example's: `{ "extends": "../tsconfig.json", "include": ["."] }`
6. Run `npx tsc --noEmit -p example-check` and `npx eslint example-check`. Both must finish with no errors.
7. Delete `example-check/`. It must never be committed.

## If the example and a consumer disagree

`playwright-super-catalog/fixtures.ts` is right: it compiles and runs on every test run. Fix the example to match.
