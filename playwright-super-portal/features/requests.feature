Feature: Requests
  Standard users follow their requests, comment on them and cancel them while they wait for a decision.

  @regression @SP-005
  Scenario: A requester comments on their request
    Given the standard user has an equipment request awaiting approval
    When the standard user comments on the request
    Then the standard user is told the comment was posted
    And the standard user sees the comment in the request's history

  Rule: Cancelling a request needs the requester to confirm

    @regression @SP-005
    Scenario: A requester who changes their mind keeps the request
      Given the standard user has an equipment request awaiting approval
      When the standard user changes their mind about cancelling the request
      Then the standard user still sees the request as Submitted

    @regression @SP-005
    Scenario: A requester cancels their request
      Given the standard user has an equipment request awaiting approval
      When the standard user cancels the request
      Then the standard user is told the request was cancelled
      And the standard user sees the request as Cancelled, by them
      And the standard user isn't offered a way to cancel it again
