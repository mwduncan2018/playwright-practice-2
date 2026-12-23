# Test certificates (PKI)

With PKI on, Keycloak's `super-apps` realm signs users in with a client certificate. This folder makes the certificates
for the local Docker environment. With PKI off, users sign in with a password and nothing uses these: see "Turn PKI off
or on" in the [README](../README.md).

- `generate-certificates.sh` creates them with OpenSSL, inside the small image that `Dockerfile` builds.
- The `certificates` service in `docker-compose.yml` runs it before Keycloak starts, on every
  `docker compose up`. It only creates files that are missing, so the certificates stay the same
  between runs.
- They go in `pki/certs`, which Git ignores. Each test repo commits copies of the ones its accounts use
  (admin1, standard1 and standard2) in its own `certs/` folder.

| File | What it is |
| --- | --- |
| `ca.crt`, `ca.key` | The test CA, "Super Apps Test CA". Keycloak trusts the certificates it signs. |
| `keycloak/keycloak.crt`, `keycloak/keycloak.key`, `keycloak/ca.crt` | Keycloak's HTTPS certificate for `localhost`, and the CA certificate it trusts. Only this folder is mounted into Keycloak. |
| `admin1.pfx` … `admin4.pfx`, `standard1.pfx` … `standard4.pfx` | One client certificate and key per user. The certificate's common name (CN) is the username. |
| `<user>.crt` | The same certificate without its key, to look at |

The `.pfx` files are protected by the passphrase `super-apps-test`. To use another one, set
`CERTIFICATE_PASSPHRASE` before the first `docker compose up`. Changing it later doesn't change the
`.pfx` files that already exist, so delete `pki/certs` after changing it.

The user and Keycloak certificates last 825 days and the CA 10 years. A certificate that expires within
30 days is made again on the next `docker compose up`. To start again with a new CA and new
certificates, delete `pki/certs` and run `docker compose up -d --wait`. Any certificate imported into
Windows then has to be imported again, and each test repo's copies in `certs/` replaced and committed. A new computer
makes its own certificates too: see "On a new computer" in the [README](../README.md).

## How Keycloak uses them

- Keycloak serves HTTPS at https://localhost:8443. With PKI on, it asks every browser for a client certificate; with PKI
  off, it never asks.
- The realm's browser flow, "browser certificate or password", signs the user in from the certificate if the test
  CA signed it (`x509-cert-auth.casubjectdn` in `keycloak-realm.json`): the CN is matched to a
  username or email. Keycloak's confirmation screen ("You will be logged in as …"), which it shows by
  default, is turned off. A browser that offers no certificate gets the username and password page; Chrome
  or Edge with certificates in Windows asks which one to use first.
- The admin console (`master` realm) uses its admin password, not a certificate.
- The app back ends reach Keycloak over HTTP at `http://keycloak:8080` inside the Docker
  network. That port isn't published to this machine.

## Signing in by hand

The Playwright tests read their own copies of the `.pfx` files, in each test repo's `certs/` folder, so they need
nothing installed. With PKI off, neither do you: use a username and password. The copies are `.p12` files with names of their own: `admin1.pfx` is `Test Admin T001.p12`. To use the
apps yourself in Edge or Chrome, put the users' certificates into Windows. From the repo root:

```powershell
.\pki\install-certificates.ps1
```

It installs all eight users into Current User > Personal. It needs no admin rights and is safe to run
again: it skips certificates that are already there, and replaces ones that `pki/certs` no longer
has, such as after the folder was made again. It never adds the test CA to Windows' trusted roots.

| To | Run |
| --- | --- |
| Install only some users | `.\pki\install-certificates.ps1 -Users standard1, admin1` |
| See what it would do, without changing anything | `.\pki\install-certificates.ps1 -WhatIf` |
| Remove every Super Apps certificate and its key | `.\pki\install-certificates.ps1 -Remove` |

The passphrase is `CERTIFICATE_PASSPHRASE` if it's set, otherwise `super-apps-test`, or pass
`-Passphrase`. If PowerShell refuses to run scripts on this machine, run it with
`powershell -ExecutionPolicy Bypass -File .\pki\install-certificates.ps1`.

Then open http://localhost:3001. The first visit to https://localhost:8443 shows a certificate
warning, because Windows doesn't trust the test CA: select Advanced, then Continue. The browser then
offers a certificate picker: choose the user to sign in as. It remembers the choice until every
browser window is closed, and the app stays signed in even after that. So to switch users, sign out
from the user menu first, then close the browser or use an InPrivate window. Don't add
the test CA to Windows' trusted roots to get rid of the warning: anyone with `ca.key` could then make
certificates your browser trusts for any site.

Firefox keeps its own certificates, so it doesn't see these.
