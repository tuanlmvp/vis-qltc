"use client";

import { useEffect, useState } from "react";
import { STORE_ERROR_EVENT } from "@/lib/store";

interface ToastItem {
  id: string;
  message: string;
}

const AUTO_DISMISS_MS = 6000;

/**
 * Hiển thị thông báo lỗi thân thiện khi lib/store.ts gọi Supabase thất bại
 * (mạng lỗi, sai cấu hình...). Mount 1 lần ở layout gốc — không đụng đến
 * giao diện các trang hiện có.
 */
export default function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    function onError(e: Event) {
      const detail = (e as CustomEvent<{ message: string }>).detail;
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { id, message: detail?.message || "Đã xảy ra lỗi." }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, AUTO_DISMISS_MS);
    }
    window.addEventListener(STORE_ERROR_EVENT, onError);
    return () => window.removeEventListener(STORE_ERROR_EVENT, onError);
  }, []);

  function dismiss(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 print:hidden">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="alert"
          className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl2 bg-white px-4 py-3 text-sm text-brand-ink shadow-card ring-1 ring-red-100 animate-pop-in"
        >
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            </svg>
          </span>
          <p className="flex-1 leading-snug">{t.message}</p>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Đóng thông báo"
            className="mt-0.5 shrink-0 text-gray-400 transition hover:text-gray-600"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
