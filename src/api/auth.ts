import { httpGet, httpPost } from './request';
import type { AuthUser } from '../utils/auth';

export interface LoginPayload {
  username: string;
  password: string;
}

interface RawLoginResponse {
  token: string;
  id?: number;
  username?: string;
  displayName?: string;
  role?: string;
  user?: AuthUser;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}

function normalizeUser(raw: Partial<AuthUser>, fallbackUsername = ''): AuthUser {
  const username = raw.username || fallbackUsername;
  return {
    id: raw.id,
    username,
    displayName: raw.displayName || username || '操作员',
    role: raw.role || 'OPERATOR',
  };
}

export async function loginApi(payload: LoginPayload): Promise<LoginResult> {
  const res = await httpPost<RawLoginResponse>('/auth/login', payload);
  const userSource = res.user ?? {
    id: res.id,
    username: res.username,
    displayName: res.displayName,
    role: res.role,
  };
  return {
    token: res.token,
    user: normalizeUser(userSource, payload.username),
  };
}

export async function getMeApi(): Promise<AuthUser> {
  const res = await httpGet<Partial<AuthUser>>('/auth/me');
  return normalizeUser(res);
}

export async function logoutApi(): Promise<void> {
  await httpPost<void>('/auth/logout');
}
