import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "커플 레이더망",
  description:
    "커플은 보기 싫은데, 솔로도 밖에 나가고는 싶을 때? 레이더망으로 피해보자.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-surface-soft">
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-canvas">
          {children}
        </div>
      </body>
    </html>
  );
}
