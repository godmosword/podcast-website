import manifestJson from "../data/official-release.json";
import { canonicalStorySlug } from "./story/story-slug-aliases";
import { OFFICIAL_SITE_ORIGIN, getSiteEdition } from "./site-edition";

/**
 * 官網發行清單。release:approve／release:revoke 會把內容檢查（verify:release-content）的結果寫進
 * qualityCheck；那是檢查紀錄，不是人工核准。
 * 素材雜湊在 data/official-release-assets.json，只給發行腳本讀，不進客戶端 bundle。
 */

export type ReleaseBucket = "stories" | "parentArticles" | "newsletters" | "travelAbroad";

/**
 * 發行清單裡的內容檢查紀錄（scripts/lib/release-quality.ts 產生）。
 * 檢查的是「清單裡的官網集數」，failed 指剩下的集有 blocker，不是動作失敗。
 */
export type QualityCheck =
  | { status: "not-run"; command: string; note: string }
  | {
      status: "passed" | "failed";
      command: string;
      storyCount: number;
      blockerCount: number;
      acceptedWarningCount: number;
      blockerSlugs: string[];
      note: string;
    };

export type OfficialReleaseManifest = {
  version: 1;
  id: string;
  sourceCommit: string;
  humanApproved: boolean;
  approvedAt: string;
  qualityCheck: QualityCheck;
  previousId: string | null;
  stories: string[];
  parentArticles: string[];
  newsletters: string[];
  travelAbroad: string[];
  revokedStorySlugs: string[];
};

const manifest = manifestJson as OfficialReleaseManifest;

export function officialReleaseManifest(): OfficialReleaseManifest {
  return manifest;
}

export function frozenEpisodeGuid(slug: string): string {
  return `${OFFICIAL_SITE_ORIGIN}/story/${canonicalStorySlug(slug)}`;
}

export function filterReleased<T extends { slug: string }>(
  items: readonly T[],
  bucket: ReleaseBucket,
): readonly T[] {
  if (getSiteEdition() !== "official") return items;
  const allowed = new Set(manifest[bucket]);
  return items.filter((item) => allowed.has(item.slug));
}

/** 官網建置在清單未核准時失敗。current／lab 不讀這道閘。 */
export function assertOfficialReleaseReady(): void {
  if (getSiteEdition() !== "official" && process.env.SITE_EDITION?.trim() !== "official") {
    return;
  }
  if (!manifest.humanApproved || manifest.id === "uninitialized") {
    throw new Error("官網建置需要已人工核准的 data/official-release.json。");
  }
}
