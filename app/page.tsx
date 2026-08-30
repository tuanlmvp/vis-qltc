"use client";

import { useCallback, useEffect, useState } from "react";
import {
  listReceipts,
  listExpenses,
  addReceipt,
  addExpense,
  updateReceipt,
  updateExpense,
  deleteReceipt,
  deleteExpense,
  resetReceipts,
  resetExpenses,
  setOpeningBalance,
  getTotals,
  STORE_EVENT,
  type Entry,
  type EntryInput,
  type Totals,
} from "@/lib/store";
import Link from "next/link";
import SummaryCards from "@/components/SummaryCards";
import EntrySection from "@/components/EntrySection";
import OpeningBalanceModal from "@/components/OpeningBalanceModal";
import LegacyMigrationBanner from "@/components/LegacyMigrationBanner";
import AuthHeaderControl from "@/components/AuthHeaderControl";

const EMPTY_TOTALS: Totals = {
  tonDauKy: 0,
  tongThu: 0,
  tongChi: 0,
  tonQuy: 0,
};

export default function DashboardPage() {
  const [receipts, setReceipts] = useState<Entry[]>([]);
  const [expenses, setExpenses] = useState<Entry[]>([]);
  const [totals, setTotals] = useState<Totals>(EMPTY_TOTALS);
  const [loading, setLoading] = useState(true);

  const [openingOpen, setOpeningOpen] = useState(false);
  const [savingOpening, setSavingOpening] = useState(false);

  /** Tải lại toàn bộ dữ liệu từ store. */
  const reloadAll = useCallback(async () => {
    const [r, e, t] = await Promise.all([
      listReceipts(),
      listExpenses(),
      getTotals(),
    ]);
    setReceipts(r);
    setExpenses(e);
    setTotals(t);
  }, []);

  // Tải lần đầu + lắng nghe thay đổi dữ liệu (kể cả từ tab khác)
  useEffect(() => {
    let mounted = true;
    (async () => {
      await reloadAll();
      if (mounted) setLoading(false);
    })();

    const onChange = () => reloadAll();
    window.addEventListener(STORE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      mounted = false;
      window.removeEventListener(STORE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [reloadAll]);

  // --- Handlers: chỉ gọi qua lib/store.ts, rồi tải lại giao diện ---
  const onAddReceipt = async (data: EntryInput) => {
    await addReceipt(data);
    await reloadAll();
  };
  const onAddExpense = async (data: EntryInput) => {
    await addExpense(data);
    await reloadAll();
  };
  const onUpdateReceipt = async (id: string, data: EntryInput) => {
    await updateReceipt(id, data);
    await reloadAll();
  };
  const onUpdateExpense = async (id: string, data: EntryInput) => {
    await updateExpense(id, data);
    await reloadAll();
  };
  const onDeleteReceipt = async (id: string) => {
    await deleteReceipt(id);
    await reloadAll();
  };
  const onDeleteExpense = async (id: string) => {
    await deleteExpense(id);
    await reloadAll();
  };
  const onResetReceipts = async () => {
    await resetReceipts();
    await reloadAll();
  };
  const onResetExpenses = async () => {
    await resetExpenses();
    await reloadAll();
  };
  const onSetOpening = async (amount: number) => {
    setSavingOpening(true);
    try {
      await setOpeningBalance(amount);
      await reloadAll();
      setOpeningOpen(false);
    } finally {
      setSavingOpening(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-light">
      {/* Header gradient */}
      <header className="bg-gradient-to-r from-brand-primary to-brand-purple text-white shadow-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 sm:py-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m2 22 1-6 12-12a2.83 2.83 0 1 1 4 4L7 20l-5 2z" opacity="0" />
                <path d="M3 21h18" />
                <path d="M5 21V8l7-5 7 5v13" />
                <path d="M9 21v-6h6v6" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Quản lý Quỹ Trường
              </h1>
              <p className="mt-0.5 text-sm text-white/70">
                Theo dõi thu – chi quỹ trường
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/bao-cao"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M9 15h6M9 11h6" />
              </svg>
              Xem báo cáo
            </Link>
            <AuthHeaderControl />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Di chuyển dữ liệu cũ từ localStorage (nếu có) — tuỳ chọn */}
        <LegacyMigrationBanner onMigrated={reloadAll} />

        {/* Thẻ số liệu */}
        <SummaryCards
          totals={totals}
          loading={loading}
          onEditOpening={() => setOpeningOpen(true)}
        />

        {/* Hai khu vực thu / chi */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <EntrySection
            kind="thu"
            entries={receipts}
            onAdd={onAddReceipt}
            onUpdate={onUpdateReceipt}
            onDelete={onDeleteReceipt}
            onReset={onResetReceipts}
          />
          <EntrySection
            kind="chi"
            entries={expenses}
            onAdd={onAddExpense}
            onUpdate={onUpdateExpense}
            onDelete={onDeleteExpense}
            onReset={onResetExpenses}
          />
        </div>

        {/* Modal nhập/sửa tồn đầu kỳ */}
        <OpeningBalanceModal
          open={openingOpen}
          current={totals.tonDauKy}
          loading={savingOpening}
          onSubmit={onSetOpening}
          onClose={() => !savingOpening && setOpeningOpen(false)}
        />

        <p className="pt-2 text-center text-xs text-gray-400">
          Dữ liệu phiếu thu/chi được lưu trên Supabase · Ai cũng xem được ·
          Cần đăng nhập để chỉnh sửa
        </p>
      </main>
    </div>
  );
}
