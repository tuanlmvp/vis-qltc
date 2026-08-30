"use client";

import { useEffect, useRef, useState } from "react";
import { signIn } from "@/lib/auth";

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
}

/** Modal đăng nhập: Tài khoản + Mật khẩu. */
export default function LoginModal({ open, onClose }: LoginModalProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setIdentifier("");
      setPassword("");
      setError("");
      const t = window.setTimeout(() => firstFieldRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    if (!identifier.trim() || !password) {
      setError("Vui lòng nhập đầy đủ tài khoản và mật khẩu.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await signIn(identifier, password);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sai tài khoản hoặc mật khẩu.");
    } finally {
      setLoading(false);
    }
  }

  const labelCls = "block text-sm font-semibold text-brand-ink mb-1.5";
  const inputCls =
    "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-brand-ink outline-none transition focus:border-brand-purple focus:ring-4 focus:ring-brand-purple/20 disabled:bg-gray-50";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập"
    >
      <div
        className="absolute inset-0 bg-brand-primary/40 backdrop-blur-sm animate-fade-in"
        onClick={() => !loading && onClose()}
      />
      <div className="relative w-full max-w-sm rounded-xl2 bg-white shadow-card animate-pop-in">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-lg font-bold text-brand-primary">Đăng nhập</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Đóng"
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5" noValidate>
          <div className="space-y-4">
            <div>
              <label htmlFor="f-identifier" className={labelCls}>
                Tài khoản
              </label>
              <input
                id="f-identifier"
                ref={firstFieldRef}
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={loading}
                placeholder="admin"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="f-password" className={labelCls}>
                Mật khẩu
              </label>
              <input
                id="f-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>
          </div>

          {error && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
              {error}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-purpleDeep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
