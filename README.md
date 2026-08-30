# Quản lý Quỹ Trường

Ứng dụng web quản lý **thu – chi quỹ trường** (tiếng Việt).
Phiếu thu/phiếu chi và Tồn đầu kỳ lưu trên **Supabase**; ai cũng **xem** được, nhưng phải **đăng nhập** mới **ghi/sửa/xoá** (xem phần "Đăng nhập & bảo mật" bên dưới). Cài đặt báo cáo (tên người lập, hội trưởng...) vẫn lưu tạm ở `localStorage` của trình duyệt.

- **Bước 1**: giao diện + toàn bộ thao tác thu/chi (tìm kiếm, phân trang, tồn đầu kỳ).
- **Bước 2**: trang báo cáo, in/lưu PDF, xuất Excel đúng mẫu.
- **Bước 3**: chuyển lưu trữ phiếu thu/chi sang Supabase.
- **Bước 4**: dọn dẹp & deploy lên Vercel.
- **Bước 5**: bảo mật bằng Supabase Auth — xem trước cho mọi người, ghi/sửa/xoá cần đăng nhập.

## Công nghệ

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS 3
- Supabase (`@supabase/supabase-js`) — lưu trữ dữ liệu + đăng nhập (Supabase Auth)
- ExcelJS + file-saver (xuất báo cáo `.xlsx`, chạy client-side)
- 1 tài khoản quản trị cố định — không có đăng ký công khai, không phân quyền nhiều người dùng

## Cài đặt Supabase (bắt buộc để chạy Bước 3)

