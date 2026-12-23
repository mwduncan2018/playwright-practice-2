import { expect, Given, Then, When } from 'our-test-package';

const deliveryAddress = '500 Market Street, Seattle, WA 98101';
const monitorRequestReason = 'Two monitors for my new desk in the Seattle office.';
const softwareRequestReason = 'Our team plans projects on a shared whiteboard.';

When('the standard user requests 2 monitors shipped to an address', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestEquipmentButton.click();
  await standardUser.equipmentWizard.itemSelect.selectOption('Monitor');
  await standardUser.equipmentWizard.quantityInput.fill('2');
  await standardUser.equipmentWizard.nextButton.click();
  await standardUser.equipmentWizard.shipToAnAddressRadio.check();
  await standardUser.equipmentWizard.deliveryAddressTextarea.fill(deliveryAddress);
  await standardUser.equipmentWizard.nextButton.click();
  await standardUser.equipmentWizard.highPriorityRadio.check();
  await standardUser.equipmentWizard.reasonTextarea.fill(monitorRequestReason);
  await standardUser.equipmentWizard.nextButton.click();
  await standardUser.equipmentWizard.submitButton.click();
});

Then('the standard user is told the request was submitted, with its number', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.submittedHeading, 'The standard user is told the request was submitted, with its number.').toBeVisible();
  await expect(standardUser.equipmentWizard.newRequestNumberText, 'The standard user is told the request was submitted, with its number.').toHaveText(/^REQ-\d{4,}$/);
});

Then('the standard user sees the submitted request for 2 monitors, with the delivery address', async ({ standardUser }) => {
  await standardUser.equipmentWizard.viewRequestButton.click();
  await expect(standardUser.requestPage.heading, 'The standard user sees the submitted request for 2 monitors, with the delivery address.').toHaveText(/^REQ-\d{4,} Monitor × 2$/);
  await expect(standardUser.requestPage.statusValue, 'The standard user sees the submitted request for 2 monitors, with the delivery address.').toHaveText('Submitted');
  await expect(standardUser.requestPage.deliveryAddressValue, 'The standard user sees the submitted request for 2 monitors, with the delivery address.').toHaveText(deliveryAddress);
});

When('the standard user fills in an equipment request for 2 monitors shipped to an address', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestEquipmentButton.click();
  await standardUser.equipmentWizard.itemSelect.selectOption('Monitor');
  await standardUser.equipmentWizard.quantityInput.fill('2');
  await standardUser.equipmentWizard.nextButton.click();
  await standardUser.equipmentWizard.shipToAnAddressRadio.check();
  await standardUser.equipmentWizard.deliveryAddressTextarea.fill(deliveryAddress);
  await standardUser.equipmentWizard.nextButton.click();
  await standardUser.equipmentWizard.highPriorityRadio.check();
  await standardUser.equipmentWizard.reasonTextarea.fill(monitorRequestReason);
  await standardUser.equipmentWizard.nextButton.click();
});

Then('the standard user sees the item, quantity, delivery, address, priority and reason on the review', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.equipmentReviewRegion, 'The standard user sees the item, quantity, delivery, address, priority and reason on the review.').toContainText(/Item\s*Monitor\s*Quantity\s*2/);
  await expect(standardUser.equipmentWizard.deliveryReviewRegion, 'The standard user sees the item, quantity, delivery, address, priority and reason on the review.').toContainText(`Ship to an address${'Address'}${deliveryAddress}`);
  await expect(standardUser.equipmentWizard.priorityAndReasonReviewRegion, 'The standard user sees the item, quantity, delivery, address, priority and reason on the review.').toContainText(/Priority\s*High/);
  await expect(standardUser.equipmentWizard.priorityAndReasonReviewRegion, 'The standard user sees the item, quantity, delivery, address, priority and reason on the review.').toContainText(monitorRequestReason);
});

Given('the standard user has chosen Figma for 3 seats over 1 year in a software request', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestSoftwareButton.click();
  await standardUser.softwareWizard.softwareSelect.selectOption('Figma');
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.oneYearLicenseRadio.check();
  await standardUser.softwareWizard.seatsInput.fill('3');
  await standardUser.softwareWizard.nextButton.click();
  await expect(standardUser.softwareWizard.progressText).toHaveText('Step 3 of 4');
});

When('the standard user goes back to the license step', async ({ standardUser }) => {
  await standardUser.softwareWizard.backButton.click();
});

