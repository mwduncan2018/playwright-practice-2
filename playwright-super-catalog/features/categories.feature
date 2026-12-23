Feature: Categories
  Admins add, rename and delete the categories that products are sorted into.

  @regression @SC-009
  Scenario: An admin adds a category
    Given a category name no other category uses
    When the admin user adds a category with that name
    Then the admin user is told the category was created
    And the admin user sees the category listed with 0 products

  @regression @SC-009
  Scenario: An admin renames a category
    Given the admin user has added a category
    When the admin user renames the category
    Then the admin user sees the category listed under its new name

  Rule: Category names are unique

    @regression @SC-009
    Scenario: A category can't take another category's name
      Given the admin user has added a category
      When the admin user renames the category to Electronics
      Then the admin user is told a category named Electronics already exists

  Rule: Only a category with no products can be deleted

    @regression @SC-009
    Scenario: A category with products isn't deleted
      When the admin user deletes the Electronics category
      Then the admin user is told Electronics has products, so it can't be deleted

    @regression @SC-009
    Scenario: An empty category is deleted
      Given the admin user has added a category
      When the admin user deletes the category
      Then the admin user is told the category was deleted
      And the admin user no longer sees the category listed
