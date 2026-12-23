import { BasePage, type Locator, type Page } from 'our-test-package';

export class RejectDialog extends BasePage {
  readonly dialog: Locator;
  readonly noteOrReasonTextarea: Locator;
  readonly confirmButton: Locator;

  constructor(page: Page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: /^Reject REQ-/ });
    this.noteOrReasonTextarea = this.dialog.getByLabel('Reason');
    this.confirmButton = this.dialog.getByRole('button', { name: 'Reject', exact: true });
  }
}
