import appleSyncDefaults from "./apple-sync.defaults.json";
import appleSynced from "./apple-synced.json";
import { episodeColorForSlug } from "./episode-colors";
import { getCharactersForStory } from "./characters";
import { getEpisodeFaq, type EpisodeFaq } from "./episode-faqs";
import { getFamilyActivity, type FamilyActivity } from "./family-activities";
import type { ParentGuide } from "@/lib/geo/geo-content-contract";
import { getParentGuide } from "./parent-guides";
import { getReflectionPrompt } from "./reflection-prompts";
import { getStoryZoneId } from "./story-zones";
import { manualStories, type ManualStory } from "./stories";
import { filterReleased } from "@/lib/official-release";
import { canonicalStorySlug } from "@/lib/story/story-slug-aliases";
import { storyCoverPath } from "@/lib/story/story-utils";
import { isVisualFixtureBuild, pickVisualFixture, VISUAL_FIXTURE_STORY_SLUGS } from "@/lib/visual-fixture";
import type { ZoneId } from "./universe-zones";

const DEFAULT_STORY_AGE_RANGE = "約 3–7 歲";

type StoryBase = {
  slug: string;
  title: string;
  /** 可見主標覆寫；解析邏輯見 lib/story/story-title.ts。 */
  displayTitle?: string;
  date: string;
  tags?: string[];
  ageRange?: string;
  emoji?: string;
  color?: string;
};

export type Story = StoryBase & {
  kind: "story";
  emoji: string;
  color: string;
  ep: number;
  vehicle: string;
  audio: string;
  pageCount: number;
  duration?: string;
  summary?: string;
  captions?: string[];
  captionTimes?: number[];
  characterIds?: string[];
  /** 播放結束互動反思（sidecar，見 data/reflection-prompts.ts；不進 FAQ／RSS，契約見 docs/GEO-CONTENT-CONTRACT.md） */
  reflectionPrompt?: {
    child: string;
    parentFollowUp: string;
  };
  /** 聽完聊一聊：親子延伸活動（sidecar，見 data/family-activities.ts；通路契約見 docs/GEO-CONTENT-CONTRACT.md） */
  familyActivity?: FamilyActivity;
  /** 家長共讀指引（sidecar，見 data/parent-guides.ts；呈現於各集故事頁 #co-listen） */
  parentGuide?: ParentGuide;
  /** 本集專屬 FAQ（sidecar，見 data/episode-faqs.ts；供 llms-full 使用） */
  episodeFaq?: EpisodeFaq;
  /** 故事發生的樂園地圖 zone（sidecar，見 data/story-zones.ts） */
  zoneId?: ZoneId;
};

type RawStory = ManualStory;

type ManualStoryOverride = Partial<
  Pick<
    ManualStory,
    | "pageCount"
    | "captionTimes"
    | "captions"
    | "vehicle"
    | "emoji"
    | "tags"
    | "displayTitle"
    | "summary"
    | "duration"
  >
>;

/** illustrate --approve 寫入 overrides；執行時與 stories.ts／apple-synced 合併（與 sync 腳本邏輯對齊）。 */
function applyStoryOverrides(raw: RawStory): RawStory {
  const overrides = appleSyncDefaults.overrides as
    | Record<string, ManualStoryOverride>
    | undefined;
  const override = overrides?.[raw.slug];
  if (!override) return raw;
  return {
    ...raw,
    ...(override.vehicle !== undefined ? { vehicle: override.vehicle } : {}),
    ...(override.displayTitle !== undefined
      ? { displayTitle: override.displayTitle }
      : {}),
    ...(override.emoji !== undefined ? { emoji: override.emoji } : {}),
    ...(override.tags !== undefined ? { tags: override.tags } : {}),
    ...(override.summary !== undefined ? { summary: override.summary } : {}),
    ...(override.captions !== undefined ? { captions: override.captions } : {}),
    ...(override.captionTimes !== undefined
      ? { captionTimes: override.captionTimes }
      : {}),
    ...(override.duration !== undefined ? { duration: override.duration } : {}),
    ...(override.pageCount !== undefined ? { pageCount: override.pageCount } : {}),
  };
}

