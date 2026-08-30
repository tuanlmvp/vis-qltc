"use client";

import type { Entry, ReportSettings } from "@/lib/store";
import { formatDate, formatDateLong, formatVND } from "@/lib/format";

interface ReportPreviewProps {
  receipts: Entry[]; // đã lọc theo kỳ, sắp ngày tăng dần
  expenses: Entry[]; // đã lọc theo kỳ, sắp ngày tăng dần
  tonDauKy: number;
  tongThu: number;
  tongChi: number;
  tonQuy: number;
  settings: ReportSettings;
  fromDate: string;
  toDate: string;
}

const TD = "border border-gray-400 px-2.5 py-2 align-top";
const TH = "border border-gray-400 bg-gray-100 px-2.5 py-2 font-bold";

/** Nội dung báo cáo — dùng chung cho xem trước trên màn hình và khi in. */
export default function ReportPreview({
  receipts,
  expenses,
  tonDauKy,
  tongThu,
  tongChi,
  tonQuy,
  settings,
  fromDate,
  toDate,
}: ReportPreviewProps) {
  const ngayKyText = settings.ngayKy
    ? formatDateLong(settings.ngayKy)
    : "ngày ..... tháng ..... năm ..........";

  return (
    <div
      id="report-print-area"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
      className="mx-auto max-w-3xl rounded-xl2 bg-white p-6 text-brand-ink shadow-soft sm:p-10 print:max-w-none print:rounded-none print:p-0 print:shadow-none"
    >
      {/* Header 2 cột */}
      <div className="flex flex-col gap-3 text-sm sm:flex-row sm:justify-between">
        <div>
          <p>Ban phụ huynh học sinh</p>
          <p className="font-semibold">Trường phổ thông Quốc tế Việt Nam - VIS</p>
        </div>
        <div className="text-left font-bold sm:text-center">
          <p>CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
          <p>Độc lập - Tự do - Hạnh phúc</p>
        </div>
      </div>

      {/* Tiêu đề */}
      <h1 className="mt-6 text-center text-xl font-bold uppercase tracking-wide sm:text-2xl">
        Bảng tổng hợp thu chi quỹ trường
      </h1>
      {settings.kyBaoCao && (
        <p className="mt-1 text-center text-base font-bold">{settings.kyBaoCao}</p>
      )}
      {(fromDate || toDate) && (
        <p className="mt-1 text-center text-sm italic text-gray-600">
          Kỳ báo cáo: từ {fromDate ? formatDate(fromDate) : "..."} đến{" "}
          {toDate ? formatDate(toDate) : "..."}
        </p>
      )}

      {/* Bảng chi tiết */}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr>
              <th className={`${TH} w-28 text-center`}>NGÀY</th>
              <th className={`${TH} text-left`}>NỘI DUNG, CHI TIẾT</th>
              <th className={`${TH} w-36 text-right`}>SỐ TIỀN</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={3} className={`${TD} bg-gray-50 font-bold`}>
                PHẦN THU
              </td>
            </tr>
            {receipts.length === 0 ? (
              <tr>
                <td colSpan={3} className={`${TD} text-center italic text-gray-500`}>
                  Không có phát sinh
                </td>
              </tr>
            ) : (
              receipts.map((e) => (
                <tr key={e.id}>
                  <td className={`${TD} whitespace-nowrap text-center`}>
                    {formatDate(e.entry_date)}
                  </td>
                  <td className={TD}>
                    {e.content}
                    {e.category && (
                      <span className="text-gray-500"> ({e.category})</span>
                    )}
                  </td>
                  <td className={`${TD} whitespace-nowrap text-right tabular-nums`}>
                    {formatVND(e.amount)}
                  </td>
                </tr>
              ))
            )}

            <tr>
              <td colSpan={3} className={`${TD} bg-gray-50 font-bold`}>
                PHẦN CHI
              </td>
            </tr>
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={3} className={`${TD} text-center italic text-gray-500`}>
                  Không có phát sinh
                </td>
              </tr>
            ) : (
              expenses.map((e) => (
                <tr key={e.id}>
                  <td className={`${TD} whitespace-nowrap text-center`}>
                    {formatDate(e.entry_date)}
                  </td>
                  <td className={TD}>
                    {e.content}
                    {e.category && (
                      <span className="text-gray-500"> ({e.category})</span>
                    )}
                  </td>
                  <td className={`${TD} whitespace-nowrap text-right tabular-nums`}>
                    {formatVND(e.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            {tonDauKy > 0 && (
              <tr>
                <td colSpan={2} className={`${TD} text-right font-semibold`}>
                  Tồn đầu kỳ
                </td>
                <td className={`${TD} whitespace-nowrap text-right font-semibold tabular-nums`}>
                  {formatVND(tonDauKy)}
                </td>
              </tr>
            )}
            <tr>
              <td colSpan={2} className={`${TD} text-right font-semibold`}>
                Tổng thu
              </td>
              <td className={`${TD} whitespace-nowrap text-right font-semibold tabular-nums`}>
                {formatVND(tongThu)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className={`${TD} text-right font-semibold`}>
                Tổng chi
              </td>
              <td className={`${TD} whitespace-nowrap text-right font-semibold tabular-nums`}>
                {formatVND(tongChi)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className={`${TD} bg-gray-50 text-right text-base font-bold`}>
                QUỸ CÒN LẠI
              </td>
              <td className={`${TD} whitespace-nowrap bg-gray-50 text-right text-base font-bold tabular-nums`}>
                {formatVND(tonQuy)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Khối chữ ký */}
      <div className="mt-10 grid grid-cols-1 gap-8 text-center text-sm sm:grid-cols-2">
        <div>
          <p className="font-semibold">Người lập bảng</p>
          <p className="italic text-gray-600">(Đã ký)</p>
          <div className="h-14" />
          <p className="font-semibold">
            {settings.nguoiLapBang || "..........................."}
          </p>
        </div>
        <div>
          <p>
            {settings.diaDiem || "Hà Nội"}, {ngayKyText}
          </p>
          <p className="mt-1 font-semibold">HỘI TRƯỞNG HỘI CMHS NHÀ TRƯỜNG</p>
          <p className="italic text-gray-600">(Đã ký)</p>
          <div className="h-10" />
          <p className="font-semibold">
            {settings.hoiTruong || "..........................."}
          </p>
        </div>
      </div>
    </div>
  );
}
