import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { authApi } from '../api/apiClient';
import { useToast } from './ToastContext';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('vidflow_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const { showToast } = useToast();

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('vidflow_access_token');
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await authApi.getMe();
      if (res.data) {
        setUser(res.data);
        localStorage.setItem('vidflow_user', JSON.stringify(res.data));
      }
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();

    const handleExpired = () => {
      setUser(null);
      showToast('Session expired. Please log in again.', 'error');
    };
    window.addEventListener('vidflow_auth_expired', handleExpired);
    return () => window.removeEventListener('vidflow_auth_expired', handleExpired);
  }, [refreshUser, showToast]);

  const openAuthModal = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await authApi.login({ email, password });
      if (res.data) {
        const { user: userData, tokens } = res.data;
        localStorage.setItem('vidflow_access_token', tokens.accessToken);
        localStorage.setItem('vidflow_refresh_token', tokens.refreshToken);
        localStorage.setItem('vidflow_user', JSON.stringify(userData));
        setUser(userData);
        showToast(`Welcome back, ${userData.displayName}!`, 'success');
        closeAuthModal();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Login failed. Please check credentials.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const register = async (email: string, password: string, displayName: string) => {
    try {
      const res = await authApi.register({ email, password, displayName });
      if (res.data) {
        const { user: userData, tokens } = res.data;
        localStorage.setItem('vidflow_access_token', tokens.accessToken);
        localStorage.setItem('vidflow_refresh_token', tokens.refreshToken);
        localStorage.setItem('vidflow_user', JSON.stringify(userData));
        setUser(userData);
        showToast(`Account created successfully! Welcome, ${userData.displayName}!`, 'success');
        closeAuthModal();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Registration failed.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
    showToast('Logged out successfully.', 'info');
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isAuthModalOpen,
        authMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        refreshUser,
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
