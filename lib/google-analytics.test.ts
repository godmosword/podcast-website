import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GOOGLE_ANALYTICS_CONFIG,
  googleAnalyticsConfigScript,
  googleAnalyticsMeasurementId,
} from "./google-analytics";

describe("googleAnalyticsMeasurementId", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("沒設或空白時不載入", () => {
    expect(googleAnalyticsMeasurementId(undefined)).toBeNull();
    expect(googleAnalyticsMeasurementId("")).toBeNull();
    expect(googleAnalyticsMeasurementId("   ")).toBeNull();
  });

  it("只接受 G- 開頭的 Measurement ID", () => {
    expect(googleAnalyticsMeasurementId("G-XT9ZFNHD8X")).toBe("G-XT9ZFNHD8X");
    expect(googleAnalyticsMeasurementId(" UA-123 ")).toBeNull();
    expect(googleAnalyticsMeasurementId("G-abc")).toBeNull();
    expect(googleAnalyticsMeasurementId('G-XT9ZFNHD8X"><script>')).toBeNull();
  });

  it("讀 NEXT_PUBLIC_GA_ID", () => {
    vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-XT9ZFNHD8X");
    expect(googleAnalyticsMeasurementId()).toBe("G-XT9ZFNHD8X");
  });
});

describe("googleAnalyticsConfigScript", () => {
  it("config 關閉 Google 信號與廣告個人化", () => {
    const script = googleAnalyticsConfigScript("G-XT9ZFNHD8X");
    expect(script).toContain('gtag("config","G-XT9ZFNHD8X"');
    expect(script).toContain('"allow_google_signals":false');
    expect(script).toContain('"allow_ad_personalization_signals":false');
    expect(GOOGLE_ANALYTICS_CONFIG.allow_google_signals).toBe(false);
    expect(GOOGLE_ANALYTICS_CONFIG.allow_ad_personalization_signals).toBe(false);
  });
});
