import { describe, expect, it, vi } from "vitest";
import {
  AI_RETRIEVAL_CRAWLERS,
  AI_TRAINING_CRAWLERS,
  verifyRobotsPolicy,
} from "@/lib/geo/robots-policy";
import robots from "./robots";

describe("robots", () => {
  it("放行檢索型 AI crawler、拒絕訓練型 crawler，並保留全站 allow 與 sitemap", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com");

    const data = robots();
    const rules = Array.isArray(data.rules) ? data.rules : [data.rules];

    for (const userAgent of AI_RETRIEVAL_CRAWLERS) {
      // 有自己群組的爬蟲不看 `*`：後台也要在自己的群組裡擋
      expect(rules).toContainEqual({ userAgent, allow: "/", disallow: ["/studio", "/api/studio"] });
    }

    for (const userAgent of AI_TRAINING_CRAWLERS) {
      expect(rules).toContainEqual({ userAgent, disallow: "/" });
    }

    // 通用群組只有一個（以前寫了兩個 `*`，各家爬蟲合併方式不一）
    expect(rules.filter((rule) => rule.userAgent === "*")).toEqual([
      { userAgent: "*", allow: "/", disallow: ["/studio", "/api/studio"] },
    ]);
    expect(data.sitemap).toBe("https://example.com/sitemap.xml");

    const policy = verifyRobotsPolicy(data.rules);
    expect(policy.ok).toBe(true);

    vi.unstubAllEnvs();
  });

  it("Claude-SearchBot（檢索）與 ClaudeBot（訓練）不互相蓋掉彼此規則", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com");

    const data = robots();
    const policy = verifyRobotsPolicy(data.rules);
    expect(policy.ok).toBe(true);

    const rules = Array.isArray(data.rules) ? data.rules : [data.rules];
    // 「整站擋掉」才算 disallowed；檢索型只擋後台 /studio 不算。
    const disallowedAgents = rules
      .filter((rule) => {
        const paths = "disallow" in rule && rule.disallow ? [rule.disallow].flat() : [];
        return paths.includes("/");
      })
      .map((rule) => rule.userAgent);
    const allowedAgents = rules
      .filter((rule) => "allow" in rule && rule.allow)
      .map((rule) => rule.userAgent);

    expect(allowedAgents).toContainEqual("Claude-SearchBot");
    expect(disallowedAgents).not.toContainEqual("Claude-SearchBot");
    expect(rules).toContainEqual({ userAgent: "ClaudeBot", disallow: "/" });
    expect(allowedAgents).not.toContainEqual("ClaudeBot");

    vi.unstubAllEnvs();
  });

  it("Claude-Web 已棄用，不應出現在任何規則中", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com");

    const data = robots();
    const rules = Array.isArray(data.rules) ? data.rules : [data.rules];
    const allAgents = rules.map((rule) => rule.userAgent);

    expect(allAgents).not.toContainEqual("Claude-Web");

    vi.unstubAllEnvs();
  });
});
