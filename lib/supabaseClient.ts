/**
 * Khởi tạo Supabase client dùng chung cho toàn app.
 * Chỉ lib/store.ts được import file này — component KHÔNG gọi trực tiếp.
 */
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** true nếu cả 2 biến môi trường bắt buộc đã được khai báo. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!supabaseUrl || !supabaseAnonKey) {
  // Chỉ cảnh báo ở console (không throw) để app vẫn build/SSR được khi thiếu
  // .env.local; createClient() của Supabase throw ngay nếu URL rỗng, nên phải
  // dùng URL hợp lệ (giả) làm placeholder — các lệnh gọi API thực tế sau đó
  // sẽ lỗi rõ ràng (mạng/DNS) và được lib/store.ts bắt lại để hiện toast.
  console.warn(
    "[supabaseClient] Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY. " +
      "Hãy tạo file .env.local (xem .env.example) rồi khởi động lại `npm run dev`.",
  );
}

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
);
