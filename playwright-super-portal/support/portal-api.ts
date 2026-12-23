import type { APIRequestContext, APIResponse } from 'our-test-package';

import type { TestAnnouncement, TestRequest } from '../test-data';
import { ApiRequestError } from './errors/api-request.error';

interface ListedAnnouncement {
  id: number;
  title: string;
}

async function checkedResponse(response: APIResponse, action: string): Promise<APIResponse> {
  if (!response.ok()) {
    throw new ApiRequestError(action, response.status(), await response.text());
  }
  return response;
}

export async function submitRequest(request: APIRequestContext, testRequest: TestRequest): Promise<string> {
  const response = await checkedResponse(await request.post('/api/requests', { data: testRequest }), `submit a ${testRequest.details.type} request`);
  return ((await response.json()) as { number: string }).number;
}

export async function approveRequest(request: APIRequestContext, requestNumber: string, note: string): Promise<void> {
  await checkedResponse(await request.post(`/api/requests/${requestNumber}/approve`, { data: { note } }), `approve ${requestNumber}`);
}

export async function scheduleAnnouncement(request: APIRequestContext, testAnnouncement: TestAnnouncement): Promise<void> {
  const announcementBody = { title: testAnnouncement.title, body: testAnnouncement.message, audience: 'Standard users', pinned: true, publish_on: testAnnouncement.publishDate };
  await checkedResponse(await request.post('/api/announcements', { data: announcementBody }), `schedule the announcement ${testAnnouncement.title}`);
}

export async function deleteAnnouncementTitled(request: APIRequestContext, title: string): Promise<void> {
  const response = await checkedResponse(await request.get('/api/announcements'), 'list the announcements');
  const listedAnnouncements = (await response.json()) as ListedAnnouncement[];
  for (const listedAnnouncement of listedAnnouncements.filter((announcement) => announcement.title === title)) {
    await checkedResponse(await request.delete(`/api/announcements/${listedAnnouncement.id}`), `delete the announcement ${title}`);
  }
}

export async function setDefaultPriority(request: APIRequestContext, priority: string): Promise<void> {
  const response = await checkedResponse(await request.get('/api/settings'), 'read the settings');
  const settings = (await response.json()) as Record<string, unknown>;
  await checkedResponse(await request.put('/api/settings', { data: { ...settings, default_priority: priority } }), `set the default priority to ${priority}`);
}
