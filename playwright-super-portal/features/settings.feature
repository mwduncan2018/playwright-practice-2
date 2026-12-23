Feature: Settings
  Each user's settings show who they are and set their defaults, such as the priority new requests start with.

  @regression @SP-010 @side-account
  Scenario: Settings show who the user is
    When the standard side user opens their settings
    Then the standard side user sees their username and the role standard

  @regression @SP-010 @side-account
  Scenario: A saved default priority is kept
    When the standard side user saves Urgent as the default priority for new requests
    Then the standard side user is told the settings were saved
    And the standard side user sees Urgent kept as the default priority after reloading the page

  @regression @SP-010 @side-account
  Scenario: New requests start at the default priority
    Given the standard side user's default priority for new requests is Urgent
    When the standard side user reaches the priority step of an access request
    Then the standard side user sees Urgent chosen as the request's priority
