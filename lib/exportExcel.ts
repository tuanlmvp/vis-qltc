/**
 * Xuất báo cáo thu – chi ra file Excel (.xlsx) có định dạng, chạy hoàn toàn
 * phía trình duyệt (dùng ExcelJS + file-saver). Không liên quan lib/store.ts,
 * chỉ nhận dữ liệu đã tính sẵn từ trang báo cáo.
 */

import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import type { Entry, ReportSettings } from "./store";
import { formatDate, parseISODate } from "./format";

export interface ReportExportData {
  receipts: Entry[]; // đã lọc theo kỳ, sắp ngày tăng dần
  expenses: Entry[]; // đã lọc theo kỳ, sắp ngày tăng dần
  tonDauKy: number;
  tongThu: number;
  tongChi: number;
  tonQuy: number;
  settings: ReportSettings;
  fromDate: string; // '' nếu không lọc
  toDate: string; // '' nếu không lọc
}

const FONT_NAME = "Times New Roman";
const THIN = { style: "thin" as const };
const FULL_BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };
const HEADER_FILL = {
  type: "pattern" as const,
  pattern: "solid" as const,
  fgColor: { argb: "FFE9E5F5" },
};

function font(opts: { bold?: boolean; italic?: boolean; size?: number } = {}) {
  return {
    name: FONT_NAME,
    size: opts.size ?? 12,
    bold: !!opts.bold,
    italic: !!opts.italic,
  };
}

function buildFileName(fromDate: string, toDate: string): string {
  if (fromDate || toDate) {
    const f = fromDate || "batdau";
    const t = toDate || "hientai";
    return `Bao-cao-thu-chi-${f}-den-${t}.xlsx`;
  }
  const now = new Date();
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return `Bao-cao-thu-chi-${iso}.xlsx`;
}

