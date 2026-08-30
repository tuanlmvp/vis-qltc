"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { signOut } from "@/lib/auth";
import LoginModal from "./LoginModal";

/** Cụm nút đăng nhập/đăng xuất dùng chung ở header các trang. */
export default function AuthHeaderControl() {
  const { loading, isLoggedIn, email } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  if (loading) {
    // Tránh nháy giao diện trong lúc chờ xác định phiên đăng nhập lần đầu.
    return <span className="h-9 w-24 animate-pulse rounded-lg bg-white/15" aria-hidden />;
  }

  if (isLoggedIn) {
    const displayName = email ? email.split("@")[0] : "";
    return (
      <div className="flex items-center gap-2.5">
        <span className="hidden text-sm text-white/80 sm:inline">
          Đang đăng nhập: <span className="font-semibold text-white">{displayName}</span>
        </span>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {signingOut && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          Đăng xuất
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setLoginOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <path d="M10 17l5-5-5-5" />
          <path d="M15 12H3" />
        </svg>
        Đăng nhập
      </button>
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}
