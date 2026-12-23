import { createContext, useContext } from 'react';

import { fetchMe, forgetAccessToken } from './api';

export interface CurrentUser {
  username: string;
  name: string;
  email: string;
  roles: string[];
  isAdmin: boolean;
}

export interface Auth {
  user: CurrentUser;
  signOut(): void;
  /** Keycloak's own account page. */
  accountUrl: string;
}

interface AppConfig {
  keycloakUrl: string;
  realm: string;
  clientId: string;
}

/**
 * Loads the signed-in user, and their access token into sessionStorage['token'] for API calls.
 * oauth2-proxy has already signed the browser in before serving this page.
 */
export async function startAuth(): Promise<Auth> {
  const [configResponse, me] = await Promise.all([fetch('/config.json'), fetchMe()]);
  if (!configResponse.ok) throw new Error(`Couldn't load the app settings (error ${configResponse.status}).`);
  const config = (await configResponse.json()) as AppConfig;

  const accountUrl =
    `${config.keycloakUrl}/realms/${encodeURIComponent(config.realm)}/account` +
    `?referrer=${encodeURIComponent(config.clientId)}&referrer_uri=${encodeURIComponent(window.location.href)}`;

  return {
    user: {
      username: me.username,
      name: me.name,
      email: me.email,
      roles: me.roles,
      isAdmin: me.is_admin,
    },
    signOut() {
      forgetAccessToken();
      window.location.assign('/oauth2/sign_out?rd=%2Fsigned-out');
    },
    accountUrl,
  };
}

const AuthContext = createContext<Auth | null>(null);
export const AuthProvider = AuthContext.Provider;

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}
