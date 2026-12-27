import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { pathToRegexp } = require("next/dist/compiled/path-to-regexp") as {
  pathToRegexp: (path: string) => RegExp;
};
import {
  PUBLIC_AUDIO_CACHE_CONTROL,
  PUBLIC_IMAGE_CACHE_CONTROL,
} from "./lib/public-asset-cache";
import nextConfig from "./next.config";

describe("next security headers", () => {
  it("sets baseline browser hardening headers for every route", async () => {
    const groups = await nextConfig.headers?.();
    const allHeaders = groups?.flatMap((group) => group.headers) ?? [];

    expect(allHeaders).toEqual(
      expect.arrayContaining([
        { key: "X-Content-Type-Options", value: "nosniff" },
        {
          key: "Referrer-Policy",
          value: "strict-origin-when-cross-origin",
        },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(self), payment=()",
        },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
      ]),
    );
  });

  it("public 音檔與圖片可快取，HTML 與 /_next 雜湊檔不套用這組", async () => {
    const groups = (await nextConfig.headers?.()) ?? [];
    const image = groups.find((group) => group.source.includes("webp"));
    const audio = groups.find((group) => group.source.includes("mp3"));
    expect(image?.headers).toEqual([
      { key: "Cache-Control", value: PUBLIC_IMAGE_CACHE_CONTROL },
    ]);
    expect(audio?.headers).toEqual([
      { key: "Cache-Control", value: PUBLIC_AUDIO_CACHE_CONTROL },
    ]);
    expect(image?.source).toContain("(?!_next/)");
    expect(audio?.source).toContain("(?!_next/)");

    const imageRe = pathToRegexp(image!.source);
    const audioRe = pathToRegexp(audio!.source);
    expect(imageRe.test("/landing/segment-stories.jpg")).toBe(true);
    expect(imageRe.test("/mascot.png")).toBe(true);
    expect(imageRe.test("/hero-home-v2.avif")).toBe(true);
    expect(audioRe.test("/stories/ep-41/audio.mp3")).toBe(true);
    expect(imageRe.test("/legal")).toBe(false);
    expect(imageRe.test("/story/ep-41")).toBe(false);
    expect(audioRe.test("/feed.xml")).toBe(false);
    expect(imageRe.test("/_next/static/media/foo.png")).toBe(false);
    expect(audioRe.test("/_next/static/media/foo.mp3")).toBe(false);

    const security = groups.find((group) => group.source === "/:path*");
    expect(security?.headers.some((header) => header.key === "X-Content-Type-Options")).toBe(
      true,
    );
    expect(security?.headers.some((header) => header.key === "Cache-Control")).toBe(false);
  });

  it("留言審核確認頁與 API：不進索引、不快取，網址裡的簽章不經 Referer 外流", async () => {
    const groups = (await nextConfig.headers?.()) ?? [];
    const base = groups.findIndex((group) => group.source === "/:path*");
    const page = groups.findIndex((group) => group.source === "/feedback/moderate");
    const api = groups.findIndex((group) => group.source === "/api/feedback/moderate");
    // 同名標頭後面的蓋掉前面的，所以要排在全站那組之後。
    expect(page).toBeGreaterThan(base);
    expect(groups[page]?.headers).toEqual([
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      { key: "Cache-Control", value: "no-store" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ]);
    expect(groups[api]?.headers).toEqual([
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Cache-Control", value: "no-store" },
    ]);
  });

  it("強制 CSP 仍只有 frame-ancestors，另外送出 Report-Only", async () => {
    const groups = await nextConfig.headers?.();
    const security = groups?.find((group) => group.source === "/:path*");
    const enforced = security?.headers.filter(
      (header) => header.key === "Content-Security-Policy",
    );
    expect(enforced).toEqual([
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
    ]);
    const reportOnly = security?.headers.find(
      (header) => header.key === "Content-Security-Policy-Report-Only",
    );
    expect(reportOnly?.value).toContain("default-src 'self'");
    expect(reportOnly?.value).toContain("https://*.ingest.sentry.io");
    expect(reportOnly?.value).toContain("https://vitals.vercel-insights.com");
    expect(
      security?.headers.some(
        (header) =>
          header.key === "Content-Security-Policy" &&
          header.value.includes("script-src"),
      ),
    ).toBe(false);
  });
});

describe("VISUAL_FIXTURE build（視覺回歸用的凍結資料）", () => {
  async function loadConfig(env: Record<string, string>) {
    vi.resetModules();
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
    return (await import("./next.config")).default;
  }

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("沒開：用預設的 .next，bundle 裡寫死 VISUAL_FIXTURE_BUILD=0", async () => {
    const config = await loadConfig({ VISUAL_FIXTURE: "", CI: "", VERCEL: "" });
    expect(process.env.VISUAL_FIXTURE_BUILD).toBeUndefined();
    expect(config.distDir).toBeUndefined();
    expect(config.env?.VISUAL_FIXTURE_BUILD).toBe("0");
  });

  it("本機開了：產物放 .next-visual，不會蓋掉正式的 .next", async () => {
    const config = await loadConfig({ VISUAL_FIXTURE: "1", CI: "", VERCEL: "" });
    expect(config.distDir).toBe(".next-visual");
    expect(config.env?.VISUAL_FIXTURE_BUILD).toBe("1");
  });

  it.each([{ CI: "true", VERCEL: "" }, { CI: "", VERCEL: "1" }])("CI／Vercel 上開了直接拒絕（%o）", async (env) => {
    await expect(loadConfig({ VISUAL_FIXTURE: "1", ...env })).rejects.toThrow(/VISUAL_FIXTURE/);
  });

  it("官網缺 NEXT_PUBLIC_SITE_URL 時拒絕建置", async () => {
    await expect(
      loadConfig({
        VISUAL_FIXTURE: "",
        CI: "",
        VERCEL: "",
        SITE_EDITION: "official",
        NEXT_PUBLIC_SITE_URL: "",
      }),
    ).rejects.toThrow(/NEXT_PUBLIC_SITE_URL/);
  });

  it("官網有網址時把 edition 寫進 bundle", async () => {
    const config = await loadConfig({
      VISUAL_FIXTURE: "",
      CI: "",
      VERCEL: "",
      SITE_EDITION: "official",
      NEXT_PUBLIC_SITE_URL: "https://carcarplayground.com",
    });
    expect(config.env?.NEXT_PUBLIC_SITE_EDITION).toBe("official");
  });

  it("環境裡直接設 VISUAL_FIXTURE_BUILD（繞過 VISUAL_FIXTURE）也拒絕", async () => {
    await expect(loadConfig({ VISUAL_FIXTURE: "", CI: "", VERCEL: "", VISUAL_FIXTURE_BUILD: "1" })).rejects.toThrow(
      /VISUAL_FIXTURE_BUILD/,
    );
  });
});
