Feature: Announcements
  Admins post announcements for everyone, for admins or for standard users, now or on a later date.

  @regression @SP-009
  Scenario: An announcement needs a title and a message
    When the admin user moves on from a new announcement's first step without entering anything
    Then the admin user is told to enter a title and the message

  @regression @SP-009
  Scenario: The review shows who sees a scheduled announcement, and when
    Given a new announcement for standard users, scheduled for a later date
    When the admin user fills in the announcement up to its review
    Then the admin user sees "Standard users only" and the date at 09:00 UTC on the review

  @regression @SP-009
  Scenario: A scheduled announcement says it's scheduled
    Given a new announcement for standard users, scheduled for a later date
    When the admin user schedules the announcement
    Then the admin user sees the announcement marked as scheduled, for standard users only

  @regression @SP-009
  Scenario: A scheduled announcement isn't shown before its date
    Given the admin user has scheduled an announcement for standard users for a later date
    When the standard user opens the announcements
    Then the standard user doesn't see the announcement listed

  @regression @SP-009
  Scenario: An admin deletes an announcement
    Given the admin user has scheduled an announcement for standard users for a later date
    When the admin user deletes the announcement
    Then the admin user is told the announcement was deleted
