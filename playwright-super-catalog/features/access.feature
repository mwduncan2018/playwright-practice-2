Feature: Access
  Standard users can look at the catalog but not change it. Only admins see the activity log.

  Rule: Standard users can view but not change

    @smoke @SC-010
    Scenario: Standard users aren't offered ways to change the catalog
      When the standard user opens the Products page
      Then the standard user isn't offered a way to add a product
      And the standard user isn't offered the activity log

    @smoke @SC-010
    Scenario: Standard users can view a product but not change it
      When the standard user views the Adjustable Dumbbells product
      Then the standard user sees its SKU, SPO-1002
      And the standard user isn't offered a way to edit or delete it

    @smoke @SC-010
    Scenario: Standard users can't open the New product form by its address
      When the standard user goes to the address /products/new
      Then the standard user is told they don't have access to the page
