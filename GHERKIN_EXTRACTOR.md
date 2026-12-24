---
name: "gherkin-extractor"
description: "Convert manual test plans into Gherkin feature files, or audit existing ones against Gherkin best practices. Use when writing, converting or reviewing Gherkin, Cucumber or BDD scenarios."
---

# Gherkin Extractor

Turn manual test plans into Gherkin specifications that a person in the business can read, and review existing feature files against the same standard.

A manual test plan is a procedure: every action, in order. A Gherkin scenario is a specification: one behavior of the system, shown with an example. So converting is not translating line by line. It means finding the behaviors a procedure checks and writing each one down once. Most of a plan's clicks, navigation and data don't belong in the Gherkin, and leaving them out is correct. What must not happen is a check disappearing without anyone noticing, so every conversion ends with a report that accounts for the whole plan.

Everything this skill writes follows the Gherkin Best Practices at the end of this file. They are the team's standard. The sections before them say how to apply that standard to each job.

## What you may be given

- **A test plan**: Word, Excel, CSV, PDF, markdown or pasted text.
- **Existing feature files**: to audit, or to match when adding scenarios to a project that already has some.
- **A site URL**: used only to confirm exact wording, and only where the wording itself is the requirement.
- **Project conventions**: role names, tag scheme, file layout.

When conventions aren't given, take role names from the plan (or use "a standard user" and "an admin" if it names none), tag with the source IDs as written, and record these as assumptions in the report. Carry on without asking unless the plan can't be converted without an answer. Questions go in the report, where the business can answer them all at once.

## Converting a test plan

### 1. Read the whole plan

Extract the tables as well as the text. Test plans usually keep their cases in tables, and the columns say which cell is a step and which is its expected result, so text-only extraction loses that structure. Use the skill for the file's format if one is available.

List every case before writing anything: ID, title, preconditions, steps and expected results. If a case has no ID, give it a temporary one in document order (TP-001, TP-002) and say so in the report.

### 2. Find the behaviors

For each case, ask what the system is being checked for. The expected results are the evidence:

- An expected result that states an outcome the business cares about is a behavior: a status changes, an order is refused, a price is calculated.
- An expected result that only confirms a screen or dialog appeared on the way is navigation. It is a behavior only when where the user ends up is the requirement.

Then group the behaviors by feature, and within a feature by the business rule they illustrate.

### 3. Map cases to scenarios

The mapping runs in both directions:

- **One case, several behaviors.** Write one scenario per behavior, each tagged with the case's ID.
- **Several cases, one rule.** Cases that differ only in their data become one Scenario Outline, tagged with every case's ID. Each case's data becomes a row. Drop a row only when it shows the same thing as another, and say so in the report.
- **Duplicate cases.** Write one scenario that carries both IDs.
- **Cases that aren't behaviors.** Look-and-feel checks, exploratory sessions, performance checks and anything else that can't be stated as an outcome someone observes. Don't force these into Gherkin. List them in the report as not converted, with the reason.

### 4. Write the scenarios

Follow the best practices. These moves come up in almost every conversion:

- **Preconditions and setup steps become Given**, written as facts already true. Six steps that create a request become `Given a standard user has a software request awaiting approval`.
- **The action under test becomes the one When.** If a case has several actions that each produce a result worth checking, that is several scenarios.
- **The behavior's expected result becomes Then.**
- **Data.** Keep the values that change the outcome, especially the ones on either side of a boundary, and drop the rest.
- **Roles.** Write "a" or "an" the first time a role appears in a scenario and "the" after that. Use one name for each role across every feature.
- **Step wording.** Before writing a new step, check whether a step you've already written states the same action or fact, and reuse its wording exactly. The same business action worded two ways needs two step definitions.
- **Rules.** Group scenarios under the business rule they illustrate. If the plan states the rule, use it. If the plan only implies it through its data (cases at $95 and $105 imply a $100 threshold), write the rule you inferred and list it in the report as inferred, for the business to confirm. Don't write a rule, threshold or outcome the plan gives no evidence for. Ask in the report.
- **Exact wording.** Quote a label or message only when the wording itself is the requirement. If a URL was given and you can open it, copy the wording from the page. If the page can't be reached or needs a sign-in, keep the plan's wording and list it in the report as unverified.
- **Tags.** Put the source ID on the line above the scenario, as in `@SP-006`. A tag can't contain spaces, so replace any with hyphens and note the change. Carry priority or suite labels such as smoke or regression only when the project's conventions ask for them.

