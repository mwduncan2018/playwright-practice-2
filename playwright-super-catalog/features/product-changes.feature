Feature: Product changes
  Admins add products, change them, add photos and delete them. The activity log records each change.

  @smoke @SC-005
  Scenario: An admin adds a product
    When the admin user adds a new product
    Then the admin user is told the product was created
    And the admin user sees the product's page with the details entered
    And the admin user sees that they created the product

  @smoke @SC-005
  Scenario: A new product can be found by its SKU
    Given the admin user has added a product
    When the admin user searches the products for its SKU
    Then the admin user sees only that product listed

  @regression @SC-007
  Scenario: An admin changes a product's price and stock
    Given the admin user has added a product priced at $19.99 with 25 in stock
    When the admin user changes the product's price to $24.50 and its stock to 3
    Then the admin user is told the changes were saved
    And the admin user sees the product at $24.50 with 3 in stock, marked Low stock

  @regression @SC-007
  Scenario: An admin adds a photo to a product
    Given the admin user has added a product
    When the admin user adds a photo to the product
    Then the admin user sees the product's photo

  @regression @SC-007
  Scenario: The activity log records what changed
    Given the admin user has changed a product's price from $19.99 to $24.50 and its stock from 25 to 3
    When the admin user looks at the product entries in the activity log
    Then the admin user sees an Updated entry for the product saying "Price: 19.99 → 24.50; Stock: 25 → 3"

  @regression @SC-008
  Scenario: Deleting a product asks for confirmation
    Given the admin user has added a product
    When the admin user starts to delete the product
    Then the admin user is asked to confirm deleting the product

  @regression @SC-008
  Scenario: Cancelling keeps the product
    Given the admin user has added a product
    When the admin user cancels deleting the product
    Then the admin user still sees the product

  @regression @SC-008
  Scenario: An admin deletes a product
    Given the admin user has added a product
    When the admin user deletes the product
    Then the admin user is told the product was deleted
    And the admin user can no longer find the product

  Rule: A product needs valid details

    @regression @SC-006
    Scenario: A product needs a SKU, name, category and price
      When the admin user tries to add a product without entering anything
      Then the admin user is told a SKU, name, category and price are needed

    @regression @SC-006
    Scenario: A SKU can't be used twice
      When the admin user adds a product with a SKU another product already uses
      Then the admin user is told the SKU is taken
      And the admin user's product isn't saved

    @regression @SC-006
    Scenario: Stock can't be below 0
      When the admin user adds a product with stock below 0
      Then the admin user is told stock must be a whole number, 0 or more
