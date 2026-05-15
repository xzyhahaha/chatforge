import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChatForge",
  description: "一个面向普通用户的 AI 聊天与画图助手"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
