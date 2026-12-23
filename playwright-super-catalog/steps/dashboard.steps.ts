import { expect, Then, When } from 'our-test-package';

When('the standard user opens the Dashboard', async ({ standardUser }) => {
  await standardUser.navbarPage.dashboardLink.click();
});

Then('the standard user sees counts of products, active products, low-stock products, categories and suppliers', async ({ standardUser }) => {
  const dashboardCounts = [standardUser.dashboardPage.productsCardNumber, standardUser.dashboardPage.activeProductsCardNumber, standardUser.dashboardPage.lowStockCardNumber, standardUser.dashboardPage.categoriesCardNumber, standardUser.dashboardPage.suppliersCardNumber];
  for (const dashboardCount of dashboardCounts) {
    await expect(dashboardCount, 'The standard user sees counts of products, active products, low-stock products, categories and suppliers.').toHaveText(/^\d+$/);
  }
});

Then('the standard user sees 8 suppliers counted', async ({ standardUser }) => {
  await expect(standardUser.dashboardPage.suppliersCardNumber, 'The standard user sees 8 suppliers counted.').toHaveText('8');
});

Then('the standard user sees the browser tab titled "Dashboard · Super Catalog"', async ({ standardUser }) => {
  await expect(standardUser.page, 'The standard user sees the browser tab titled "Dashboard · Super Catalog".').toHaveTitle('Dashboard · Super Catalog');
});

When('the standard user asks the Dashboard for every low-stock product', async ({ standardUser }) => {
  await standardUser.navbarPage.dashboardLink.click();
  await standardUser.dashboardPage.lowStockLink.click();
});

Then('the standard user sees the products filtered to low stock only', async ({ standardUser }) => {
  await expect(standardUser.productsPage.lowStockOnlyCheckbox, 'The standard user sees the products filtered to low stock only.').toBeChecked();
});

Then('the standard user sees a Low badge on every product listed', async ({ standardUser }) => {
  await expect(standardUser.productsPage.firstProductRow, 'The standard user sees a Low badge on every product listed.').toBeVisible();
  await expect(standardUser.productsPage.productRowsWithoutLowBadge, 'The standard user sees a Low badge on every product listed.').toHaveCount(0);
});
