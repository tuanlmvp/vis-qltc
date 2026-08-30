/**
 * Di chuyển dữ liệu cũ (Bước 1/2 — lưu trong localStorage) lên Supabase.
 * Chạy 1 lần, độc lập với lib/store.ts: đọc thẳng localStorage bằng đúng
 * key cũ và ghi thẳng qua Supabase client (insert hàng loạt), không đi
 * qua addReceipt/addExpense (vốn chỉ dùng cho thêm từng phiếu một).
 */
import { supabase } from "./supabaseClient";

const LEGACY_KEY_RECEIPTS = "qt_receipts_v1";
const LEGACY_KEY_EXPENSES = "qt_expenses_v1";
const KEY_MIGRATED = "qt_migrated_to_supabase_v1";

interface LegacyEntry {
  content?: string;
  amount?: number;
  entry_date?: string;
  category?: string;
}

function readLegacy(key: string): LegacyEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toRows(entries: LegacyEntry[]) {
  return entries
    .filter((e) => e && e.content && Number(e.amount) > 0 && e.entry_date)
    .map((e) => ({
      content: String(e.content).trim(),
      amount: Math.round(Number(e.amount)),
      entry_date: e.entry_date as string,
      category: (e.category ?? "").trim(),
    }));
}

/** Có dữ liệu cũ trong localStorage chưa được di chuyển hay không. */
export function hasLegacyData(): boolean {
  if (typeof window === "undefined") return false;
  if (window.localStorage.getItem(KEY_MIGRATED)) return false;
  return (
    readLegacy(LEGACY_KEY_RECEIPTS).length > 0 ||
    readLegacy(LEGACY_KEY_EXPENSES).length > 0
  );
}

export interface MigrateResult {
  receiptsCount: number;
  expensesCount: number;
}

/** Đẩy toàn bộ phiếu thu/chi cũ trong localStorage lên Supabase (chạy 1 lần). */
export async function migrateLegacyDataToSupabase(): Promise<MigrateResult> {
  const receiptRows = toRows(readLegacy(LEGACY_KEY_RECEIPTS));
  const expenseRows = toRows(readLegacy(LEGACY_KEY_EXPENSES));

  if (receiptRows.length > 0) {
    const { error } = await supabase.from("receipts").insert(receiptRows);
    if (error) throw new Error(`Lỗi khi nhập phiếu thu cũ: ${error.message}`);
  }
  if (expenseRows.length > 0) {
    const { error } = await supabase.from("expenses").insert(expenseRows);
    if (error) throw new Error(`Lỗi khi nhập phiếu chi cũ: ${error.message}`);
  }

  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY_MIGRATED, "1");
  }

  return { receiptsCount: receiptRows.length, expensesCount: expenseRows.length };
}
