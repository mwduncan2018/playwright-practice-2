# Keeping USER_FIXTURES_EXAMPLE.md current

[USER_FIXTURES_EXAMPLE.md](USER_FIXTURES_EXAMPLE.md) is code for new consumer repos to copy. Nothing compiles or runs
it, so it can go out of date unnoticed.

## When it needs updating

Update it in the same change, before the release, when one of these changes:

| What changed | Where |
| --- | --- |
| `testWithUsers()`: its options, what it hands the steps, or what it does for each user | `src/fixtures/users.ts` |
| `Given`, `When`, `Then` and `After`, or the `ConsumerFixtures` and `FixturesOf` types | `src/fixtures/steps.ts` |
| `certificate()`: how it finds the file | `src/auth/certificate.ts` |
| Keycloak's login page | `src/pages/keycloak.page.ts` |
| The sign-in variables: `TEST_KEYCLOAK_SIGN_IN_METHOD`, `TEST_SESSION_REUSE_MINUTES`, `TEST_KEYCLOAK_URL`, `TEST_CERTIFICATE_FOLDER`, `TEST_CERTIFICATE_PASSPHRASE` | `src/fixtures/users.ts`, `src/auth/certificate.ts`, `src/config/define-playwright-config.ts` |
| The exports, such as `testWithUsers`, `Given` or `expect` | `src/index.ts` |
| How consumers write their user fixtures | `playwright-super-catalog/fixtures.ts`, `playwright-super-portal/fixtures.ts` |

New or reworded error messages count, because the example lists them. Changes consumers don't see don't.

## Steps

1. Make the change in `src/`, then run `npm run typecheck` and `npm run lint`.
2. Update both consumers' `fixtures.ts`, the working reference, and run their scenarios.
3. Update `USER_FIXTURES_EXAMPLE.md`: the code blocks, the table of what the package gives you, the `.env` lines and the
   "What to change" table. The [README](README.md) has a `fixtures.ts` example too.
4. Check that the example compiles, as below.
5. Release the package (see "Releasing a version" in the README), in the same commit as the example.

## Checking that the example compiles

The check runs inside `playwright-super-catalog`, which has the `NavbarPage` the example imports, against its installed
package. Install the new release there first.

1. In `playwright-super-catalog`, make a scratch folder: `example-check/`, with `pages/` inside.
2. Copy the example's first `fixtures.ts` block into `example-check/fixtures.ts`.
3. In `example-check/pages/navbar.page.ts`, put `export { NavbarPage } from '../../pages/navbar.page';`
4. Copy the step under "How a scenario uses a user" into `example-check/users.steps.ts`.
5. In `example-check/tsconfig.json`, put `{ "extends": "../tsconfig.json", "include": ["."] }`. This keeps Super
   Catalog's `declare module` block apart from the example's.
6. Run `npx tsc --noEmit -p example-check` and `npx eslint example-check`. Both must finish with no errors.
7. Delete `example-check/`. Never commit it.

## If the example and a consumer disagree

`playwright-super-catalog/fixtures.ts` is right: it runs in every test run. Fix the example.
