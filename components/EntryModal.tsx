"use client";

import { useEffect, useRef, useState } from "react";
import type { EntryInput } from "@/lib/store";
import { today } from "@/lib/format";

type Kind = "thu" | "chi";
type Mode = "add" | "edit";

interface EntryModalProps {
  open: boolean;
  kind: Kind;
  /** "add" (mặc định) = thêm phiếu mới; "edit" = sửa phiếu có sẵn. */
  mode?: Mode;
  /** Giá trị điền sẵn khi mode="edit". */
  initialData?: EntryInput | null;
  loading?: boolean;
  onSubmit: (data: EntryInput) => void;
  onClose: () => void;
}

const CONFIG: Record<
  Kind,
  { label: string; ring: string; button: string }
> = {
  thu: {
    label: "phiếu thu",
    ring: "focus:border-emerald-500 focus:ring-emerald-200",
    button:
      "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-400",
  },
  chi: {
    label: "phiếu chi",
    ring: "focus:border-brand-accent focus:ring-orange-200",
    button:
      "bg-brand-accent hover:bg-orange-600 focus-visible:ring-orange-400",
  },
};

/** Modal chứa form thêm/sửa phiếu thu/chi. */
export default function EntryModal({
  open,
  kind,
  mode = "add",
  initialData = null,
  loading = false,
  onSubmit,
  onClose,
}: EntryModalProps) {
  const cfg = CONFIG[kind];
  const isEdit = mode === "edit";
  const title = isEdit ? `Sửa ${cfg.label}` : `Nhập ${cfg.label}`;

  const [content, setContent] = useState("");
  const [amount, setAmount] = useState("");
  const [entryDate, setEntryDate] = useState(today());
  const [category, setCategory] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const firstFieldRef = useRef<HTMLInputElement>(null);

  // Reset (hoặc điền sẵn khi sửa) form mỗi khi mở modal
  useEffect(() => {
    if (open) {
      if (isEdit && initialData) {
        setContent(initialData.content);
        setAmount(String(initialData.amount));
        setEntryDate(initialData.entry_date);
        setCategory(initialData.category);
      } else {
        setContent("");
        setAmount("");
        setEntryDate(today());
        setCategory("");
      }
      setErrors({});
      // Focus vào ô Nội dung
      const t = window.setTimeout(() => firstFieldRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, initialData]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  function validate(): EntryInput | null {
    const next: Record<string, string> = {};
    const trimmed = content.trim();
    const amt = Math.round(Number(amount));

    if (!trimmed) next.content = "Vui lòng nhập nội dung.";
    if (!amount.trim() || !Number.isFinite(amt) || amt <= 0) {
      next.amount = "Số tiền phải lớn hơn 0.";
    }
    if (!entryDate) next.entryDate = "Vui lòng chọn ngày.";

    setErrors(next);
    if (Object.keys(next).length > 0) return null;

    return {
      content: trimmed,
      amount: amt,
      entry_date: entryDate,
      category: category.trim(),
    };
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const data = validate();
    if (data) onSubmit(data);
  }

  const labelCls = "block text-sm font-semibold text-brand-ink mb-1.5";
  const inputCls =
    "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-brand-ink outline-none transition focus:ring-4 disabled:bg-gray-50";
  const errCls = "mt-1 text-xs font-medium text-red-600";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-brand-primary/40 backdrop-blur-sm animate-fade-in"
        onClick={() => !loading && onClose()}
      />
      <div className="relative w-full max-w-lg rounded-xl2 bg-white shadow-card animate-pop-in">
        {/* Header modal */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-lg font-bold text-brand-primary">{title}</h3>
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

        {/* Thân form */}
        <form onSubmit={handleSubmit} className="px-6 py-5" noValidate>
          <div className="space-y-4">
            {/* Nội dung */}
            <div>
              <label htmlFor="f-content" className={labelCls}>
                Nội dung <span className="text-red-500">*</span>
              </label>
              <input
                id="f-content"
                ref={firstFieldRef}
                type="text"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={loading}
                placeholder="Ví dụ: Thu quỹ lớp tháng 9"
                className={`${inputCls} ${cfg.ring} ${
                  errors.content ? "border-red-400" : ""
                }`}
              />
              {errors.content && <p className={errCls}>{errors.content}</p>}
            </div>

            {/* Số tiền */}
            <div>
              <label htmlFor="f-amount" className={labelCls}>
                Số tiền (đ) <span className="text-red-500">*</span>
              </label>
              <input
                id="f-amount"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={loading}
                placeholder="Ví dụ: 1500000"
                className={`${inputCls} ${cfg.ring} ${
                  errors.amount ? "border-red-400" : ""
                }`}
              />
              {errors.amount ? (
                <p className={errCls}>{errors.amount}</p>
              ) : (
                amount.trim() &&
                Number(amount) > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    ={" "}
                    {Math.round(Number(amount)).toLocaleString("vi-VN")} đ
                  </p>
                )
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Ngày tháng */}
              <div>
                <label htmlFor="f-date" className={labelCls}>
                  Ngày tháng <span className="text-red-500">*</span>
                </label>
                <input
                  id="f-date"
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  disabled={loading}
                  className={`${inputCls} ${cfg.ring} ${
                    errors.entryDate ? "border-red-400" : ""
                  }`}
                />
                {errors.entryDate && (
                  <p className={errCls}>{errors.entryDate}</p>
                )}
              </div>

              {/* Loại/Danh mục */}
              <div>
                <label htmlFor="f-category" className={labelCls}>
                  Loại/Danh mục
                </label>
                <input
                  id="f-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={loading}
                  placeholder="Có thể để trống"
                  className={`${inputCls} ${cfg.ring}`}
                />
              </div>
            </div>
          </div>

          {/* Nút hành động */}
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
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${cfg.button}`}
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {loading ? "Đang lưu..." : isEdit ? "Cập nhật" : "Lưu"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
