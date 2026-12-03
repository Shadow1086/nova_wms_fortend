import axios, { type AxiosRequestConfig } from 'axios';
import { ElMessage } from 'element-plus';
import { clearAuth, getToken } from '../utils/auth';

export interface ApiResult<T> {
  code: number;
  message?: string;
  msg?: string;
  data: T;
}

export interface PageData<T> {
  records: T[];
  total: number;
}

const baseURL = import.meta.env.VITE_OUTBOUND_API_BASE_URL || '/api';

export const request = axios.create({
  baseURL,
  timeout: 20000,
});

let redirectingToLogin = false;

function handleUnauthorized(message?: string): void {
  clearAuth();
  if (!redirectingToLogin) {
    redirectingToLogin = true;
    ElMessage.error(message || '登录已过期，请重新登录');
    if (window.location.pathname !== '/login') {
      const redirect = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/login?redirect=${redirect}`);
    }
    setTimeout(() => {
      redirectingToLogin = false;
    }, 1000);
  }
}

request.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

request.interceptors.response.use(
  (response) => {
    const contentType = String(response.headers?.['content-type'] || '');
    if (
      response.config.responseType === 'blob' ||
      response.config.responseType === 'arraybuffer' ||
      contentType.includes('application/octet-stream')
    ) {
      return response.data;
    }

    const payload = response.data as ApiResult<unknown> | undefined;
    if (!payload || typeof payload !== 'object' || !('code' in payload)) {
      return payload;
    }

    if (payload.code === 0 || payload.code === 200) {
      return payload.data;
    }

    const message = payload.message || payload.msg || '请求失败';
    if (payload.code === 401) {
      handleUnauthorized(message);
      return Promise.reject(new Error(message));
    }

    ElMessage.error(message);
    return Promise.reject(new Error(message));
  },
  (error) => {
    const status = error?.response?.status;
    const responseData = error?.response?.data as { message?: string; msg?: string } | undefined;
    const message = responseData?.message || responseData?.msg || error?.message || '网络请求失败';

    if (status === 401) {
      handleUnauthorized(message);
      return Promise.reject(new Error(message));
    }

    ElMessage.error(message);
    return Promise.reject(error instanceof Error ? error : new Error(message));
  },
);

export function httpGet<T>(
  url: string,
  params?: Record<string, unknown>,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request.get(url, { ...config, params }) as Promise<T>;
}

export function httpPost<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request.post(url, data, config) as Promise<T>;
}

export function httpPut<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request.put(url, data, config) as Promise<T>;
}

export function httpDelete<T>(
  url: string,
  params?: Record<string, unknown>,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request.delete(url, { ...config, params }) as Promise<T>;
}

export default request;
