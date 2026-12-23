import { submitRequest } from '../support/portal-api';
import { accounts } from '../support/accounts';
import { expect, Given, Then, When } from 'our-test-package';
import { CUSTOMER_CRM_REQUEST, HEADSET_REQUEST, TABLEAU_REQUEST } from '../test-data';

const approvalNote = 'Approved for this quarter.';
const rejectionReason = 'Ask your team lead to request access for the whole team.';

Given('the standard user has a software request awaiting approval', async ({ standardUser, scenarioContext }) => {
  const requestNumber = await submitRequest(standardUser.page.request, TABLEAU_REQUEST);
  scenarioContext.set('requestNumber', requestNumber);
});

When('the admin user opens the approvals list', async ({ adminUser }) => {
  await adminUser.navbarPage.approvalsLink.click();
});

Then('the admin user sees the request listed', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.approvalsPage.requestRow(requestNumber), 'The admin user sees the request listed.').toBeVisible();
});

When('the admin user approves the request with a note', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await adminUser.navbarPage.approvalsLink.click();
  await adminUser.approvalsPage.approveButton(requestNumber).click();
  await adminUser.approveDialog.noteOrReasonTextarea.fill(approvalNote);
  await adminUser.approveDialog.confirmButton.click();
  await expect(adminUser.approveDialog.dialog).toBeHidden();
});

Then('the admin user is told the request was approved', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.alertsPage.newestAlertMessage, 'The admin user is told the request was approved.').toContainText(`Approved ${requestNumber}.`);
});

Then('the admin user no longer sees the request awaiting approval', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.approvalsPage.summaryText, 'The admin user no longer sees the request awaiting approval.').toBeVisible();
  await expect(adminUser.approvalsPage.requestRow(requestNumber), 'The admin user no longer sees the request awaiting approval.').toHaveCount(0);
});

Then('the standard user sees the request as Approved', async ({ standardUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await standardUser.navbarPage.myRequestsLink.click();
  await standardUser.myRequestsPage.searchInput.fill(requestNumber);
  await standardUser.myRequestsPage.requestNumberLink(requestNumber).click();
  await expect(standardUser.requestPage.statusValue, 'The standard user sees the request as Approved.').toHaveText('Approved');
});

Then('the standard user sees who approved it, with the note', async ({ standardUser }) => {
  await expect(standardUser.requestPage.decisionAlert, 'The standard user sees who approved it, with the note.').toContainText(`Approved by ${accounts.adminUser.name}`);
  await expect(standardUser.requestPage.decisionAlert, 'The standard user sees who approved it, with the note.').toContainText(`Note: ${approvalNote}`);
});

Then("the standard user sees the approval last in the request's history", async ({ standardUser }) => {
  await expect(standardUser.requestPage.lastHistoryListItem, "The standard user sees the approval last in the request's history.").toContainText('Approved');
});

Given('the standard user has an access request awaiting approval', async ({ standardUser, scenarioContext }) => {
  const requestNumber = await submitRequest(standardUser.page.request, CUSTOMER_CRM_REQUEST);
  scenarioContext.set('requestNumber', requestNumber);
});

When('the admin user rejects the request without giving a reason', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await adminUser.navbarPage.approvalsLink.click();
  await adminUser.approvalsPage.requestNumberLink(requestNumber).click();
  await adminUser.requestPage.rejectButton.click();
  await adminUser.rejectDialog.confirmButton.click();
});

Then('the admin user is told to give the requester a reason of at least 5 characters', async ({ adminUser }) => {
  await expect(adminUser.rejectDialog.dialog, 'The admin user is told to give the requester a reason of at least 5 characters.').toContainText('Tell the requester why, in at least 5 characters.');
});

When('the admin user rejects the request with a reason', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await adminUser.navbarPage.approvalsLink.click();
  await adminUser.approvalsPage.requestNumberLink(requestNumber).click();
  await adminUser.requestPage.rejectButton.click();
  await adminUser.rejectDialog.noteOrReasonTextarea.fill(rejectionReason);
  await adminUser.rejectDialog.confirmButton.click();
  await expect(adminUser.rejectDialog.dialog).toBeHidden();
});

Then('the admin user is told the request was rejected', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.alertsPage.newestAlertMessage, 'The admin user is told the request was rejected.').toContainText(`Rejected ${requestNumber}.`);
});

Then('the admin user sees the request as Rejected, with the reason', async ({ adminUser }) => {
  await expect(adminUser.requestPage.statusValue, 'The admin user sees the request as Rejected, with the reason.').toHaveText('Rejected');
  await expect(adminUser.requestPage.decisionAlert, 'The admin user sees the request as Rejected, with the reason.').toContainText(`Reason: ${rejectionReason}`);
});

Then('the standard user sees the request listed as Rejected among their requests', async ({ standardUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await standardUser.navbarPage.myRequestsLink.click();
  await standardUser.myRequestsPage.statusSelect.selectOption('Rejected');
  await expect(standardUser.myRequestsPage.requestRow(requestNumber), 'The standard user sees the request listed as Rejected among their requests.').toContainText('Rejected');
});

Given('the admin user has a request awaiting approval', async ({ adminUser, scenarioContext }) => {
  const requestNumber = await submitRequest(adminUser.page.request, HEADSET_REQUEST);
  scenarioContext.set('requestNumber', requestNumber);
});

Then("the admin user doesn't see their own request listed", async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await expect(adminUser.approvalsPage.summaryText, "The admin user doesn't see their own request listed.").toBeVisible();
  await expect(adminUser.approvalsPage.requestRow(requestNumber), "The admin user doesn't see their own request listed.").toHaveCount(0);
});

When('the admin user opens their own request', async ({ adminUser, scenarioContext }) => {
  const requestNumber = scenarioContext.get('requestNumber') as string;
  await adminUser.navbarPage.myRequestsLink.click();
  await adminUser.myRequestsPage.searchInput.fill(requestNumber);
  await adminUser.myRequestsPage.requestNumberLink(requestNumber).click();
});

Then('the admin user is told another admin will decide on it', async ({ adminUser }) => {
  await expect(adminUser.requestPage.ownRequestNoticeAlert, 'The admin user is told another admin will decide on it.').toContainText("You can't approve or reject your own request. Another admin will decide on it.");
});

Then("the admin user isn't offered Approve or Reject", async ({ adminUser }) => {
  await expect(adminUser.requestPage.statusValue, "The admin user isn't offered Approve or Reject.").toBeVisible();
  await expect(adminUser.requestPage.approveButton, "The admin user isn't offered Approve or Reject.").toHaveCount(0);
  await expect(adminUser.requestPage.rejectButton, "The admin user isn't offered Approve or Reject.").toHaveCount(0);
});
