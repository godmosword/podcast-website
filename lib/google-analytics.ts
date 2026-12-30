/**
 * Google Analytics 4。Measurement ID 只從公開環境變數讀取；
 * 沒設或格式不對就不載入任何 GA 程式。
 */
const GA_MEASUREMENT_ID = /^G-[A-Z0-9]+$/;

export function googleAnalyticsMeasurementId(
  raw: string | undefined = process.env.NEXT_PUBLIC_GA_ID,
): string | null {
  const id = raw?.trim() ?? "";
  return GA_MEASUREMENT_ID.test(id) ? id : null;
}

/** 關閉廣告個人化與 Google 信號。 */
export const GOOGLE_ANALYTICS_CONFIG = {
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
} as const;

export function googleAnalyticsConfigScript(measurementId: string): string {
  return [
    "window.dataLayer=window.dataLayer||[];",
    "function gtag(){window.dataLayer.push(arguments);}",
    'gtag("js",new Date());',
    `gtag("config","${measurementId}",${JSON.stringify(GOOGLE_ANALYTICS_CONFIG)});`,
  ].join("");
}