1. Tạo project mới tại [supabase.com](https://supabase.com) (miễn phí).
2. Vào **SQL Editor** trong Supabase Dashboard, dán toàn bộ nội dung file
   [`supabase/schema.sql`](supabase/schema.sql) rồi bấm **Run**. File này tạo
   3 bảng `receipts`, `expenses`, `settings` và bật Row Level Security (RLS):
   **SELECT mở cho mọi người**, **INSERT/UPDATE/DELETE chỉ cho vai trò
   `authenticated`** (đã đăng nhập). Xem chi tiết ở mục **"Đăng nhập & bảo
   mật"** bên dưới.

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

## Đăng nhập & bảo mật (Bước 5)

App dùng **1 tài khoản quản trị cố định** qua Supabase Auth — không có
đăng ký công khai, không phân quyền nhiều người dùng. Ai đăng nhập bằng
tài khoản này đều có toàn quyền ghi/sửa/xoá.

### Tạo tài khoản quản trị (làm 1 lần, thủ công trên Dashboard)

Không thể tạo qua API/MCP một cách an toàn (cần service_role key và dễ tạo
user "gãy" nếu chèn thẳng vào bảng `auth.users`), nên hãy tạo qua giao diện:

1. Vào **Supabase Dashboard → Authentication → Users**.
2. Bấm **Add user → Create new user**.
3. Điền:
   - **Email**: `admin@vis-qltc.local`
   - **Password**: `admin@2026`
   - Bật **Auto Confirm User** (bắt buộc — email `.local` không nhận được thư
     xác nhận thật, nếu không bật thì không đăng nhập được).
4. Bấm **Create user**.

Đăng nhập trong app bằng ô "Tài khoản" gõ **`admin`** (không cần gõ đủ
`admin@vis-qltc.local` — app tự thêm phần đuôi) + mật khẩu `admin@2026`. Gõ
đúng email đầy đủ cũng được.

### Đổi mật khẩu sau này

**Supabase Dashboard → Authentication → Users** → bấm vào user
`admin@vis-qltc.local` → **Reset password** (hoặc mục tương đương tuỳ phiên
bản Dashboard) → đặt mật khẩu mới. Không cần đổi gì trong code — app không
lưu cứng mật khẩu.

### RLS thực tế đang áp dụng (tên bảng & policy)

Nguồn chân lý là [`supabase/schema.sql`](supabase/schema.sql) — chạy lại
file này bất cứ lúc nào để đồng bộ policy đúng chuẩn (idempotent, dùng
`drop policy if exists` trước mỗi `create policy`). Tóm tắt:

| Bảng | Policy | Vai trò | Thao tác |
|------|--------|---------|----------|
| `receipts` | `public can select receipts` | `public` | SELECT |
| `receipts` | `authenticated can insert receipts` | `authenticated` | INSERT |
| `receipts` | `authenticated can update receipts` | `authenticated` | UPDATE |
| `receipts` | `authenticated can delete receipts` | `authenticated` | DELETE |
| `expenses` | `public can select expenses` | `public` | SELECT |
| `expenses` | `authenticated can insert expenses` | `authenticated` | INSERT |
| `expenses` | `authenticated can update expenses` | `authenticated` | UPDATE |
| `expenses` | `authenticated can delete expenses` | `authenticated` | DELETE |
| `settings` | `public can select settings` | `public` | SELECT |
| `settings` | `authenticated can insert settings` | `authenticated` | INSERT |
| `settings` | `authenticated can update settings` | `authenticated` | UPDATE |

Bảng `settings` (`key text primary key, value text`) hiện chỉ chứa 1 dòng
(`key = 'opening_balance'`) lưu Tồn đầu kỳ.

> ⚠️ Vì chỉ có 1 tài khoản dùng chung, các policy ghi không so khớp
> `auth.uid()` — bất kỳ ai đăng nhập được (chỉ có 1 người, giữ mật khẩu cẩn
> thận) đều ghi được mọi dòng. Nếu sau này cần nhiều tài khoản/phân quyền
> chi tiết hơn, thêm cột `created_by uuid references auth.users` và đổi các
> policy ghi sang `using (auth.uid() = created_by)`.

### Cơ chế đăng nhập trong app

- Nút **Đăng nhập** ở header → form "Tài khoản" + "Mật khẩu" → gọi
  `supabase.auth.signInWithPassword`. Gõ `admin` sẽ tự map thành
  `admin@vis-qltc.local` trước khi gửi (xem `lib/auth.ts`).
- Sai tài khoản/mật khẩu → báo "Sai tài khoản hoặc mật khẩu." (không lộ chi
  tiết kỹ thuật).
- Phiên đăng nhập do Supabase tự lưu (localStorage nội bộ của thư viện) —
  tải lại trang vẫn giữ đăng nhập. `supabase.auth.onAuthStateChange` cập
  nhật giao diện (ẩn/hiện nút ghi) ngay khi trạng thái đổi.
- **Bảo mật 2 lớp**: UI ẩn/khoá toàn bộ nút ghi khi chưa đăng nhập (Nhập
  phiếu, Sửa, Xoá, Reset, Nhập tồn đầu kỳ, Lưu cài đặt báo cáo) — nhưng lớp
  thật sự chặn là **RLS ở server**: dù có ai đó gọi thẳng API Supabase bỏ
  qua giao diện, request ghi khi chưa đăng nhập vẫn bị Postgres từ chối
  (HTTP 401, `new row violates row-level security policy`). App không tìm
  cách lách RLS ở bất kỳ đâu.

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
  EntrySection.tsx           # Khu vực Phiếu thu / Phiếu chi (bảng, tìm kiếm, phân trang, nút, reset, sửa)
  EntryModal.tsx             # Form thêm/sửa phiếu (modal, dùng chung 2 chế độ)
  OpeningBalanceModal.tsx    # Form nhập/sửa tồn đầu kỳ
  ConfirmDialog.tsx          # Hộp thoại xác nhận (xoá / reset)
  ReportPreview.tsx          # Nội dung báo cáo (dùng chung xem trước + khi in)
  ReportSettingsPanel.tsx    # Panel nhập người lập bảng / hội trưởng / ngày ký...
  ToastHost.tsx              # Toast lỗi thân thiện khi gọi Supabase thất bại
  LegacyMigrationBanner.tsx  # Banner "Nhập dữ liệu cũ từ trình duyệt lên Supabase" (tuỳ chọn)
  AuthProvider.tsx           # React context theo dõi trạng thái đăng nhập (useAuth())
  AuthHeaderControl.tsx      # Cụm nút Đăng nhập/Đăng xuất dùng chung ở header
  LoginModal.tsx             # Form đăng nhập (Tài khoản + Mật khẩu)
lib/
  store.ts                # ★ LỚP TRUY CẬP DỮ LIỆU DUY NHẤT (receipts/expenses/settings → Supabase)
  auth.ts                  # ★ LỚP TRUY CẬP AUTH DUY NHẤT (signIn/signOut/session)
  supabaseClient.ts        # Khởi tạo Supabase client từ biến môi trường
  migrateLegacyData.ts     # Di chuyển dữ liệu cũ (localStorage) lên Supabase, chạy 1 lần
  format.ts                # Định dạng tiền VND, ngày tháng
  exportExcel.ts            # Tạo & tải file .xlsx báo cáo (ExcelJS + file-saver)
supabase/
  schema.sql               # Chạy trong Supabase SQL Editor để tạo bảng + RLS (nguồn chân lý)
```

## Kiến trúc dữ liệu

Toàn bộ truy cập dữ liệu gom trong **`lib/store.ts`**, export các hàm **bất đồng bộ**:

| Hàm | Mô tả | Nguồn dữ liệu | Yêu cầu đăng nhập? |
|-----|-------|---------------|---------------------|
| `listReceipts()` / `listExpenses()` | Danh sách phiếu, sắp theo `entry_date desc, created_at desc` | Supabase | Không (ai cũng xem) |
| `addReceipt(data)` / `addExpense(data)` | Thêm phiếu (`content, amount, entry_date, category`) | Supabase | Có |
| `updateReceipt(id, data)` / `updateExpense(id, data)` | Sửa 1 phiếu, trả về phiếu sau khi sửa | Supabase | Có |
| `deleteReceipt(id)` / `deleteExpense(id)` | Xoá 1 phiếu | Supabase | Có |
| `resetReceipts()` / `resetExpenses()` | Xoá toàn bộ loại tương ứng | Supabase | Có |
| `getOpeningBalance()` / `setOpeningBalance(amount)` | Lấy / đặt tồn đầu kỳ | Supabase (bảng `settings`) | Chỉ `set` cần đăng nhập |
| `getReportSettings()` / `setReportSettings(data)` | Lấy / lưu cài đặt in báo cáo | localStorage | UI khoá nút Lưu nếu chưa đăng nhập (không phải RLS) |
| `getTotals()` | Trả về `{ tonDauKy, tongThu, tongChi, tonQuy }` | Supabase (gộp 1 lượt: `receipts`+`expenses`+`settings`) | Không |

**Tồn quỹ = Tồn đầu kỳ + Tổng thu − Tổng chi.**

Mỗi phiếu gồm: `id` (uuid), `content`, `amount` (số nguyên, đồng), `entry_date` (YYYY-MM-DD),
`category`, `created_at`.

> **Giao diện chỉ gọi qua `lib/store.ts`** (dữ liệu) và **`lib/auth.ts`** (đăng nhập),
> không đụng trực tiếp Supabase/localStorage — tên và chữ ký các hàm export **không đổi**
> so với các bước trước; Bước 5 chỉ thêm 2 hàm mới (`updateReceipt`/`updateExpense`) và đổi
> nguồn lưu trữ của `getOpeningBalance`/`setOpeningBalance` từ localStorage sang bảng
> Supabase `settings` (chữ ký giữ nguyên).
>
> `getReportSettings/setReportSettings` (cài đặt in báo cáo: tên người lập, hội trưởng...)
> **vẫn dùng localStorage** — không phải dữ liệu dùng chung nhiều thiết bị, chỉ cần khoá
> nút Lưu ở UI khi chưa đăng nhập, không cần bảo vệ bằng RLS.

### Xử lý lỗi mạng & thiếu cấu hình

- **Thiếu biến môi trường** (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`):
  `lib/supabaseClient.ts` không throw (dùng URL giả làm placeholder để `createClient()`
  không sập khi build/SSR), và `lib/store.ts` kiểm tra `isSupabaseConfigured` **trước**
  khi gọi Supabase — nếu thiếu, báo lỗi thân thiện ngay lập tức (không tốn thời gian
  chờ request tới domain giả thất bại) mà không hề gọi mạng.
