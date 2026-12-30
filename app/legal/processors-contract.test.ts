import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contentSecurityPolicyReportOnly } from "@/lib/content-security-policy";

/**
 * 程式碼用環境變數設定、或瀏覽器安全標頭允許的對外服務，都要在隱私頁與 DISCLAIMER 找得到。
 * 新增服務時：先補條文，再把環境變數或網域加進下面的對照表。
 * 只看得到環境變數與瀏覽器安全標頭；伺服器端寫死網址、又不用金鑰的外連要靠人審。
 */
const ROOT = process.cwd();
const RUNTIME_DIRS = ["app", "lib", "components"];
const ROOT_RUNTIME_FILE = /^(instrumentation.*|sentry\..*|next\.config)\.ts$/;

const ENV_PROCESSORS: Record<string, string> = {
  DATABASE_URL: "Neon",
  RESEND_API_KEY: "Resend",
  SUBSCRIBE_FROM_EMAIL: "Resend",
  UPSTASH_REDIS_REST_URL: "Upstash",
  UPSTASH_REDIS_REST_TOKEN: "Upstash",
  NOTION_TOKEN: "Notion",
  NOTION_NEWSLETTER_DB_ID: "Notion",
  SENTRY_DSN: "Sentry",
  NEXT_PUBLIC_SENTRY_DSN: "Sentry",
  NEXT_PUBLIC_GA_ID: "Google Analytics",
};

/** 不代表對外服務的設定。 */
const OWN_ENV = new Set([
  "CI",
  "FEEDBACK_MODERATION_SECRET",
  "NEXT_PUBLIC_AUDIO_BASE_URL",
  "NEXT_PUBLIC_CONTACT_FORM_URL",
  "NEXT_PUBLIC_HERO_3D",
  "NEXT_PUBLIC_SITE_EDITION",
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_RUNTIME",
  "NODE_ENV",
  "SENTRY_ENVIRONMENT",
  "SITE_EDITION",
  "VERCEL",
  "VERCEL_ENV",
  "VERCEL_GIT_COMMIT_SHA",
  "VERCEL_URL",
  "VISUAL_FIXTURE",
  "VISUAL_FIXTURE_BUILD",
  "VITEST",
]);

const CSP_HOST_PROCESSORS: Record<string, string> = {
  "tiles.openfreemap.org": "OpenFreeMap",
  "va.vercel-scripts.com": "Vercel",
  "vitals.vercel-insights.com": "Vercel",
  "*.ingest.sentry.io": "Sentry",
  "*.ingest.us.sentry.io": "Sentry",
  "*.ingest.de.sentry.io": "Sentry",
  "www.googletagmanager.com": "Google Analytics",
  "www.google-analytics.com": "Google Analytics",
  "*.google-analytics.com": "Google Analytics",
  "*.analytics.google.com": "Google Analytics",
  "www.google.com": "Google Analytics",
};

function runtimeSources(): string[] {
  const nested = RUNTIME_DIRS.flatMap((dir) =>
    readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .map((file) => join(ROOT, dir, file)),
  );
  const top = readdirSync(ROOT)
    .filter((file) => ROOT_RUNTIME_FILE.test(file) && !file.includes(".test."))
    .map((file) => join(ROOT, file));
  return [...nested, ...top];
}

describe("隱私頁列出每個對外服務", () => {
  const legal = readFileSync(join(import.meta.dirname, "page.tsx"), "utf8");
  const privacy = legal.slice(legal.indexOf('id="privacy"'), legal.indexOf('id="providers"'));
  const providers = legal.slice(legal.indexOf('id="providers"'), legal.indexOf('id="children"'));
  const disclaimer = readFileSync(join(ROOT, "DISCLAIMER.md"), "utf8");

  it("程式讀到的環境變數都分好類，沒有漏列的服務", () => {
    const names = new Set(
      runtimeSources().flatMap((file) =>
        [...readFileSync(file, "utf8").matchAll(/process\.env\.([A-Z0-9_]+)/g)].map(
          (match) => match[1]!,
        ),
      ),
    );
    const unknown = [...names].filter((name) => !(name in ENV_PROCESSORS) && !OWN_ENV.has(name));
    expect(unknown).toEqual([]);
  });

  it("瀏覽器會連的網域都分好類", () => {
    const hosts = [...contentSecurityPolicyReportOnly().matchAll(/https:\/\/([^\s;]+)/g)].map(
      (match) => match[1]!,
    );
    expect(hosts.length).toBeGreaterThan(0);
    expect(hosts.filter((host) => !(host in CSP_HOST_PROCESSORS))).toEqual([]);
  });

  it.each([
    ...new Set([...Object.values(ENV_PROCESSORS), ...Object.values(CSP_HOST_PROCESSORS)]),
  ])("%s 在「第三方服務」與 DISCLAIMER 都有寫", (name) => {
    expect(providers).toContain(name);
    expect(disclaimer).toContain(name);
  });

  it("寫明開地圖會連到 OpenFreeMap、定位不傳給本站", () => {
    for (const text of [privacy, disclaimer]) {
      expect(text).toContain("親子地圖");
      expect(text).toContain("IP 位址");
      expect(text).toContain("我附近");
      expect(text).toContain("從本站連過去");
      expect(text).toContain("Cloudflare");
    }
  });

  it("寫明 Email 名單的保存期限", () => {
    for (const text of [privacy, disclaimer]) {
      expect(text).toMatch(/退訂或來信要求後 30\s*天內刪除/);
      expect(text).toMatch(/沒有完成信箱確認的[^。]*30\s*天內刪除/);
    }
  });
});
