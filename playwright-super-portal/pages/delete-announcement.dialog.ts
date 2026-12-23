import { BasePage, type Locator, type Page } from 'our-test-package';

export class DeleteAnnouncementDialog extends BasePage {
  readonly dialog: Locator;
  readonly confirmButton: Locator;
  readonly dismissButton: Locator;

  constructor(page: Page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: 'Delete announcement' });
    this.confirmButton = this.dialog.getByRole('button', { name: 'Delete', exact: true });
    this.dismissButton = this.dialog.getByRole('button', { name: 'Cancel', exact: true });
  }
}