- **Lỗi mạng khi gọi Supabase** (mất mạng, sai URL/key, chưa chạy `schema.sql`...):
  bọc `try/catch` quanh mọi lời gọi (kể cả khi bản thân `fetch` reject, không chỉ khi
  Supabase trả về field `error`).
- **Bị RLS từ chối** (thao tác ghi khi chưa đăng nhập — không nên xảy ra vì UI đã khoá
  trước, nhưng vẫn xử lý phòng khi bị gọi thẳng API): `lib/store.ts` nhận diện lỗi
  Postgres `new row violates row-level security policy` và hiện đúng nguyên nhân
  "Bạn cần đăng nhập để thực hiện thao tác này." thay vì thông điệp lỗi mạng chung.

Cả 3 trường hợp đều phát sự kiện `qt-store-error` — `components/ToastHost.tsx` (mount
**trước** `{children}` trong `app/layout.tsx` để không bỏ lỡ lỗi phát ngay từ lần
render đầu) hiển thị thông báo ở góc trên màn hình, tự ẩn sau vài giây. Các hàm đọc
(`list*`, `getTotals`) trả về danh sách/tổng rỗng thay vì làm vỡ trang; các hàm ghi
(`add*`, `delete*`, `reset*`) vẫn ném lỗi để form/nút bấm giữ nguyên trạng thái (không
đóng modal, không xoá dữ liệu) cho người dùng thử lại.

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

