Feature: All requests
  Admins see every request in one table. Each admin chooses which columns it shows, and in what order.

  @regression @SP-011
  Scenario: The table starts with the default columns
    When the admin user opens All requests
    Then the admin user sees the columns Number, Title, Type, Requester, Priority, Status and Submitted, in that order

  @regression @SP-011
  Scenario: Number is always shown, and some columns start hidden
    When the admin user opens the column choices for All requests
    Then the admin user sees Number chosen and locked
    And the admin user sees Needed by, Updated and Decided by not chosen

  @regression @SP-011
  Scenario: An admin chooses and orders the columns
    When the admin user changes the columns to Number, Title, Requester, Priority, Status, Decided by and Submitted
    Then the admin user sees the columns Number, Title, Requester, Priority, Status, Decided by and Submitted, in that order

  @regression @SP-011
  Scenario: Column choices are kept after reloading
    Given the admin user has changed the columns to Number, Title, Requester, Priority, Status, Decided by and Submitted
    When the admin user reloads All requests
    Then the admin user sees the columns Number, Title, Requester, Priority, Status, Decided by and Submitted, in that order

  @regression @SP-011
  Scenario: Cancelling leaves the columns as they were
    Given the admin user has changed the columns to Number, Title, Requester, Priority, Status, Decided by and Submitted
    When the admin user hides Decided by, then cancels
    Then the admin user still sees the Decided by column

  @regression @SP-011
  Scenario: Resetting brings back the default columns
    Given the admin user has changed the columns to Number, Title, Requester, Priority, Status, Decided by and Submitted
    When the admin user resets the columns to the default
    Then the admin user sees the columns Number, Title, Type, Requester, Priority, Status and Submitted, in that order

  @regression @SP-012
  Scenario: A column can be moved down
    When the admin user changes the columns to Number, Title, Type, Priority, Status, Requester, Submitted and Decided by
    Then the admin user sees the columns Number, Title, Type, Priority, Status, Requester, Submitted and Decided by, in that order

  @regression @SP-012
  Scenario: A request waiting for a decision shows no one in Decided by
    Given the standard user has an equipment request awaiting approval
    When the admin user finds the request in All requests
    Then the admin user sees the request listed, with the standard user as its requester
    And the admin user sees it Submitted, with no one in Decided by

  @regression @SP-012
  Scenario: A decided request shows who decided it
    Given the admin user has approved the standard user's equipment request
    When the admin user finds the request in All requests
    Then the admin user sees it Approved, decided by the admin user

  @regression @SP-013
  Scenario: Filtering by requester counts their requests
    When the admin user filters All requests to Standard Four's requests
    Then the admin user sees the first 10 of 13 requests

  @regression @SP-013
  Scenario: The next page shows the rest
    Given the admin user has filtered All requests to Standard Four's requests
    When the admin user moves to the next page
    Then the admin user sees requests 11 to 13 of 13
    And the admin user sees page 2 marked as the current page

  @regression @SP-013
  Scenario: Filters combine
    Given the admin user has filtered All requests to Standard Four's requests
    When the admin user narrows them to submitted requests
    Then the admin user sees only REQ-1098, Customer CRM: Read only

  @regression @SP-013
  Scenario: Clearing the filters shows every request again
    Given the admin user has filtered All requests to Standard Four's submitted requests
    When the admin user clears the filters
    Then the admin user sees the filters back at Everyone and All statuses
    And the admin user sees the first 10 of all the requests

  Rule: Only admins see all requests

    @regression @SP-014
    Scenario: Standard users aren't offered All requests
      When the standard user opens Home
      Then the standard user isn't offered All requests in the menu

    @regression @SP-014
    Scenario: Standard users can't open All requests by its address
      When the standard user goes to the address /all-requests
      Then the standard user is told they don't have access to the page
