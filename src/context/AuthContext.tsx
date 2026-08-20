import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { getPasswordResetRedirectUrl } from "@/lib/auth-reset";
import { DEMO_ACCOUNTS, type AppUser, type DemoAccount, type SubscriptionStatus } from "@/types/hope-post";

const LOCAL_SESSION_KEY = "pivoton-auth-session";
const SUBSCRIPTION_KEY_PREFIX = "pivoton-subscription";

function loadSubscriptionStatus(userId: string): SubscriptionStatus {
  if (typeof window === "undefined") return "free";
  const raw = localStorage.getItem(`${SUBSCRIPTION_KEY_PREFIX}_${userId}`);
  if (raw === "premium" || raw === "broker_pro" || raw === "free") return raw;
  return "free";
}

function saveSubscriptionStatus(userId: string, status: SubscriptionStatus) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`${SUBSCRIPTION_KEY_PREFIX}_${userId}`, status);
}

function withSubscription(user: AppUser): AppUser {
  const subscriptionStatus = loadSubscriptionStatus(user.id);
  const rolePremium = user.role?.toLowerCase().includes("premium") ?? false;
  const isPremium =
    subscriptionStatus === "premium" ||
    subscriptionStatus === "broker_pro" ||
    rolePremium;

  return {
    ...user,
    subscriptionStatus: isPremium && subscriptionStatus === "free" ? "premium" : subscriptionStatus,
    isPremium,
  };
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function userFromSession(session: Session): AppUser {
  const meta = session.user.user_metadata as { full_name?: string; role?: string };
  const fullName = meta.full_name ?? session.user.email?.split("@")[0] ?? "User";
  return withSubscription({
    id: session.user.id,
    email: session.user.email ?? "",
    fullName,
    avatar: initials(fullName),
    role: meta.role,
  });
}

function userFromDemo(account: DemoAccount): AppUser {
  const isPremiumRole = account.role.toLowerCase().includes("premium");
  return withSubscription({
    id: `demo-${account.email.split("@")[0]}`,
    email: account.email,
    fullName: account.fullName,
    avatar: initials(account.fullName),
    role: account.role,
    ...(isPremiumRole
      ? { subscriptionStatus: "premium" as const, isPremium: true }
      : {}),
  });
}

function loadLocalSession(): AppUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? withSubscription(JSON.parse(raw) as AppUser) : null;
  } catch {
    return null;
  }
}

function saveLocalSession(user: AppUser | null) {
  if (typeof window === "undefined") return;
  if (user) localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
  else localStorage.removeItem(LOCAL_SESSION_KEY);
}

interface AuthContextValue {
  user: AppUser | null;
  session: Session | null;
  isLoading: boolean;
  authModalOpen: boolean;
  authPrompt: string | null;
  openAuthModal: (prompt?: string) => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  demoLogin: (account: DemoAccount) => Promise<void>;
  signOut: () => Promise<void>;
  upgradeToPremium: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPrompt, setAuthPrompt] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();

    if (!supabase) {
      setUser(loadLocalSession());
      setIsLoading(false);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setSession(data.session);
        setUser(userFromSession(data.session));
      } else {
        setUser(loadLocalSession());
      }
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setUser(userFromSession(nextSession));
        saveLocalSession(null);
      } else if (!loadLocalSession()) {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const openAuthModal = useCallback((prompt?: string) => {
    setAuthPrompt(prompt ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthPrompt(null);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error(
          "Authentication is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your deployment environment.",
        );
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.session) {
        setSession(data.session);
        setUser(userFromSession(data.session));
      }
      closeAuthModal();
    },
    [closeAuthModal],
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error(
          "Authentication is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your deployment environment.",
        );
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) throw error;

      if (data.session) {
        setSession(data.session);
        setUser(userFromSession(data.session));
        closeAuthModal();
        return;
      }

      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;
      if (signInData.session) {
        setSession(signInData.session);
        setUser(userFromSession(signInData.session));
      }
      closeAuthModal();
    },
    [closeAuthModal],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabase();
    if (!supabase) {
      throw new Error(
        "Authentication is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your deployment environment.",
      );
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: getPasswordResetRedirectUrl(),
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const supabase = getSupabase();
    if (!supabase) {
      throw new Error(
        "Authentication is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your deployment environment.",
      );
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }, []);

  const demoLogin = useCallback(
    async (account: DemoAccount) => {
      const supabase = getSupabase();

      if (supabase) {
        let { error } = await supabase.auth.signInWithPassword({
          email: account.email,
          password: account.password,
        });

        if (error) {
          const { error: signUpError } = await supabase.auth.signUp({
            email: account.email,
            password: account.password,
            options: { data: { full_name: account.fullName, role: account.role } },
          });
          if (signUpError && !signUpError.message.includes("already registered")) {
            // fall through to local demo
          } else {
            const retry = await supabase.auth.signInWithPassword({
              email: account.email,
              password: account.password,
            });
            if (!retry.error && retry.data.session) {
              setSession(retry.data.session);
              setUser(userFromSession(retry.data.session));
              closeAuthModal();
              return;
            }
          }
        } else {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            setSession(data.session);
            setUser(userFromSession(data.session));
            closeAuthModal();
            return;
          }
        }
      }

      const demoUser = userFromDemo(account);
      saveLocalSession(demoUser);
      setUser(demoUser);
      setSession(null);
      closeAuthModal();
    },
    [closeAuthModal],
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    saveLocalSession(null);
    setUser(null);
    setSession(null);
  }, []);

  const upgradeToPremium = useCallback(() => {
    if (!user) {
      openAuthModal("Sign in to upgrade to Pivoton Premium.");
      return;
    }
    saveSubscriptionStatus(user.id, "premium");
    setUser(withSubscription({ ...user, subscriptionStatus: "premium", isPremium: true }));
  }, [user, openAuthModal]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isLoading,
      authModalOpen,
      authPrompt,
      openAuthModal,
      closeAuthModal,
      signIn,
      signUp,
      requestPasswordReset,
      updatePassword,
      demoLogin,
      signOut,
      upgradeToPremium,
    }),
    [
      user,
      session,
      isLoading,
      authModalOpen,
      authPrompt,
      openAuthModal,
      closeAuthModal,
      signIn,
      signUp,
      requestPasswordReset,
      updatePassword,
      demoLogin,
      signOut,
      upgradeToPremium,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { DEMO_ACCOUNTS, isSupabaseConfigured };