For a large plan, work through one feature at a time, and keep role names and step wording the same across all of it.

### 5. Check the result

Reread each scenario as someone from the business would, then check:

- It has one When, and every Then follows from it.
- Wherever someone acts, the step names their role, and none says "I".
- No step clicks, types or navigates, unless that is the requirement.
- It needs no other scenario to have run first.
- Its name states the behavior.
- It is as short as the requirement allows.

Then check the report: every case in the plan appears in it, either mapped to scenarios or listed as not converted.

### Example

A manual case:

| ID | Steps | Expected results |
|---|---|---|
| SP-006 | 1. Sign in as a standard user. 2. Open New request. 3. Choose Figma and 1 seat. 4. Submit the request. 5. Sign in as an admin. 6. Open Approvals. 7. Select Approve for the request. | 2. The New request form opens. 4. The request is listed as Pending. 7. The request leaves the list. The requester sees the status Approved. |

It checks three behaviors, so it becomes three scenarios:

```gherkin
Feature: Software requests
  Standard users request software, and an admin decides on each request.

  Rule: A request needs an admin's approval

    @SP-006
    Scenario: A new request is Pending
      When a standard user submits a software request
      Then the standard user sees the request as Pending

    @SP-006
    Scenario: An approved request leaves the approvals list
      Given a standard user has a software request awaiting approval
      When an admin approves the request
      Then the request is no longer listed for approval

    @SP-006
    Scenario: The requester sees an approved request as Approved
      Given a standard user has a software request awaiting approval
      When an admin approves the request
      Then the standard user sees the request as Approved
```

And its part of the report:

**Traceability**

| Source | Scenarios | Checks not carried over |
|---|---|---|
| SP-006 | software-requests.feature: A new request is Pending; An approved request leaves the approvals list; The requester sees an approved request as Approved | Step 2, "The New request form opens": confirms navigation only |

**Open questions**

- SP-006: the rule "A request needs an admin's approval" is inferred from the steps. Is it right?
- Assumed: the role names "standard user" and "admin", as in the plan.

The product and the seat count don't change the outcome, so they are left out, and they need no line in the report.

## Output

### Feature files

- One `.feature` file per feature or module, named after the feature in kebab-case, such as `software-requests.feature`.
- Write real files when you can create files. Otherwise give one `gherkin` code block per feature, headed with its file name.
- Give each Feature a description of a line or two, and group its scenarios under Rule. If the project's tooling doesn't support the Rule keyword, leave the Rule lines out and carry the rule in the feature description or the scenario names.

### Traceability and open questions

Deliver this with the feature files: in the reply for a small plan, as a markdown file beside them for a large one. It has three parts:

1. **Traceability.** A table with one row per source case: its ID, the scenarios it became (file and scenario name), and any of its checks that no scenario verifies, with the reason.
2. **Not converted.** Cases with no scenario at all, each with the reason.
3. **Open questions.** Inferred rules, unclear roles, expected results that could be read two ways and unverified wording, followed by the assumptions you made (role names, temporary IDs, altered tags).

List checks, not clicks. Dropped navigation and data need no entry, because the plan remains the record of the procedure. The report exists so that nothing the plan verified is lost without a decision.

The scenarios are a draft for the business to confirm, which is why the open questions matter as much as the Gherkin.

## Auditing existing feature files

1. Read every file in scope first. Consistent role names and step wording across files are part of the standard, and they can't be judged one file at a time.
2. Check each scenario against the best practices. Don't flag what the practices allow: a named page where the requirement starts, an exact label where the wording is the requirement, or five to eight steps in a complex scenario.
3. Report findings by file and scenario. For each, name the practice it breaks by its section heading, quote the lines, and give a rewrite. Start with a short summary of the most common problems. Order the findings so the ones that hide failures come first: several behaviors in one scenario, more than one When, scenarios that depend on each other. UI detail in steps comes next, then names and length.
4. A rewrite verifies the same thing as the original. If fixing a scenario would drop a check, or needs a business rule the file doesn't state, raise it as a question instead of deciding.
5. Leave the files unchanged unless asked to fix them. When fixing, deliver the revised files and list every step whose wording changed, because its step definition has to change with it.