**Trạng thái chưa đăng nhập:**

0. Mở trang chủ ở **cửa sổ ẩn danh** (chưa đăng nhập) ⇒ vẫn xem được thẻ số liệu, danh sách
   phiếu, trang `/bao-cao`; nút Nhập/Sửa/Xoá/Reset/Nhập tồn đầu kỳ/Lưu cài đặt báo cáo đều
   bị khoá (xám, có gợi ý "Đăng nhập để chỉnh sửa"), bấm không có tác dụng.
1. Bấm **In / Lưu PDF** và **Kết xuất Excel** ở `/bao-cao` khi chưa đăng nhập ⇒ vẫn hoạt
   động bình thường (đây là thao tác xem, không phải ghi).

**Sau khi đăng nhập** (bấm **Đăng nhập** ở header, tài khoản `admin`, mật khẩu `admin@2026`
— xem mục "Đăng nhập & bảo mật" để tạo tài khoản trước):

2. Header hiện "Đang đăng nhập: admin" + nút **Đăng xuất**; mọi nút ghi hiện lại bình thường.
3. Bấm **Nhập tồn đầu kỳ** (thẻ Tồn đầu kỳ) → nhập số dư mang sang ⇒ Tồn quỹ = tồn đầu kỳ,
   xem được dòng `key = 'opening_balance'` trong Supabase Table Editor (bảng `settings`).
4. Bấm **Nhập phiếu thu** → điền nội dung + số tiền → **Lưu** ⇒ Tổng thu & Tồn quỹ tăng đúng,
   phiếu xuất hiện trong **Table Editor** của Supabase (bảng `receipts`).
5. Bấm **Nhập phiếu chi** tương tự ⇒ Tổng chi tăng, Tồn quỹ giảm; xem được ở bảng `expenses`.
6. Bấm nút **Sửa** (biểu tượng bút chì) trên 1 dòng → sửa nội dung/số tiền → **Cập nhật**
   ⇒ dòng trong bảng và tổng cập nhật đúng, dữ liệu trên Supabase cũng đổi theo.
7. **Xoá** một phiếu (có hộp thoại xác nhận) ⇒ tổng cập nhật lại, dòng biến mất khỏi Supabase.
8. **Reset dữ liệu thu/chi** (có xác nhận) ⇒ tổng loại đó về 0, bảng tương ứng trống trên Supabase.
9. **Đăng xuất** ⇒ quay lại trạng thái chỉ-xem như bước 0; tải lại trang (F5) trong lúc CHƯA
   đăng xuất (ở bước trước) để xác nhận phiên đăng nhập được giữ nguyên sau khi F5.
10. Mở **DevTools/Postman** gọi thẳng REST API Supabase bằng anon key để INSERT vào `receipts`
    khi chưa đăng nhập ⇒ Supabase trả **HTTP 401** (`new row violates row-level security
    policy`) — xác nhận RLS chặn thật ở server, không chỉ ẩn ở UI.

**Chung (không phụ thuộc đăng nhập):**

11. **Tải lại trang (F5) hoặc mở ở máy/trình duyệt khác** ⇒ dữ liệu vẫn còn (đọc từ Supabase).
12. **Tìm kiếm** trong mỗi khu vực theo nội dung (không phân biệt dấu, vd "hoc phi") hoặc ngày (vd `30/08`, `2026-08`).
13. **Phân trang**: mỗi khu vực hiển thị tối đa **20 mục/trang**, có nút chuyển trang khi vượt quá.
14. Bấm **Xem báo cáo** ở Dashboard → sang `/bao-cao` → số liệu khớp; lọc theo ngày → cập nhật đúng.
15. Tắt mạng (hoặc điền sai `.env.local`) → thử thêm phiếu ⇒ hiện toast báo lỗi thân thiện, app không bị vỡ trắng trang.

