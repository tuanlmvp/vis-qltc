"use client";

import { useEffect, useState } from "react";
import type { ReportSettings } from "@/lib/store";
import { useAuth } from "./AuthProvider";

interface ReportSettingsPanelProps {
  settings: ReportSettings;
  onSave: (data: ReportSettings) => Promise<void>;
}

/** Panel thu gọn/mở rộng để nhập thông tin dùng cho khối chữ ký khi in/xuất báo cáo. */
export default function ReportSettingsPanel({
  settings,
  onSave,
}: ReportSettingsPanelProps) {
  const { isLoggedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ReportSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedTick, setSavedTick] = useState(false);

  // Đồng bộ lại form khi cài đặt bên ngoài thay đổi (vd tải lại trang)
  useEffect(() => {
    setForm(settings);
  }, [settings]);

  function update<K extends keyof ReportSettings>(key: K, value: ReportSettings[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(form);
      setSavedTick(true);
      window.setTimeout(() => setSavedTick(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-brand-ink outline-none transition focus:border-brand-purple focus:ring-4 focus:ring-brand-purple/15 disabled:bg-gray-50 disabled:text-gray-400";
  const labelCls = "mb-1 block text-xs font-semibold text-gray-600";

  return (
    <section className="print:hidden overflow-hidden rounded-xl2 bg-white shadow-soft">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <div className="flex items-center gap-2.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-primary">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
          <span className="text-sm font-bold text-brand-primary">Cài đặt báo cáo</span>
          <span className="text-xs text-gray-400">(người lập, hội trưởng, ngày ký...)</span>
        </div>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-gray-100 px-5 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Tên người lập bảng</label>
              <input
                type="text"
                value={form.nguoiLapBang}
                onChange={(e) => update("nguoiLapBang", e.target.value)}
                disabled={!isLoggedIn}
                placeholder="Ví dụ: Nguyễn Thị A"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tên hội trưởng hội CMHS</label>
              <input
                type="text"
                value={form.hoiTruong}
                onChange={(e) => update("hoiTruong", e.target.value)}
                disabled={!isLoggedIn}
                placeholder="Ví dụ: Nguyễn Văn B"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Địa điểm ký</label>
              <input
                type="text"
                value={form.diaDiem}
                onChange={(e) => update("diaDiem", e.target.value)}
                disabled={!isLoggedIn}
                placeholder="Hà Nội"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Ngày ký</label>
              <input
                type="date"
                value={form.ngayKy}
                onChange={(e) => update("ngayKy", e.target.value)}
                disabled={!isLoggedIn}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Tiêu đề kỳ báo cáo (tuỳ chọn)</label>
              <input
                type="text"
                value={form.kyBaoCao}
                onChange={(e) => update("kyBaoCao", e.target.value)}
                disabled={!isLoggedIn}
                placeholder='Ví dụ: "HỌC KỲ 1 NĂM HỌC 2024-2025"'
                className={inputCls}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-3">
            {!isLoggedIn && (
              <span className="text-xs italic text-gray-400">
                Đăng nhập để chỉnh sửa
              </span>
            )}
            {savedTick && (
              <span className="text-xs font-semibold text-emerald-600">
                Đã lưu
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !isLoggedIn}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-purpleDeep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {saving ? "Đang lưu..." : "Lưu cài đặt"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
