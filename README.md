# Super Apps

A practice repo for Playwright test automation: two example apps that sign in through Keycloak, with client certificates
(PKI) or passwords, a Playwright test repo for each, and the test package both install. The three Playwright folders
stand in for separate repos.

| Folder | What it holds |
| --- | --- |
| [playwright-super-catalog](playwright-super-catalog/README.md) | Super Catalog's tests: Gherkin scenarios with playwright-bdd |
| [playwright-super-portal](playwright-super-portal/README.md) | Super Portal's tests, written the same way |
| [playwright-package](playwright-package/README.md) | `our-test-package`: config, reporter, Keycloak sign-in, user fixtures, `Given`, `When` and `Then`, and the base page |
| [super-catalog](super-catalog/README.md) | The app at http://localhost:3001: React front end, FastAPI back end |
| [super-portal](super-portal/README.md) | The app at http://localhost:3002, built the same way |

The root files make up the local test environment:

- `docker-compose.yml` makes the test certificates, then starts Keycloak, both apps and an `oauth2-proxy` in front of
  each.
- `keycloak-realm.json` holds Keycloak's users, roles, confidential app clients and sign-in flow.
- `pki/` makes the test CA and the users' certificates: see [pki/README.md](pki/README.md).
- `.gitattributes` keeps Unix line endings, which the Linux containers need when the repo is checked out on Windows.

Rules for the tests: [PLAYWRIGHT_GUIDELINES.md](PLAYWRIGHT_GUIDELINES.md) and
[GHERKIN_BEST_PRACTICES.md](GHERKIN_BEST_PRACTICES.md).

## Start and stop

Docker Desktop must be running.

```bash
docker compose up -d --build --wait   # build, start everything, wait until ready
docker compose ps                     # what's running and healthy
docker compose logs super-portal      # one service's log: certificates, keycloak, super-catalog, super-portal, super-catalog-proxy or super-portal-proxy
docker compose down                   # stop; deletes all data and sign-ins
```

The first build takes a few minutes, later starts about 30 seconds, mostly Keycloak.

- **Changing users, roles or clients:** changes in the admin console last until `docker compose down`. To keep them,
  edit `keycloak-realm.json`, then run `docker compose down` and `docker compose up -d --wait`: Keycloak loads the file
  only when its container is created.
- **Resetting an app's data:** `docker compose restart super-catalog` (or `super-portal`). Each app reloads its sample
  data at every start; Keycloak isn't touched.

### Turn PKI off or on

PKI is on by default: Keycloak asks the browser for a client certificate and signs the user in from it. With PKI off, it
never asks, and users type a username and password on its login page. To turn it off, in PowerShell from the repo root:

```powershell
$env:KEYCLOAK_CLIENT_AUTH = 'none'
docker compose up -d --wait
```

To turn it back on, use `'request'`. Either way, Keycloak's container is made again, which takes about 30 seconds. The
variable lasts only in that PowerShell window: starting Docker from another turns PKI back on.

Then match `TEST_KEYCLOAK_SIGN_IN_METHOD` in each test repo's `.env`:

| PKI | `KEYCLOAK_CLIENT_AUTH` | `TEST_KEYCLOAK_SIGN_IN_METHOD` |
| --- | --- | --- |
| On | `request`, or not set | `pki`, or not set |
| Off | `none` | `password` |

If they don't match, sign-in usually fails:

- **PKI on, with `password`:** Chrome and Edge hang until the test times out, because Windows has certificates installed
  and Keycloak asks for one. A browser with none to offer gets the login page and can sign in.
- **PKI off, with `pki`:** every test stops at Keycloak's login page, with a message to check
  `TEST_KEYCLOAK_SIGN_IN_METHOD`.

### On a new computer

In both `playwright-super-catalog` and `playwright-super-portal`:

1. Run `npm install`.
2. Copy `.env.example` to `.env`. It's already set for the local environment.
3. Run `npx playwright install chromium`, or set `TEST_BROWSER` in `.env` to an installed `chrome` or `msedge`.

`playwright-package` needs `npm install` only if you'll change it.

With PKI on, also replace the certificates. Docker makes new ones on each computer, so the committed ones don't work
there. After the first `docker compose up`, in PowerShell from the repo root:

```powershell
foreach ($repo in 'playwright-super-catalog', 'playwright-super-portal') {
  Copy-Item pki\certs\admin1.pfx "$repo\certs\Test Admin T001.p12"
  Copy-Item pki\certs\standard1.pfx "$repo\certs\Test User T001.p12"
  Copy-Item pki\certs\standard2.pfx "$repo\certs\Test User T002.p12"
}
```

