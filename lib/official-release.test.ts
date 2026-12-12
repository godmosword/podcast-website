import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCatalogStories, getStories } from "@/data/content";
import { CHANNEL_PODCAST_GUID } from "@/lib/feed-constants";
import { isVisualFixtureBuild } from "@/lib/visual-fixture";
import {
  checkReleaseQuality,
  formatGuardFailure,
  releaseBlockerCount,
} from "@/scripts/lib/release-quality";
import {
  filterReleased,
  frozenEpisodeGuid,
  officialReleaseManifest,
} from "./official-release";

describe("official release manifest", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("清單是已核准的子集，同步進來的新集要另外核准才上官網", () => {
    const manifest = officialReleaseManifest();
    const catalog = getCatalogStories().map((story) => story.slug);
    expect(manifest.humanApproved).toBe(true);
    expect(["not-run", "passed", "failed"]).toContain(manifest.qualityCheck.status);
    expect(manifest.stories.every((slug) => catalog.includes(slug))).toBe(true);
    expect(getStories().map((story) => story.slug).sort()).toEqual([...catalog].sort());

    vi.stubEnv("NEXT_PUBLIC_SITE_EDITION", "official");
    expect(getStories().map((story) => story.slug).sort()).toEqual(
      [...manifest.stories].sort(),
    );
  });

  it("官網濾掉清單外的 slug，current 不過濾", () => {
    const items = [{ slug: "ep-1" }, { slug: "ep-does-not-exist" }];
    expect(filterReleased(items, "stories")).toHaveLength(2);
    vi.stubEnv("NEXT_PUBLIC_SITE_EDITION", "official");
    expect(filterReleased(items, "stories").map((item) => item.slug)).toEqual(["ep-1"]);
  });

  it("單集 GUID 凍結在官網網址，不跟執行網址走", () => {
    expect(frozenEpisodeGuid("ep-4")).toBe("https://carcarplayground.com/story/ep-4");
    expect(frozenEpisodeGuid("racecar")).toBe("https://carcarplayground.com/story/ep-3");
  });

  // 守門：不看 qualityCheck.status，每次都重跑。改清單欄位繞不過，改壞已上官網的集就會紅。
  it("官網清單裡的集沒有發行 blocker", () => {
    expect(
      isVisualFixtureBuild(),
      "這個測試要完整故事目錄：拿掉 VISUAL_FIXTURE=1（或 VISUAL_FIXTURE_BUILD）再跑 npm test",
    ).toBe(false);
    const manifest = officialReleaseManifest();
    const result = checkReleaseQuality({
      catalog: getCatalogStories(),
      slugs: manifest.stories,
      targetSlug: null,
    });
    expect(releaseBlockerCount(result), formatGuardFailure(result)).toBe(0);
  });

  it("有檢查紀錄時，集數和清單對得上（手改 stories 沒走 approve 會不一樣）", () => {
    const { qualityCheck, stories } = officialReleaseManifest();
    if (qualityCheck.status === "not-run") return;
    expect(
      qualityCheck.storyCount,
      `清單 stories 有 ${stories.length} 集，qualityCheck 記的是 ${qualityCheck.storyCount} 集：` +
        "有人沒走 release:approve／release:revoke 就改了 stories。把手改的 stories 還原，再用這兩個命令做；" +
        "不要手改 qualityCheck 的數字讓它對上。",
    ).toBe(stories.length);
    expect(qualityCheck.command).toBe("SITE_EDITION=official npm run verify:release-content");
  });

  // 不管 qualityCheck 記什麼：手改 stories 拿掉一集（沒走 revoke）時，素材表還留著那集，這裡就對不上。
  it("素材表的集數和清單一致，下架名單裡的集不在清單上", () => {
    const { stories, revokedStorySlugs } = officialReleaseManifest();
    const assets = JSON.parse(
      readFileSync(join(process.cwd(), "data/official-release-assets.json"), "utf8"),
    ) as { files: { path: string }[] };
    const assetSlugs = new Set(
      assets.files
        .map((file) => /^public\/stories\/([^/]+)\//.exec(file.path)?.[1])
        .filter((slug): slug is string => slug !== undefined),
    );
    const hint =
      "清單和素材表對不上：有人沒走 release:approve／release:revoke 就改了 data/official-release.json 或素材表。" +
      "還原手改的部分，再用這兩個命令做（下架要先問負責人）。";
    expect([...assetSlugs].sort(), hint).toEqual([...stories].sort());
    expect(stories.filter((slug) => revokedStorySlugs.includes(slug)), hint).toEqual([]);
  });

  it("頻道 GUID 維持既有 UUID", () => {
    expect(CHANNEL_PODCAST_GUID).toBe("2ee84390-ddf1-5c7a-9009-6e959b528a81");
  });
});