/** Tạo và tải xuống file Excel báo cáo thu chi theo đúng bố cục bản mẫu. */
export async function exportReportToExcel(data: ReportExportData): Promise<void> {
  const { receipts, expenses, tonDauKy, tongThu, tongChi, tonQuy, settings, fromDate, toDate } = data;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Quản lý Quỹ Trường";
  workbook.created = new Date();

  const ws = workbook.addWorksheet("Bao cao thu chi", {
    pageSetup: {
      paperSize: 9, // A4
      orientation: "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.6, right: 0.4, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
    },
  });

  ws.columns = [
    { key: "ngay", width: 14 },
    { key: "noidung", width: 52 },
    { key: "sotien", width: 24 },
  ];

  let r = 1;

  // ---- Header 2 cột: đơn vị (trái) / quốc hiệu (phải) ----
  ws.mergeCells(`A${r}:B${r}`);
  ws.getCell(`A${r}`).value = "Ban phụ huynh học sinh";
  ws.getCell(`A${r}`).font = font();
  ws.mergeCells(`C${r}:C${r + 1}`);
  const nationCell = ws.getCell(`C${r}`);
  nationCell.value = {
    richText: [
      { font: font({ bold: true }), text: "CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM\n" },
      { font: font({ bold: true }), text: "Độc lập - Tự do - Hạnh phúc" },
    ],
  };
  nationCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  ws.getRow(r).height = 18;
  r++;

  ws.mergeCells(`A${r}:B${r}`);
  ws.getCell(`A${r}`).value = "Trường phổ thông Quốc tế Việt Nam - VIS";
  ws.getCell(`A${r}`).font = font();
  ws.getRow(r).height = 30;
  r += 2; // dòng trống

  // ---- Tiêu đề ----
  ws.mergeCells(`A${r}:C${r}`);
  const titleCell = ws.getCell(`A${r}`);
  titleCell.value = "BẢNG TỔNG HỢP THU CHI QUỸ TRƯỜNG";
  titleCell.font = font({ bold: true, size: 17 });
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(r).height = 26;
  r++;

  if (settings.kyBaoCao) {
    ws.mergeCells(`A${r}:C${r}`);
    const c = ws.getCell(`A${r}`);
    c.value = settings.kyBaoCao;
    c.font = font({ bold: true, size: 13 });
    c.alignment = { horizontal: "center" };
    r++;
  }

  if (fromDate || toDate) {
    ws.mergeCells(`A${r}:C${r}`);
    const c = ws.getCell(`A${r}`);
    c.value = `Kỳ báo cáo: từ ${fromDate ? formatDate(fromDate) : "..."} đến ${toDate ? formatDate(toDate) : "..."}`;
    c.font = font({ italic: true, size: 12 });
    c.alignment = { horizontal: "center" };
    r++;
  }
  r++; // dòng trống

  // ---- Tiêu đề bảng ----
  const headerRow = r;
  ["NGÀY", "NỘI DUNG, CHI TIẾT", "SỐ TIỀN"].forEach((label, i) => {
    const cell = ws.getCell(headerRow, i + 1);
    cell.value = label;
    cell.font = font({ bold: true });
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.fill = HEADER_FILL;
    cell.border = FULL_BORDER;
  });
  r++;

  function groupRow(label: string) {
    ws.mergeCells(`A${r}:C${r}`);
    const c = ws.getCell(`A${r}`);
    c.value = label;
    c.font = font({ bold: true });
    c.fill = HEADER_FILL;
    c.alignment = { horizontal: "left", vertical: "middle" };
    c.border = FULL_BORDER;
    r++;
  }

  function emptyRow() {
    ws.mergeCells(`A${r}:C${r}`);
    const c = ws.getCell(`A${r}`);
    c.value = "Không có phát sinh";
    c.font = font({ italic: true });
    c.alignment = { horizontal: "center" };
    c.border = FULL_BORDER;
    r++;
  }

  function entryRow(e: Entry) {
    const dateCell = ws.getCell(r, 1);
    const d = parseISODate(e.entry_date);
    if (d) {
      dateCell.value = d;
      dateCell.numFmt = "dd/mm/yyyy";
    } else {
      dateCell.value = e.entry_date;
    }
    dateCell.font = font();
    dateCell.alignment = { horizontal: "center", vertical: "middle" };
    dateCell.border = FULL_BORDER;

    const contentCell = ws.getCell(r, 2);
    contentCell.value = e.category ? `${e.content} (${e.category})` : e.content;
    contentCell.font = font();
    contentCell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    contentCell.border = FULL_BORDER;

    const amountCell = ws.getCell(r, 3);
    amountCell.value = e.amount;
    amountCell.numFmt = "#,##0";
    amountCell.font = font();
    amountCell.alignment = { horizontal: "right", vertical: "middle" };
    amountCell.border = FULL_BORDER;

    r++;
  }

  groupRow("PHẦN THU");
  if (receipts.length === 0) {
    emptyRow();
  } else {
    receipts.forEach(entryRow);
  }

  groupRow("PHẦN CHI");
  if (expenses.length === 0) {
    emptyRow();
  } else {
    expenses.forEach(entryRow);
  }

  // ---- Tổng kết ----
  function totalRow(label: string, value: number, big = false) {
    ws.mergeCells(`A${r}:B${r}`);
    const labelCell = ws.getCell(`A${r}`);
    labelCell.value = label;
    labelCell.font = font({ bold: true, size: big ? 13 : 12 });
    labelCell.alignment = { horizontal: "right", vertical: "middle" };
    labelCell.border = FULL_BORDER;

    const valueCell = ws.getCell(r, 3);
    valueCell.value = value;
    valueCell.numFmt = "#,##0";
    valueCell.font = font({ bold: true, size: big ? 13 : 12 });
    valueCell.alignment = { horizontal: "right", vertical: "middle" };
    valueCell.border = FULL_BORDER;
    r++;
  }

  if (tonDauKy) totalRow("Tồn đầu kỳ", tonDauKy);
  totalRow("Tổng thu", tongThu);
  totalRow("Tổng chi", tongChi);
  totalRow("QUỸ CÒN LẠI", tonQuy, true);

  r += 2; // dòng trống

  // ---- Khối chữ ký ----
  const sigStart = r;
  const sigRows = 6;
  const sigEnd = sigStart + sigRows - 1;

  ws.mergeCells(`A${sigStart}:B${sigEnd}`);
  const leftSig = ws.getCell(`A${sigStart}`);
  leftSig.value = {
    richText: [
      { font: font({ bold: true }), text: "Người lập bảng\n" },
      { font: font({ italic: true }), text: "(Đã ký)\n\n\n" },
      { font: font({ bold: true }), text: settings.nguoiLapBang || "..........................." },
    ],
  };
  leftSig.alignment = { horizontal: "center", vertical: "top", wrapText: true };

  ws.mergeCells(`C${sigStart}:C${sigEnd}`);
  const rightSig = ws.getCell(`C${sigStart}`);
  const ngayKyText = settings.ngayKy
    ? (() => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(settings.ngayKy);
        return m ? `ngày ${m[3]} tháng ${m[2]} năm ${m[1]}` : "";
      })()
    : "ngày ..... tháng ..... năm ..........";
  rightSig.value = {
    richText: [
      { font: font(), text: `${settings.diaDiem || "Hà Nội"}, ${ngayKyText}\n` },
      { font: font({ bold: true }), text: "HỘI TRƯỞNG HỘI CMHS NHÀ TRƯỜNG\n" },
      { font: font({ italic: true }), text: "(Đã ký)\n\n\n" },
      { font: font({ bold: true }), text: settings.hoiTruong || "..........................." },
    ],
  };
  rightSig.alignment = { horizontal: "center", vertical: "top", wrapText: true };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, buildFileName(fromDate, toDate));
}
