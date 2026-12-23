Feature: Sign in
  Users sign in to Super Catalog through Keycloak.

  @smoke @SC-001
  Scenario: A signed-in user is welcomed by name
    When the standard user opens the Dashboard
    Then the standard user is welcomed by name on the Dashboard
