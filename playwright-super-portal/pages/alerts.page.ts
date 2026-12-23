import { BasePage, type Locator, type Page } from 'our-test-package';

export class AlertsPage extends BasePage {
  readonly alertMessages: Locator;
  readonly newestAlertMessage: Locator;
  readonly commentPostedAlert: Locator;
  readonly settingsSavedAlert: Locator;
  readonly announcementDeletedAlert: Locator;

  constructor(page: Page) {
    super(page);
    this.alertMessages = page.getByRole('alert');
    this.newestAlertMessage = this.alertMessages.last();
    this.commentPostedAlert = this.alertMessages.filter({ hasText: 'Comment posted.' });
    this.settingsSavedAlert = this.alertMessages.filter({ hasText: 'Settings saved.' });
    this.announcementDeletedAlert = this.alertMessages.filter({ hasText: 'Deleted the announcement.' });
  }
}
