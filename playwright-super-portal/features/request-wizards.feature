Feature: Request wizards
  Standard users ask for equipment, software and access through a wizard that checks each step before moving on.

  @smoke @SP-001
  Scenario: A standard user requests equipment shipped to an address
    When the standard user requests 2 monitors shipped to an address
    Then the standard user is told the request was submitted, with its number
    And the standard user sees the submitted request for 2 monitors, with the delivery address

  @smoke @SP-001
  Scenario: The review shows every answer before the request is submitted
    When the standard user fills in an equipment request for 2 monitors shipped to an address
    Then the standard user sees the item, quantity, delivery, address, priority and reason on the review

  @regression @SP-002
  Scenario: Going back keeps the answers
    Given the standard user has chosen Figma for 3 seats over 1 year in a software request
    When the standard user goes back to the license step
    Then the standard user still sees 1 year and 3 seats chosen

  @regression @SP-002
  Scenario: An answer changed from the review shows on the review
    Given the standard user has reached the review of a software request for Figma, 3 seats over 1 year
    When the standard user changes the software to Miro from the review
    Then the standard user sees Miro on the review

  @regression @SP-002
  Scenario: The submitted request has the changed answer and kept the others
    Given the standard user has changed a reviewed software request from Figma to Miro, keeping 3 seats over 1 year
    When the standard user submits the request
    Then the standard user's request is for Miro over 1 year, with 3 seats

  Rule: Each step checks its answers before moving on

    @smoke @SP-001
    Scenario: An equipment request needs an item
      When the standard user moves on from an equipment request's first step without choosing an item
      Then the standard user is told to choose an item
      And the standard user stays on the first step

    @smoke @SP-001
    Scenario: Shipping needs an address
      Given the standard user has chosen 2 monitors in an equipment request
      When the standard user chooses shipping to an address without entering one
      Then the standard user is told to enter the full delivery address

  Rule: Administrator access needs a security review

    @regression @SP-003
    Scenario: Choosing administrator access adds a security review step
      When the standard user asks for administrator access to the production database
      Then the standard user sees a Security review step added, making 4 steps

    @regression @SP-003
    Scenario: The security review needs a reason and completed training
      Given the standard user is asking for administrator access to the production database
      When the standard user moves on from the security review without filling it in
      Then the standard user is told to explain in at least 20 characters why they need administrator access
      And the standard user is told to confirm they've completed security training

    @regression @SP-003
    Scenario: An administrator access request records the security review
      Given the standard user has filled in an administrator access request, security review included
      When the standard user submits the request
      Then the standard user's request is for administrator access, with security training completed

  Rule: An unfinished request is discarded only when the user confirms

    @regression @SP-004
    Scenario: Cancelling asks before discarding
      Given the standard user has chosen a laptop in an equipment request
      When the standard user cancels the unfinished request
      Then the standard user is asked whether to discard the request

    @regression @SP-004
    Scenario: Keeping on editing keeps the answers
      Given the standard user has been asked whether to discard an equipment request for a laptop
      When the standard user keeps editing
      Then the standard user still sees the laptop chosen

    @regression @SP-004
    Scenario: A discarded request starts again empty
      Given the standard user has discarded an equipment request for a laptop
      When the standard user starts a new equipment request
      Then the standard user sees the wizard start again at its first step, with no item chosen
