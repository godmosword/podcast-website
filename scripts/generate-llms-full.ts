import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import rawCharacters from "../data/characters.json";
import { getStories } from "../data/content";
import { universe } from "../data/universe";
import { getSiteUrl } from "../lib/site-url";
import {
  storyDefinitionSummary,
  storyOutlinePreviewItems,
} from "../lib/geo/story-geo";
import { buildZoneStoryPreviewsMap } from "../lib/story/story-zone-query";
import { llmsTranscriptBullet } from "../lib/story/transcript";

type RawCharacter = {
  name: string;
  firstSeen?: string;
  alsoIn?: string[];
};

type BuildOptions = {
  siteUrl?: string;
  generatedAt?: string;
};

const LLMS_PATH = resolve(process.cwd(), "public/llms.txt");
const LLMS_FULL_PATH = resolve(process.cwd(), "public/llms-full.txt");

function normalizeSiteUrl(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

function readLlmsIntro(): string {
  const text = readFileSync(LLMS_PATH, "utf8");
  const marker = "\n## 主要路由地圖";
  const markerIndex = text.indexOf(marker);
  if (markerIndex < 0) {
    throw new Error("public/llms.txt missing ## 主要路由地圖 marker");
  }
  return text.slice(0, markerIndex).trim();
}

function characterLine(character: RawCharacter, siteUrl: string): string {
  const appearances = [
    ...(character.firstSeen ? [character.firstSeen] : []),
    ...(character.alsoIn ?? []),
  ];
  const appearanceText =
    appearances.length > 0
      ? `首次或登場故事：${Array.from(new Set(appearances)).join("、")}`
      : "登場故事請見角色頁";
  return `- ${character.name}：原創 Q 版黏土車車角色，${appearanceText}。角色頁：${siteUrl}/characters`;
}

/**
 * 於 CI／Vercel 建置時，禁止把 localhost 網址寫進要上線的產物。
 * 本機開發建置（無 CI/VERCEL）僅警告，不阻斷。
 */
function assertProductionSiteUrl(siteUrl: string): void {
  if (!/^https?:\/\/localhost/.test(siteUrl)) return;

  const message = `generate-llms-full: siteUrl 解析為 ${siteUrl}，llms-full.txt 會含 localhost 連結。請設定 NEXT_PUBLIC_SITE_URL。`;
  if (process.env.CI || process.env.VERCEL) {
    throw new Error(message);
  }
  console.warn(`[warn] ${message}`);
}

export function buildLlmsFullText(options: BuildOptions = {}): string {
  const siteUrl = normalizeSiteUrl(options.siteUrl ?? getSiteUrl());
  assertProductionSiteUrl(siteUrl);
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  const stories = getStories();
  const characters = rawCharacters as RawCharacter[];

  const storySections = stories
    .map((story) => {
      const outlineBullets = storyOutlinePreviewItems(story).map(
        (line) => `- ${line}`,
      );
      const transcriptLine = llmsTranscriptBullet(story, siteUrl);
      const lines = [
        `### 第 ${story.ep} 集：${story.title}`,
        "",
        storyDefinitionSummary(story),
        "",
        "大綱要點：",
        ...outlineBullets,
        ...(story.familyActivity
          ? ["", `🏡 聽完聊一聊：${story.familyActivity.question}`]
          : []),
        ...(story.episodeFaq
          ? ["", `❓ ${story.episodeFaq.question}：${story.episodeFaq.answer}`]
          : []),
        "",
        `- 頁面 URL：${siteUrl}/story/${story.slug}`,
        ...(transcriptLine ? [transcriptLine] : []),
        ...(story.tags?.length ? [`- 主題標籤：${story.tags.join("、")}`] : []),
        ...(story.vehicle ? [`- 車種：${story.vehicle}`] : []),
        `- 發布日期：${story.date}`,
      ];
      return lines.join("\n");
    })
    .join("\n\n");

  const characterLines = characters
    .map((character) => characterLine(character, siteUrl))
    .join("\n");

  const storiesBySlug = new Map(stories.map((story) => [story.slug, story]));
  const zoneStoryMap = buildZoneStoryPreviewsMap();
  const openZones = universe.zones.filter((zone) => zone.status === "open");
  const zoneSections = openZones
    .map((zone) => {
      const bundle = zoneStoryMap[zone.id];
      const storyBullets = (bundle?.slugs ?? [])
        .map((slug) => storiesBySlug.get(slug))
        .filter((story): story is NonNullable<typeof story> => Boolean(story))
        .map((story) => `- 第 ${story.ep} 集：${story.title}`);
      const lines = [
        `### ${zone.name}`,
        "",
        zone.tagline,
        ...(zone.childHint ? ["", zone.childHint] : []),
        ...(zone.exploreNote ? ["", zone.exploreNote] : []),
        "",
        "相關故事：",
        ...(storyBullets.length > 0 ? storyBullets : ["- （此島尚無對應故事）"]),
        "",
        `- 頁面 URL：${siteUrl}/adventures/${zone.id}`,
      ];
      return lines.join("\n");
    })
    .join("\n\n");

  return [
    readLlmsIntro(),
    "",
    "## 全部故事索引",
    "",
    storySections,
    "",
    "## 車車宇宙島嶼",
    "",
    zoneSections || "（目前無開放島嶼）",
    "",
    "## 角色索引",
    "",
    characterLines,
    "",
    "---",
    "",
    `產生時間戳：${generatedAt}`,
    "本檔由 build script 自動產生，請勿手動編輯。",
    "",
  ].join("\n");
}

export function writeLlmsFullFile(outputPath = LLMS_FULL_PATH): void {
  const text = buildLlmsFullText();
  const dir = dirname(outputPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(outputPath, text, "utf8");
}

const currentFile = fileURLToPath(import.meta.url);
const invokedFile = process.argv[1] ? resolve(process.argv[1]) : "";

if (currentFile === invokedFile) {
  writeLlmsFullFile();
  console.log(`generated ${LLMS_FULL_PATH}`);
}
