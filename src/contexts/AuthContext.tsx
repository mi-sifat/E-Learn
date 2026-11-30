import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isOwner: boolean;
  isInstructor: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; user?: User; message?: string }>;
  register: (name: string, email: string, pass: string, phone?: string) => Promise<{ success: boolean; user?: User; message?: string }>;
  googleLogin: (credential: string) => Promise<{ success: boolean; user?: User; message?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUserContext: (updated: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('elearn_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('elearn_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    const currentToken = localStorage.getItem('elearn_token');
    if (!currentToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.getMe();
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('elearn_user', JSON.stringify(res.user));
      } else {
        logout();
      }
    } catch (err) {
      console.warn('Session verification failed:', err);
      // If unauthorized, clear session
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, pass: string) => {
    try {
      const res = await api.login({ email, password: pass });
      if (res.success && res.token && res.user) {
        localStorage.setItem('elearn_token', res.token);
        localStorage.setItem('elearn_user', JSON.stringify(res.user));
        setToken(res.token);
        setUser(res.user);
        return { success: true, user: res.user, message: res.message };
      }
      return { success: false, message: res.message || 'Login failed' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error during sign in' };
    }
  };

  const register = async (name: string, email: string, pass: string, phone?: string) => {
    try {
      const res = await api.register({ name, email, password: pass, phone });
      if (res.success && res.token && res.user) {
        localStorage.setItem('elearn_token', res.token);
        localStorage.setItem('elearn_user', JSON.stringify(res.user));
        setToken(res.token);
        setUser(res.user);
        return { success: true, user: res.user, message: res.message };
      }
      return { success: false, message: res.message || 'Registration failed' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error during registration' };
    }
  };

  const googleLogin = async (credential: string) => {
    try {
      const res = await api.googleAuth(credential);
      if (res.success && res.token && res.user) {
        localStorage.setItem('elearn_token', res.token);
        localStorage.setItem('elearn_user', JSON.stringify(res.user));
        setToken(res.token);
        setUser(res.user);
        return { success: true, user: res.user, message: res.message };
      }
      return { success: false, message: res.message || 'Google authentication failed' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Google authentication verification error' };
    }
  };

  const logout = () => {
    localStorage.removeItem('elearn_token');
    localStorage.removeItem('elearn_user');
    localStorage.removeItem('elearn_admin_token');
    setToken(null);
    setUser(null);
  };

  const updateUserContext = (updated: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const next = { ...prev, ...updated };
      localStorage.setItem('elearn_user', JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        isAdmin: user?.role === 'admin' || user?.role === 'owner',
        isOwner: user?.role === 'owner' || !!user?.is_owner,
        isInstructor: user?.role === 'instructor',
        login,
        register,
        googleLogin,
        logout,
        refreshUser,
        updateUserContext,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
