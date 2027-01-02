// 全域樣式一定要第一個 import：CSS 順序跟著 import 順序走，放在元件後面時，
// Turbopack 併 chunk 會讓 globals 排到元件 module 之後，同權重的全域 class（.marker 等）就反蓋元件樣式。
import "./globals.css";
// 中文品牌字型：粉圓（內文）與源泉圓體（標題），各切成約 25 段，瀏覽器只抓頁面用到的段。
// 由 `npm run font:subset` 產生；新增文案後重跑。
import "./fonts/brand/brand-fonts.css";
import ContentProtection from "@/components/site/ContentProtection";
import type { Metadata, Viewport } from "next";
import { Fredoka, Gochi_Hand } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import GoogleAnalytics from "@/components/site/GoogleAnalytics";
import HtmlLangSync from "@/components/site/HtmlLangSync";
import JsonLd from "@/components/site/JsonLd";
import ServiceWorkerRegister from "@/components/site/ServiceWorkerRegister";
import ReturnVisitPing from "@/components/site/ReturnVisitPing";
import SiteNavBar from "@/components/landing/SiteNavBar";
import SkipLink from "@/components/site/SkipLink";
import StoryListReturnGuard from "@/components/stories/StoryListReturnGuard";
import { visibleEnglishSlugs } from "@/data/en/output";
import { ThemeProvider } from "@/components/site/ThemeProvider";
import { BRAND_FONTS_INIT_SCRIPT } from "@/lib/deferred-brand-font";
import { INTRO_GATE_INIT_SCRIPT, INTRO_PORTAL_ENABLED } from "@/lib/landing/intro-gate";
import { LOCALE_INIT_SCRIPT } from "@/lib/i18n/locale";
import { siteIdentityJsonLd } from "@/lib/geo/json-ld";
import { editionRobots } from "@/lib/site-edition";
import { defaultOgImage, getSiteUrl } from "@/lib/site-url";
import { STORIES_VIEW_INIT_SCRIPT } from "@/lib/story/stories-view";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { isVisualFixtureBuild } from "@/lib/visual-fixture";

// 童趣圓潤字型，避免使用 Inter/Arial 等通用字型。
const fredoka = Fredoka({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-latin",
});

// 手繪麥克筆風字型（僅含拉丁/數字）。中文字會回退到後面的字型堆疊。
// 用於標題的拉丁字符與英文標誌，營造參考圖的手寫塗鴉感。
const gochi = Gochi_Hand({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-marker",
});

export const metadata: Metadata = {
  // 單一來源：production 永不用臨時 deployment 網域（見 lib/site-url.ts）。
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "車車遊樂園",
    template: "%s · 車車遊樂園",
  },
  description: "給孩子看圖聽故事的小天地，左右翻頁、聽聽聲音。",
  robots: editionRobots(),
  manifest: "/manifest.json",
  openGraph: {
    title: "車車遊樂園",
    description: "每天一個車車故事，陪孩子長大。Bonbon & 馬米親子 Podcast。",
    locale: "zh_TW",
    type: "website",
    siteName: "車車遊樂園",
    images: [defaultOgImage()],
  },
  twitter: {
    card: "summary_large_image",
    title: "車車遊樂園",
    description: "每天一個車車故事，陪孩子長大。",
    images: [defaultOgImage()],
  },
  icons: {
    icon: [
      // `.ico` 排第一：分頁圖示與部分爬蟲／RSS 閱讀器只認 /favicon.ico，
      // 沒有這一筆就是每次載入一筆 404（由 npm run generate:favicon 產生）。
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon-180.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "車車遊樂園",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 開放縮放：家長共讀可放大文字／插圖，符合 WCAG 1.4.4（不鎖 maximumScale／userScalable）。
  // 處理瀏海 / 圓角螢幕，搭配 globals.css 的 env(safe-area-inset-*)。
  viewportFit: "cover",
  // 這裡刻意不宣告 themeColor：狀態列底色由 THEME_INIT_SCRIPT 在首次繪製前
  // 自己建 meta（夜間不只看 OS，睡前時段也算，media query 給不出正確答案），
  // 且那個 meta 不屬於 React 樹——見 lib/theme.ts updateThemeColorMeta 的註解。
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-Hant"
      suppressHydrationWarning
      // 視覺回歸用凍結資料的 build 才有；e2e 截圖前用它確認伺服器真的是那份 build
      data-visual-fixture={isVisualFixtureBuild() ? "1" : undefined}
      className={`${fredoka.variable} ${gochi.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOCALE_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: STORIES_VIEW_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: BRAND_FONTS_INIT_SCRIPT }} />
        {/* 首頁 3D 開場的閘門：必須在首次繪製前決定，否則就會出現
            ADR-0003 量到的那種「先看到內容再被蓋掉」的閃爍。產品關掉時不掛。 */}
        {INTRO_PORTAL_ENABLED ? (
          <script dangerouslySetInnerHTML={{ __html: INTRO_GATE_INIT_SCRIPT }} />
        ) : null}
        <JsonLd data={siteIdentityJsonLd()} />
      </head>
      <body>
        <ThemeProvider>
          <SkipLink />
          <ContentProtection />
          <div className="site-backdrop" aria-hidden />
          <SiteNavBar englishSlugs={visibleEnglishSlugs()} />
          <div id="main-content" tabIndex={-1} className="site-root">
            {children}
          </div>
          <HtmlLangSync />
          <StoryListReturnGuard />
          <ServiceWorkerRegister />
          <ReturnVisitPing />
          <Analytics />
          <GoogleAnalytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
