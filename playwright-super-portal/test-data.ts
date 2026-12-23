import { dateFromToday, uniqueSuffix } from 'our-test-package';

export interface TestAnnouncement {
  title: string;
  message: string;
  publishDate: string;
}

export function newTestAnnouncement(): TestAnnouncement {
  return {
    title: `Test announcement ${uniqueSuffix()}`,
    message: 'The cafeteria opens an hour later on Friday.',
    publishDate: dateFromToday(3),
  };
}

export interface TestRequest {
  details: { type: 'Equipment' | 'Software' | 'Access' } & Record<string, string | number | boolean>;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  justification: string;
}

export const TABLEAU_REQUEST: TestRequest = {
  details: { type: 'Software', software: 'Tableau', license: '6 months', seats: 1 },
  priority: 'Normal',
  justification: 'I build the sales dashboards each quarter.',
};

export const CUSTOMER_CRM_REQUEST: TestRequest = {
  details: { type: 'Access', system: 'Customer CRM', level: 'Read only' },
  priority: 'Normal',
  justification: 'I need to read customer records for support tickets.',
};

export const KEYBOARD_REQUEST: TestRequest = {
  details: { type: 'Equipment', item: 'Keyboard', quantity: 1, delivery: 'Desk' },
  priority: 'Normal',
  justification: 'The keys on my keyboard stick.',
};

export const HEADSET_REQUEST: TestRequest = {
  details: { type: 'Equipment', item: 'Headset', quantity: 1, delivery: 'Pickup' },
  priority: 'Normal',
  justification: "My headset's microphone stopped working.",
};
