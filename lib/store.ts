/**
 * lib/store.ts — Lớp truy cập dữ liệu DUY NHẤT của ứng dụng.
 *
 * BƯỚC 3: phiếu thu/phiếu chi (receipts/expenses) đọc/ghi qua Supabase.
 * BƯỚC 5: Tồn đầu kỳ chuyển từ localStorage sang bảng Supabase `settings`
 * (key/value) — để cũng được bảo vệ bằng RLS (chỉ authenticated được ghi).
 * Cài đặt báo cáo (người lập bảng, hội trưởng...) vẫn ở localStorage —
 * không phải dữ liệu dùng chung nhiều thiết bị, chỉ khoá nút Lưu ở UI khi
 * chưa đăng nhập (xem components/ReportSettingsPanel.tsx).
 *
 * Toàn bộ giao diện (components) CHỈ được gọi các hàm export ở đây,
 * KHÔNG đụng trực tiếp localStorage/Supabase — nhờ vậy nguồn dữ liệu có
 * thể đổi mà không phải sửa UI. Đăng nhập/đăng xuất đi qua lib/auth.ts
 * (tách riêng, không lẫn với lớp dữ liệu này).
 *
 * Tất cả hàm đều bất đồng bộ (async) — trả về Promise — giữ nguyên chữ ký
 * hàm so với Bước 1/2 (trừ 2 hàm mới updateReceipt/updateExpense của
 * Bước 5, và getOpeningBalance/setOpeningBalance đổi nguồn lưu trữ nhưng
 * giữ nguyên chữ ký).
 */

import { supabase, isSupabaseConfigured } from "./supabaseClient";

// ------------------------------------------------------------------
// Kiểu dữ liệu
// ------------------------------------------------------------------

/** Một phiếu thu hoặc phiếu chi. */
export interface Entry {
  id: string;
  content: string; // Nội dung (bắt buộc)
  amount: number; // Số tiền (số nguyên, đơn vị: đồng, > 0)
  entry_date: string; // Ngày tháng, định dạng YYYY-MM-DD
  category: string; // Loại/Danh mục (có thể trống)
  created_at: string; // Thời điểm tạo (ISO string)
}

/** Dữ liệu đầu vào khi thêm phiếu (chưa có id / created_at). */
export interface EntryInput {
  content: string;
  amount: number;
  entry_date: string;
  category: string;
}

/** Tổng hợp số liệu. */
export interface Totals {
  tonDauKy: number; // Tồn đầu kỳ (số dư mang sang)
  tongThu: number;
  tongChi: number;
  tonQuy: number; // = tonDauKy + tongThu − tongChi
}

/** Thông tin dùng để in/xuất báo cáo (khối chữ ký, tiêu đề kỳ...). */
export interface ReportSettings {
  nguoiLapBang: string; // Tên người lập bảng
  hoiTruong: string; // Tên hội trưởng hội CMHS
  diaDiem: string; // Địa điểm ký, mặc định "Hà Nội"
  ngayKy: string; // Ngày ký, YYYY-MM-DD
  kyBaoCao: string; // Tiêu đề kỳ báo cáo tự do, có thể để trống
}

type TableName = "receipts" | "expenses";

// ------------------------------------------------------------------
// Hằng số & tiện ích nội bộ (KHÔNG export ra ngoài)
// ------------------------------------------------------------------

const KEY_REPORT_SETTINGS = "qt_report_settings_v1"; // localStorage — xem ghi chú đầu file
const SETTINGS_KEY_OPENING = "opening_balance"; // key trong bảng Supabase `settings`

const DEFAULT_REPORT_SETTINGS: ReportSettings = {
  nguoiLapBang: "",
  hoiTruong: "",
  diaDiem: "Hà Nội",
  ngayKy: "",
  kyBaoCao: "",
};

/** Sự kiện phát ra mỗi khi dữ liệu thay đổi, để UI có thể lắng nghe. */
export const STORE_EVENT = "qt-store-changed";

/** Sự kiện phát ra khi có lỗi gọi Supabase, kèm { message } — để hiện toast. */
export const STORE_ERROR_EVENT = "qt-store-error";

function emitChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(STORE_EVENT));
}

/** Báo lỗi thân thiện lên giao diện (ToastHost lắng nghe sự kiện này). */
function reportError(message: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(STORE_ERROR_EVENT, { detail: { message } }));
}

