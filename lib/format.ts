/** Các hàm định dạng dùng chung cho giao diện. */

/**
 * Định dạng số tiền VND có dấu phân cách hàng nghìn, kèm hậu tố "đ".
 * Ví dụ: 1500000 -> "1.500.000 đ".
 */
export function formatVND(amount: number): string {
  const n = Math.round(Number(amount) || 0);
  return n.toLocaleString("vi-VN") + " đ";
}

/** Định dạng số tiền không kèm hậu tố (chỉ phần số). */
export function formatNumber(amount: number): string {
  const n = Math.round(Number(amount) || 0);
  return n.toLocaleString("vi-VN");
}

/**
 * Đổi chuỗi ngày YYYY-MM-DD sang dạng dd/mm/yyyy để hiển thị.
 * Nếu không hợp lệ thì trả lại nguyên chuỗi.
 */
export function formatDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? "");
  if (!m) return isoDate ?? "";
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/** Ngày hôm nay ở định dạng YYYY-MM-DD (theo giờ địa phương). */
export function today(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Đổi chuỗi ngày YYYY-MM-DD sang dạng dài kiểu công văn: "ngày dd tháng mm năm yyyy".
 * Nếu không hợp lệ thì trả lại chuỗi rỗng.
 */
export function formatDateLong(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? "");
  if (!m) return "";
  return `ngày ${m[3]} tháng ${m[2]} năm ${m[1]}`;
}

/**
 * Parse chuỗi YYYY-MM-DD thành đối tượng Date tại 00:00 UTC.
 * Dùng UTC (thay vì giờ địa phương) để khi thư viện xuất Excel/serial hoá
 * ngày tháng không bị lệch sang ngày trước đó ở múi giờ dương (vd UTC+7).
 */
export function parseISODate(isoDate: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? "");
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}
