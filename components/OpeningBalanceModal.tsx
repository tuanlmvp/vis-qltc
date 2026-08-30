"use client";

import { useEffect, useRef, useState } from "react";

interface OpeningBalanceModalProps {
  open: boolean;
  /** Giá trị tồn đầu kỳ hiện tại, để điền sẵn. */
  current: number;
  loading?: boolean;
  onSubmit: (amount: number) => void;
  onClose: () => void;
}

/** Modal nhập/sửa tồn đầu kỳ (số dư mang sang). */
export default function OpeningBalanceModal({
  open,
  current,
  loading = false,
  onSubmit,
  onClose,
}: OpeningBalanceModalProps) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setAmount(current ? String(current) : "");
      setError("");
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open, current]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const raw = amount.trim() === "" ? "0" : amount.trim();
    const value = Math.round(Number(raw));
    if (!Number.isFinite(value) || value < 0) {
      setError("Tồn đầu kỳ phải là số ≥ 0.");
      return;
    }
    onSubmit(value);
  }

  const preview =
    amount.trim() !== "" && Number.isFinite(Number(amount))
      ? Math.round(Number(amount)).toLocaleString("vi-VN")
      : "0";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Nhập tồn đầu kỳ"
    >
      <div
        className="absolute inset-0 bg-brand-primary/40 backdrop-blur-sm animate-fade-in"
        onClick={() => !loading && onClose()}
      />
      <div className="relative w-full max-w-md rounded-xl2 bg-white shadow-card animate-pop-in">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-lg font-bold text-brand-primary">
            Tồn đầu kỳ
          </h3>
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
          <p className="mb-4 text-sm leading-relaxed text-gray-500">
            Số dư quỹ mang sang từ kỳ trước. Tồn quỹ sẽ được tính lại:{" "}
            <span className="font-semibold text-brand-ink">
              Tồn đầu kỳ + Tổng thu − Tổng chi
            </span>
            .
          </p>

          <label htmlFor="f-opening" className="mb-1.5 block text-sm font-semibold text-brand-ink">
            Số tiền tồn đầu kỳ (đ)
          </label>
          <input
            id="f-opening"
            ref={inputRef}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={loading}
            placeholder="Ví dụ: 2000000 (nhập 0 nếu không có)"
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-brand-ink outline-none transition focus:ring-4 focus:border-brand-purple focus:ring-brand-purple/20 disabled:bg-gray-50 ${
              error ? "border-red-400" : "border-gray-300"
            }`}
          />
          {error ? (
            <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
          ) : (
            <p className="mt-1 text-xs text-gray-500">= {preview} đ</p>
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
              {loading ? "Đang lưu..." : "Lưu"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
