Feature: Approvals
  Admins approve or reject the requests that standard users submit.

  @smoke @SP-006
  Scenario: A submitted request waits for approval
    Given the standard user has a software request awaiting approval
    When the admin user opens the approvals list
    Then the admin user sees the request listed

  @smoke @SP-006
  Scenario: An approved request leaves the approvals list
    Given the standard user has a software request awaiting approval
    When the admin user approves the request with a note
    Then the admin user is told the request was approved
    And the admin user no longer sees the request awaiting approval

  @smoke @SP-006
  Scenario: The requester sees an approved request as Approved
    Given the standard user has a software request awaiting approval
    When the admin user approves the request with a note
    Then the standard user sees the request as Approved
    And the standard user sees who approved it, with the note
    And the standard user sees the approval last in the request's history

  Rule: A rejection needs a reason

    @regression @SP-007
    Scenario: A request isn't rejected without a reason
      Given the standard user has an access request awaiting approval
      When the admin user rejects the request without giving a reason
      Then the admin user is told to give the requester a reason of at least 5 characters

    @regression @SP-007
    Scenario: A rejected request shows the reason
      Given the standard user has an access request awaiting approval
      When the admin user rejects the request with a reason
      Then the admin user is told the request was rejected
      And the admin user sees the request as Rejected, with the reason
      And the standard user sees the request listed as Rejected among their requests

  Rule: Admins can't decide on their own requests

    @regression @SP-008
    Scenario: An admin's own request isn't listed for approval
      Given the admin user has a request awaiting approval
      When the admin user opens the approvals list
      Then the admin user doesn't see their own request listed

    @regression @SP-008
    Scenario: An admin isn't offered a decision on their own request
      Given the admin user has a request awaiting approval
      When the admin user opens their own request
      Then the admin user is told another admin will decide on it
      And the admin user isn't offered Approve or Reject
