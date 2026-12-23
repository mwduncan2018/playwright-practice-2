import { addProduct, changeProduct } from '../support/catalog-api';
import { accounts } from '../support/accounts';
import { expect, Given, Then, When } from 'our-test-package';
import { PRODUCT_IMAGE } from '../test-data';

When('the admin user adds a new product', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.newProductLink.click();
  await adminUser.productFormPage.skuInput.fill(testProduct.sku);
  await adminUser.productFormPage.nameInput.fill(testProduct.name);
  await adminUser.productFormPage.categorySelect.selectOption(testProduct.category);
  await adminUser.productFormPage.supplierSelect.selectOption(testProduct.supplier);
  await adminUser.productFormPage.priceInput.fill(testProduct.price);
  await adminUser.productFormPage.stockInput.fill(testProduct.stock);
  await adminUser.productFormPage.draftStatusRadio.check();
  await adminUser.productFormPage.createButton.click();
});

Then('the admin user is told the product was created', async ({ adminUser, testProduct }) => {
  await expect(adminUser.alertsPage.newestAlertMessage, 'The admin user is told the product was created.').toContainText(`Created ${testProduct.sku} ${testProduct.name}.`);
});

Then("the admin user sees the product's page with the details entered", async ({ adminUser, testProduct }) => {
  await expect(adminUser.productPage.priceValue, "The admin user sees the product's page with the details entered.").toHaveText(`$${testProduct.price}`);
  await expect(adminUser.productPage.stockValue, "The admin user sees the product's page with the details entered.").toHaveText(testProduct.stock);
  await expect(adminUser.productPage.statusValue, "The admin user sees the product's page with the details entered.").toHaveText('Draft');
  await expect(adminUser.productPage.supplierValue, "The admin user sees the product's page with the details entered.").toHaveText(testProduct.supplier);
});

Then('the admin user sees that they created the product', async ({ adminUser }) => {
  await expect(adminUser.productPage.createdValue, 'The admin user sees that they created the product.').toContainText(`by ${accounts.adminUser.name}`);
});

Given('the admin user has added a product', async ({ adminUser, testProduct }) => {
  await addProduct(adminUser.page.request, testProduct);
});

When('the admin user searches the products for its SKU', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.searchInput.fill(testProduct.sku);
});

Then('the admin user sees only that product listed', async ({ adminUser, testProduct }) => {
  await expect(adminUser.productsPage.productRow(testProduct.sku), 'The admin user sees only that product listed.').toBeVisible();
  await expect(adminUser.productsPage.productRows, 'The admin user sees only that product listed.').toHaveCount(1);
});

Given('the admin user has added a product priced at $19.99 with 25 in stock', async ({ adminUser, testProduct }) => {
  await addProduct(adminUser.page.request, { ...testProduct, price: '19.99', stock: '25' });
});

When("the admin user changes the product's price to $24.50 and its stock to 3", async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.searchInput.fill(testProduct.sku);
  await adminUser.productsPage.productLink(testProduct.name).click();
  await adminUser.productPage.editLink.click();
  await adminUser.productFormPage.priceInput.fill('24.50');
  await adminUser.productFormPage.stockInput.fill('3');
  await adminUser.productFormPage.saveButton.click();
});

Then('the admin user is told the changes were saved', async ({ adminUser, testProduct }) => {
  await expect(adminUser.alertsPage.newestAlertMessage, 'The admin user is told the changes were saved.').toContainText(`Saved changes to ${testProduct.sku} ${testProduct.name}.`);
});

Then('the admin user sees the product at $24.50 with 3 in stock, marked Low stock', async ({ adminUser }) => {
  await expect(adminUser.productPage.priceValue, 'The admin user sees the product at $24.50 with 3 in stock, marked Low stock.').toHaveText('$24.50');
  await expect(adminUser.productPage.stockValue, 'The admin user sees the product at $24.50 with 3 in stock, marked Low stock.').toHaveText(/^3\s*Low stock$/);
});

When('the admin user adds a photo to the product', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.searchInput.fill(testProduct.sku);
  await adminUser.productsPage.productLink(testProduct.name).click();
  await adminUser.productPage.editLink.click();
  await adminUser.productFormPage.imageInput.setInputFiles(PRODUCT_IMAGE);
  await adminUser.productFormPage.saveButton.click();
});

Then("the admin user sees the product's photo", async ({ adminUser }) => {
  await expect(adminUser.productPage.photoImage, "The admin user sees the product's photo.").toBeVisible();
});

Given("the admin user has changed a product's price from $19.99 to $24.50 and its stock from 25 to 3", async ({ adminUser, testProduct }) => {
  const productId = await addProduct(adminUser.page.request, { ...testProduct, price: '19.99', stock: '25' });
  await changeProduct(adminUser.page.request, productId, { ...testProduct, price: '24.50', stock: '3' });
});

When('the admin user looks at the product entries in the activity log', async ({ adminUser }) => {
  await adminUser.navbarPage.activityLogLink.click();
  await adminUser.activityLogPage.typeSelect.selectOption('Product');
});

