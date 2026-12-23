import { BasePage, type Locator, type Page } from 'our-test-package';

export class NewCategoryDialog extends BasePage {
  readonly dialog: Locator;
  readonly nameInput: Locator;
  readonly descriptionTextarea: Locator;
  readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: 'New category' });
    this.nameInput = this.dialog.getByLabel('Name');
    this.descriptionTextarea = this.dialog.getByLabel('Description');
    this.saveButton = this.dialog.getByRole('button', { name: 'Save' });
  }
}
