Feature: Dashboard
  The Dashboard sums up the catalog and leads to the products that need restocking.

  @smoke @SC-002
  Scenario: The Dashboard counts the catalog
    When the standard user opens the Dashboard
    Then the standard user sees counts of products, active products, low-stock products, categories and suppliers
    And the standard user sees 8 suppliers counted
    And the standard user sees the browser tab titled "Dashboard · Super Catalog"

  @smoke @SC-002
  Scenario: The Dashboard lists the low-stock products
    When the standard user asks the Dashboard for every low-stock product
    Then the standard user sees the products filtered to low stock only
    And the standard user sees a Low badge on every product listed
