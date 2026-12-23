import { BasePage, type Locator, type Page } from 'our-test-package';

export class DeleteCategoryDialog extends BasePage {
  readonly dialog: Locator;
  readonly confirmButton: Locator;
  readonly cancelButton: Locator;
  readonly okButton: Locator;
  readonly problemAlert: Locator;

  constructor(page: Page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: 'Delete category' });
    this.confirmButton = this.dialog.getByRole('button', { name: 'Delete', exact: true });
    this.cancelButton = this.dialog.getByRole('button', { name: 'Cancel', exact: true });
    this.okButton = this.dialog.getByRole('button', { name: 'OK', exact: true });
    this.problemAlert = this.dialog.getByRole('alert');
  }
}
