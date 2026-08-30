# Quản lý Quỹ Trường

Ứng dụng web quản lý **thu – chi quỹ trường** (tiếng Việt).
Phiếu thu/phiếu chi lưu trên **Supabase**; Tồn đầu kỳ và Cài đặt báo cáo vẫn lưu tạm ở `localStorage` của trình duyệt (xem phần "Kiến trúc dữ liệu" bên dưới).

- **Bước 1**: giao diện + toàn bộ thao tác thu/chi (tìm kiếm, phân trang, tồn đầu kỳ).
- **Bước 2**: trang báo cáo, in/lưu PDF, xuất Excel đúng mẫu.
- **Bước 3**: chuyển lưu trữ phiếu thu/chi sang Supabase.

## Công nghệ

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS 3
- Supabase (`@supabase/supabase-js`) — lưu trữ phiếu thu/chi
- ExcelJS + file-saver (xuất báo cáo `.xlsx`, chạy client-side)
- Dùng cho 1 người, **không cần đăng nhập**

## Cài đặt Supabase (bắt buộc để chạy Bước 3)

1. Tạo project mới tại [supabase.com](https://supabase.com) (miễn phí).
2. Vào **SQL Editor** trong Supabase Dashboard, dán toàn bộ nội dung file
   [`supabase/schema.sql`](supabase/schema.sql) rồi bấm **Run**. File này tạo
   2 bảng `receipts`, `expenses` và bật Row Level Security (RLS) với policy
   cho phép vai trò `anon` được SELECT/INSERT/DELETE.

   > ⚠️ **Lưu ý bảo mật**: app này dùng nội bộ, một người, không đăng nhập,
   > nên policy mở quyền đọc/ghi/xoá cho `anon` (bất kỳ ai có anon key —
   > vốn nằm công khai trong mã JS phía trình duyệt — đều thao tác được dữ
   > liệu). Đây là đánh đổi chấp nhận được cho quy mô hiện tại. Nếu sau này
   > cần bảo mật hơn (nhiều người dùng, dữ liệu nhạy cảm), hãy thêm
   > Supabase Auth và đổi policy theo `auth.uid()`.

3. Vào **Project Settings → API**, lấy **Project URL** và **anon public key**.
4. Sao chép `.env.example` thành `.env.local` rồi điền 2 giá trị vừa lấy:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

   **`.env.local` không được commit lên git** (đã có trong `.gitignore`).

## Chạy trên máy (local)

Yêu cầu: Node.js 18.18+ (khuyến nghị Node 20/22), đã hoàn thành mục
**Cài đặt Supabase** ở trên.

```bash
npm install
npm run dev
```

Mở trình duyệt tại **http://localhost:3000**.

Các lệnh khác:

```bash
npm run build   # build bản production
npm run start   # chạy bản production sau khi build
```

## Cấu trúc thư mục

```
app/
  layout.tsx              # Khung trang, metadata, mount ToastHost
  page.tsx                # Dashboard (client) — điều phối, chỉ gọi qua lib/store
  globals.css             # Tailwind + style nền + CSS khổ in (@media print)
  bao-cao/page.tsx         # Trang báo cáo: lọc theo kỳ, in/PDF, xuất Excel
components/
  SummaryCards.tsx          # Thẻ: Tồn đầu kỳ / Tổng thu / Tổng chi / Tồn quỹ
  EntrySection.tsx           # Khu vực Phiếu thu / Phiếu chi (bảng, tìm kiếm, phân trang, nút, reset)
  EntryModal.tsx             # Form nhập phiếu (modal)
  OpeningBalanceModal.tsx    # Form nhập/sửa tồn đầu kỳ
  ConfirmDialog.tsx          # Hộp thoại xác nhận (xoá / reset)
  ReportPreview.tsx          # Nội dung báo cáo (dùng chung xem trước + khi in)
  ReportSettingsPanel.tsx    # Panel nhập người lập bảng / hội trưởng / ngày ký...
  ToastHost.tsx              # Toast lỗi thân thiện khi gọi Supabase thất bại
  LegacyMigrationBanner.tsx  # Banner "Nhập dữ liệu cũ từ trình duyệt lên Supabase" (tuỳ chọn)
lib/
  store.ts                # ★ LỚP TRUY CẬP DỮ LIỆU DUY NHẤT (receipts/expenses → Supabase)
  supabaseClient.ts        # Khởi tạo Supabase client từ biến môi trường
  migrateLegacyData.ts     # Di chuyển dữ liệu cũ (localStorage) lên Supabase, chạy 1 lần
  format.ts                # Định dạng tiền VND, ngày tháng
  exportExcel.ts            # Tạo & tải file .xlsx báo cáo (ExcelJS + file-saver)
supabase/
  schema.sql               # Chạy trong Supabase SQL Editor để tạo bảng + RLS
```

## Kiến trúc dữ liệu

Toàn bộ truy cập dữ liệu gom trong **`lib/store.ts`**, export các hàm **bất đồng bộ**:

| Hàm | Mô tả | Nguồn dữ liệu |
|-----|-------|---------------|
| `listReceipts()` / `listExpenses()` | Danh sách phiếu, sắp theo `entry_date desc, created_at desc` | Supabase |
| `addReceipt(data)` / `addExpense(data)` | Thêm phiếu (`content, amount, entry_date, category`) | Supabase |
| `deleteReceipt(id)` / `deleteExpense(id)` | Xoá 1 phiếu | Supabase |
| `resetReceipts()` / `resetExpenses()` | Xoá toàn bộ loại tương ứng | Supabase |
| `getOpeningBalance()` / `setOpeningBalance(amount)` | Lấy / đặt tồn đầu kỳ | localStorage |
| `getReportSettings()` / `setReportSettings(data)` | Lấy / lưu cài đặt in báo cáo | localStorage |
| `getTotals()` | Trả về `{ tonDauKy, tongThu, tongChi, tonQuy }` | Supabase (thu/chi) + localStorage (tồn đầu kỳ) |

**Tồn quỹ = Tồn đầu kỳ + Tổng thu − Tổng chi.**

Mỗi phiếu gồm: `id` (uuid), `content`, `amount` (số nguyên, đồng), `entry_date` (YYYY-MM-DD),
`category`, `created_at`.

> **Giao diện chỉ gọi qua `lib/store.ts`**, không đụng trực tiếp Supabase/localStorage —
> tên và chữ ký các hàm export **không đổi** so với Bước 1/2, chỉ phần cài đặt bên trong
> đổi từ localStorage sang Supabase cho 2 bảng `receipts`/`expenses`.
>
> `getOpeningBalance/setOpeningBalance` (tồn đầu kỳ) và `getReportSettings/setReportSettings`
> (cài đặt in báo cáo) **vẫn dùng localStorage** — schema Bước 3 chỉ định nghĩa 2 bảng
> `receipts`/`expenses` nên 2 nhóm cài đặt đơn-giá-trị này chưa cần database; có thể
> chuyển tiếp lên Supabase ở một bước sau nếu cần đồng bộ đa thiết bị đầy đủ.

### Xử lý lỗi mạng

Nếu gọi Supabase thất bại (mất mạng, sai `.env.local`, chưa chạy `schema.sql`...),
`lib/store.ts` bắt lỗi và phát sự kiện `qt-store-error` — `components/ToastHost.tsx`
(mount ở `app/layout.tsx`) hiển thị thông báo thân thiện ở góc trên màn hình, tự ẩn
sau vài giây. Các hàm đọc (`list*`, `getTotals`) trả về danh sách/tổng rỗng thay vì
làm vỡ trang; các hàm ghi (`add*`, `delete*`, `reset*`) vẫn ném lỗi để form/nút bấm
giữ nguyên trạng thái (không đóng modal, không xoá dữ liệu) cho người dùng thử lại.

## Trang báo cáo (`/bao-cao`)

- Lọc theo khoảng ngày (Từ ngày / Đến ngày).
- Panel **Cài đặt báo cáo**: tên người lập bảng, tên hội trưởng, địa điểm, ngày ký, tiêu đề kỳ — lưu lại cho lần sau.
- Bản xem trước đúng bố cục mẫu: header đơn vị/quốc hiệu, tiêu đề, bảng PHẦN THU/PHẦN CHI, tổng kết, khối chữ ký.
- **In / Lưu PDF**: dùng `window.print()` của trình duyệt (chọn "Save as PDF" trong hộp thoại in).
- **Kết xuất Excel**: tải file `.xlsx` có định dạng đầy đủ (merge, kẻ khung, số phân cách hàng nghìn, ngày `dd/mm/yyyy`) — không phải bảng thô.

## Di chuyển dữ liệu cũ (tuỳ chọn)

Nếu máy này từng dùng app ở Bước 1/2 (dữ liệu còn trong `localStorage`), Dashboard sẽ
tự hiện banner **"Nhập dữ liệu cũ từ trình duyệt lên Supabase"**. Bấm nút để đẩy toàn
bộ phiếu thu/chi cũ lên Supabase — chạy 1 lần, không ảnh hưởng dữ liệu đã có trên
Supabase. Banner tự ẩn sau khi hoàn tất (đánh dấu bằng key `qt_migrated_to_supabase_v1`
trong localStorage).

## Kiểm thử nhanh

0. Bấm **Nhập tồn đầu kỳ** (thẻ Tồn đầu kỳ) → nhập số dư mang sang ⇒ Tồn quỹ = tồn đầu kỳ.
1. Bấm **Nhập phiếu thu** → điền nội dung + số tiền → **Lưu** ⇒ Tổng thu & Tồn quỹ tăng đúng,
   phiếu xuất hiện trong **Table Editor** của Supabase (bảng `receipts`).
2. Bấm **Nhập phiếu chi** tương tự ⇒ Tổng chi tăng, Tồn quỹ giảm; xem được ở bảng `expenses`.
3. **Xoá** một phiếu (có hộp thoại xác nhận) ⇒ tổng cập nhật lại, dòng biến mất khỏi Supabase.
4. **Reset dữ liệu thu/chi** (có xác nhận) ⇒ tổng loại đó về 0, bảng tương ứng trống trên Supabase.
5. **Tải lại trang (F5) hoặc mở ở máy/trình duyệt khác** ⇒ dữ liệu vẫn còn (đọc từ Supabase, không còn phụ thuộc trình duyệt).
6. **Tìm kiếm** trong mỗi khu vực theo nội dung (không phân biệt dấu, vd "hoc phi") hoặc ngày (vd `30/08`, `2026-08`).
7. **Phân trang**: mỗi khu vực hiển thị tối đa **20 mục/trang**, có nút chuyển trang khi vượt quá.
8. Bấm **Xem báo cáo** ở Dashboard → sang `/bao-cao` → số liệu khớp; lọc theo ngày → cập nhật đúng; nhập Cài đặt báo cáo → khối chữ ký cập nhật, lưu lại sau khi F5.
9. Bấm **Kết xuất Excel** → mở file `.xlsx` bằng Excel: đúng bố cục, có khung, số/ngày định dạng đúng, tổng khớp.
10. Tắt mạng (hoặc điền sai `.env.local`) → thử thêm phiếu ⇒ hiện toast báo lỗi thân thiện, app không bị vỡ trắng trang.

## Chưa làm

- Deploy Vercel (Bước 4)
