Feature: Products
  Everyone can search, filter, sort, export and page through the product list.

  @regression @SC-003
  Scenario: Searching finds products by name
    When the standard user searches the products for "lamp"
    Then the standard user sees only LED Desk Lamp and LED Headlamp listed
    And the standard user sees the search kept in the page's address

  @regression @SC-003
  Scenario: Clearing the filters empties the search
    Given the standard user has searched the products for "lamp"
    When the standard user clears the filters
    Then the standard user sees the search emptied

  @regression @SC-003
  Scenario: Filters narrow the list by category and status
    When the standard user filters the products to active Toys & Games
    Then the standard user sees 9 products listed

  @regression @SC-003
  Scenario: Low stock only narrows the list to products that need restocking
    Given the standard user has filtered the products to active Toys & Games
    When the standard user narrows the list to low stock only
    Then the standard user sees only Remote Control Car and Stunt Kite listed

  @regression @SC-003
  Scenario: A minimum price narrows the list
    Given the standard user has filtered the products to active, low-stock Toys & Games
    When the standard user sets a minimum price of $30
    Then the standard user sees only Remote Control Car listed

  @regression @SC-004
  Scenario Outline: Sorting by price puts the <order> price first
    Given the standard user is looking at the Electronics products
    When the standard user sorts them by price, <order> first
    Then the standard user sees "<product>" at <price> first

    Examples:
      | order   | product              | price   |
      | highest | 27-inch Monitor      | $279.00 |
      | lowest  | USB-C Charging Cable | $12.99  |

  @regression @SC-004
  Scenario: Exporting saves the listed products as a CSV file
    Given the standard user is looking at the Electronics products
    When the standard user exports them as CSV
    Then the standard user gets a file named products-<today's date>.csv
    And the standard user's file has a heading row and a row for each of the 10 products

  @regression @SC-004
  Scenario: The list pages through 25 products at a time
    Given the standard user is showing 25 products per page
    When the standard user moves to the next page
    Then the standard user sees products 26 to 50 of the total
    And the standard user sees page 2 marked as the current page