## Writing new scenarios

When asked to write scenarios from requirements or user stories instead of a test plan, there is nothing to extract. Apply the same practices and output format, tag each scenario with its requirement ID if there is one, and put whatever the requirement doesn't settle under open questions.

## Gherkin Best Practices

These practices have four goals: reduce maintenance, improve readability, improve reusability and increase collaboration. Where two practices pull in different directions, choose what serves those goals.

### Gherkin Is Not a Manual Test Plan

- Gherkin scenarios are business specifications. Each one describes a behavior of the system, with an example.
- A manual test plan is a procedure: every action, in order. Gherkin is not a manual test plan.
- One test plan case can become several scenarios, one for each behavior it checks. Tag each scenario with the case or requirement ID, such as `@SP-006`, so it still traces back.

### Good Advice

- You should not need to spend a lot of time reading and understanding a scenario.
- A person who works in the business should not feel overwhelmed when reading a scenario.
- Gherkin changes only when the requirement changes. When the implementation changes, the step definitions and page objects change, and the scenario stays the same.
- Write scenarios with the business, before the code, so the examples are ones the business agrees with.

### Given, When and Then

- **Given** is the starting state, written as facts that are already true: `Given a software request awaiting approval`.
- **When** is the one action or event the scenario is about.
- **Then** is the outcome someone can observe.
- A scenario has one When. And and But continue the step before them.
- Describe the starting state, not the steps that create it. The step definitions set it up, through the API where they can, which is faster than through the screens.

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

### Who Acts

- Say who acts in every step, the same way in every feature. A role, such as "the admin" or "a standard user", reads well and keeps scenarios with several users clear.
- Don't mix "I" with roles.

### Incidental Details

- Avoid navigation details in the Gherkin. Moving between pages is the step definitions' job.
- If you do name a page, name the page where the requirement starts.
- Say what the person does, not which button they click: `When the admin approves the request`, not `When the admin clicks Approve`. The exception is when the label itself is the requirement, such as wording that legal has approved.
- Don't add Then steps that only confirm you got somewhere on the way. Check navigation only when where the user ends up is the requirement, such as the page a user sees after signing in.
- Keep the data that makes the example meaningful, and leave out the rest. In a scenario about free shipping over $100, the order total of $95 belongs; the customer's address doesn't.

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

### Trying To Do Too Many Things

- A scenario has a single intention: one starting point, one When, and one group of Then steps that verify it.
- Don't verify several unrelated things in one scenario.
- When a scenario does too many things and fails, it's hard to tell which behavior broke, and every check after the failure doesn't run.
- Scenarios are independent. None relies on another scenario's data or on the order they run in, so they can run in parallel.

### Length

- 3 to 5 steps is ideal, counting And and But lines.
- 5 to 8 steps is okay for complex scenarios.
- Avoid scenarios longer than 8 steps unless that many steps are needed to capture the requirement.
- A long scenario is often several scenarios. Break it up.
- Keep a Background short, and use it only for starting state that every scenario in the feature shares. A reader shouldn't have to scroll up to understand a scenario.

### Conjunction Steps

- Don't hide several steps in one step. `When the admin approves the request and the requester cancels it` is two steps.
- Every class does one thing well. So does every method, every scenario and every step.
- Reuse comes from steps that state one business action or fact, not from tiny UI steps. `When an admin approves the request` is reused wherever approval happens. `When the admin clicks Approve` brings clicks into the Gherkin.

### Scenario Outlines

- Use a Scenario Outline for variations of one business rule. Each row of Examples is a case that matters.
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

### Names

- Name a scenario after the behavior it shows, briefly: "Free shipping starts at $100", not "Checkout test 3".
- Avoid lengthy scenario names and lengthy feature names.
- Use the Rule keyword to group scenarios under the business rule they illustrate, which lets scenario names be shorter.
- If a scenario name isn't detailed enough, add the detail in the scenario's free-text description.
- If a feature name isn't detailed enough, add the detail in the feature's free-text description.

```gherkin
Feature: Request approvals
  Admins approve or reject the requests that standard users submit.

  Rule: Admins can't decide on their own requests

    Scenario: An admin's own request isn't listed for approval
      Given an admin has a request awaiting approval
      When the admin opens the approvals list
      Then the admin's own request isn't listed
```