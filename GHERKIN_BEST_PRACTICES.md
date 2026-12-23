# Gherkin Best Practices

###### Reduce Maintenance + Improve Readability + Improve Reusability + Increase Collaboration

## Gherkin Is Not a Manual Test Plan

- A scenario is a business specification: one behavior of the system, with an example.
- A manual test plan is a procedure: every action, in order.
- One plan case can become several scenarios, one per behavior it checks. Tag each with the case or requirement ID, such
  as `@SP-006`.

## Good Advice

- A scenario should be quick to read and understand, and never overwhelm someone from the business.
- Gherkin changes only when the requirement does. When the implementation changes, only step definitions and page
  objects change.
- Write scenarios with the business, before the code, so everyone agrees on the examples.

## Given, When and Then

- **Given** is the starting state, as facts already true: `Given a software request awaiting approval`.
- **When** is the one action or event the scenario is about.
- **Then** is the outcome someone can observe.
- A scenario has one When. And and But continue the step before them.
- Describe the starting state, not how it's created. Step definitions set it up, through the API where they can, which
  is faster than the screens.

Not this:

```gherkin
Scenario: Approve a request
  Given the standard user opens New request
  And the standard user chooses Figma and 1 seat
  And the standard user submits the request
  And the admin opens Approvals
  When the admin selects Approve for the request
  Then the request is no longer listed
  And the standard user sees the status Approved
```

This:

```gherkin
Scenario: The requester sees an approved request as Approved
  Given a standard user has a software request awaiting approval
  When an admin approves the request
  Then the standard user sees the request as Approved
```

## Who Acts

- Say who acts in every step, the same way in every feature. A role, such as "the admin" or "a standard user", reads
  well and keeps scenarios with several users clear.
- Don't mix "I" with roles.

## Incidental Details

- Leave navigation to the step definitions. If you do name a page, name the one where the requirement starts.
- Say what the person does, not which button they click: `When the admin approves the request`, not `When the admin
  clicks Approve`. The exception: the label itself is the requirement, such as wording legal has approved.
- No Then steps that only confirm you got somewhere on the way. Check navigation only when where the user ends up is the
  requirement, such as the page after signing in.
- Keep only the data that makes the example meaningful. For free shipping over $100, the $95 order total belongs; the
  customer's address doesn't.

Not this:

```gherkin
When the admin clicks Products in the menu
And the admin clicks New product
And the admin types ELE-1001 in SKU
And the admin types Desk Lamp in Name
And the admin clicks Create product
Then the admin sees "Another product already uses SKU ELE-1001."
```

This:

```gherkin
When an admin adds a product with a SKU another product already uses
Then the product isn't saved
And the admin is told the SKU is taken
```

## Trying To Do Too Many Things

- A scenario has a single intention: one starting point, one When, and one group of Then steps that verify it.
- Don't verify unrelated things together. When such a scenario fails, it's hard to tell which behavior broke, and the
  checks after the failure don't run.
- Scenarios are independent: none relies on another's data or order, so they can run in parallel.

## Length

- 3 to 5 steps is ideal, counting And and But lines. 5 to 8 is okay for complex scenarios. Go beyond 8 only when the
  requirement needs it.
- A long scenario is often several. Break it up.
- Keep a Background short, and only for starting state every scenario in the feature shares. A reader shouldn't have to
  scroll up.

## Conjunction Steps

- Don't hide several steps in one: `When the admin approves the request and the requester cancels it` is two.
- Every class, method, scenario and step does one thing well.
- Reuse comes from steps that state one business action or fact, not tiny UI steps. `When an admin approves the request`
  is reused wherever approval happens; `When the admin clicks Approve` brings clicks into the Gherkin.

## Scenario Outlines

- Use one for variations of one business rule, where each row of Examples is a case that matters.
- Keep Examples tables small, with only the columns that change the outcome.

```gherkin
Scenario Outline: Free shipping starts at $100
  Given an order totaling <total>
  When the customer checks out
  Then shipping costs <shipping>

  Examples:
    | total   | shipping |
    | $99.99  | $5.00    |
    | $100.00 | free     |
```

## Names

- Name a scenario after its behavior: "Free shipping starts at $100", not "Checkout test 3".
- Keep scenario and feature names short. Put more detail in their free-text descriptions.
- Group scenarios under the business rule they illustrate with Rule, which lets their names be shorter.

```gherkin
Feature: Request approvals
  Admins approve or reject the requests that standard users submit.

  Rule: Admins can't decide on their own requests

    Scenario: An admin's own request isn't listed for approval
      Given an admin has a request awaiting approval
      When the admin opens the approvals list
      Then the admin's own request isn't listed
```
