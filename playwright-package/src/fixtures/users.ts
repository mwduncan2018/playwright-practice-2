import type { Browser, Cookie, Fixtures, Locator, Page } from '@playwright/test';

import { certificate, newCertificateContext } from '../auth/certificate';
import { KeycloakPage } from '../pages/keycloak.page';
import { expect, test } from './fixtures';

type PageObjectClass<PageObject> = new (page: Page) => PageObject;
type PageObjectFunction<PageObject> = (page: Page) => PageObject;
type PageObjectList<PageObjects> = { [Name in keyof PageObjects]: PageObjectClass<PageObjects[Name]> | PageObjectFunction<PageObjects[Name]> };

export interface UserAccount {
  certificate: string;
  username: string;
  password: string | undefined;
}

export type User<PageObjects> = PageObjects & { page: Page };

export interface UsersOptions<UserName extends string, PageObjects> {
  users: Record<UserName, UserAccount>;
  pageObjects: PageObjectList<PageObjects>;
  visibleWhenSignedIn: (user: User<PageObjects>) => Locator;
}

interface SavedSession {
  cookies: Cookie[];
  signedInAt: number;
}

// A class is created with new; an arrow function, which has no prototype, is called.
function createPageObjects<PageObjects>(pageObjects: PageObjectList<PageObjects>, page: Page): PageObjects {
  const created: Partial<PageObjects> = {};
  for (const name in pageObjects) {
    const pageObject = pageObjects[name];
    created[name] = pageObject.prototype
      ? new (pageObject as PageObjectClass<PageObjects[typeof name]>)(page)
      : (pageObject as PageObjectFunction<PageObjects[typeof name]>)(page);
  }
  return created as PageObjects;
}

export function testWithUsers<UserName extends string, PageObjects>(options: UsersOptions<UserName, PageObjects>) {
  // Without this, a misspelled value would quietly mean pki.
  if (!['pki', 'password'].includes(process.env.TEST_KEYCLOAK_SIGN_IN_METHOD || 'pki')) throw new Error('TEST_KEYCLOAK_SIGN_IN_METHOD must be pki or password');
  const signInWithPassword = process.env.TEST_KEYCLOAK_SIGN_IN_METHOD === 'password';
  const reuseMinutes = Number(process.env.TEST_REUSE_SIGN_IN_MINUTES || 0);
  if (process.env.TEST_REUSE_SIGN_IN_MINUTES && !(reuseMinutes > 0)) throw new Error('TEST_REUSE_SIGN_IN_MINUTES must be a number above 0, such as 10');
  // Each worker is a process of its own that runs one test at a time, so two tests never use a saved session at once.
  const savedSessions = new Map<string, SavedSession>();
  const userFixtures: Record<string, unknown> = {};
  for (const [userName, account] of Object.entries<UserAccount>(options.users)) {
    userFixtures[userName] = [async ({ browser }: { browser: Browser }, use: (user: User<PageObjects>) => Promise<void>) => {
      const password = account.password ?? '';
      if (signInWithPassword && !password.trim()) throw new Error('User has no password. Set the password in .env');
      const browserContext = signInWithPassword
        ? await browser.newContext()
        : await newCertificateContext(browser, certificate(account.certificate));
      const savedSession = savedSessions.get(userName);
      const reusing = savedSession !== undefined && Date.now() - savedSession.signedInAt < reuseMinutes * 60_000;
      // Only cookies carry over, so what a test leaves in the browser's storage, such as a theme, doesn't reach the next.
      if (reusing) await browserContext.addCookies(savedSession.cookies);
      let signedInAt = reusing ? savedSession.signedInAt : Date.now();
      const page = await browserContext.newPage();
      const user = { ...createPageObjects(options.pageObjects, page), page };
      const signedIn = options.visibleWhenSignedIn(user);
      const keycloakPage = new KeycloakPage(page);
      await page.goto('/');
      // A new password sign-in always gets Keycloak's login page. A saved session gets it only if it has ended, and a
      // certificate only if Keycloak didn't receive it.
      let onLoginPage = signInWithPassword;
      if (reusing || !signInWithPassword) {
        await expect(signedIn.or(keycloakPage.passwordInput).first(), `${userName} is signed in.`).toBeVisible({ timeout: 60_000 });
        onLoginPage = await keycloakPage.passwordInput.isVisible();
      }
      if (onLoginPage) {
        if (!signInWithPassword) throw new Error('User was not signed in by certificate. Check TEST_KEYCLOAK_SIGN_IN_METHOD and TEST_KEYCLOAK_URL in .env');
        signedInAt = Date.now();
        await keycloakPage.usernameInput.fill(account.username);
        await keycloakPage.passwordInput.fill(password);
        await keycloakPage.signInButton.click();
      }
      await expect(signedIn, `${userName} is signed in.`).toBeVisible({ timeout: 60_000 });
      await use(user);
      // Saved after the test, because the app may have replaced its cookies during it.
      if (reuseMinutes > 0) savedSessions.set(userName, { cookies: await browserContext.cookies(), signedInAt });
      await browserContext.close();
    }, { timeout: 90_000 }];
  }
  return test.extend<Record<UserName, User<PageObjects>>>(userFixtures as Fixtures<Record<UserName, User<PageObjects>>>);
}
