import { BasePage, type Locator, type Page } from 'our-test-package';

export class NewRequestPage extends BasePage {
  readonly requestEquipmentButton: Locator;
  readonly requestSoftwareButton: Locator;
  readonly requestAccessButton: Locator;

  constructor(page: Page) {
    super(page);
    this.requestEquipmentButton = page.getByRole('button', { name: 'Request equipment' });
    this.requestSoftwareButton = page.getByRole('button', { name: 'Request software' });
    this.requestAccessButton = page.getByRole('button', { name: 'Request access' });
  }
}
