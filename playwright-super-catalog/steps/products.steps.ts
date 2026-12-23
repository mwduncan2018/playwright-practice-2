import { readFile } from 'node:fs/promises';

import { type Download, expect, Given, Then, When } from 'our-test-package';

When('the standard user searches the products for "lamp"', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.searchInput.fill('lamp');
});

Then('the standard user sees only LED Desk Lamp and LED Headlamp listed', async ({ standardUser }) => {
  await expect(standardUser.productsPage.productNameLinks, 'The standard user sees only LED Desk Lamp and LED Headlamp listed.').toHaveText(['LED Desk Lamp', 'LED Headlamp']);
});

Then("the standard user sees the search kept in the page's address", async ({ standardUser }) => {
  await expect(standardUser.page, "The standard user sees the search kept in the page's address.").toHaveURL(/search=lamp/);
});

Given('the standard user has searched the products for "lamp"', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.searchInput.fill('lamp');
  await expect(standardUser.page).toHaveURL(/search=lamp/);
});

When('the standard user clears the filters', async ({ standardUser }) => {
  await standardUser.productsPage.clearFiltersButton.click();
});

Then('the standard user sees the search emptied', async ({ standardUser }) => {
  await expect(standardUser.productsPage.searchInput, 'The standard user sees the search emptied.').toHaveValue('');
});

When('the standard user filters the products to active Toys & Games', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.categorySelect.selectOption('Toys & Games');
  await standardUser.productsPage.statusSelect.selectOption('Active');
});

Then('the standard user sees 9 products listed', async ({ standardUser }) => {
  await expect(standardUser.productsPage.summaryText, 'The standard user sees 9 products listed.').toHaveText('Showing 1–9 of 9 products');
});

Given('the standard user has filtered the products to active Toys & Games', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.categorySelect.selectOption('Toys & Games');
  await standardUser.productsPage.statusSelect.selectOption('Active');
  await expect(standardUser.productsPage.summaryText).toHaveText('Showing 1–9 of 9 products');
});

When('the standard user narrows the list to low stock only', async ({ standardUser }) => {
  await standardUser.productsPage.lowStockOnlyCheckbox.check();
});

Then('the standard user sees only Remote Control Car and Stunt Kite listed', async ({ standardUser }) => {
  await expect(standardUser.productsPage.productNameLinks, 'The standard user sees only Remote Control Car and Stunt Kite listed.').toHaveText(['Remote Control Car', 'Stunt Kite']);
});

Given('the standard user has filtered the products to active, low-stock Toys & Games', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.categorySelect.selectOption('Toys & Games');
  await standardUser.productsPage.statusSelect.selectOption('Active');
  await standardUser.productsPage.lowStockOnlyCheckbox.check();
  await expect(standardUser.productsPage.productNameLinks).toHaveText(['Remote Control Car', 'Stunt Kite']);
});

When('the standard user sets a minimum price of $30', async ({ standardUser }) => {
  await standardUser.productsPage.minPriceInput.fill('30');
});

Then('the standard user sees only Remote Control Car listed', async ({ standardUser }) => {
  await expect(standardUser.productsPage.productNameLinks, 'The standard user sees only Remote Control Car listed.').toHaveText(['Remote Control Car']);
});

Given('the standard user is looking at the Electronics products', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.categorySelect.selectOption('Electronics');
  await expect(standardUser.productsPage.summaryText).toHaveText('Showing 1–10 of 10 products');
});

When('the standard user sorts them by price, highest first', async ({ standardUser }) => {
  await standardUser.productsPage.sortBy('Price');
  await expect(standardUser.productsPage.columnHeader('Price')).toHaveAttribute('aria-sort', 'ascending');
  await standardUser.productsPage.sortBy('Price');
  await expect(standardUser.productsPage.columnHeader('Price')).toHaveAttribute('aria-sort', 'descending');
});

When('the standard user sorts them by price, lowest first', async ({ standardUser }) => {
  await standardUser.productsPage.sortBy('Price');
  await expect(standardUser.productsPage.columnHeader('Price')).toHaveAttribute('aria-sort', 'ascending');
});

Then('the standard user sees {string} at {word} first', async ({ standardUser }, productName: string, productPrice: string) => {
  await expect(standardUser.productsPage.firstProductRow, `The standard user sees "${productName}" at ${productPrice} first.`).toContainText(productName);
  await expect(standardUser.productsPage.firstProductRow, `The standard user sees "${productName}" at ${productPrice} first.`).toContainText(productPrice);
});

When('the standard user exports them as CSV', async ({ standardUser, scenarioContext }) => {
  const downloadPromise = standardUser.page.waitForEvent('download');
  await standardUser.productsPage.exportCsvButton.click();
  const csvDownload = await downloadPromise;
  scenarioContext.set('csvDownload', csvDownload);
});

Then("the standard user gets a file named products-<today's date>.csv", async ({ scenarioContext }) => {
  const csvDownload = scenarioContext.get('csvDownload') as Download;
  const todaysDate = new Date().toISOString().slice(0, 10);
  expect(csvDownload.suggestedFilename(), "The standard user gets a file named products-<today's date>.csv.").toBe(`products-${todaysDate}.csv`);
});

Then("the standard user's file has a heading row and a row for each of the 10 products", async ({ scenarioContext }) => {
  const csvDownload = scenarioContext.get('csvDownload') as Download;
  const csvLines = (await readFile(await csvDownload.path(), 'utf8')).trim().split('\n');
  expect(csvLines[0], "The standard user's file has a heading row and a row for each of the 10 products.").toMatch(/^SKU,Name,Category/);
  expect(csvLines, "The standard user's file has a heading row and a row for each of the 10 products.").toHaveLength(11);
});

Given('the standard user is showing 25 products per page', async ({ standardUser }) => {
  await standardUser.navbarPage.productsLink.click();
  await standardUser.productsPage.rowsPerPageSelect.selectOption('25');
  await expect(standardUser.productsPage.summaryText).toHaveText(/^Showing 1–25 of /);
});

When('the standard user moves to the next page', async ({ standardUser }) => {
  await standardUser.productsPage.nextPageButton.click();
});

Then('the standard user sees products 26 to 50 of the total', async ({ standardUser }) => {
  await expect(standardUser.productsPage.summaryText, 'The standard user sees products 26 to 50 of the total.').toHaveText(/^Showing 26–50 of \d+ products$/);
});

Then('the standard user sees page 2 marked as the current page', async ({ standardUser }) => {
  await expect(standardUser.productsPage.currentPageNumber(2), 'The standard user sees page 2 marked as the current page.').toBeVisible();
});
