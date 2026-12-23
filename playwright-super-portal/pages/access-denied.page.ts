import { BasePage, type Locator, type Page } from 'our-test-package';

export class AccessDeniedPage extends BasePage {
  readonly heading: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: "You don't have access to this page" });
  }
}
