"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSession, onAuthStateChange } from "@/lib/auth";

interface AuthContextValue {
  /** Đang tải phiên lần đầu (tránh nháy giao diện lúc mới vào trang). */
  loading: boolean;
  isLoggedIn: boolean;
  /** Email tài khoản đang đăng nhập, null nếu chưa đăng nhập. */
  email: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  loading: true,
  isLoggedIn: false,
  email: null,
});

/**
 * Theo dõi trạng thái đăng nhập Supabase Auth cho toàn app.
 * Mount 1 lần ở app/layout.tsx, bọc ngoài {children}.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    getSession().then((s) => {
      if (mounted) {
        setSession(s);
        setLoading(false);
      }
    });

    const unsubscribe = onAuthStateChange((s) => {
      setSession(s);
      setLoading(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const value: AuthContextValue = {
    loading,
    isLoggedIn: session !== null,
    email: session?.user?.email ?? null,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Đọc trạng thái đăng nhập hiện tại: { loading, isLoggedIn, email }. */
export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
