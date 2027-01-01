import { readFileSync } from "node:fs";
import { ImageResponse } from "next/og";
import type { Story } from "@/data/content";
import { HOST_CHARACTER_IDS, getCharactersForStory } from "@/data/characters";
import {
  loadOgFont,
  OG_FONT_FAMILY,
  ogFontOptions,
} from "@/lib/og-font";

export const storyOgImageSize = { width: 1200, height: 630 };
export const storyOgContentType = "image/png";

const INK = "#34302b";
const INK_SOFT = "#7a7268";
const BG = "#fffdf8";

/** 只收 ep-數字，路徑裡不會混進其他字元。 */
const STORY_SLUG_RE = /^ep-\d+$/;

/**
 * 每集分享圖封面＝第 1 張插圖。檔案由 next.config.ts 的
 * outputFileTracingIncludes（每集的 `public/stories/<集>/01.jpg`）放進 function。
 *
 * 路徑寫成相對專案根目錄的字串，不要接 `process.cwd()`／`join(…, "public", …)`：
 * output file tracing 看到那種寫法會把整個 public/（音檔、遊戲素材）打進
 * Vercel Function（見 0c8f013e、verify:no-public-fs、verify:function-size）。
 * 以前用手寫的每集字面路徑表，只寫到 ep-18，之後的集分享圖都只剩佔位框。
 */
export function storyOgCoverFile(slug: string): string | null {
  return STORY_SLUG_RE.test(slug) ? `public/stories/${slug}/01.jpg` : null;
}

/** 用到哪集才讀哪集；讀不到就回 null，分享圖改用佔位框。 */
export function storyOgCoverSrc(story: Story): string | null {
  if (story.pageCount <= 0) return null;
  const file = storyOgCoverFile(story.slug);
  if (!file) return null;
  try {
    return `data:image/jpeg;base64,${readFileSync(file).toString("base64")}`;
  } catch (error) {
    console.warn(`story og: 讀不到 ${story.slug} 的封面，改用佔位框`, error);
    return null;
  }
}

export { storyOgImagePath } from "@/lib/story/story-og-path";

/** 分享圖角色名單：最多 3 位；主持人幾乎集集都在，只有整集只有主持人時才列。 */
export function storyOgCastLine(slug: string): string {
  const cast = getCharactersForStory(slug);
  const leads = cast.filter((c) => !HOST_CHARACTER_IDS.includes(c.id));
  return (leads.length > 0 ? leads : cast)
    .slice(0, 3)
    .map((c) => c.name)
    .join(" · ");
}

type StoryOgOptions = {
  story: Story;
  coverSrc: string | null;
  fontFamily: string;
};

function buildStoryOgMarkup({
  story,
  coverSrc,
  fontFamily,
}: StoryOgOptions) {
  const characters = storyOgCastLine(story.slug);
  const accent = story.color;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        fontFamily,
        // 漸層帶透明度，底下要墊實色，不然深色模式的聊天軟體會透出深底。
        backgroundColor: BG,
        backgroundImage: `linear-gradient(145deg, ${BG} 0%, ${accent}22 55%, ${accent}11 100%)`,
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "28px 48px 0",
          fontSize: 24,
          fontWeight: 700,
          color: INK_SOFT,
        }}
      >
        <span>車車遊樂園</span>
        <span>看圖聽故事</span>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          gap: 40,
          padding: "24px 48px 36px",
        }}
      >
        <div
          style={{
            width: 500,
            height: 500,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 32,
            border: `12px solid ${accent}`,
            background: "#ffffff",
            boxShadow: `0 14px 0 ${accent}88, 0 24px 48px ${accent}33`,
            overflow: "hidden",
          }}
        >
          {coverSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverSrc}
              alt=""
              width={476}
              height={476}
              style={{ objectFit: "contain" }}
            />
          ) : (
            <div
              style={{
                width: 220,
                height: 120,
                borderRadius: 32,
                background: accent,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: INK,
                fontSize: 42,
                fontWeight: 800,
                letterSpacing: 2,
              }}
            >
              CAR
            </div>
          )}
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 16,
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "10px 28px",
              borderRadius: 999,
              background: accent,
              color: INK,
              fontSize: 72,
              fontWeight: 800,
              lineHeight: 1,
              boxShadow: "0 4px 0 #3a2410",
            }}
          >
            EP {story.ep}
          </div>
          <div
            style={{
              fontSize: 46,
              fontWeight: 800,
              color: INK,
              lineHeight: 1.2,
              maxWidth: 560,
            }}
          >
            {story.title}
          </div>
          {characters ? (
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: INK_SOFT,
                lineHeight: 1.35,
              }}
            >
              {characters}
            </div>
          ) : null}
          <div
            style={{
              fontSize: 24,
              fontWeight: 600,
              color: INK_SOFT,
              marginTop: 8,
            }}
          >
            {story.vehicle}
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 16,
          background: accent,
        }}
      />
    </div>
  );
}

/** 故事分享卡：黏土相框 + EP 大字 + 角色列 + 品牌條。 */
export async function createStoryOgImage(story: Story) {
  const [fontData, coverSrc] = await Promise.all([
    loadOgFont(),
    storyOgCoverSrc(story),
  ]);

  return new ImageResponse(
    buildStoryOgMarkup({ story, coverSrc, fontFamily: OG_FONT_FAMILY }),
    {
      ...storyOgImageSize,
      fonts: ogFontOptions(fontData),
    },
  );
}