Then('the standard user still sees 1 year and 3 seats chosen', async ({ standardUser }) => {
  await expect(standardUser.softwareWizard.oneYearLicenseRadio, 'The standard user still sees 1 year and 3 seats chosen.').toBeChecked();
  await expect(standardUser.softwareWizard.seatsInput, 'The standard user still sees 1 year and 3 seats chosen.').toHaveValue('3');
});

Given('the standard user has reached the review of a software request for Figma, 3 seats over 1 year', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestSoftwareButton.click();
  await standardUser.softwareWizard.softwareSelect.selectOption('Figma');
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.oneYearLicenseRadio.check();
  await standardUser.softwareWizard.seatsInput.fill('3');
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.reasonTextarea.fill(softwareRequestReason);
  await standardUser.softwareWizard.nextButton.click();
  await expect(standardUser.softwareWizard.softwareReviewRegion).toContainText(/Software\s*Figma/);
});

When('the standard user changes the software to Miro from the review', async ({ standardUser }) => {
  await standardUser.softwareWizard.editSoftwareButton.click();
  await standardUser.softwareWizard.softwareSelect.selectOption('Miro');
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.nextButton.click();
});

Then('the standard user sees Miro on the review', async ({ standardUser }) => {
  await expect(standardUser.softwareWizard.softwareReviewRegion, 'The standard user sees Miro on the review.').toContainText(/Software\s*Miro/);
});

Given('the standard user has changed a reviewed software request from Figma to Miro, keeping 3 seats over 1 year', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestSoftwareButton.click();
  await standardUser.softwareWizard.softwareSelect.selectOption('Figma');
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.oneYearLicenseRadio.check();
  await standardUser.softwareWizard.seatsInput.fill('3');
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.reasonTextarea.fill(softwareRequestReason);
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.editSoftwareButton.click();
  await standardUser.softwareWizard.softwareSelect.selectOption('Miro');
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.nextButton.click();
  await standardUser.softwareWizard.nextButton.click();
  await expect(standardUser.softwareWizard.softwareReviewRegion).toContainText(/Software\s*Miro/);
});

When('the standard user submits the request', async ({ standardUser }) => {
  await standardUser.requestWizard.submitButton.click();
});

Then("the standard user's request is for Miro over 1 year, with 3 seats", async ({ standardUser }) => {
  await standardUser.requestWizard.viewRequestButton.click();
  await expect(standardUser.requestPage.heading, "The standard user's request is for Miro over 1 year, with 3 seats.").toHaveText(/^REQ-\d{4,} Miro \(1 year\)$/);
  await expect(standardUser.requestPage.seatsValue, "The standard user's request is for Miro over 1 year, with 3 seats.").toHaveText('3');
});

When("the standard user moves on from an equipment request's first step without choosing an item", async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestEquipmentButton.click();
  await standardUser.equipmentWizard.nextButton.click();
});

Then('the standard user is told to choose an item', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.itemSelect, 'The standard user is told to choose an item.').toHaveAccessibleErrorMessage('Choose an item.');
});

Then('the standard user stays on the first step', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.progressText, 'The standard user stays on the first step.').toHaveText('Step 1 of 4');
});

Given('the standard user has chosen 2 monitors in an equipment request', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestEquipmentButton.click();
  await standardUser.equipmentWizard.itemSelect.selectOption('Monitor');
  await standardUser.equipmentWizard.quantityInput.fill('2');
  await standardUser.equipmentWizard.nextButton.click();
  await expect(standardUser.equipmentWizard.progressText).toHaveText('Step 2 of 4');
});

When('the standard user chooses shipping to an address without entering one', async ({ standardUser }) => {
  await standardUser.equipmentWizard.shipToAnAddressRadio.check();
  await standardUser.equipmentWizard.nextButton.click();
});

Then('the standard user is told to enter the full delivery address', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.deliveryAddressTextarea, 'The standard user is told to enter the full delivery address.').toHaveAccessibleErrorMessage('Enter the full delivery address.');
});

When('the standard user asks for administrator access to the production database', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestAccessButton.click();
  await standardUser.accessWizard.systemSelect.selectOption('Production database');
  await standardUser.accessWizard.administratorAccessRadio.check();
});

Then('the standard user sees a Security review step added, making 4 steps', async ({ standardUser }) => {
  await expect(standardUser.accessWizard.progressText, 'The standard user sees a Security review step added, making 4 steps.').toHaveText('Step 1 of 4');
  await expect(standardUser.accessWizard.stepsList, 'The standard user sees a Security review step added, making 4 steps.').toContainText('Security review');
});

Given('the standard user is asking for administrator access to the production database', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestAccessButton.click();
  await standardUser.accessWizard.systemSelect.selectOption('Production database');
  await standardUser.accessWizard.administratorAccessRadio.check();
  await standardUser.accessWizard.nextButton.click();
  await expect(standardUser.accessWizard.securityReasonTextarea).toBeVisible();
});

