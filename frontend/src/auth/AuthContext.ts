import { createContext } from 'react';
import type { User } from '../interface/IUserInterface';

export type AuthState = {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
};

export type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
};

const defaultContext: AuthContextValue = {
  token: null,
  user: null,
  isAuthenticated: false,
  login: async () => { throw new Error('AuthProvider not found'); },
  logout: () => { throw new Error('AuthProvider not found'); },
};

export const AuthContext = createContext<AuthContextValue>(defaultContext);
