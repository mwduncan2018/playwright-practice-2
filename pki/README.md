# Test certificates (PKI)

Certificates for the local Docker environment. With PKI on, Keycloak's `super-apps` realm signs users in with them. With
PKI off, nothing uses them: see "Turn PKI off or on" in the [README](../README.md).

- `generate-certificates.sh` makes them with OpenSSL, in the small image `Dockerfile` builds.
- The `certificates` service in `docker-compose.yml` runs it before Keycloak on every `docker compose up`. It makes only
  missing files, so certificates stay the same between runs.
- They go in `pki/certs`, which Git ignores. Each test repo commits copies of the ones it uses (admin1, standard1 and
  standard2) in `certs/`.

| File | What it is |
| --- | --- |
| `ca.crt`, `ca.key` | The test CA, "Super Apps Test CA". Keycloak trusts certificates it signs |
| `keycloak/keycloak.crt`, `keycloak/keycloak.key`, `keycloak/ca.crt` | Keycloak's HTTPS certificate for `localhost`, and the CA it trusts. Only this folder is mounted into Keycloak |
| `admin1.pfx` … `admin4.pfx`, `standard1.pfx` … `standard4.pfx` | Each user's client certificate and key. Its common name (CN) is the username |
| `<user>.crt` | The same certificate without its key, to look at |

- **Passphrase:** `super-apps-test`. For another, set `CERTIFICATE_PASSPHRASE` before the first `docker compose up`.
  After changing it later, delete `pki/certs`: existing `.pfx` files keep the old one.
- **Expiry:** user and Keycloak certificates last 825 days, the CA 10 years. One that expires within 30 days is made
  again on the next `docker compose up`.
- **Starting again:** delete `pki/certs` and run `docker compose up -d --wait`. Then import certificates into Windows
  again, and replace and commit each test repo's copies.
- **A new computer** makes its own: see "On a new computer" in the [README](../README.md).

## How Keycloak uses them

- Keycloak serves HTTPS at https://localhost:8443. With PKI on, it asks every browser for a client certificate; with PKI
  off, it never asks.
- The realm's browser flow, "browser certificate or password", accepts certificates the test CA signed
  (`x509-cert-auth.casubjectdn` in `keycloak-realm.json`) and matches the CN to a username or email. Keycloak's default
  confirmation screen ("You will be logged in as …") is off.
- A browser that offers no certificate gets the username and password page. Chrome or Edge with certificates in Windows
  first asks which to use.
- The admin console (`master` realm) uses its admin password, not a certificate.
- The back ends reach Keycloak over HTTP at `http://keycloak:8080`, inside the Docker network only.

## Signing in by hand

The tests need nothing installed: they read the copies in `certs/`, where `admin1.pfx` is `Test Admin T001.p12`. With
PKI off, neither do you. With PKI on, to use the apps in Edge or Chrome, install the certificates from the repo root:

```powershell
.\pki\install-certificates.ps1
```

It installs all eight users into Current User > Personal, without admin rights. Running it again is safe: it skips
certificates already there and replaces ones `pki/certs` no longer has. It never adds the test CA to Windows' trusted
roots.

| To | Run |
| --- | --- |
| Install only some users | `.\pki\install-certificates.ps1 -Users standard1, admin1` |
| See what it would do | `.\pki\install-certificates.ps1 -WhatIf` |
| Remove every Super Apps certificate and key | `.\pki\install-certificates.ps1 -Remove` |

The passphrase is `-Passphrase`, or else `CERTIFICATE_PASSPHRASE`, or else `super-apps-test`. If PowerShell refuses to
run scripts, use `powershell -ExecutionPolicy Bypass -File .\pki\install-certificates.ps1`.

Then open http://localhost:3001:

- **Certificate warning,** on the first visit to https://localhost:8443: Windows doesn't trust the test CA. Select
  Advanced, then Continue. Don't add the CA to the trusted roots: anyone with `ca.key` could then make certificates your
  browser trusts for any site.
- **Certificate picker:** choose the user to sign in as. The browser remembers it until all its windows close, and the
  app stays signed in even then. To switch users, sign out from the user menu, then close the browser or use an
  InPrivate window.

Firefox keeps its own certificates, so it doesn't see these.
