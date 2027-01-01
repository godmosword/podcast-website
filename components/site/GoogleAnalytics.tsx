import Script from "next/script";
import {
  googleAnalyticsConfigScript,
  googleAnalyticsMeasurementId,
} from "@/lib/google-analytics";

/**
 * 頁面資源載完、瀏覽器空閒後才載 GA（next/script lazyOnload）。
 * 沒設 NEXT_PUBLIC_GA_ID 時不輸出任何指令碼。
 */
export default function GoogleAnalytics() {
  const measurementId = googleAnalyticsMeasurementId();
  if (!measurementId) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="lazyOnload"
      />
      <Script id="google-analytics-config" strategy="lazyOnload">
        {googleAnalyticsConfigScript(measurementId)}
      </Script>
    </>
  );
}
