import { useCallback, useEffect, useState } from 'react';

/** An API failure with a message fit to show. `field` names the form field it's about, if any. */
export class ApiError extends Error {
  readonly status: number;
  readonly field?: string;

  constructor(status: number, message: string, field?: string) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

const TOKEN_STORAGE_KEY = 'token';
const SIGNED_IN_AGAIN_KEY = 'signedInAgainAt';
const SIGN_IN_AGAIN_INTERVAL_MS = 60_000;
let signingInAgain = false;

interface MeResponse {
  username: string;
  name: string;
  email: string;
  roles: string[];
  is_admin: boolean;
  token: string;
}

/**
 * Loads the signed-in user and their access token, and keeps the token in sessionStorage['token'].
 * oauth2-proxy answers from its session cookie, so after a reload the token comes back without a trip
 * to Keycloak.
 */
export function fetchMe(): Promise<MeResponse> {
  return loadMe(false);
}

async function loadMe(forChange: boolean): Promise<MeResponse> {
  const response = await fetchThroughProxy('/api/me', { headers: { Accept: 'application/json' } }, forChange);
  if (!response.ok) throw new Error(`Couldn't load the signed-in user (error ${response.status}).`);
  const me = (await response.json()) as MeResponse;
  sessionStorage.setItem(TOKEN_STORAGE_KEY, me.token);
  return me;
}

/** Forgets the stored access token, as signing out does. */
export function forgetAccessToken(): void {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

/** The access token for API calls: sessionStorage['token'], loaded again from /api/me if it was cleared. */
async function accessToken(forChange: boolean): Promise<string> {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? (await loadMe(forChange)).token;
}

/** Fetches an API path as the signed-in user, with their access token as a Bearer token. */
export async function fetchApi(path: string, init: RequestInit = {}): Promise<Response> {
  const forChange = (init.method ?? 'GET').toUpperCase() !== 'GET';
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${await accessToken(forChange)}`);
  return fetchThroughProxy(path, { ...init, headers }, forChange);
}

/**
 * Fetches a path through oauth2-proxy. A 401 means the session can't be used any more, and this is
 * the one place that handles it. For a read, the page signs in again through oauth2-proxy, which
 * comes back to the same page. For a change, including loading a token for one, nothing is sent
 * again: it fails with a message saying nothing was changed, and the page keeps what was typed.
 */
async function fetchThroughProxy(path: string, init: RequestInit, forChange: boolean): Promise<Response> {
  const response = await fetch(path, init);
  if (response.status !== 401) return response;
  forgetAccessToken();
  if (forChange) {
    throw new ApiError(401, "You've been signed out, so nothing was changed. Reload the page to sign in again.");
  }
  if (signInAgain()) return new Promise<never>(() => {});
  const reason = await apiErrorDetail(response);
  throw new ApiError(
    401,
    reason
      ? `Signing in again didn't work: ${reason.replace(/\.$/, '')}.`
      : "You've been signed out, and signing in again didn't work.",
  );
}

/**
 * Starts a fresh sign-in through oauth2-proxy, which comes back to this page, and returns whether it
 * did. A plain reload isn't enough: the proxy can still accept a session whose token the API turns
 * down. A tab does this at most once a minute, so a 401 that signing in again doesn't fix shows an
 * error instead of signing in over and over.
 */
function signInAgain(): boolean {
  if (signingInAgain) return true;
  try {
    const lastTime = Number(sessionStorage.getItem(SIGNED_IN_AGAIN_KEY));
    if (Date.now() - lastTime < SIGN_IN_AGAIN_INTERVAL_MS) return false;
    sessionStorage.setItem(SIGNED_IN_AGAIN_KEY, String(Date.now()));
  } catch {
    // Storage is blocked, so the last time can't be remembered: don't risk signing in over and over.
    return false;
  }
  signingInAgain = true;
  window.location.assign(`/oauth2/start?rd=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  return true;
}

/** The API's reason for an error, if it gave one. oauth2-proxy's own 401 has none. */
async function apiErrorDetail(response: Response): Promise<string | undefined> {
  try {
    const { detail } = (await response.json()) as { detail?: unknown };
    return typeof detail === 'string' ? detail : undefined;
  } catch {
    return undefined;
  }
}

export async function callApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json');
  const response = await fetchApi(path, { ...init, headers });
  if (!response.ok) throw await toApiError(response);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

async function toApiError(response: Response): Promise<ApiError> {
  let detail: unknown;
  try {
    detail = ((await response.json()) as { detail?: unknown }).detail;
  } catch {
    // Not JSON: use the general message below.
  }
  if (typeof detail === 'string') return new ApiError(response.status, detail);
  if (detail && typeof detail === 'object' && 'message' in detail) {
    const { message, field } = detail as { message: string; field?: string };
    return new ApiError(response.status, message, field);
  }
  if (response.status === 403) return new ApiError(403, "You don't have permission to do that.");
  return new ApiError(response.status, `Something went wrong (error ${response.status}). Try again.`);
}

export function asApiError(error: unknown): ApiError {
  return error instanceof ApiError
    ? error
    : new ApiError(0, "Couldn't reach Super Catalog. Check your connection and try again.");
}

/** Calls the API as the signed-in user. */
export function useApi() {
  return callApi;
}

export interface Loaded<T> {
  data?: T;
  error?: ApiError;
  loading: boolean;
  reload(): void;
}

/**
 * Loads a path, and again whenever the path changes. Earlier data stays on screen while the next
 * request runs, and only the latest response is kept. A null path loads nothing.
 */
export function useLoad<T>(path: string | null): Loaded<T> {
  const api = useApi();
  const [state, setState] = useState<{ data?: T; error?: ApiError; loading: boolean }>({ loading: path !== null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let latest = true;
    setState((previous) => ({ ...previous, loading: true }));
    api<T>(path).then(
      (data) => {
        if (latest) setState({ data, loading: false });
      },
      (error: unknown) => {
        if (latest) setState({ error: asApiError(error), loading: false });
      },
    );
    return () => {
      latest = false;
    };
  }, [api, path, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}
