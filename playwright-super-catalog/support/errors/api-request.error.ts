export class ApiRequestError extends Error {
  constructor(action: string, status: number, details: string) {
    super(`Couldn't ${action} through Super Catalog's API: ${status} ${details}`);
    this.name = 'ApiRequestError';
  }
}
