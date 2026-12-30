/**
 * 觀察用 CSP。只放在 Content-Security-Policy-Report-Only，
 * 不取代現有只含 frame-ancestors 的強制標頭。
 *
 * 來源對齊站上實際會連的地方：同源腳本與字型、內嵌啟動腳本、
 * Vercel Analytics、Google Analytics、Sentry 錯誤回報、親子地圖的 OpenFreeMap。
 */
const MAP_ORIGIN = "https://tiles.openfreemap.org";

const GOOGLE_ANALYTICS_SCRIPT = ["https://www.googletagmanager.com"] as const;

const GOOGLE_ANALYTICS_CONNECT = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
  // GA4 也會把 collect 送到 www.google.com/g/collect。
  "https://www.google.com",
] as const;

const GOOGLE_ANALYTICS_IMG = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
] as const;

const SENTRY_CONNECT = [
  "https://*.ingest.sentry.io",
  "https://*.ingest.us.sentry.io",
  "https://*.ingest.de.sentry.io",
] as const;

export function contentSecurityPolicyReportOnly(): string {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "frame-src 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
    [
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
      ...GOOGLE_ANALYTICS_SCRIPT,
    ].join(" "),
    "style-src 'self' 'unsafe-inline'",
    [`img-src 'self' data: blob: ${MAP_ORIGIN}`, ...GOOGLE_ANALYTICS_IMG].join(" "),
    "media-src 'self' blob:",
    `font-src 'self' data: ${MAP_ORIGIN}`,
    [
      "connect-src 'self'",
      "https://va.vercel-scripts.com",
      "https://vitals.vercel-insights.com",
      ...SENTRY_CONNECT,
      MAP_ORIGIN,
      ...GOOGLE_ANALYTICS_CONNECT,
    ].join(" "),
    "worker-src 'self' blob:",
  ];
  return directives.join("; ");
}
