import { expect, Then, When } from 'our-test-package';

When('the standard user opens the Products page', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
});

Then("the standard user isn't offered a way to add a product", async ({ standardUser }) => {
  await expect(standardUser.productsPage.firstProductRow, "The standard user isn't offered a way to add a product.").toBeVisible();
  await expect(standardUser.productsPage.newProductLink, "The standard user isn't offered a way to add a product.").toHaveCount(0);
});

Then("the standard user isn't offered the activity log", async ({ standardUser }) => {
  await expect(standardUser.navbarPage.productsLink, "The standard user isn't offered the activity log.").toBeVisible();
  await expect(standardUser.navbarPage.activityLogLink, "The standard user isn't offered the activity log.").toHaveCount(0);
});

When('the standard user views the Adjustable Dumbbells product', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.adjustableDumbbellsLink.click();
});

Then('the standard user sees its SKU, SPO-1002', async ({ standardUser }) => {
  await expect(standardUser.productPage.skuValue, 'The standard user sees its SKU, SPO-1002.').toHaveText('SPO-1002');
});

Then("the standard user isn't offered a way to edit or delete it", async ({ standardUser }) => {
  await expect(standardUser.productPage.skuValue, "The standard user isn't offered a way to edit or delete it.").toBeVisible();
  await expect(standardUser.productPage.editLink, "The standard user isn't offered a way to edit or delete it.").toHaveCount(0);
  await expect(standardUser.productPage.deleteButton, "The standard user isn't offered a way to edit or delete it.").toHaveCount(0);
});

When('the standard user goes to the address \\/products\\/new', async ({ standardUser }) => {
  await standardUser.page.goto('/products/new');
});

Then("the standard user is told they don't have access to the page", async ({ standardUser }) => {
  await expect(standardUser.accessDeniedPage.heading, "The standard user is told they don't have access to the page.").toBeVisible();
});
