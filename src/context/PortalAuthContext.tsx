import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { PortalRole, PortalUser } from '../types/portal';

interface AuthResponse {
  token: string;
  expiresAt: string;
  user: PortalUser;
}

interface PortalAuthContextValue {
  user: PortalUser | null;
  token: string | null;
  permissions: Record<string, string>;
  settings: Record<string, string>;
  adminClaimRequired: boolean;
  loadingBootstrap: boolean;
  login: (params: {
    identifier: string;
    password: string;
    role: PortalRole;
    rememberMe: boolean;
  }) => Promise<PortalUser>;
  claimAdmin: (params: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<PortalUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  refreshBootstrapStatus: () => Promise<void>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  uploadPortalFile: (
    file: File,
    kind: 'file' | 'avatar'
  ) => Promise<{ url: string; fileName: string }>;
  downloadProtectedFile: (url: string, fallbackName?: string) => Promise<void>;
}

const PortalAuthContext = createContext<PortalAuthContextValue | null>(null);

export function PortalAuthProvider({ children }: { children: ReactNode }) {
  // Token kept strictly in React state (in-memory only, never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PortalUser | null>(null);
  const [permissions, setPermissions] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [adminClaimRequired, setAdminClaimRequired] = useState(false);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);

  const refreshBootstrapStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/portal/auth/bootstrap-status');
      if (res.ok) {
        const data = (await res.json()) as { adminClaimRequired?: boolean };
        setAdminClaimRequired(Boolean(data.adminClaimRequired));
      }
    } catch {
      // ignore initial check errors
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrapStatus();
  }, [refreshBootstrapStatus]);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (
        options.body &&
        !(options.body instanceof FormData) &&
        !headers.has('Content-Type')
      ) {
        headers.set('Content-Type', 'application/json');
      }

      const res = await fetch(url, { ...options, headers });
      const contentType = res.headers.get('content-type') || '';

      if (!res.ok) {
        if (res.status === 401 && token) {
          setToken(null);
          setUser(null);
        }
        let message = `Request failed (${res.status})`;
        if (contentType.includes('application/json')) {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) message = errJson.error;
        }
        throw new Error(message);
      }

      if (contentType.includes('application/json')) {
        return (await res.json()) as T;
      }
      return (await res.text()) as unknown as T;
    },
    [token]
  );

  const fetchMeWithToken = useCallback(async (authToken: string) => {
    const res = await fetch('/api/portal/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      user: PortalUser;
      permissions: Record<string, string>;
      settings: Record<string, string>;
    };
    setUser(data.user);
    setPermissions(data.permissions || {});
    setSettings(data.settings || {});
  }, []);

  const refreshMe = useCallback(async () => {
    if (!token) return;
    await fetchMeWithToken(token);
  }, [token, fetchMeWithToken]);

  const login = useCallback(
    async (params: {
      identifier: string;
      password: string;
      role: PortalRole;
      rememberMe: boolean;
    }): Promise<PortalUser> => {
      const res = await fetch('/api/portal/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json()) as Partial<AuthResponse> & {
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Login failed. Please try again.');
      }
      setToken(data.token);
      setUser(data.user);
      await fetchMeWithToken(data.token);
      return data.user;
    },
    [fetchMeWithToken]
  );

  const claimAdmin = useCallback(
    async (params: {
      fullName: string;
      username: string;
      email: string;
      password: string;
    }): Promise<PortalUser> => {
      const res = await fetch('/api/portal/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json()) as Partial<AuthResponse> & {
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Failed to activate admin account.');
      }
      setToken(data.token);
      setUser(data.user);
      setAdminClaimRequired(false);
      await fetchMeWithToken(data.token);
      return data.user;
    },
    [fetchMeWithToken]
  );

  const logout = useCallback(async () => {
    if (token) {
      try {
        await fetch('/api/portal/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore logout network errors
      }
    }
    setToken(null);
    setUser(null);
    setPermissions({});
    setSettings({});
  }, [token]);

  const uploadPortalFile = useCallback(
    async (
      file: File,
      kind: 'file' | 'avatar'
    ): Promise<{ url: string; fileName: string }> => {
      if (!token) throw new Error('Authentication required.');
      const formData = new FormData();
      formData.append('kind', kind);
      formData.append('file', file);

      const res = await fetch('/api/portal/files/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = (await res.json()) as {
        url?: string;
        fileName?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'File upload failed.');
      }
      return { url: data.url, fileName: data.fileName || file.name };
    },
    [token]
  );

  const downloadProtectedFile = useCallback(
    async (url: string, fallbackName = 'idh-resource') => {
      if (!token) throw new Error('Please log in to download this file.');
      const targetUrl = fallbackName
        ? `${url}${url.includes('?') ? '&' : '?'}name=${encodeURIComponent(fallbackName)}`
        : url;
      const res = await fetch(targetUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        let errMsg = 'Download failed.';
        try {
          const json = (await res.json()) as { error?: string };
          if (json.error) errMsg = json.error;
        } catch {
          // ignore
        }
        throw new Error(errMsg);
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = fallbackName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    },
    [token]
  );

  return (
    <PortalAuthContext.Provider
      value={{
        user,
        token,
        permissions,
        settings,
        adminClaimRequired,
        loadingBootstrap,
        login,
        claimAdmin,
        logout,
        refreshMe,
        refreshBootstrapStatus,
        apiFetch,
        uploadPortalFile,
        downloadProtectedFile,
      }}
    >
      {children}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth() {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) {
    throw new Error('usePortalAuth must be used inside PortalAuthProvider');
  }
  return ctx;
}