function enrichStory(raw: RawStory): Story {
  const merged = applyStoryOverrides(raw);
  const characters = getCharactersForStory(merged.slug);
  const reflectionPrompt =
    merged.reflectionPrompt ?? getReflectionPrompt(merged.slug);
  const familyActivity = getFamilyActivity(merged.slug);
  const parentGuide = getParentGuide(merged.slug);
  const episodeFaq = getEpisodeFaq(merged.slug);
  const zoneId = getStoryZoneId(merged.slug);
  return {
    ...merged,
    kind: "story",
    color: episodeColorForSlug(merged.slug),
    ageRange: merged.ageRange ?? DEFAULT_STORY_AGE_RANGE,
    characterIds: characters.map((c) => c.id),
    reflectionPrompt,
    ...(familyActivity ? { familyActivity } : {}),
    ...(parentGuide ? { parentGuide } : {}),
    ...(episodeFaq ? { episodeFaq } : {}),
    ...(zoneId ? { zoneId } : {}),
  };
}

function sortByEp(list: Story[]): Story[] {
  return [...list].sort((a, b) => b.ep - a.ep);
}

const allStories: Story[] = sortByEp([
  ...manualStories.map(enrichStory),
  ...(appleSynced as RawStory[]).map(enrichStory),
]);

/** 所有查詢都從這裡出發；視覺回歸的 fixture build 只看得到固定幾集（見 lib/visual-fixture.ts）。 */
const storyList: Story[] = isVisualFixtureBuild()
  ? pickVisualFixture(allStories, VISUAL_FIXTURE_STORY_SLUGS, (story) => story.slug)
  : allStories;

/** 未套官網發行清單的目錄。發行腳本用來確認 slug 真的存在。 */
export function getCatalogStories(): Story[] {
  return storyList;
}

/** 官網只留下發行清單裡的集數。current 與 lab 維持全集。 */
function publishedStories(): readonly Story[] {
  return filterReleased(storyList, "stories");
}

export function getStories(): Story[] {
  return [...publishedStories()];
}

export function getStory(slug: string): Story | undefined {
  const canonical = canonicalStorySlug(slug);
  return publishedStories().find((story) => story.slug === canonical);
}

export function getNextStory(slug: string): Story | undefined {
  const canonical = canonicalStorySlug(slug);
  const sorted = storiesByNewest();
  const idx = sorted.findIndex((s) => s.slug === canonical);
  if (idx < 0 || idx >= sorted.length - 1) return undefined;
  return sorted[idx + 1];
}

export function getStoriesByVehicle(vehicle: string): Story[] {
  return storiesByNewest().filter((s) => s.vehicle === vehicle);
}

export function storiesByNewest(): Story[] {
  return [...publishedStories()].sort((a, b) => b.ep - a.ep);
}

export function allVehicles(): string[] {
  return Array.from(new Set(publishedStories().map((s) => s.vehicle)));
}

export function getVehicleCoverPath(vehicle: string): string | null {
  const slug = publishedStories().find((s) => s.vehicle === vehicle)?.slug;
  return slug ? storyCoverPath(slug) : null;
}

export function allTags(): string[] {
  return Array.from(new Set(publishedStories().flatMap((s) => s.tags ?? []))).sort((a, b) =>
    a.localeCompare(b, "zh-Hant"),
  );
}

/** 不再單獨開主題頁的標籤。故事卡仍可顯示，只是沒有 /topic 頁。 */
const RETIRED_TOPIC_TAGS = new Set(["睡前"]);

export function isRetiredTopicTag(tag: string): boolean {
  return RETIRED_TOPIC_TAGS.has(tag);
}

export function publicTopicTags(): string[] {
  return allTags().filter((tag) => !isRetiredTopicTag(tag));
}

export function getStoriesByTag(tag: string): Story[] {
  return storiesByNewest().filter((s) => (s.tags ?? []).includes(tag));
}

export function getRelated(
  slug: string,
  limit = 3,
  /** 頁面上已經另外顯示的集數（例如「接著聽」那一集），不要再列一次。 */
  excludeSlugs: readonly string[] = [],
): Story[] {
  const current = getStory(slug);
  if (!current) return [];

  const canonical = canonicalStorySlug(slug);
  const currentTags = new Set(current.tags ?? []);
  const excluded = new Set([canonical, ...excludeSlugs.map(canonicalStorySlug)]);

  return publishedStories()
    .filter((s) => !excluded.has(s.slug))
    .map((s) => {
      const sharedTags = (s.tags ?? []).filter((t) => currentTags.has(t)).length;
      const sameVehicle = s.vehicle === current.vehicle ? 1 : 0;
      return { story: s, score: sharedTags + sameVehicle };
    })
    .sort((a, b) => b.score - a.score || b.story.ep - a.story.ep)
    .slice(0, limit)
    .map((x) => x.story);
}
