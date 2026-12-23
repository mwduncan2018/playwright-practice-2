import type { TestType } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

import { test } from './fixtures';

// Empty here. Each consumer fills it with its own fixtures in fixtures.ts:
// declare module 'our-test-package' { interface ConsumerFixtures extends FixturesOf<typeof test> {} }
export interface ConsumerFixtures {}

export type FixturesOf<Test> = Test extends TestType<infer TestFixtures, infer WorkerFixtures> ? TestFixtures & WorkerFixtures : never;

type PackageTest = typeof test;
type PackageTestFixtures = PackageTest extends TestType<infer TestFixtures, object> ? TestFixtures : never;
type PackageWorkerFixtures = PackageTest extends TestType<object, infer WorkerFixtures> ? WorkerFixtures : never;

// The cast only changes the types, so steps know the consumer's fixtures. At run time this is
// the package's own test; the generated spec files import the consumer's test instead (importTestFrom).
const consumerTest = test as unknown as TestType<PackageTestFixtures & ConsumerFixtures, PackageWorkerFixtures>;

export const { Given, When, Then, After } = createBdd(consumerTest);