const MISSING_CONFIG_MESSAGE =
  "Ứng dụng chưa được cấu hình Supabase: thiếu biến môi trường NEXT_PUBLIC_SUPABASE_URL và/hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY. Vui lòng khai báo rồi khởi động lại (hoặc deploy lại) ứng dụng.";

/**
 * Kiểm tra sớm trước khi gọi Supabase: nếu thiếu biến môi trường, báo lỗi
 * thân thiện NGAY (không cần đợi request mạng tới domain giả thất bại).
 * Trả về true nếu đã cấu hình đủ để tiếp tục gọi Supabase.
 */
function ensureConfigured(): boolean {
  if (isSupabaseConfigured) return true;
  reportError(MISSING_CONFIG_MESSAGE);
  return false;
}

/**
 * true nếu lỗi bắt được là do Postgres Row Level Security từ chối thao
 * tác (ghi khi chưa đăng nhập) — để hiện thông điệp đúng nguyên nhân thay
 * vì thông điệp "lỗi mạng" chung chung.
 */
function isRlsDenied(err: unknown): boolean {
  const raw = String(
    err && typeof err === "object" && "message" in err
      ? (err as { message: unknown }).message
      : err,
  ).toLowerCase();
  return (
    raw.includes("row-level security") ||
    raw.includes("permission denied") ||
    raw.includes("new row violates")
  );
}

/**
 * Ghép thông điệp lỗi cho các thao tác ghi: nếu bị RLS từ chối (chưa đăng
 * nhập), hiện đúng nguyên nhân; ngược lại hiện thông điệp lỗi mạng chung
 * kèm chi tiết kỹ thuật.
 */
function writeErrorMessage(err: unknown, fallback: string): string {
  return isRlsDenied(err)
    ? "Bạn cần đăng nhập để thực hiện thao tác này."
    : `${fallback} (${errorMessage(err)})`;
}

/** Chuẩn hoá & kiểm tra dữ liệu đầu vào; ném lỗi nếu không hợp lệ. */
function normalizeInput(data: EntryInput): EntryInput {
  const content = (data.content ?? "").trim();
  const category = (data.category ?? "").trim();
  const amount = Math.round(Number(data.amount));
  const entry_date = (data.entry_date ?? "").trim();

  if (!content) throw new Error("Nội dung không được để trống.");
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Số tiền phải là số lớn hơn 0.");
  }
  if (!entry_date) throw new Error("Ngày tháng không được để trống.");

  return { content, category, amount, entry_date };
}

/** Một dòng thô trả về từ Supabase (receipts/expenses). */
interface SupabaseEntryRow {
  id: string;
  content: string;
  amount: number | string;
  entry_date: string;
  category: string | null;
  created_at: string;
}

function rowToEntry(row: SupabaseEntryRow): Entry {
  return {
    id: row.id,
    content: row.content,
    amount: Number(row.amount) || 0,
    entry_date: row.entry_date,
    category: row.category ?? "",
    created_at: row.created_at,
  };
}

/**
 * Rút gọn thông điệp lỗi từ giá trị bắt được trong catch (có thể là Error,
 * PostgrestError, hoặc bất kỳ giá trị nào bị throw).
 */
function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message: unknown }).message);
  }
  return String(err);
}

/**
 * Danh sách phiếu (thu/chi) từ Supabase, sắp theo ngày mới nhất.
 *
 * Bọc try/catch quanh lời gọi: nếu bản thân `fetch` bị lỗi (mất mạng, DNS,
 * CORS...), Supabase client NÉM (throw/reject) trực tiếp chứ không trả về
 * qua field `{ error }` — nên chỉ kiểm tra `{ error }` là không đủ, phải
 * bắt cả exception.
 */
async function listTable(table: TableName, friendlyName: string): Promise<Entry[]> {
  if (!ensureConfigured()) return [];
  try {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []).map(rowToEntry);
  } catch (err) {
    reportError(
      `Không thể tải danh sách ${friendlyName}. Vui lòng kiểm tra kết nối mạng hoặc cấu hình Supabase. (${errorMessage(err)})`,
    );
    return [];
  }
}

/** Thêm 1 phiếu vào bảng Supabase tương ứng, trả về phiếu vừa tạo. */
async function addToTable(table: TableName, data: EntryInput, friendlyName: string): Promise<Entry> {
  const clean = normalizeInput(data);

  if (!ensureConfigured()) throw new Error(MISSING_CONFIG_MESSAGE);

  try {
    const { data: row, error } = await supabase
      .from(table)
      .insert({
        content: clean.content,
        amount: clean.amount,
        entry_date: clean.entry_date,
        category: clean.category,
      })
      .select()
      .single();

    if (error || !row) throw error ?? new Error(`Không thể lưu ${friendlyName}.`);

    emitChange();
    return rowToEntry(row as SupabaseEntryRow);
  } catch (err) {
    const message = writeErrorMessage(err, `Không thể lưu ${friendlyName}. Vui lòng thử lại.`);
    reportError(message);
    throw new Error(message);
  }
}