## Deploy lên Vercel

### 1. Đẩy code lên GitHub

Repo Git đã được khởi tạo sẵn (xem lệnh cụ thể được in ra khi chạy Bước 4).
Tóm tắt các bước:

1. Tạo một repo **trống** trên GitHub (không tick "Add README" / .gitignore /
   license để tránh xung đột) — qua [github.com/new](https://github.com/new)
   hoặc lệnh `gh repo create`.
2. Thêm remote và đẩy code lên:

   ```bash
   git remote add origin https://github.com/<tai-khoan>/<ten-repo>.git
   git push -u origin main
   ```

### 2. Import vào Vercel

1. Đăng nhập [vercel.com](https://vercel.com) → **Add New → Project**.
2. Chọn **Import Git Repository** → chọn đúng repo GitHub vừa đẩy. Vercel tự
   nhận diện đây là dự án **Next.js** (không cần chỉnh Build Command / Output
   Directory).
3. Ở mục **Environment Variables**, khai báo đúng 2 biến (copy giá trị thật từ
   Supabase Dashboard → Project Settings → API):

   | Name | Value | Environments |
   |------|-------|---------------|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL từ Supabase | Production, Preview (và Development nếu muốn) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key từ Supabase | Production, Preview |

   > Đây là 2 biến **duy nhất** ứng dụng cần. Cả hai đều có tiền tố
   > `NEXT_PUBLIC_` nên được nhúng vào bundle JS phía trình duyệt — không đặt
   > thông tin bí mật/nhạy cảm khác vào biến `NEXT_PUBLIC_*`.

4. Bấm **Deploy**. Sau khi build xong, Vercel cấp một URL dạng
   `https://<ten-repo>.vercel.app`.

### 3. Cập nhật sau này

Mỗi lần `git push` lên nhánh `main`, Vercel tự động build & deploy lại
(Production). Push lên nhánh khác hoặc mở Pull Request sẽ tạo **Preview
Deployment** riêng với URL tạm — dùng để kiểm tra trước khi merge.

## Checklist tự kiểm tra sau khi deploy

- [ ] Trang chủ (`/`) tải được, không lỗi console, không có toast báo "chưa cấu hình Supabase".
- [ ] **Chưa đăng nhập**: vẫn xem được thẻ số liệu/danh sách/`/bao-cao`; mọi nút ghi bị khoá.
- [ ] Đã tạo tài khoản `admin@vis-qltc.local` trên Supabase Dashboard (Auto Confirm User đã bật).
- [ ] Đăng nhập bằng `admin` / `admin@2026` thành công, header hiện "Đang đăng nhập: admin".
- [ ] **Đã đăng nhập**: thêm được 1 phiếu thu / phiếu chi, sửa, xoá, reset đều chạy đúng, tổng cập nhật ngay trên trang.
- [ ] Dữ liệu vừa thêm/sửa xuất hiện đúng trong Supabase Dashboard → Table Editor (bảng `receipts`/`expenses`/`settings`).
- [ ] Đăng xuất → quay lại trạng thái chỉ-xem; tải lại trang khi đang đăng nhập → vẫn giữ phiên.
- [ ] Tải lại trang / mở bằng trình duyệt hoặc thiết bị khác → dữ liệu vẫn còn (xác nhận không phụ thuộc localStorage của máy).
- [ ] Trang `/bao-cao` hiển thị đúng, lọc theo ngày hoạt động; In/Lưu PDF + Kết xuất Excel xem được cả khi chưa đăng nhập.
- [ ] Nút **In / Lưu PDF** mở đúng hộp thoại in của trình duyệt, bố cục sạch (không lẫn nav/nút bấm).
- [ ] Nút **Kết xuất Excel** tải về file `.xlsx` mở được, đúng định dạng.
- [ ] Environment Variables trên Vercel đã khai báo cho **Production** (và Preview nếu cần) — kiểm tra ở Vercel Dashboard → Project → Settings → Environment Variables.
- [ ] File `.env.local` **không** xuất hiện trong repo GitHub (kiểm tra trực tiếp trên GitHub, hoặc chạy `git ls-files | grep env.local` ở máy local — không được ra kết quả nào ngoài `.env.example`).
