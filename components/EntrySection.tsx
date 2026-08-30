"use client";

import { useEffect, useMemo, useState } from "react";
import type { Entry, EntryInput } from "@/lib/store";
import { formatVND, formatDate } from "@/lib/format";
import { useAuth } from "./AuthProvider";
import EntryModal from "./EntryModal";
import ConfirmDialog from "./ConfirmDialog";

type Kind = "thu" | "chi";

/** Số mục hiển thị trên mỗi trang. */
const PAGE_SIZE = 20;

/** Chuẩn hoá chuỗi: bỏ dấu, thường hoá, đổi đ→d — để tìm kiếm dễ dãi. */
function normalize(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
}

interface EntrySectionProps {
  kind: Kind;
  entries: Entry[];
  onAdd: (data: EntryInput) => Promise<void>;
  onUpdate: (id: string, data: EntryInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onReset: () => Promise<void>;
}

const CONFIG: Record<
  Kind,
  {
    title: string;
    addLabel: string;
    resetLabel: string;
    amountColor: string;
    addButton: string;
    accentBar: string;
    dotColor: string;
  }
> = {
  thu: {
    title: "Phiếu thu",
    addLabel: "Nhập phiếu thu",
    resetLabel: "Reset dữ liệu thu",
    amountColor: "text-emerald-600",
    addButton:
      "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-400",
    accentBar: "bg-emerald-500",
    dotColor: "bg-emerald-500",
  },
  chi: {
    title: "Phiếu chi",
    addLabel: "Nhập phiếu chi",
    resetLabel: "Reset dữ liệu chi",
    amountColor: "text-brand-accent",
    addButton:
      "bg-brand-accent hover:bg-orange-600 focus-visible:ring-orange-400",
    accentBar: "bg-brand-accent",
    dotColor: "bg-brand-accent",
  },
};

/** Một khu vực quản lý danh sách phiếu (thu hoặc chi). */
export default function EntrySection({
  kind,
  entries,
  onAdd,
  onUpdate,
  onDelete,
  onReset,
}: EntrySectionProps) {
  const cfg = CONFIG[kind];
  const { isLoggedIn } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  const [editTarget, setEditTarget] = useState<Entry | null>(null);
  const [updating, setUpdating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Lọc theo nội dung (bỏ dấu) và theo ngày (YYYY-MM-DD hoặc dd/mm/yyyy)
  const filtered = useMemo(() => {
    const raw = query.trim();
    if (!raw) return entries;
    const q = normalize(raw);
    return entries.filter((e) => {
      const byContent = normalize(e.content).includes(q);
      const byCategory = normalize(e.category).includes(q);
      const byDate =
        e.entry_date.includes(raw) || formatDate(e.entry_date).includes(raw);
      return byContent || byCategory || byDate;
    });
  }, [entries, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  // Về trang 1 mỗi khi đổi từ khoá tìm kiếm
  useEffect(() => {
    setPage(1);
  }, [query]);

  // Nếu trang hiện tại vượt quá số trang (vd sau khi xoá), kéo về trang cuối
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  async function handleAdd(data: EntryInput) {
    setAdding(true);
    try {
      await onAdd(data);
      setModalOpen(false);
    } catch {
      // Lỗi đã được báo qua toast (xem lib/store.ts / ToastHost) — giữ
      // modal mở để người dùng thử lại, không để lỗi rơi tự do (tránh
      // Next.js dev overlay coi là lỗi không khôi phục được rồi reload trang).
    } finally {
      setAdding(false);
    }
  }

  async function handleUpdate(data: EntryInput) {
    if (!editTarget) return;
    setUpdating(true);
    try {
      await onUpdate(editTarget.id, data);
      setEditTarget(null);
    } catch {
      // Đã có toast báo lỗi; giữ modal mở để thử lại.
    } finally {
      setUpdating(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // Đã có toast báo lỗi; giữ hộp thoại mở để thử lại.
    } finally {
      setDeleting(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      await onReset();
      setResetOpen(false);
    } catch {
      // Đã có toast báo lỗi; giữ hộp thoại mở để thử lại.
    } finally {
      setResetting(false);
    }
  }

  const isSearching = query.trim() !== "";
  // Tổng ở chân bảng: theo kết quả lọc (khi tìm kiếm) hoặc toàn bộ.
  const total = filtered.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

  return (
    <section className="overflow-hidden rounded-xl2 bg-white shadow-soft">
      {/* Header khu vực */}
      <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className={`h-2.5 w-2.5 rounded-full ${cfg.dotColor}`} />
          <h2 className="text-lg font-bold text-brand-primary">{cfg.title}</h2>
          <span className="rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-semibold text-gray-500">
            {isSearching
              ? `${filtered.length}/${entries.length} phiếu`
              : `${entries.length} phiếu`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isLoggedIn && (
            <span className="text-xs italic text-gray-400">
              Đăng nhập để chỉnh sửa
            </span>
          )}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            disabled={!isLoggedIn}
            title={!isLoggedIn ? "Đăng nhập để chỉnh sửa" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-soft transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 ${cfg.addButton}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {cfg.addLabel}
          </button>
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            disabled={!isLoggedIn || entries.length === 0}
            title={!isLoggedIn ? "Đăng nhập để chỉnh sửa" : undefined}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-300 disabled:hover:bg-white disabled:hover:text-gray-600"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            {cfg.resetLabel}
          </button>
        </div>
      </div>

      {/* Ô tìm kiếm theo nội dung / ngày tháng */}
      <div className="border-b border-gray-100 px-5 py-3">
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          <input
            type="text"
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            placeholder="Tìm theo nội dung hoặc ngày (vd: học phí, 30/08, 2026-08)"
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-9 text-sm text-brand-ink outline-none transition focus:border-brand-purple focus:ring-4 focus:ring-brand-purple/15"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Xoá tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Bảng danh sách */}
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-brand-light/40 text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-5 py-3 font-semibold">Ngày</th>
              <th className="px-5 py-3 font-semibold">Nội dung</th>
              <th className="px-5 py-3 font-semibold">Loại</th>
              <th className="px-5 py-3 text-right font-semibold">Số tiền</th>
              <th className="w-20 px-5 py-3 text-right font-semibold">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center">
                  <div className="mx-auto flex max-w-xs flex-col items-center text-gray-400">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2 opacity-60">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                      <path d="M9 15h6" />
                    </svg>
                    <p className="text-sm font-medium">Chưa có phiếu nào</p>
                    <p className="mt-0.5 text-xs">
                      Bấm “{cfg.addLabel}” để thêm phiếu đầu tiên.
                    </p>
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center text-gray-400">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2 opacity-60">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                    <p className="text-sm font-medium">
                      Không tìm thấy phiếu phù hợp
                    </p>
                    <p className="mt-0.5 text-xs">
                      Không có kết quả cho “{query.trim()}”. Thử từ khoá khác
                      hoặc xoá ô tìm kiếm.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              visible.map((e) => (
                <tr
                  key={e.id}
                  className="border-b border-gray-50 transition hover:bg-brand-light/40"
                >
                  <td className="whitespace-nowrap px-5 py-3 text-gray-600">
                    {formatDate(e.entry_date)}
                  </td>
                  <td className="px-5 py-3 font-medium text-brand-ink">
                    {e.content}
                  </td>
                  <td className="px-5 py-3">
                    {e.category ? (
                      <span className="inline-block rounded-md bg-brand-light px-2 py-0.5 text-xs font-medium text-gray-600">
                        {e.category}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-5 py-3 text-right font-bold tabular-nums ${cfg.amountColor}`}
                  >
                    {formatVND(e.amount)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {isLoggedIn && (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setEditTarget(e)}
                          aria-label="Sửa phiếu"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-brand-light hover:text-brand-primary"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(e)}
                          aria-label="Xoá phiếu"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            <path d="M10 11v6M14 11v6" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {filtered.length > 0 && (
            <tfoot>
              <tr className="border-t border-gray-100 bg-brand-light/30">
                <td
                  colSpan={3}
                  className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500"
                >
                  {isSearching
                    ? `Tổng (kết quả tìm)`
                    : `Tổng ${cfg.title.toLowerCase()}`}
                </td>
                <td
                  className={`whitespace-nowrap px-5 py-3 text-right font-extrabold tabular-nums ${cfg.amountColor}`}
                >
                  {formatVND(total)}
                </td>
                <td aria-hidden />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Thanh phân trang (hiện khi có nhiều hơn 1 trang) */}
      {filtered.length > 0 && pageCount > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-3 sm:flex-row">
          <p className="text-xs text-gray-500">
            Hiển thị{" "}
            <span className="font-semibold text-brand-ink">
              {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filtered.length)}
            </span>{" "}
            / {filtered.length} mục
          </p>
          <div className="flex items-center gap-1">
            <PageBtn
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              label="Trang trước"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </PageBtn>
            <span className="px-2 text-sm font-semibold text-brand-ink">
              {safePage} / {pageCount}
            </span>
            <PageBtn
              disabled={safePage >= pageCount}
              onClick={() => setPage(safePage + 1)}
              label="Trang sau"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </PageBtn>
          </div>
        </div>
      )}

      {/* Modal thêm/sửa phiếu — 1 instance dùng chung cho cả 2 chế độ */}
      <EntryModal
        open={modalOpen || editTarget !== null}
        kind={kind}
        mode={editTarget ? "edit" : "add"}
        initialData={editTarget}
        loading={editTarget ? updating : adding}
        onSubmit={editTarget ? handleUpdate : handleAdd}
        onClose={() => {
          if (adding || updating) return;
          setModalOpen(false);
          setEditTarget(null);
        }}
      />

      {/* Xác nhận xoá 1 phiếu */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Xoá phiếu này?"
        tone="danger"
        confirmLabel="Xoá"
        loading={deleting}
        message={
          deleteTarget ? (
            <>
              Bạn có chắc muốn xoá phiếu{" "}
              <span className="font-semibold text-brand-ink">
                “{deleteTarget.content}”
              </span>{" "}
              ({formatVND(deleteTarget.amount)})? Hành động này không thể hoàn
              tác.
            </>
          ) : (
            ""
          )
        }
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      {/* Xác nhận reset toàn bộ */}
      <ConfirmDialog
        open={resetOpen}
        title={cfg.resetLabel}
        tone="danger"
        confirmLabel="Xoá toàn bộ"
        loading={resetting}
        message={
          <>
            Toàn bộ <span className="font-semibold">{entries.length}</span>{" "}
            {cfg.title.toLowerCase()} sẽ bị xoá vĩnh viễn và tổng{" "}
            {kind === "thu" ? "thu" : "chi"} về 0.{" "}
            <span className="font-semibold text-red-600">
              Hành động này không thể hoàn tác.
            </span>
          </>
        }
        onConfirm={handleReset}
        onCancel={() => !resetting && setResetOpen(false)}
      />
    </section>
  );
}

/** Nút điều hướng trang. */
function PageBtn({
  disabled,
  onClick,
  label,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 transition hover:border-brand-purple hover:text-brand-purple disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-300 disabled:hover:text-gray-600"
    >
      {children}
    </button>
  );
}
