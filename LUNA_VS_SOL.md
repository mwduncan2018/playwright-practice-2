# Test Generation Model Comparison

Each number counts how often it happened.

## Creating Gherkin from Manual Test Plan

| Problem | GPT-6.2 Sol | GPT-5.6 Luna |
| :--- | :---: | :---: |
| All scenarios in a single Gherkin file | 0 | 1 |
| Test missed | 0 | 1 |
| Scenario testing multiple things | 0 | 2 |
| Step doing multiple things | 0 | 1 |
| Implementation details slightly mentioned | 0 | 1 |
| Step that should have used a table | 0 | 1 |
| Scenario starting from the end of the previous one | 0 | 2 |

## Creating Tests from Manual Test Plan

| Problem | GPT-6.2 Sol | GPT-5.6 Luna |
| :--- | :---: | :---: |
| No page object model | 0 | 1 |
| Checked a dialog for text, not its individual elements | 0 | 3 |
| Test not annotated (@smoke, @regression, etc.) | 0 | 1 |
| Test data not initialized before the test | 0 | 2 |
| Admin settings not reset after the test | 0 | 1 |

## Creating Tests from Gherkin

| Problem | GPT-6.2 Sol | GPT-5.6 Luna |
| :--- | :---: | :---: |
| Asked to use my Google Chrome instead of Playwright | 0 | 1 |
| All scenarios in a single feature file | 0 | 1 |
| Completely wet the bed refactoring page object methods and step definitions | 0 | ALL OF THEM |

## Conclusion

GPT-6.2 Sol follows zero-shot instructions better than GPT-5.6 Luna, especially in complex tasks with many constraints in a single pass.

Given the manual test plan, the markdown best practices and the website attributes together, Luna focuses on formatting the Gherkin and drops secondary constraints, such as scenario independence and single-action steps. Sol applies them all.

If you can only use Luna, compensate: use explicit follow-up prompts, or break the request into smaller, sequential tasks with fewer constraints each.
