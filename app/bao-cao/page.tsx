"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  listReceipts,
  listExpenses,
  getOpeningBalance,
  getReportSettings,
  setReportSettings,
  STORE_EVENT,
  type Entry,
  type ReportSettings,
} from "@/lib/store";
import { exportReportToExcel } from "@/lib/exportExcel";
import ReportPreview from "@/components/ReportPreview";
import ReportSettingsPanel from "@/components/ReportSettingsPanel";
import AuthHeaderControl from "@/components/AuthHeaderControl";

const DEFAULT_SETTINGS: ReportSettings = {
  nguoiLapBang: "",
  hoiTruong: "",
  diaDiem: "Hà Nội",
  ngayKy: "",
  kyBaoCao: "",
};

/** Sắp theo ngày tăng dần (dùng riêng cho báo cáo, khác dashboard). */
function sortAscending(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    if (a.entry_date !== b.entry_date) return a.entry_date < b.entry_date ? -1 : 1;
    return a.created_at < b.created_at ? -1 : 1;
  });
}

function inRange(dateStr: string, from: string, to: string): boolean {
  if (from && dateStr < from) return false;
  if (to && dateStr > to) return false;
  return true;
}

export default function ReportPage() {
  const [receipts, setReceipts] = useState<Entry[]>([]);
  const [expenses, setExpenses] = useState<Entry[]>([]);
  const [tonDauKy, setTonDauKy] = useState(0);
  const [settings, setSettings] = useState<ReportSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Bộ lọc: ô nhập (pending) tách khỏi bộ lọc đang áp dụng, để bấm "Lọc" mới áp dụng
  const [pendingFrom, setPendingFrom] = useState("");
  const [pendingTo, setPendingTo] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const reloadAll = useCallback(async () => {
    const [r, e, ob, s] = await Promise.all([
      listReceipts(),
      listExpenses(),
      getOpeningBalance(),
      getReportSettings(),
    ]);
    setReceipts(r);
    setExpenses(e);
    setTonDauKy(ob);
    setSettings(s);
  }, []);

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

  const filteredReceipts = useMemo(
    () => sortAscending(receipts.filter((e) => inRange(e.entry_date, fromDate, toDate))),
    [receipts, fromDate, toDate],
  );
  const filteredExpenses = useMemo(
    () => sortAscending(expenses.filter((e) => inRange(e.entry_date, fromDate, toDate))),
    [expenses, fromDate, toDate],
  );

  const tongThu = filteredReceipts.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
  const tongChi = filteredExpenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
  const tonQuy = tonDauKy + tongThu - tongChi;

  function applyFilter() {
    setFromDate(pendingFrom);
    setToDate(pendingTo);
  }
  function clearFilter() {
    setPendingFrom("");
    setPendingTo("");
    setFromDate("");
    setToDate("");
  }

  async function handleSaveSettings(data: ReportSettings) {
    await setReportSettings(data);
    await reloadAll();
  }

  async function handleExportExcel() {
    setExporting(true);
    try {
      await exportReportToExcel({
        receipts: filteredReceipts,
        expenses: filteredExpenses,
        tonDauKy,
        tongThu,
        tongChi,
        tonQuy,
        settings,
        fromDate,
        toDate,
      });
    } finally {
      setExporting(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  const hasFilter = Boolean(fromDate || toDate || pendingFrom || pendingTo);

  return (
    <div className="min-h-screen bg-brand-light">
      {/* Header — ẩn khi in */}
      <header className="bg-gradient-to-r from-brand-primary to-brand-purple text-white shadow-card print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
          <div>
            <h1 className="text-lg font-extrabold sm:text-xl">
              Báo cáo thu – chi quỹ trường
            </h1>
            <p className="mt-0.5 text-sm text-white/70">
              Xem, in và xuất báo cáo theo kỳ
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6" />
              </svg>
              Quay lại Dashboard
            </Link>
            <AuthHeaderControl />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {/* Bộ lọc kỳ — ẩn khi in */}
        <section className="rounded-xl2 bg-white p-5 shadow-soft print:hidden">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">
                Từ ngày
              </label>
              <input
                type="date"
                value={pendingFrom}
                onChange={(e) => setPendingFrom(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-brand-purple focus:ring-4 focus:ring-brand-purple/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">
                Đến ngày
              </label>
              <input
                type="date"
                value={pendingTo}
                onChange={(e) => setPendingTo(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-brand-purple focus:ring-4 focus:ring-brand-purple/15"
              />
            </div>
            <button
              type="button"
              onClick={applyFilter}
              className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-purpleDeep"
            >
              Lọc
            </button>
            {hasFilter && (
              <button
                type="button"
                onClick={clearFilter}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
              >
                Xoá lọc
              </button>
            )}
          </div>
        </section>

        {/* Cài đặt báo cáo — ẩn khi in (component tự ẩn) */}
        <ReportSettingsPanel settings={settings} onSave={handleSaveSettings} />

        {/* Nút hành động — ẩn khi in */}
        <div className="flex flex-wrap gap-3 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-brand-ink shadow-soft transition hover:bg-gray-50"
          >
            <PrinterIcon />
            In / Lưu PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting ? <Spinner /> : <ExcelIcon />}
            {exporting ? "Đang tạo file..." : "Kết xuất Excel"}
          </button>
        </div>

        {/* Bản xem trước báo cáo */}
        {loading ? (
          <div className="rounded-xl2 bg-white p-10 text-center text-gray-400 shadow-soft">
            Đang tải...
          </div>
        ) : (
          <ReportPreview
            receipts={filteredReceipts}
            expenses={filteredExpenses}
            tonDauKy={tonDauKy}
            tongThu={tongThu}
            tongChi={tongChi}
            tonQuy={tonQuy}
            settings={settings}
            fromDate={fromDate}
            toDate={toDate}
          />
        )}
      </main>
    </div>
  );
}

function PrinterIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9V2h12v7" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v8H6z" />
    </svg>
  );
}

function ExcelIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="m8 13 2.5 6M10.5 13 8 19" />
      <path d="m16 13-2.5 6M13.5 13 16 19" />
    </svg>
  );
}

function Spinner() {
  return (
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
  );
}
