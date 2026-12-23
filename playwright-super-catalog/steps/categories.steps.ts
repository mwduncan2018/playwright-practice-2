import { addCategory } from '../support/catalog-api';
import { expect, Given, Then, When } from 'our-test-package';
import { newTestCategory, type TestCategory } from '../test-data';

Given('a category name no other category uses', async ({ scenarioContext }) => {
  const testCategory = newTestCategory();
  scenarioContext.set('testCategory', testCategory);
});

When('the admin user adds a category with that name', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await adminUser.navbarPage.categoriesLink.click();
  await adminUser.categoriesPage.newCategoryButton.click();
  await adminUser.newCategoryDialog.nameInput.fill(testCategory.name);
  await adminUser.newCategoryDialog.saveButton.click();
});

Then('the admin user is told the category was created', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await expect(adminUser.alertsPage.newestAlertMessage, 'The admin user is told the category was created.').toContainText(`Created the ${testCategory.name} category.`);
});

Then('the admin user sees the category listed with 0 products', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await expect(adminUser.categoriesPage.productCountLink(testCategory.name), 'The admin user sees the category listed with 0 products.').toHaveText('0');
});

Given('the admin user has added a category', async ({ adminUser, scenarioContext }) => {
  const testCategory = newTestCategory();
  scenarioContext.set('testCategory', testCategory);
  await addCategory(adminUser.page.request, testCategory.name);
});

When('the admin user renames the category', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await adminUser.navbarPage.categoriesLink.click();
  await adminUser.categoriesPage.editButton(testCategory.name).click();
  await adminUser.editCategoryDialog.nameInput.fill(testCategory.newName);
  await adminUser.editCategoryDialog.saveButton.click();
});

Then('the admin user sees the category listed under its new name', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await expect(adminUser.categoriesPage.categoryRow(testCategory.newName), 'The admin user sees the category listed under its new name.').toBeVisible();
});

When('the admin user renames the category to Electronics', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await adminUser.navbarPage.categoriesLink.click();
  await adminUser.categoriesPage.editButton(testCategory.name).click();
  await adminUser.editCategoryDialog.nameInput.fill('Electronics');
  await adminUser.editCategoryDialog.saveButton.click();
});

Then('the admin user is told a category named Electronics already exists', async ({ adminUser }) => {
  await expect(adminUser.editCategoryDialog.dialog, 'The admin user is told a category named Electronics already exists.').toContainText('A category named Electronics already exists.');
});

When('the admin user deletes the Electronics category', async ({ adminUser }) => {
  await adminUser.navbarPage.categoriesLink.click();
  await adminUser.categoriesPage.deleteButton('Electronics').click();
  await adminUser.deleteCategoryDialog.confirmButton.click();
});

Then("the admin user is told Electronics has products, so it can't be deleted", async ({ adminUser }) => {
  await expect(adminUser.deleteCategoryDialog.problemAlert, "The admin user is told Electronics has products, so it can't be deleted.").toHaveText("Electronics has 10 products, so it can't be deleted. Move or delete them first.");
});

When('the admin user deletes the category', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await adminUser.navbarPage.categoriesLink.click();
  await adminUser.categoriesPage.deleteButton(testCategory.name).click();
  await adminUser.deleteCategoryDialog.confirmButton.click();
});

Then('the admin user is told the category was deleted', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await expect(adminUser.alertsPage.newestAlertMessage, 'The admin user is told the category was deleted.').toContainText(`Deleted the ${testCategory.name} category.`);
});

Then('the admin user no longer sees the category listed', async ({ adminUser, scenarioContext }) => {
  const testCategory = scenarioContext.get('testCategory') as TestCategory;
  await expect(adminUser.categoriesPage.categoryRow('Electronics'), 'The admin user no longer sees the category listed.').toBeVisible();
  await expect(adminUser.categoriesPage.categoryRow(testCategory.name), 'The admin user no longer sees the category listed.').toHaveCount(0);
});
