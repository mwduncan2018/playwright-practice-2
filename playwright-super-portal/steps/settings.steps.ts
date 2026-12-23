import { setDefaultPriority } from '../support/portal-api';
import { accounts } from '../support/accounts';
import { After, expect, Given, Then, When } from 'our-test-package';

After({ tags: '@SP-010' }, async ({ standardSideUser }) => {
  await setDefaultPriority(standardSideUser.page.request, 'Normal');
});

When('the standard side user opens their settings', async ({ standardSideUser }) => {
  await standardSideUser.navbarPage.userMenuButton.click();
  await standardSideUser.navbarPage.settingsLink.click();
});

Then('the standard side user sees their username and the role standard', async ({ standardSideUser }) => {
  await expect(standardSideUser.settingsPage.usernameValue, 'The standard side user sees their username and the role standard.').toHaveText(accounts.standardSideUser.username);
  await expect(standardSideUser.settingsPage.rolesValue, 'The standard side user sees their username and the role standard.').toHaveText('standard');
});

When('the standard side user saves Urgent as the default priority for new requests', async ({ standardSideUser }) => {
  await standardSideUser.navbarPage.userMenuButton.click();
  await standardSideUser.navbarPage.settingsLink.click();
  await standardSideUser.settingsPage.defaultPrioritySelect.selectOption('Urgent');
  await standardSideUser.settingsPage.saveButton.click();
});

Then('the standard side user is told the settings were saved', async ({ standardSideUser }) => {
  await expect(standardSideUser.alertsPage.settingsSavedAlert, 'The standard side user is told the settings were saved.').toBeVisible();
});

Then('the standard side user sees Urgent kept as the default priority after reloading the page', async ({ standardSideUser }) => {
  await standardSideUser.page.reload();
  await expect(standardSideUser.settingsPage.defaultPrioritySelect, 'The standard side user sees Urgent kept as the default priority after reloading the page.').toHaveValue('Urgent');
});

Given("the standard side user's default priority for new requests is Urgent", async ({ standardSideUser }) => {
  await setDefaultPriority(standardSideUser.page.request, 'Urgent');
});

When('the standard side user reaches the priority step of an access request', async ({ standardSideUser }) => {
  await standardSideUser.navbarPage.newRequestLink.click();
  await standardSideUser.newRequestPage.requestAccessButton.click();
  await standardSideUser.accessWizard.systemSelect.selectOption('HR records');
  await standardSideUser.accessWizard.readOnlyAccessRadio.check();
  await standardSideUser.accessWizard.nextButton.click();
});

Then("the standard side user sees Urgent chosen as the request's priority", async ({ standardSideUser }) => {
  await expect(standardSideUser.accessWizard.urgentPriorityRadio, "The standard side user sees Urgent chosen as the request's priority.").toBeChecked();
});
