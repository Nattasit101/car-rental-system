import type { User } from './IUserInterface';

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  gender: string;
  phone_number: string;
  user_type?: string;
  role?: string;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    detail?: string;
  };
};
