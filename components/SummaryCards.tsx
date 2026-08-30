"use client";

import type { Totals } from "@/lib/store";
import { formatVND } from "@/lib/format";
import { useAuth } from "./AuthProvider";

interface SummaryCardsProps {
  totals: Totals;
  loading?: boolean;
  /** Mở modal nhập/sửa tồn đầu kỳ. */
  onEditOpening: () => void;
}

/** Các thẻ số liệu: Tồn đầu kỳ, Tổng thu, Tổng chi, Tồn quỹ. */
export default function SummaryCards({
  totals,
  loading,
  onEditOpening,
}: SummaryCardsProps) {
  const { isLoggedIn } = useAuth();

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Tồn đầu kỳ */}
      <Card
        label="Tồn đầu kỳ"
        value={totals.tonDauKy}
        loading={loading}
        className="bg-white ring-1 ring-indigo-100"
        labelClassName="text-brand-primary"
        valueClassName="text-brand-primary"
        icon={
          isLoggedIn ? (
            <button
              type="button"
              onClick={onEditOpening}
              aria-label="Nhập tồn đầu kỳ"
              title="Nhập / sửa tồn đầu kỳ"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light text-brand-primary transition hover:bg-brand-primary hover:text-white"
            >
              <PencilIcon />
            </button>
          ) : (
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light text-gray-300"
              title="Đăng nhập để chỉnh sửa"
            >
              <PencilIcon />
            </div>
          )
        }
        footer={
          isLoggedIn ? (
            <button
              type="button"
              onClick={onEditOpening}
              className="mt-1 text-xs font-semibold text-brand-purple underline-offset-2 hover:underline"
            >
              {totals.tonDauKy ? "Sửa tồn đầu kỳ" : "Nhập tồn đầu kỳ"}
            </button>
          ) : (
            <p className="mt-1 text-xs italic text-gray-400">
              Đăng nhập để chỉnh sửa
            </p>
          )
        }
      />

      {/* Tổng thu */}
      <Card
        label="Tổng thu"
        value={totals.tongThu}
        loading={loading}
        className="bg-white ring-1 ring-emerald-100"
        labelClassName="text-emerald-700"
        valueClassName="text-emerald-600"
        icon={
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ArrowIcon up />
          </div>
        }
      />

      {/* Tổng chi */}
      <Card
        label="Tổng chi"
        value={totals.tongChi}
        loading={loading}
        className="bg-white ring-1 ring-orange-100"
        labelClassName="text-orange-700"
        valueClassName="text-brand-accent"
        icon={
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-brand-accent">
            <ArrowIcon />
          </div>
        }
      />

      {/* Tồn quỹ — nổi bật nhất, gradient tím */}
      <Card
        label="Tồn quỹ"
        value={totals.tonQuy}
        loading={loading}
        highlight
        className="bg-gradient-to-br from-brand-purple to-brand-purpleDeep text-white shadow-card"
        labelClassName="text-white/80"
        valueClassName="text-white"
        icon={
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white">
            <WalletIcon />
          </div>
        }
        footer={
          <p className="mt-1 text-xs text-white/70">
            = Tồn đầu kỳ + Tổng thu − Tổng chi
          </p>
        }
      />
    </section>
  );
}

function Card({
  label,
  value,
  loading,
  icon,
  footer,
  className = "",
  labelClassName = "",
  valueClassName = "",
}: {
  label: string;
  value: number;
  loading?: boolean;
  icon: React.ReactNode;
  highlight?: boolean;
  footer?: React.ReactNode;
  className?: string;
  labelClassName?: string;
  valueClassName?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl2 p-5 shadow-soft transition ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-sm font-semibold ${labelClassName}`}>{label}</p>
          <p
            className={`mt-2 truncate text-2xl font-extrabold tracking-tight ${valueClassName}`}
            title={formatVND(value)}
          >
            {loading ? (
              <span className="inline-block h-7 w-28 animate-pulse rounded bg-black/10" />
            ) : (
              formatVND(value)
            )}
          </p>
          {footer}
        </div>
        {icon}
      </div>
    </div>
  );
}

function PencilIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function ArrowIcon({ up }: { up?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: up ? "rotate(0deg)" : "rotate(180deg)" }}
    >
      <path d="M12 19V5" />
      <path d="m5 12 7-7 7 7" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2" />
      <path d="M3 7h16a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-3a2 2 0 0 0 0 4h3" />
      <path d="M16 12h.01" />
    </svg>
  );
}
