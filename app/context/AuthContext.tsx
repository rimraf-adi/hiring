'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface User {
  id: string;
  email: string;
  full_name: string | null;
}

interface OrgMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: 'admin' | 'hiring_manager' | 'reviewer';
  email: string;
  full_name: string | null;
  status: 'pending' | 'active' | 'inactive';
}

interface AuthContextType {
  user: User | null;
  orgMember: OrgMember | null;
  orgSlug: string | null;
  loading: boolean;
  error: string | null;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ orgSlug: string | null }>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  isAdmin: boolean;
  isHiringManager: boolean;
  canModifyCandidates: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [orgMember, setOrgMember] = useState<OrgMember | null>(null);
  const [orgSlug, setOrgSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      setUser(data.user || null);
      setOrgMember(data.orgMember || null);
      setOrgSlug(data.orgSlug || null);
    } catch (err) {
      console.error('Auth check error:', err);
      setUser(null);
      setOrgMember(null);
      setOrgSlug(null);
    }
  }, []);

  // Check if user is authenticated on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        await refreshAuth();
      } catch (err) {
        console.error('Auth check error:', err);
        setError(err instanceof Error ? err.message : 'Auth error');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [refreshAuth]);

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      setError(null);
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, fullName }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign up failed');

      setUser(data.user);
      // Refresh to pick up org member if pre-invited
      await refreshAuth();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign up failed';
      setError(message);
      throw err;
    }
  };

  const signIn = async (email: string, password: string): Promise<{ orgSlug: string | null }> => {
    try {
      setError(null);
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign in failed');

      setUser(data.user);
      setOrgMember(data.orgMember || null);
      setOrgSlug(data.orgSlug || null);

      return { orgSlug: data.orgSlug || null };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed';
      setError(message);
      throw err;
    }
  };

  const signOut = async () => {
    try {
      setError(null);
      await fetch('/api/auth/signout', { method: 'POST' });
      setUser(null);
      setOrgMember(null);
      setOrgSlug(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign out failed';
      setError(message);
      throw err;
    }
  };

  const value: AuthContextType = {
    user,
    orgMember,
    orgSlug,
    loading,
    error,
    signUp,
    signIn,
    signOut,
    refreshAuth,
    isAdmin: orgMember?.role === 'admin',
    isHiringManager: orgMember?.role === 'hiring_manager',
    canModifyCandidates: orgMember?.role === 'admin' || orgMember?.role === 'hiring_manager',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
