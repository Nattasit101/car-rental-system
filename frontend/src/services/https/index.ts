import axios from 'axios';
import type { AxiosError } from 'axios';

export const API_URL = 'http://localhost:8080';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach Bearer token automatically
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

type BackendResponse<T> = {
  success: boolean;
  data?: T;
  error?: { message: string; detail?: string };
};

export async function apiFetch<T>(
  endpoint: string,
  options?: Parameters<typeof apiClient.request>[0]
): Promise<T> {
  try {
    const response = await apiClient.request<BackendResponse<T>>({
      url: endpoint,
      ...options,
    });
    const res = response.data;
    if (res.success && res.data !== undefined) return res.data;
    if (res.success) return undefined as unknown as T;
    throw new Error(res.error?.message ?? 'Unknown error from server');
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const e = err as AxiosError<BackendResponse<T>>;
      throw new Error(e.response?.data?.error?.message ?? e.message);
    }
    throw err;
  }
}

export default apiClient;
