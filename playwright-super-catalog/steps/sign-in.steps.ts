import { accounts } from '../support/accounts';
import { expect, Then } from 'our-test-package';

Then('the standard user is welcomed by name on the Dashboard', async ({ standardUser }) => {
  await expect(standardUser.dashboardPage.welcomeText, 'The standard user is welcomed by name on the Dashboard.').toHaveText(`Welcome, ${accounts.standardUser.name}.`);
});
