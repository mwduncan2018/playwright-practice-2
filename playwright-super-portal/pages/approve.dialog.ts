import { BasePage, type Locator, type Page } from 'our-test-package';

export class ApproveDialog extends BasePage {
  readonly dialog: Locator;
  readonly noteOrReasonTextarea: Locator;
  readonly confirmButton: Locator;

  constructor(page: Page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: /^Approve REQ-/ });
    this.noteOrReasonTextarea = this.dialog.getByLabel('Note for the requester (optional)');
    this.confirmButton = this.dialog.getByRole('button', { name: 'Approve', exact: true });
  }
}
