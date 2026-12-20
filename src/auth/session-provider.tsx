"use client";

import UserSession from "@/models/user-session";
import {
  AUTH_SESSION_CLEARED_EVENT,
  AUTH_SESSION_REFRESHED_EVENT,
  mergeRefreshedSession,
  type RefreshedAuthData,
} from "@/lib/auth-refresh";
import {
  ReactNode,
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";

type SessionContextValue = {
  session: UserSession | null;
  setSession: (s: UserSession | null) => void;
  clearSession: () => void;
};

const SessionContext = createContext<SessionContextValue>({
  session: null,
  setSession: () => {},
  clearSession: () => {},
});

type SessionProviderProps = {
  session: UserSession | null;
  children: ReactNode;
};

export default function SessionProvider({
  session: initialSession,
  children,
}: SessionProviderProps) {
  const [session, setSessionState] = useState<UserSession | null>(initialSession);

  const setSession = useCallback((s: UserSession | null) => {
    setSessionState(s);
  }, []);

  const clearSession = useCallback(() => {
    setSessionState(null);
  }, []);

  useEffect(() => {
    const handleRefreshed = (event: Event) => {
      const data = (event as CustomEvent<RefreshedAuthData>).detail;
      if (!data?.access_token) return;
      setSessionState((current) => mergeRefreshedSession(current, data));
    };

    const handleCleared = () => {
      setSessionState(null);
    };

    window.addEventListener(AUTH_SESSION_REFRESHED_EVENT, handleRefreshed);
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handleCleared);

    return () => {
      window.removeEventListener(AUTH_SESSION_REFRESHED_EVENT, handleRefreshed);
      window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handleCleared);
    };
  }, []);

  const value = useMemo(
    () => ({ session, setSession, clearSession }),
    [session, setSession, clearSession],
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext).session;
}

export function useSessionActions() {
  const { setSession, clearSession } = useContext(SessionContext);
  return { setSession, clearSession };
}
