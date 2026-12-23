import { approveRequest, submitRequest } from '../support/portal-api';
import { accounts } from '../support/accounts';
import { expect, Given, Then, When } from 'our-test-package';
import { KEYBOARD_REQUEST } from '../test-data';

const defaultColumnNames = ['Number', 'Title', 'Type', 'Requester', 'Priority', 'Status', 'Submitted'];
const chosenColumnNames = ['Number', 'Title', 'Requester', 'Priority', 'Status', 'Decided by', 'Submitted'];
const requesterMovedDownColumnNames = ['Number', 'Title', 'Type', 'Priority', 'Status', 'Requester', 'Submitted', 'Decided by'];

When('the admin user opens All requests', async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
});

Then('the admin user sees the columns Number, Title, Type, Requester, Priority, Status and Submitted, in that order', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.columnHeaders, 'The admin user sees the columns Number, Title, Type, Requester, Priority, Status and Submitted, in that order.').toHaveText(defaultColumnNames);
});

When('the admin user opens the column choices for All requests', async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.columnsButton.click();
});

Then('the admin user sees Number chosen and locked', async ({ adminUser }) => {
  await expect(adminUser.columnsDialog.numberColumnCheckbox, 'The admin user sees Number chosen and locked.').toBeChecked();
  await expect(adminUser.columnsDialog.numberColumnCheckbox, 'The admin user sees Number chosen and locked.').toBeDisabled();
});

Then('the admin user sees Needed by, Updated and Decided by not chosen', async ({ adminUser }) => {
  await expect(adminUser.columnsDialog.neededByColumnCheckbox, 'The admin user sees Needed by, Updated and Decided by not chosen.').not.toBeChecked();
  await expect(adminUser.columnsDialog.updatedColumnCheckbox, 'The admin user sees Needed by, Updated and Decided by not chosen.').not.toBeChecked();
  await expect(adminUser.columnsDialog.decidedByColumnCheckbox, 'The admin user sees Needed by, Updated and Decided by not chosen.').not.toBeChecked();
});

When('the admin user changes the columns to Number, Title, Requester, Priority, Status, Decided by and Submitted', async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.columnsButton.click();
  await adminUser.columnsDialog.decidedByColumnCheckbox.check();
  await adminUser.columnsDialog.typeColumnCheckbox.uncheck();
  await adminUser.columnsDialog.moveDecidedByUpButton.click();
  await adminUser.columnsDialog.moveDecidedByUpButton.click();
  await adminUser.columnsDialog.moveDecidedByUpButton.click();
  await adminUser.columnsDialog.saveColumnsButton.click();
});

Then('the admin user sees the columns Number, Title, Requester, Priority, Status, Decided by and Submitted, in that order', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.columnHeaders, 'The admin user sees the columns Number, Title, Requester, Priority, Status, Decided by and Submitted, in that order.').toHaveText(chosenColumnNames);
});

Given('the admin user has changed the columns to Number, Title, Requester, Priority, Status, Decided by and Submitted', async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.columnsButton.click();
  await adminUser.columnsDialog.decidedByColumnCheckbox.check();
  await adminUser.columnsDialog.typeColumnCheckbox.uncheck();
  await adminUser.columnsDialog.moveDecidedByUpButton.click();
  await adminUser.columnsDialog.moveDecidedByUpButton.click();
  await adminUser.columnsDialog.moveDecidedByUpButton.click();
  await adminUser.columnsDialog.saveColumnsButton.click();
  await expect(adminUser.allRequestsPage.columnHeaders).toHaveText(chosenColumnNames);
});

When('the admin user reloads All requests', async ({ adminUser }) => {
  await adminUser.page.reload();
});

When('the admin user hides Decided by, then cancels', async ({ adminUser }) => {
  await adminUser.allRequestsPage.columnsButton.click();
  await adminUser.columnsDialog.decidedByColumnCheckbox.uncheck();
  await adminUser.columnsDialog.cancelButton.click();
});

Then('the admin user still sees the Decided by column', async ({ adminUser }) => {
  await expect(adminUser.columnsDialog.dialog, 'The admin user still sees the Decided by column.').toBeHidden();
  await expect(adminUser.allRequestsPage.columnHeaders, 'The admin user still sees the Decided by column.').toContainText(['Decided by']);
});

When('the admin user resets the columns to the default', async ({ adminUser }) => {
  await adminUser.allRequestsPage.columnsButton.click();
  await adminUser.columnsDialog.resetToDefaultButton.click();
  await adminUser.columnsDialog.saveColumnsButton.click();
});

When('the admin user changes the columns to Number, Title, Type, Priority, Status, Requester, Submitted and Decided by', async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.columnsButton.click();
  await adminUser.columnsDialog.decidedByColumnCheckbox.check();
  await adminUser.columnsDialog.moveRequesterDownButton.click();
  await adminUser.columnsDialog.moveRequesterDownButton.click();
  await adminUser.columnsDialog.saveColumnsButton.click();
});

Then('the admin user sees the columns Number, Title, Type, Priority, Status, Requester, Submitted and Decided by, in that order', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.columnHeaders, 'The admin user sees the columns Number, Title, Type, Priority, Status, Requester, Submitted and Decided by, in that order.').toHaveText(requesterMovedDownColumnNames);
});

