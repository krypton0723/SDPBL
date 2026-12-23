import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "グループワークアプリ（仮）",
  description: "役割・計画・進捗を1つの部屋で共有する、グループワーク用のアプリ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
