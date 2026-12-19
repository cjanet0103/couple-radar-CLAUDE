import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#121214",
};

const DESCRIPTION = "커플은 보기 싫은데, 솔로도 밖에 나가고는 싶을 때? 레이더망으로 피해보자.";

export const metadata: Metadata = {
  metadataBase: new URL("https://couple-radar.vercel.app"),
  title: "커플 레이더망",
  description: DESCRIPTION,
  openGraph: {
    title: "커플 레이더망 — 오늘 명동, 커플 신호 감지 중",
    description: DESCRIPTION,
    url: "/",
    siteName: "커플 레이더망",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "커플 레이더망",
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-bg">
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-map">
          {children}
        </div>
      </body>
    </html>
  );
}
