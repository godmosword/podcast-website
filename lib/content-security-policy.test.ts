import { describe, expect, it } from "vitest";
import { contentSecurityPolicyReportOnly } from "./content-security-policy";

describe("Content-Security-Policy-Report-Only", () => {
  const policy = contentSecurityPolicyReportOnly();

  it("涵蓋站上實際會用到的指令，而且是觀察模式用的完整政策", () => {
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain(
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://www.googletagmanager.com",
    );
    expect(policy).toContain("style-src 'self' 'unsafe-inline'");
    expect(policy).toContain("img-src 'self' data: blob: https://tiles.openfreemap.org");
    expect(policy).toContain("https://www.google-analytics.com");
    expect(policy).toContain("https://*.google-analytics.com");
    expect(policy).toContain("https://*.analytics.google.com");
    expect(policy).toContain("https://www.google.com");
    expect(policy).toContain("media-src 'self' blob:");
    expect(policy).toContain("font-src 'self' data: https://tiles.openfreemap.org");
    expect(policy).toContain("https://vitals.vercel-insights.com");
    expect(policy).toContain("https://*.ingest.sentry.io");
    expect(policy).toContain("https://*.ingest.us.sentry.io");
    expect(policy).toContain("worker-src 'self' blob:");
    expect(policy).toContain("frame-ancestors 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("form-action 'self'");
  });
});
