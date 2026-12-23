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
