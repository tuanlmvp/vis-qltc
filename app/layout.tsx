import type { Metadata } from "next";
import "./globals.css";
import ToastHost from "@/components/ToastHost";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata: Metadata = {
  title: "Quản lý Quỹ Trường",
  description: "Ứng dụng quản lý thu – chi quỹ trường.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>
        {/*
          ToastHost đặt TRƯỚC {children}: React chạy effect theo thứ tự
          các phần tử con xuất hiện trong cây — nếu ToastHost đứng sau,
          effect gắn listener của nó có thể chạy SAU effect của trang con
          (vốn có thể phát lỗi ngay khi mount lần đầu, ví dụ thiếu cấu hình
          Supabase), khiến toast đầu tiên bị bỏ lỡ vì listener chưa kịp gắn.
        */}
        <ToastHost />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
