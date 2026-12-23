import { BasePage, type Locator, type Page } from 'our-test-package';

export class AnnouncementPage extends BasePage {
  readonly bylineText: Locator;
  readonly audienceBadge: Locator;
  readonly deleteButton: Locator;

  constructor(page: Page) {
    super(page);
    this.bylineText = page.getByTestId('announcement-meta');
    this.audienceBadge = page.getByTestId('announcement-audience');
    this.deleteButton = page.getByRole('main').getByRole('button', { name: 'Delete', exact: true });
  }
}
