import { reactive } from 'vue';

export interface AuthUser {
  id?: number;
  username: string;
  displayName: string;
  role: string;
}

const TOKEN_KEY = 'nova_wms_token';
const USER_KEY = 'nova_wms_user';

function readStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export const authState = reactive<{
  token: string;
  user: AuthUser | null;
}>({
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: readStoredUser(),
});

export function getToken(): string {
  return authState.token || localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token: string): void {
  authState.token = token;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getUser(): AuthUser | null {
  if (authState.user) {
    return authState.user;
  }
  const stored = readStoredUser();
  authState.user = stored;
  return stored;
}

export function setUser(user: AuthUser | null): void {
  authState.user = user;
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export function setAuth(token: string, user: AuthUser): void {
  setToken(token);
  setUser(user);
}

export function clearAuth(): void {
  authState.token = '';
  authState.user = null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export function getRoleLabel(role?: string): string {
  const normalized = (role || '').toUpperCase();
  if (normalized === 'ADMIN' || normalized === 'ROLE_ADMIN') {
    return '系统管理员';
  }
  if (normalized === 'OPERATOR' || normalized === 'ROLE_OPERATOR' || normalized === 'STAFF') {
    return '库管员';
  }
  return role || '用户';
}
