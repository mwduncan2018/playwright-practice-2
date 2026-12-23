# A small image with OpenSSL, for generate-certificates.sh.
FROM alpine:3.22
RUN apk add --no-cache openssl
COPY generate-certificates.sh /usr/local/bin/generate-certificates.sh
RUN chmod +x /usr/local/bin/generate-certificates.sh
ENTRYPOINT ["/usr/local/bin/generate-certificates.sh"]
