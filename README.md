# Super Apps

A practice repo for Playwright test automation: two example apps that sign in through Keycloak with
client certificates (PKI) or passwords, a Playwright test repo for each app, and the test package
both test repos install. The three Playwright folders stand in for separate repos.

| Folder | What it holds | More |
| --- | --- | --- |
| `playwright-super-catalog/` | Super Catalog's Playwright tests, as Gherkin scenarios with playwright-bdd | [playwright-super-catalog/README.md](playwright-super-catalog/README.md) |
| `playwright-super-portal/` | Super Portal's Playwright tests, as Gherkin scenarios with playwright-bdd | [playwright-super-portal/README.md](playwright-super-portal/README.md) |
| `playwright-package/` | `our-test-package`, which both test repos install: config, reporter, Keycloak sign-in, user fixtures, `Given`, `When` and `Then`, and the base page | [playwright-package/README.md](playwright-package/README.md) |
| `super-catalog/` | Super Catalog, at http://localhost:3001: React front end, FastAPI back end | [super-catalog/README.md](super-catalog/README.md) |
| `super-portal/` | Super Portal, at http://localhost:3002: React front end, FastAPI back end | [super-portal/README.md](super-portal/README.md) |

The files at the root make up the local environment the tests run against:

- `docker-compose.yml` makes the test certificates, then starts Keycloak, Super Catalog, Super Portal,
  and an `oauth2-proxy` reverse proxy in front of each app.
- `keycloak-realm.json` defines the users, roles, confidential app clients and sign-in flow that
  Keycloak loads.
- `pki/` makes the test CA and the users' certificates: see [pki/README.md](pki/README.md).
- `.gitattributes` keeps Unix line endings, so files still work inside Linux containers when the
  repo is checked out on Windows.

## Start and stop

Docker Desktop must be running.

```bash
docker compose up -d --build --wait   # build the apps, start everything, wait until it's ready
docker compose ps                     # what's running, and whether it's healthy
docker compose logs super-portal      # one service's log: certificates, keycloak, super-catalog, super-portal, or an app's oauth2-proxy (super-catalog-proxy, super-portal-proxy)
docker compose down                   # stop, and throw away all data and sign-ins
```

The first build takes a few minutes; later starts take about 30 seconds, mostly Keycloak.

Keycloak loads `keycloak-realm.json` each time its container is created. Changes made in the admin
console last until `docker compose down`; the next start begins again from the file. To change
users, roles or clients for good, edit the file, then run `docker compose down` and
`docker compose up -d --wait`.

Each app reloads its sample data every time it starts, so `docker compose restart super-catalog`
(or `super-portal`) resets that app without touching Keycloak.

### Turn PKI off or on

PKI is on unless you turn it off. With PKI on, Keycloak asks the browser for a client certificate and signs the user in
from it. With PKI off, it never asks, and users type a username and password on Keycloak's login page. To turn it off, in
PowerShell from the repo root:

```powershell
$env:KEYCLOAK_CLIENT_AUTH = 'none'
docker compose up -d --wait
```

To turn it back on, do the same with `'request'`. Docker makes the Keycloak container again, which takes about 30
seconds. The variable lasts as long as that PowerShell window: starting Docker from another one turns PKI back on.

Then set `TEST_KEYCLOAK_SIGN_IN_METHOD` to match in each test repo's `.env`:

| PKI | `KEYCLOAK_CLIENT_AUTH` | `TEST_KEYCLOAK_SIGN_IN_METHOD` |
| --- | --- | --- |
| On | `request`, or not set | `pki`, or not set |
| Off | `none` | `password` |

If they don't match, sign-in usually fails:

- **PKI on, with `password`:** Chrome and Edge hang here until the test times out, because Windows has certificates
  installed and Keycloak asks for one. A browser with no certificate to offer gets the login page and can sign in.
- **PKI off, with `pki`:** every test stops at Keycloak's login page, with a message to check `TEST_KEYCLOAK_SIGN_IN_METHOD`.

### On a new computer

Set up each test repo, in its own folder, `playwright-super-catalog` and `playwright-super-portal`:

1. Run `npm install`.
2. Copy `.env.example` to `.env`. Its settings are the local environment's, so they work as they are.
3. Run `npx playwright install chromium`, or set `TEST_BROWSER` in `.env` to `chrome` or `msedge` to use the one already
   installed on the computer.

`playwright-package` needs `npm install` only if you're going to change it.

With PKI on, each test repo also needs this computer's certificates. Docker makes new ones the first time it runs on a
computer, so the ones committed in each test repo's `certs/` folder don't work there. After the first
`docker compose up`, copy the new ones over them, in PowerShell from the repo root:

```powershell
foreach ($repo in 'playwright-super-catalog', 'playwright-super-portal') {
  Copy-Item pki\certs\admin1.pfx "$repo\certs\Test Admin T001.p12"
  Copy-Item pki\certs\standard1.pfx "$repo\certs\Test User T001.p12"
  Copy-Item pki\certs\standard2.pfx "$repo\certs\Test User T002.p12"
}
```

Git then shows the six files as changed. Committing them would break PKI sign-in on the first computer, so leave them
uncommitted unless you've stopped using that one. With PKI off, you don't need to copy them.

## Keycloak

