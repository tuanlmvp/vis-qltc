/**
 * lib/auth.ts — Lớp truy cập Supabase Auth DUY NHẤT của ứng dụng.
 *
 * Giống lib/store.ts, chỉ file này (và components/AuthProvider.tsx thông
 * qua các hàm export ở đây) được đụng vào supabase.auth trực tiếp —
 * component khác dùng hook useAuth() từ AuthProvider, không tự gọi
 * supabase.auth.* rải rác khắp nơi.
 *
 * App chỉ dùng 1 tài khoản admin cố định, không đăng ký công khai.
 * Cho phép gõ tắt "admin" (không có @) — tự map thành email đầy đủ.
 */
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";

/** Tên miền giả dùng cho tài khoản admin cố định (không phải domain thật). */
const ADMIN_EMAIL_DOMAIN = "vis-qltc.local";

/** "admin" -> "admin@vis-qltc.local"; nếu đã có "@" thì giữ nguyên. */
function normalizeIdentifier(identifier: string): string {
  const trimmed = (identifier ?? "").trim();
  if (!trimmed) return trimmed;
  return trimmed.includes("@") ? trimmed : `${trimmed}@${ADMIN_EMAIL_DOMAIN}`;
}

export interface SignInResult {
  email: string;
}

/**
 * Đăng nhập bằng tài khoản/mật khẩu.
 * Ném lỗi thân thiện (tiếng Việt) nếu sai hoặc thất bại — không lộ chi
 * tiết kỹ thuật (email không tồn tại vs sai mật khẩu) để tránh dò tài khoản.
 */
export async function signIn(identifier: string, password: string): Promise<SignInResult> {
  const email = normalizeIdentifier(identifier);
  if (!email || !password) {
    throw new Error("Vui lòng nhập đầy đủ tài khoản và mật khẩu.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.session) {
    throw new Error("Sai tài khoản hoặc mật khẩu.");
  }

  return { email: data.user?.email ?? email };
}

/** Đăng xuất, xoá phiên hiện tại. */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/** Lấy phiên đăng nhập hiện tại (null nếu chưa đăng nhập). */
export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Lắng nghe thay đổi trạng thái đăng nhập (đăng nhập/đăng xuất/hết hạn...).
 * Trả về hàm huỷ đăng ký lắng nghe.
 */
export function onAuthStateChange(callback: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => data.subscription.unsubscribe();
}