When('the standard user moves on from the security review without filling it in', async ({ standardUser }) => {
  await standardUser.accessWizard.nextButton.click();
});

Then('the standard user is told to explain in at least 20 characters why they need administrator access', async ({ standardUser }) => {
  await expect(standardUser.accessWizard.securityReasonTextarea, 'The standard user is told to explain in at least 20 characters why they need administrator access.').toHaveAccessibleErrorMessage('Explain in at least 20 characters why you need administrator access.');
});

Then("the standard user is told to confirm they've completed security training", async ({ standardUser }) => {
  await expect(standardUser.accessWizard.trainingCompletedCheckbox, "The standard user is told to confirm they've completed security training.").toHaveAccessibleErrorMessage("Confirm that you've completed security training.");
});

Given('the standard user has filled in an administrator access request, security review included', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestAccessButton.click();
  await standardUser.accessWizard.systemSelect.selectOption('Production database');
  await standardUser.accessWizard.administratorAccessRadio.check();
  await standardUser.accessWizard.nextButton.click();
  await standardUser.accessWizard.securityReasonTextarea.fill('I rotate the database credentials during the monthly maintenance window.');
  await standardUser.accessWizard.trainingCompletedCheckbox.check();
  await standardUser.accessWizard.nextButton.click();
  await standardUser.accessWizard.reasonTextarea.fill('Credential rotation is part of my on-call duties.');
  await standardUser.accessWizard.nextButton.click();
  await expect(standardUser.accessWizard.submitButton).toBeVisible();
});

Then("the standard user's request is for administrator access, with security training completed", async ({ standardUser }) => {
  await standardUser.requestWizard.viewRequestButton.click();
  await expect(standardUser.requestPage.accessLevelValue, "The standard user's request is for administrator access, with security training completed.").toHaveText('Administrator');
  await expect(standardUser.requestPage.securityTrainingValue, "The standard user's request is for administrator access, with security training completed.").toHaveText('Completed');
});

Given('the standard user has chosen a laptop in an equipment request', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestEquipmentButton.click();
  await standardUser.equipmentWizard.itemSelect.selectOption('Laptop');
  await expect(standardUser.equipmentWizard.itemSelect).toHaveValue('Laptop');
});

When('the standard user cancels the unfinished request', async ({ standardUser }) => {
  await standardUser.equipmentWizard.cancelButton.click();
});

Then('the standard user is asked whether to discard the request', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.discardQuestionHeading, 'The standard user is asked whether to discard the request.').toBeVisible();
  await expect(standardUser.equipmentWizard.keepEditingButton, 'The standard user is asked whether to discard the request.').toBeVisible();
  await expect(standardUser.equipmentWizard.discardButton, 'The standard user is asked whether to discard the request.').toBeVisible();
});

Given('the standard user has been asked whether to discard an equipment request for a laptop', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestEquipmentButton.click();
  await standardUser.equipmentWizard.itemSelect.selectOption('Laptop');
  await standardUser.equipmentWizard.cancelButton.click();
  await expect(standardUser.equipmentWizard.discardQuestionHeading).toBeVisible();
});

When('the standard user keeps editing', async ({ standardUser }) => {
  await standardUser.equipmentWizard.keepEditingButton.click();
});

Then('the standard user still sees the laptop chosen', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.itemSelect, 'The standard user still sees the laptop chosen.').toHaveValue('Laptop');
});

Given('the standard user has discarded an equipment request for a laptop', async ({ standardUser }) => {
  await standardUser.navbarPage.newRequestLink.click();
  await standardUser.newRequestPage.requestEquipmentButton.click();
  await standardUser.equipmentWizard.itemSelect.selectOption('Laptop');
  await standardUser.equipmentWizard.closeButton.click();
  await standardUser.equipmentWizard.discardButton.click();
  await expect(standardUser.equipmentWizard.dialog).toBeHidden();
});

When('the standard user starts a new equipment request', async ({ standardUser }) => {
  await standardUser.newRequestPage.requestEquipmentButton.click();
});

Then('the standard user sees the wizard start again at its first step, with no item chosen', async ({ standardUser }) => {
  await expect(standardUser.equipmentWizard.progressText, 'The standard user sees the wizard start again at its first step, with no item chosen.').toHaveText('Step 1 of 4');
  await expect(standardUser.equipmentWizard.itemSelect, 'The standard user sees the wizard start again at its first step, with no item chosen.').toHaveValue('');
});
