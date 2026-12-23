import { BasePage, type Locator, type Page } from 'our-test-package';

export class CancelRequestDialog extends BasePage {
  readonly dialog: Locator;
  readonly confirmButton: Locator;
  readonly dismissButton: Locator;

  constructor(page: Page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: 'Cancel request' });
    this.confirmButton = this.dialog.getByRole('button', { name: 'Cancel request', exact: true });
    this.dismissButton = this.dialog.getByRole('button', { name: 'Keep request', exact: true });
  }
}
