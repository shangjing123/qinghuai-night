import type { Metadata, Viewport } from "next";
import { Ambience } from "@/components/ambience";
import "./globals.css";
import "./night.css";
import "./collection.css";
import "./cinema.css";
export const metadata: Metadata = {
  title: "青槐中学 · 第六张学生证",
  description:
    "五个人，六张学生证。一夜十次选择，谁能和你一起走出青槐中学？",
  applicationName: "规则怪谈",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0e0d",
  viewportFit: "cover",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth">
      <body>
        <Ambience>
          <div className="desktop-note left-note" aria-hidden="true">
            青槐异常事件档案室
          </div>
          <div className="desktop-note right-note" aria-hidden="true">
            请勿相信所有规则
          </div>
          {children}
        </Ambience>
      </body>
    </html>
  );
}
