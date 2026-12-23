# Test Generation Model Comparison

## Creating Gherkin from Manual Test Plan

| Metric | GPT-6.2 Sol | GPT-5.6 Luna |
| :--- | :---: | :---: |
| Count of times all scenarios were placed in only a single Gherkin file | 0 | 1 |
| Count of tests missed | 0 | 1 |
| Count of scenario testing multiple things | 0 | 2 |
| Count of steps doing multiple things | 0 | 1 |
| Count of implementation details slightly mentioned | 0 | 1 |
| Count of steps that should have used a table | 0 | 1 |
| Count of a scenario starting from the end of the previous scenario | 0 | 2 |

## Creating Tests from Manual Test Plan

| Metric | GPT-6.2 Sol | GPT-5.6 Luna |
| :--- | :---: | :---: |
| Count of times page object model not used | 0 | 1 |
| Count of times simply checked a dialog for text rather than individual element text | 0 | 3 |
| Count of times did not annotate test (@smoke, @regression, etc.) | 0 | 1 |
| Count of times did not initialize test data before test | 0 | 2 |
| Count of times AI did not reset admin settings at the conclusion of the test | 0 | 1 |

## Creating Tests from Gherkin

| Metric | GPT-6.2 Sol | GPT-5.6 Luna |
| :--- | :---: | :---: |
| Count of times AI asked to use my Google Chrome when it should have used Playwright | 0 | 1 |
| Count of times all scenarios were placed in a single feature file | 0 | 1 |
| Count of times it completely wet the bed when refactoring page object methods and step definitions | 0 | ALL OF THEM |

## Conclusion

GPT-6.2 Sol demonstrates superior zero-shot instruction following compared to GPT-5.6 Luna. The difference in results highlights a gap in model capability, specifically in handling complex, multi-constraint tasks in a single pass.

When processing the manual test plan, the markdown best practices, and the website attributes simultaneously, GPT-5.6 Luna fails to maintain all instructions. It drops secondary constraints, such as scenario independence and single-action steps, while focusing on the primary task of formatting the Gherkin syntax. GPT-6.2 Sol possesses the capability to apply all provided constraints simultaneously without dropping them.

If you can only use GPT-5.6 Luna, you are required to compensate for its lower zero-shot capability. You will need to use the explicit follow-up prompting strategy or break your initial request into smaller, sequential tasks so the model processes fewer constraints at one time.
