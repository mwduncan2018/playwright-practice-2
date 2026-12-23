import { expect } from '@playwright/test';
import { test as base } from 'playwright-bdd';

import { ScenarioContext } from './scenario-context';

const test = base.extend<{ scenarioContext: ScenarioContext }>({
  scenarioContext: async ({}, use) => {
    await use(new ScenarioContext());
  },
});

export { expect, test };
