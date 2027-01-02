import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { storiesByNewest } from "@/data/content";
import { createGameOgImage } from "./games/og";
import { createStoryOgImage } from "./story/story-og";

/** 聊天軟體的深色模式會把透明處透出深底，深墨字就看不清楚。 */
async function minAlpha(res: Response): Promise<number> {
  const png = Buffer.from(await res.arrayBuffer());
  const { channels } = await sharp(png).ensureAlpha().stats();
  return channels[3].min;
}

describe("分享圖底色不透明", () => {
  it("單集", async () => {
    expect(await minAlpha(await createStoryOgImage(storiesByNewest()[0]))).toBe(255);
  });

  it("遊戲", async () => {
    expect(await minAlpha(await createGameOgImage({ title: "車車遊樂園", icon: "play" }))).toBe(255);
  });
});