Git shows the six files as changed. Don't commit them unless you've stopped using the first computer: it would break PKI
sign-in there.

## Keycloak

| | |
| --- | --- |
| Version | 26.8.2, pinned in `docker-compose.yml` |
| Realm | `super-apps`, shown as "Super Apps" |
| Sign-in flow | "browser certificate or password": a certificate with PKI on, a username and password with PKI off |
| Try a sign-in | https://localhost:8443/realms/super-apps/account. With PKI on, import a user's certificate first |
| Admin console | https://localhost:8443/admin, local account `admin` / `admin` |
| Token issuer | `https://localhost:8443/realms/super-apps` |

Keycloak is bound to 127.0.0.1, so other machines can't reach it. For another admin console account, set
`KEYCLOAK_ADMIN_USERNAME` and `KEYCLOAK_ADMIN_PASSWORD` before the container is created.

### Users

Both apps share these users:

| Usernames | Names | Role | Can |
| --- | --- | --- | --- |
| admin1 to admin4 | Admin One to Admin Four | admin | Create, change and delete records, and approve requests |
| standard1 to standard4 | Standard One to Standard Four | standard | View records and submit requests |

- **Password,** local only: the username plus `-password`, such as `admin1-password`.
- **Certificate:** its common name is the username. Docker makes them in the git-ignored `pki/certs`. Each test repo
  commits encrypted copies of the ones it uses in `certs/`, such as `Test Admin T001.p12` for admin1.

### App clients

| Client and app | Address | Proxy |
| --- | --- | --- |
| `super-catalog` | http://localhost:3001 | `super-catalog-proxy` |
| `super-portal` | http://localhost:3002 | `super-portal-proxy` |

- **The proxy:** each `oauth2-proxy` is a confidential OIDC client using Authorization Code + PKCE. It keeps the session
  and forwards the verified access token to FastAPI in `X-Forwarded-Access-Token`. The back end hands it to the page
  from `/api/me`. OAuth's guidance for browser apps calls this a token-mediating backend.
- **The cookie:** the encrypted session is in an `HttpOnly` cookie, `_oauth2_proxy_catalog` or `_oauth2_proxy_portal`.
  The names differ because both apps are on `localhost`; the default is `_oauth2_proxy`. A cookie over 4,000 characters
  is split into `_0` and `_1`; these stay just under.
- **The token:** the page fetches `/api/me` on startup and on reload, using the proxy cookie, with no trip to Keycloak.
  It keeps the token in `sessionStorage['token']` and sends it as `Authorization: Bearer` on its other API calls.
  `/api/me` and product images carry only the cookie. FastAPI uses the forwarded token first.
- **When the session ends:** the next API call gets a 401. A page that was loading data signs in again through the proxy
  and comes back, at most once a minute per tab; another 401 in that minute shows an error. A change isn't sent again,
  and the page says nothing was changed.
- **One realm:** signing in to one app signs you in to the other in the same browser.

### Where another environment may differ

| Here | If another environment differs |
| --- | --- |
| Each app has one session cookie | A longer session is split into `_0` and `_1`: a test that deletes the cookie by name needs both |
| Keycloak's confirmation page ("You will be logged in as …"), shown by default, is off | `testWithUsers()` in the test package must click Continue |
| oauth2-proxy goes straight to Keycloak, with no "Sign in with" page | `testWithUsers()` must click through it |
| Only Keycloak's address asks for the certificate | Add the other address to `newCertificateContext()` in `playwright-package` |
| With PKI off, Keycloak never asks for a certificate | Password sign-in may hang before the login page, as it does here with PKI on |
| A certificate's common name is the username | Change only the certificate file names and usernames in each `fixtures.ts`, and the usernames and names in `support/accounts.ts` |
| oauth2-proxy renews sessions after 4 minutes and its cookie lasts 8 hours (defaults: no renewal, 7 days). Keycloak has its defaults: 5-minute access tokens, sessions that end after 30 idle minutes or 10 hours, reusable refresh tokens | `TEST_SESSION_REUSE_MINUTES` may need to be lower or higher |
| API calls send `Authorization: Bearer` to the app's own address, but the back end uses the forwarded token, so a stale or wrong Bearer token has no effect | A page open past its token's lifetime, or a test using an old token, gets 401s |
| After a 401 a page signs in again by itself, which was made up for these apps | Session problems hidden here fail the test there |
| Signing out ends the Keycloak session behind the scenes and lands on "You're signed out" | Nothing: no test signs out |

## Model comparison

[LUNA_VS_SOL.md](LUNA_VS_SOL.md): how two AI models did at turning the test plans into Gherkin and tests.