Then('the admin user sees an Updated entry for the product saying "Price: 19.99 → 24.50; Stock: 25 → 3"', async ({ adminUser, testProduct }) => {
  await expect(adminUser.activityLogPage.updatedEntryRows(`${testProduct.sku} ${testProduct.name}`), 'The admin user sees an Updated entry for the product saying "Price: 19.99 → 24.50; Stock: 25 → 3".').toContainText(['Price: 19.99 → 24.50; Stock: 25 → 3']);
});

When('the admin user starts to delete the product', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.searchInput.fill(testProduct.sku);
  await adminUser.productsPage.productLink(testProduct.name).click();
  await adminUser.productPage.deleteButton.click();
});

Then('the admin user is asked to confirm deleting the product', async ({ adminUser, testProduct }) => {
  await expect(adminUser.deleteProductDialog.dialog, 'The admin user is asked to confirm deleting the product.').toContainText(`Delete ${testProduct.sku} ${testProduct.name}? This can't be undone.`);
});

When('the admin user cancels deleting the product', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.searchInput.fill(testProduct.sku);
  await adminUser.productsPage.productLink(testProduct.name).click();
  await adminUser.productPage.deleteButton.click();
  await adminUser.deleteProductDialog.cancelButton.click();
});

Then('the admin user still sees the product', async ({ adminUser, testProduct }) => {
  await expect(adminUser.deleteProductDialog.dialog, 'The admin user still sees the product.').toBeHidden();
  await expect(adminUser.productPage.heading, 'The admin user still sees the product.').toHaveText(testProduct.name);
});

When('the admin user deletes the product', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.searchInput.fill(testProduct.sku);
  await adminUser.productsPage.productLink(testProduct.name).click();
  await adminUser.productPage.deleteButton.click();
  await adminUser.deleteProductDialog.confirmButton.click();
});

Then('the admin user is told the product was deleted', async ({ adminUser, testProduct }) => {
  await expect(adminUser.alertsPage.newestAlertMessage, 'The admin user is told the product was deleted.').toContainText(`Deleted ${testProduct.sku} ${testProduct.name}.`);
});

Then('the admin user can no longer find the product', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.searchInput.fill(testProduct.sku);
  await expect(adminUser.productsPage.summaryText, 'The admin user can no longer find the product.').toHaveText('No products match these filters.');
});

When('the admin user tries to add a product without entering anything', async ({ adminUser }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.newProductLink.click();
  await adminUser.productFormPage.createButton.click();
});

Then('the admin user is told a SKU, name, category and price are needed', async ({ adminUser }) => {
  await expect(adminUser.productFormPage.skuInput, 'The admin user is told a SKU, name, category and price are needed.').toHaveAccessibleErrorMessage('Enter a SKU like ABC-1234: three capital letters, a dash and four digits.');
  await expect(adminUser.productFormPage.nameInput, 'The admin user is told a SKU, name, category and price are needed.').toHaveAccessibleErrorMessage('Enter a name.');
  await expect(adminUser.productFormPage.categorySelect, 'The admin user is told a SKU, name, category and price are needed.').toHaveAccessibleErrorMessage('Choose a category.');
  await expect(adminUser.productFormPage.priceInput, 'The admin user is told a SKU, name, category and price are needed.').toHaveAccessibleErrorMessage('Enter a price greater than 0 and no more than 100,000.');
});

When('the admin user adds a product with a SKU another product already uses', async ({ adminUser }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.newProductLink.click();
  await adminUser.productFormPage.skuInput.fill('ELE-1001');
  await adminUser.productFormPage.nameInput.fill('Test product with a duplicate SKU');
  await adminUser.productFormPage.categorySelect.selectOption('Home & Kitchen');
  await adminUser.productFormPage.priceInput.fill('10.00');
  await adminUser.productFormPage.stockInput.fill('0');
  await adminUser.productFormPage.createButton.click();
});

Then('the admin user is told the SKU is taken', async ({ adminUser }) => {
  await expect(adminUser.productFormPage.skuInput, 'The admin user is told the SKU is taken.').toHaveAccessibleErrorMessage('Another product already uses SKU ELE-1001.');
});

Then("the admin user's product isn't saved", async ({ adminUser }) => {
  await expect(adminUser.productFormPage.newProductHeading, "The admin user's product isn't saved.").toBeVisible();
});

When('the admin user adds a product with stock below 0', async ({ adminUser, testProduct }) => {
  await adminUser.navbarPage.productsLink.click();
  await adminUser.productsPage.newProductLink.click();
  await adminUser.productFormPage.skuInput.fill(testProduct.sku);
  await adminUser.productFormPage.nameInput.fill(testProduct.name);
  await adminUser.productFormPage.categorySelect.selectOption(testProduct.category);
  await adminUser.productFormPage.priceInput.fill(testProduct.price);
  await adminUser.productFormPage.stockInput.fill('-1');
  await adminUser.productFormPage.createButton.click();
});

Then('the admin user is told stock must be a whole number, 0 or more', async ({ adminUser }) => {
  await expect(adminUser.productFormPage.stockInput, 'The admin user is told stock must be a whole number, 0 or more.').toHaveAccessibleErrorMessage('Enter a whole number, 0 or more.');
});