/** Cập nhật 1 phiếu theo id trong bảng Supabase tương ứng, trả về phiếu sau khi sửa. */
async function updateInTable(
  table: TableName,
  id: string,
  data: EntryInput,
  friendlyName: string,
): Promise<Entry> {
  const clean = normalizeInput(data);

  if (!ensureConfigured()) throw new Error(MISSING_CONFIG_MESSAGE);

  try {
    const { data: row, error } = await supabase
      .from(table)
      .update({
        content: clean.content,
        amount: clean.amount,
        entry_date: clean.entry_date,
        category: clean.category,
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !row) throw error ?? new Error(`Không thể cập nhật ${friendlyName}.`);

    emitChange();
    return rowToEntry(row as SupabaseEntryRow);
  } catch (err) {
    const message = writeErrorMessage(err, `Không thể cập nhật ${friendlyName}. Vui lòng thử lại.`);
    reportError(message);
    throw new Error(message);
  }
}

/** Xoá 1 phiếu theo id trong bảng Supabase tương ứng. */
async function deleteFromTable(table: TableName, id: string, friendlyName: string): Promise<void> {
  if (!ensureConfigured()) throw new Error(MISSING_CONFIG_MESSAGE);
  try {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) throw error;
    emitChange();
  } catch (err) {
    const message = writeErrorMessage(err, `Không thể xoá ${friendlyName}. Vui lòng thử lại.`);
    reportError(message);
    throw new Error(message);
  }
}

/** Xoá toàn bộ dòng trong bảng Supabase tương ứng. */
async function resetTable(table: TableName, friendlyLabel: string): Promise<void> {
  if (!ensureConfigured()) throw new Error(MISSING_CONFIG_MESSAGE);
  try {
    // PostgREST yêu cầu có điều kiện lọc cho DELETE — "id is not null" luôn
    // đúng với mọi dòng (id là khoá chính, không thể null) nên xoá toàn bộ.
    const { error } = await supabase.from(table).delete().not("id", "is", null);
    if (error) throw error;
    emitChange();
  } catch (err) {
    const message = writeErrorMessage(err, `Không thể xoá dữ liệu ${friendlyLabel}. Vui lòng thử lại.`);
    reportError(message);
    throw new Error(message);
  }
}

// ------------------------------------------------------------------
// API công khai — chỉ dùng những hàm này ở tầng giao diện
// ------------------------------------------------------------------

/** Danh sách phiếu thu, sắp theo ngày mới nhất. */
export async function listReceipts(): Promise<Entry[]> {
  return listTable("receipts", "phiếu thu");
}

/** Danh sách phiếu chi, sắp theo ngày mới nhất. */
export async function listExpenses(): Promise<Entry[]> {
  return listTable("expenses", "phiếu chi");
}

/** Thêm phiếu thu. */
export async function addReceipt(data: EntryInput): Promise<Entry> {
  return addToTable("receipts", data, "phiếu thu");
}

/** Thêm phiếu chi. */
export async function addExpense(data: EntryInput): Promise<Entry> {
  return addToTable("expenses", data, "phiếu chi");
}

/** Sửa một phiếu thu theo id, trả về phiếu sau khi sửa. */
export async function updateReceipt(id: string, data: EntryInput): Promise<Entry> {
  return updateInTable("receipts", id, data, "phiếu thu");
}

/** Sửa một phiếu chi theo id, trả về phiếu sau khi sửa. */
export async function updateExpense(id: string, data: EntryInput): Promise<Entry> {
  return updateInTable("expenses", id, data, "phiếu chi");
}

/** Xoá một phiếu thu theo id. */
export async function deleteReceipt(id: string): Promise<void> {
  return deleteFromTable("receipts", id, "phiếu thu");
}

/** Xoá một phiếu chi theo id. */
export async function deleteExpense(id: string): Promise<void> {
  return deleteFromTable("expenses", id, "phiếu chi");
}

/** Xoá toàn bộ phiếu thu. */
export async function resetReceipts(): Promise<void> {
  return resetTable("receipts", "thu");
}

