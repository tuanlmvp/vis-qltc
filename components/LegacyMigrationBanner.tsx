"use client";

import { useEffect, useState } from "react";
import {
  hasLegacyData,
  migrateLegacyDataToSupabase,
  type MigrateResult,
} from "@/lib/migrateLegacyData";

interface LegacyMigrationBannerProps {
  /** Gọi sau khi di chuyển xong để Dashboard tải lại dữ liệu từ Supabase. */
  onMigrated?: () => void;
}

/**
 * Banner tuỳ chọn, chỉ hiện khi phát hiện dữ liệu cũ (Bước 1/2) còn nằm
 * trong localStorage của trình duyệt và chưa được di chuyển lên Supabase.
 */
export default function LegacyMigrationBanner({
  onMigrated,
}: LegacyMigrationBannerProps) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MigrateResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setVisible(hasLegacyData());
  }, []);

  async function handleMigrate() {
    setLoading(true);
    setError("");
    try {
      const res = await migrateLegacyDataToSupabase();
      setResult(res);
      setVisible(false);
      onMigrated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  if (!visible && !result) return null;

  return (
    <div className="rounded-xl2 border border-amber-200 bg-amber-50 p-4 text-sm shadow-soft">
      {visible && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-amber-900">
              Phát hiện dữ liệu cũ trong trình duyệt này
            </p>
            <p className="mt-0.5 text-amber-700">
              Dữ liệu từ localStorage (Bước 1/2) có thể nhập lên Supabase để
              đồng bộ trên mọi thiết bị.
            </p>
          </div>
          <button
            type="button"
            onClick={handleMigrate}
            disabled={loading}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            )}
            {loading ? "Đang nhập..." : "Nhập dữ liệu cũ từ trình duyệt lên Supabase"}
          </button>
        </div>
      )}

      {error && <p className="mt-2 font-medium text-red-700">{error}</p>}

      {result && (
        <p className="font-semibold text-emerald-700">
          Đã nhập {result.receiptsCount} phiếu thu và {result.expensesCount}{" "}
          phiếu chi lên Supabase.
        </p>
      )}
    </div>
  );
}
