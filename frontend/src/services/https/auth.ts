import { apiFetch } from './index';
import type { LoginRequest, AuthResponse, RegisterRequest } from '../../interface/IAuthInterface';

const AUTH_BASE = '/api/v1/auth';

export async function login(payload: LoginRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>(`${AUTH_BASE}/login`, {
    method: 'POST',
    data: payload,
  });
}

export async function register(payload: RegisterRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>(`${AUTH_BASE}/register`, {
    method: 'POST',
    data: payload,
  });
}

