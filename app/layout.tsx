import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Defect Inspector — LightOn+ Lab",
  description:
    "AI 기반 제품 결함 검사 시스템. 이미지를 업로드하면 AI가 스크래치, 균열, 오염 등 결함을 자동으로 감지하고 분석합니다.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="bg-gray-950 text-white antialiased">{children}</body>
    </html>
  );
}
