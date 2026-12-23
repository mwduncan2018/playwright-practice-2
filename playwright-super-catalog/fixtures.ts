import { type FixturesOf, testWithUsers } from 'our-test-package';

import { AccessDeniedPage } from './pages/access-denied.page';
import { ActivityLogPage } from './pages/activity-log.page';
import { AlertsPage } from './pages/alerts.page';
import { CategoriesPage } from './pages/categories.page';
import { DashboardPage } from './pages/dashboard.page';
import { DeleteCategoryDialog } from './pages/delete-category.dialog';
import { DeleteProductDialog } from './pages/delete-product.dialog';
import { EditCategoryDialog } from './pages/edit-category.dialog';
import { NavbarPage } from './pages/navbar.page';
import { NewCategoryDialog } from './pages/new-category.dialog';
import { ProductFormPage } from './pages/product-form.page';
import { ProductPage } from './pages/product.page';
import { ProductsPage } from './pages/products.page';
import { newTestProduct, type TestProduct } from './test-data';

type SuperCatalogFixtures = {
  testProduct: TestProduct;
};

export const test = testWithUsers({
  users: {
    standardUser: { certificate: 'Test User T001.p12', username: 'standard1', password: process.env.TEST_STANDARD_USER_PASSWORD },
    adminUser: { certificate: 'Test Admin T001.p12', username: 'admin1', password: process.env.TEST_ADMIN_USER_PASSWORD },
    standardSideUser: { certificate: 'Test User T002.p12', username: 'standard2', password: process.env.TEST_STANDARD_SIDE_USER_PASSWORD },
  },
  pageObjects: {
    navbarPage: NavbarPage,
    alertsPage: AlertsPage,
    dashboardPage: DashboardPage,
    productsPage: ProductsPage,
    productFormPage: ProductFormPage,
    productPage: ProductPage,
    deleteProductDialog: DeleteProductDialog,
    categoriesPage: CategoriesPage,
    newCategoryDialog: NewCategoryDialog,
    editCategoryDialog: EditCategoryDialog,
    deleteCategoryDialog: DeleteCategoryDialog,
    activityLogPage: ActivityLogPage,
    accessDeniedPage: AccessDeniedPage,
  },
  visibleWhenSignedIn: (user) => user.navbarPage.userMenuButton,
}).extend<SuperCatalogFixtures>({
  testProduct: async ({}, use) => {
    await use(newTestProduct());
  },
});

declare module 'our-test-package' {
  interface ConsumerFixtures extends FixturesOf<typeof test> {}
}