/** Xoá toàn bộ phiếu chi. */
export async function resetExpenses(): Promise<void> {
  return resetTable("expenses", "chi");
}

/** Lấy tồn đầu kỳ (số dư mang sang) từ bảng Supabase `settings`. */
export async function getOpeningBalance(): Promise<number> {
  if (!ensureConfigured()) return 0;
  try {
    const { data, error } = await supabase
      .from("settings")
      .select("value")
      .eq("key", SETTINGS_KEY_OPENING)
      .maybeSingle();

    if (error) throw error;
    const n = Math.round(Number(data?.value));
    return Number.isFinite(n) ? n : 0;
  } catch (err) {
    reportError(
      `Không thể tải tồn đầu kỳ. Vui lòng kiểm tra kết nối mạng hoặc cấu hình Supabase. (${errorMessage(err)})`,
    );
    return 0;
  }
}

/** Đặt tồn đầu kỳ (số nguyên, đồng; có thể là 0). Chỉ authenticated được ghi (RLS). */
export async function setOpeningBalance(amount: number): Promise<void> {
  const value = Math.round(Number(amount));
  if (!Number.isFinite(value)) {
    throw new Error("Tồn đầu kỳ phải là một số hợp lệ.");
  }

  if (!ensureConfigured()) throw new Error(MISSING_CONFIG_MESSAGE);

  try {
    const { error } = await supabase
      .from("settings")
      .upsert({ key: SETTINGS_KEY_OPENING, value: String(value) });
    if (error) throw error;
    emitChange();
  } catch (err) {
    const message = writeErrorMessage(err, "Không thể lưu tồn đầu kỳ. Vui lòng thử lại.");
    reportError(message);
    throw new Error(message);
  }
}

/** Lấy cài đặt báo cáo (khối chữ ký, tiêu đề kỳ...). Vẫn lưu ở localStorage. */
export async function getReportSettings(): Promise<ReportSettings> {
  if (typeof window === "undefined") {
    return { ...DEFAULT_REPORT_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(KEY_REPORT_SETTINGS);
    if (!raw) return { ...DEFAULT_REPORT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_REPORT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_REPORT_SETTINGS };
  }
}

/** Lưu cài đặt báo cáo. */
export async function setReportSettings(data: ReportSettings): Promise<void> {
  const clean: ReportSettings = {
    nguoiLapBang: (data.nguoiLapBang ?? "").trim(),
    hoiTruong: (data.hoiTruong ?? "").trim(),
    diaDiem: (data.diaDiem ?? "").trim() || "Hà Nội",
    ngayKy: (data.ngayKy ?? "").trim(),
    kyBaoCao: (data.kyBaoCao ?? "").trim(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY_REPORT_SETTINGS, JSON.stringify(clean));
  }
  emitChange();
}

/**
 * Tổng thu, tổng chi và tồn quỹ.
 * Tồn quỹ = tồn đầu kỳ + tổng thu − tổng chi.
 * Cả 3 số liệu đều đọc từ Supabase (receipts/expenses/settings), gộp
 * chung 1 lượt gọi song song.
 */
export async function getTotals(): Promise<Totals> {
  const sum = (rows: { amount: number | string }[] | null) =>
    (rows ?? []).reduce((acc, r) => acc + (Number(r.amount) || 0), 0);

  let tonDauKy = 0;
  let tongThu = 0;
  let tongChi = 0;

  if (ensureConfigured()) {
    try {
      const [openingRes, receiptsRes, expensesRes] = await Promise.all([
        supabase.from("settings").select("value").eq("key", SETTINGS_KEY_OPENING).maybeSingle(),
        supabase.from("receipts").select("amount"),
        supabase.from("expenses").select("amount"),
      ]);
      if (openingRes.error) throw openingRes.error;
      if (receiptsRes.error) throw receiptsRes.error;
      if (expensesRes.error) throw expensesRes.error;

      const n = Math.round(Number(openingRes.data?.value));
      tonDauKy = Number.isFinite(n) ? n : 0;
      tongThu = sum(receiptsRes.data);
      tongChi = sum(expensesRes.data);
    } catch (err) {
      reportError(
        `Không thể tải tổng thu/chi/tồn đầu kỳ. Vui lòng kiểm tra kết nối mạng hoặc cấu hình Supabase. (${errorMessage(err)})`,
      );
    }
  }

  return {
    tonDauKy,
    tongThu,
    tongChi,
    tonQuy: tonDauKy + tongThu - tongChi,
  };
}