When('the admin user finds the request in All requests', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.columnsButton.click();
  await adminUser.columnsDialog.decidedByColumnCheckbox.check();
  await adminUser.columnsDialog.saveColumnsButton.click();
  await adminUser.allRequestsPage.searchInput.fill(requestNumber);
});

Then('the admin user sees the request listed, with the standard user as its requester', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.allRequestsPage.requestRow(requestNumber, accounts.standardUser.name), 'The admin user sees the request listed, with the standard user as its requester.').toBeVisible();
});

Then('the admin user sees it Submitted, with no one in Decided by', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.allRequestsPage.statusCell(requestNumber, accounts.standardUser.name), 'The admin user sees it Submitted, with no one in Decided by.').toHaveText('Submitted');
  await expect(adminUser.allRequestsPage.decidedByCell(requestNumber, accounts.standardUser.name), 'The admin user sees it Submitted, with no one in Decided by.').toHaveText('—');
});

Given("the admin user has approved the standard user's equipment request", async ({ adminUser, standardUser, scenarioContext }) => {
  const requestNumber = await submitRequest(standardUser.page.request, KEYBOARD_REQUEST);
  scenarioContext.set('requestNumber', requestNumber);
  await approveRequest(adminUser.page.request, requestNumber, '');
});

Then('the admin user sees it Approved, decided by the admin user', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.allRequestsPage.statusCell(requestNumber, accounts.standardUser.name), 'The admin user sees it Approved, decided by the admin user.').toHaveText('Approved');
  await expect(adminUser.allRequestsPage.decidedByCell(requestNumber, accounts.standardUser.name), 'The admin user sees it Approved, decided by the admin user.').toHaveText(accounts.adminUser.name);
});

When("the admin user filters All requests to Standard Four's requests", async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.requesterSelect.selectOption('Standard Four');
});

Then('the admin user sees the first 10 of 13 requests', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.summaryText, 'The admin user sees the first 10 of 13 requests.').toHaveText('Showing 1–10 of 13 requests');
});

Given("the admin user has filtered All requests to Standard Four's requests", async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.requesterSelect.selectOption('Standard Four');
  await expect(adminUser.allRequestsPage.summaryText).toHaveText('Showing 1–10 of 13 requests');
});

When('the admin user moves to the next page', async ({ adminUser }) => {
  await adminUser.allRequestsPage.nextPageButton.click();
});

Then('the admin user sees requests 11 to 13 of 13', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.summaryText, 'The admin user sees requests 11 to 13 of 13.').toHaveText('Showing 11–13 of 13 requests');
});

Then('the admin user sees page 2 marked as the current page', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.currentPageNumber(2), 'The admin user sees page 2 marked as the current page.').toBeVisible();
});

When('the admin user narrows them to submitted requests', async ({ adminUser }) => {
  await adminUser.allRequestsPage.statusSelect.selectOption('Submitted');
});

Then('the admin user sees only REQ-1098, Customer CRM: Read only', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.summaryText, 'The admin user sees only REQ-1098, Customer CRM: Read only.').toHaveText('Showing 1–1 of 1 request');
  await expect(adminUser.allRequestsPage.titleCell('REQ-1098', 'Standard Four'), 'The admin user sees only REQ-1098, Customer CRM: Read only.').toHaveText('Customer CRM: Read only');
});

Given("the admin user has filtered All requests to Standard Four's submitted requests", async ({ adminUser }) => {
  await adminUser.navbarPage.allRequestsLink.click();
  await adminUser.allRequestsPage.requesterSelect.selectOption('Standard Four');
  await adminUser.allRequestsPage.statusSelect.selectOption('Submitted');
  await expect(adminUser.allRequestsPage.summaryText).toHaveText('Showing 1–1 of 1 request');
});

When('the admin user clears the filters', async ({ adminUser }) => {
  await adminUser.allRequestsPage.clearFiltersButton.click();
});

Then('the admin user sees the filters back at Everyone and All statuses', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.requesterSelect, 'The admin user sees the filters back at Everyone and All statuses.').toHaveValue('');
  await expect(adminUser.allRequestsPage.statusSelect, 'The admin user sees the filters back at Everyone and All statuses.').toHaveValue('');
});

Then('the admin user sees the first 10 of all the requests', async ({ adminUser }) => {
  await expect(adminUser.allRequestsPage.summaryText, 'The admin user sees the first 10 of all the requests.').toHaveText(/^Showing 1–10 of \d+ requests$/);
});

When('the standard user opens Home', async ({ standardUser }) => {
  await standardUser.navbarPage.homeLink.click();
});

Then("the standard user isn't offered All requests in the menu", async ({ standardUser }) => {
  await expect(standardUser.navbarPage.userMenuButton, "The standard user isn't offered All requests in the menu.").toBeVisible();
  await expect(standardUser.navbarPage.allRequestsLink, "The standard user isn't offered All requests in the menu.").toHaveCount(0);
});

When('the standard user goes to the address \\/all-requests', async ({ standardUser }) => {
  await standardUser.page.goto('/all-requests');
});

Then("the standard user is told they don't have access to the page", async ({ standardUser }) => {
  await expect(standardUser.accessDeniedPage.heading, "The standard user is told they don't have access to the page.").toBeVisible();
});
