import { useEffect, useState } from "react";
import { createAuthBootstrap } from "./auth-bootstrap";
import { supabase } from "@/integrations/supabase/client";
import { hasBackendEnv } from "@/integrations/backend-config";
import type { Session, User } from "@supabase/supabase-js";
import { hasAnalyticsConsent } from "@/lib/consent";
import { identifyPosthogUser, resetPosthogUser } from "@/lib/posthog";

// Supabase stores the session under this key in localStorage.
function storageKey(): string {
  const ref = (import.meta.env.VITE_SUPABASE_PROJECT_ID as string | undefined)
    ?? new URL((import.meta.env.VITE_SUPABASE_URL as string) || "https://x.supabase.co").hostname.split(".")[0];
  return `sb-${ref}-auth-token`;
}

/** Synchronously checks whether a Supabase session token is already stored in
 *  localStorage.  When true, getSession() is performing a background network
 *  token-refresh — allow the longer returning-session safety window.
 *  Exported so layout chrome can optimistically render for returning users
 *  while the session is still being verified. */
export function hasStoredSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return Boolean(parsed?.access_token || parsed?.refresh_token);
  } catch {
    return false;
  }
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasBackendEnv()) {
      setSession(null);
      setUser(null);
      setLoading(false);
      return;
    }

    const guard = createAuthBootstrap(hasStoredSession());
    const timeout = setTimeout(() => {
      if (guard.isActive()) setLoading(false);
    }, guard.timeoutMs);
    const applySession = (next: Session | null) => {
      setSession(next);
      setUser(next?.user ?? null);
      setLoading(false);
      clearTimeout(timeout);
      if (next?.user) {
        if (hasAnalyticsConsent()) identifyPosthogUser(next.user.id);
      } else resetPosthogUser();
    };

    // Subscribe before reading: a newer sign-in/sign-out always wins the race.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (guard.event()) applySession(next);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!guard.acceptInitial()) return;
      if (!error) applySession(data.session);
    }).catch(() => {
      // Never erase a newer auth event or delete persisted credentials on a read failure.
    }).finally(() => {
      if (guard.isActive()) {
        clearTimeout(timeout);
        setLoading(false);
      }
    });

    return () => {
      guard.dispose();
      sub.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  return { session, user, loading };
}
