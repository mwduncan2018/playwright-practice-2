#!/bin/sh
# Creates the test certificate authority, Keycloak's HTTPS certificate and one client certificate
# per Super Apps user, in /certs (pki/certs on this machine). Run by the certificates service in
# docker-compose.yml before Keycloak starts. Files that already exist are kept, so the certificates
# stay the same between runs, unless a certificate expires within 30 days, which makes a new one.
# Keycloak gets only what it needs, in the keycloak subfolder. Delete pki/certs to start again
# with a new CA.
set -eu

cd /certs
passphrase_file=$(mktemp)
trap 'rm -f "$passphrase_file"' EXIT
printf '%s' "${CERTIFICATE_PASSPHRASE:?CERTIFICATE_PASSPHRASE is not set}" > "$passphrase_file"

users="admin1 admin2 admin3 admin4 standard1 standard2 standard3 standard4"

expiring() {
  [ ! -f "$1" ] || ! openssl x509 -in "$1" -noout -checkend 2592000 >/dev/null
}

mkdir -p keycloak
if [ ! -f ca.key ] || expiring ca.crt; then
  echo "Creating the test CA"
  rm -f ./*.crt ./*.key ./*.pfx ./*.srl keycloak/*
  openssl req -x509 -newkey rsa:3072 -sha256 -days 3650 -nodes \
    -keyout ca.key -out ca.crt -subj "/O=Super Apps/CN=Super Apps Test CA" \
    -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
    -addext "keyUsage=critical,keyCertSign,cRLSign" 2>/dev/null
fi

sign() {
  name=$1 subject=$2 extensions=$3
  openssl req -new -newkey rsa:2048 -nodes -keyout "$name.key" -out "$name.csr" -subj "$subject" 2>/dev/null
  printf '%s\n' "$extensions" > "$name.ext"
  openssl x509 -req -sha256 -days 825 -in "$name.csr" -CA ca.crt -CAkey ca.key -CAcreateserial \
    -extfile "$name.ext" -out "$name.crt" 2>/dev/null
  rm -f "$name.csr" "$name.ext"
}

if [ ! -f keycloak/keycloak.key ] || expiring keycloak/keycloak.crt; then
  echo "Creating Keycloak's HTTPS certificate"
  sign keycloak "/O=Super Apps/CN=localhost" "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:localhost,IP:127.0.0.1"
  mv keycloak.crt keycloak.key keycloak/
fi
cp ca.crt keycloak/ca.crt

for user in $users; do
  if [ ! -f "$user.pfx" ] || expiring "$user.crt"; then
    echo "Creating the client certificate for $user"
    sign "$user" "/O=Super Apps/CN=$user" "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=clientAuth"
    openssl pkcs12 -export -name "$user" -inkey "$user.key" -in "$user.crt" -certfile ca.crt \
      -passout "file:$passphrase_file" -out "$user.pfx"
    rm -f "$user.key"
  fi
done

chmod 644 ./*.crt ./*.pfx keycloak/*
chmod 600 ca.key
echo "Certificates are ready in pki/certs"