| | |
| --- | --- |
| Version | 26.8.2, pinned in `docker-compose.yml` |
| Realm | `super-apps`, shown as "Super Apps" on Keycloak's pages |
| Sign-in | The user's client certificate with PKI on, or their username and password with PKI off, through the "browser certificate or password" flow |
| Try a sign-in | https://localhost:8443/realms/super-apps/account. With PKI on, import a user's certificate first |
| Admin console | https://localhost:8443/admin, local account `admin` / `admin` |
| Token issuer | `https://localhost:8443/realms/super-apps` |

Keycloak is bound to 127.0.0.1, so other machines on your network can't reach it. To use a
different admin console account, set `KEYCLOAK_ADMIN_USERNAME` and `KEYCLOAK_ADMIN_PASSWORD` before
the container is created.

### Users

Both apps share these users. Each has a certificate, whose common name is the username, and a local-only password: the
username followed by `-password`, such as `admin1-password`. Docker makes the certificates in the git-ignored `pki/certs`, and each test repo
commits encrypted copies of the ones it uses in its `certs/` folder, as `.p12` files with names such as
`Test Admin T001.p12`, for admin1.

| Username | Name | Role |
| --- | --- | --- |
| admin1 | Admin One | admin |
| admin2 | Admin Two | admin |
| admin3 | Admin Three | admin |
| admin4 | Admin Four | admin |
| standard1 | Standard One | standard |
| standard2 | Standard Two | standard |
| standard3 | Standard Three | standard |
| standard4 | Standard Four | standard |

| Role | Can |
| --- | --- |
| admin | Create, change and delete records, and approve requests |
| standard | View records and submit requests |

### App clients

| Client | App address (via `oauth2-proxy`) | Upstream app |
| --- | --- | --- |
| `super-catalog` | http://localhost:3001 | `super-catalog-proxy` → `super-catalog` |
| `super-portal` | http://localhost:3002 | `super-portal-proxy` → `super-portal` |

Both apps sit behind `oauth2-proxy`, a reverse proxy that keeps the session and passes the access
token to the app's back end, which hands it to the page from `/api/me` (together, what OAuth's
guidance for browser apps calls a token-mediating backend). Each proxy is a confidential OIDC client
using Authorization Code + PKCE with Keycloak, stores the user's encrypted session in an `HttpOnly`
cookie (`_oauth2_proxy_catalog` / `_oauth2_proxy_portal`; each app has its own name because both are
on `localhost`, where a site with one app would use the default `_oauth2_proxy`), and forwards the
verified access token to FastAPI via `X-Forwarded-Access-Token`. oauth2-proxy splits a cookie into
`_0` and `_1` when the whole cookie passes 4,000 characters; these sessions stay just under that, so
each app has one cookie. Each frontend fetches `/api/me` on startup and stores the token in
`sessionStorage['token']` (repopulating it automatically on reload from the proxy cookie without
redirecting to Keycloak), and sends it as `Authorization: Bearer` on its other API calls. `/api/me`
itself and product images carry only the proxy cookie; FastAPI uses the token the proxy forwards
first. When the session can't be used any more, the next API call gets
a 401. A page that was loading data signs in again through the proxy and comes back to the same
page, at most once a minute per tab; if the next call in that minute still gets a 401, the page
shows an error. A change isn't sent again, and the page says nothing was changed. Because both apps
share the same Keycloak realm, signing in to one signs you in to the other in the same browser.

### Where another environment may differ

These are the sign-in details this local environment uses. Another environment may not match them:

| Here | If another environment differs |
| --- | --- |
| Each app has one session cookie | oauth2-proxy splits a longer session into two, ending in `_0` and `_1`: a test that deletes the session cookie by name needs both |
| Keycloak's confirmation page ("You will be logged in as …") is turned off; Keycloak shows it by default | The test package's `testWithUsers()` needs a step that clicks Continue |
| oauth2-proxy sends the browser straight to Keycloak, with no "Sign in with" page | The test package's `testWithUsers()` needs a step that clicks through it |
| Only Keycloak's address asks for the certificate | The other address goes in `newCertificateContext()` in `playwright-package` |
| With PKI off, Keycloak never asks the browser for a certificate | Password sign-in may hang before the login page, as it does here with PKI on |
| A certificate's common name is the username | Each test repo's `fixtures.ts` needs that environment's certificate file names and usernames, and its `support/accounts.ts` the usernames and names; nothing else changes |
| oauth2-proxy renews the session after 4 minutes and its cookie lasts 8 hours (its defaults are no renewal and 7 days); Keycloak keeps its defaults: 5-minute access tokens, sessions that end after 30 idle minutes or 10 hours, refresh tokens that can be used more than once | How high `TEST_REUSE_SIGN_IN_MINUTES` can be |
| API calls go to the app's own address with `Authorization: Bearer`, but the back end uses the token the proxy forwards, so a stale or wrong Bearer token has no effect | A page left open past its token's lifetime, or a test that calls the API with an old token, gets 401s |
| After a 401 a page signs in again by itself; this was made up for these apps | A session problem these apps hide fails the test there |
| Signing out ends the Keycloak session behind the scenes and lands on "You're signed out" | Nothing: no test signs out |

## Model comparison

How two AI models did at turning the test plans into Gherkin and tests: see [LUNA_VS_SOL.md](LUNA_VS_SOL.md).
