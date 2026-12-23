import { type FixturesOf, testWithUsers } from 'our-test-package';

import { AccessDeniedPage } from './pages/access-denied.page';
import { AccessRequestWizard } from './pages/access-request.wizard';
import { AlertsPage } from './pages/alerts.page';
import { AllRequestsPage } from './pages/all-requests.page';
import { AnnouncementPage } from './pages/announcement.page';
import { AnnouncementWizard } from './pages/announcement.wizard';
import { AnnouncementsPage } from './pages/announcements.page';
import { ApprovalsPage } from './pages/approvals.page';
import { ApproveDialog } from './pages/approve.dialog';
import { CancelRequestDialog } from './pages/cancel-request.dialog';
import { ColumnsDialog } from './pages/columns.dialog';
import { DeleteAnnouncementDialog } from './pages/delete-announcement.dialog';
import { EquipmentRequestWizard } from './pages/equipment-request.wizard';
import { HomePage } from './pages/home.page';
import { MyRequestsPage } from './pages/my-requests.page';
import { NavbarPage } from './pages/navbar.page';
import { NewRequestPage } from './pages/new-request.page';
import { RejectDialog } from './pages/reject.dialog';
import { RequestPage } from './pages/request.page';
import { RequestWizard } from './pages/request.wizard';
import { SettingsPage } from './pages/settings.page';
import { SoftwareRequestWizard } from './pages/software-request.wizard';

export const test = testWithUsers({
  users: {
    standardUser: { certificate: 'Test User T001.p12', username: 'standard1', password: process.env.TEST_STANDARD_USER_PASSWORD },
    adminUser: { certificate: 'Test Admin T001.p12', username: 'admin1', password: process.env.TEST_ADMIN_USER_PASSWORD },
    standardSideUser: { certificate: 'Test User T002.p12', username: 'standard2', password: process.env.TEST_STANDARD_SIDE_USER_PASSWORD },
  },
  pageObjects: {
    navbarPage: NavbarPage,
    alertsPage: AlertsPage,
    homePage: HomePage,
    newRequestPage: NewRequestPage,
    equipmentWizard: EquipmentRequestWizard,
    softwareWizard: SoftwareRequestWizard,
    accessWizard: AccessRequestWizard,
    requestWizard: RequestWizard,
    myRequestsPage: MyRequestsPage,
    requestPage: RequestPage,
    cancelRequestDialog: CancelRequestDialog,
    approvalsPage: ApprovalsPage,
    approveDialog: ApproveDialog,
    rejectDialog: RejectDialog,
    allRequestsPage: AllRequestsPage,
    columnsDialog: ColumnsDialog,
    announcementsPage: AnnouncementsPage,
    announcementWizard: AnnouncementWizard,
    announcementPage: AnnouncementPage,
    deleteAnnouncementDialog: DeleteAnnouncementDialog,
    settingsPage: SettingsPage,
    accessDeniedPage: AccessDeniedPage,
  },
  visibleWhenSignedIn: (user) => user.navbarPage.userMenuButton,
});


declare module 'our-test-package' {
  interface ConsumerFixtures extends FixturesOf<typeof test> {}
}