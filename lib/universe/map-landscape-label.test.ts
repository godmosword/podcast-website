/**
 * 橫式窄視窗木牌契約：縮放低於 0.5 時木牌上移到島前緣，
 * 不得蓋住自己的島心，也不得進到別的島。
 */
import { describe, expect, it } from "vitest";
import { resolveUniverseMap } from "@/lib/universe/universe-map";
import { fitScaleFor } from "@/lib/universe/map-camera-utils";
import {
  LABEL_FLIP_NUDGE_X,
  LABEL_FLIP_SCALE,
  LABEL_OFFSET_FLIPPED_PX,
} from "@/lib/universe/map-camera-visual";

type Box = { left: number; top: number; right: number; bottom: number };

function footprint(tile: { left: number; top: number; w: number; h: number }): Box {
  return {
    left: tile.left + tile.w * 0.08,
    right: tile.left + tile.w * 0.92,
    top: tile.top + tile.h * 0.22,
    bottom: tile.top + tile.h * 0.94,
  };
}

function intersects(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function containsPoint(box: Box, point: { x: number; y: number }): boolean {
  return point.x > box.left && point.x < box.right && point.y > box.top && point.y < box.bottom;
}

/** 精簡木牌：約 112×32 螢幕 px，反縮放後的舞台盒。上移量是 stage px。 */
function flippedLabelBox(
  id: string,
  anchor: { x: number; y: number },
  scale: number,
): Box {
  const w = 112 / scale;
  const h = 32 / scale;
  const nudge = LABEL_FLIP_NUDGE_X[id] ?? 0;
  const top = anchor.y + LABEL_OFFSET_FLIPPED_PX;
  return {
    left: anchor.x + nudge - w / 2,
    right: anchor.x + nudge + w / 2,
    top,
    bottom: top + h,
  };
}

const NARROW_VIEWPORTS: ReadonlyArray<readonly [number, number]> = [
  [720, 540],
  [768, 1024],
  [667, 375],
  [844, 390],
  [500, 800],
];

describe("橫式窄視窗木牌", () => {
  const map = resolveUniverseMap("landscape");
  const zones = map.zones;
  const foot = new Map(zones.map((zone) => [zone.id, footprint(zone.tileBox)] as const));

  it("手機橫拿會低於翻牌門檻，平板直拿的高視窗則維持下掛", () => {
    expect(fitScaleFor(667, 375, "landscape")).toBeLessThan(LABEL_FLIP_SCALE);
    expect(fitScaleFor(844, 390, "landscape")).toBeLessThan(LABEL_FLIP_SCALE);
    expect(fitScaleFor(768, 1024, "landscape")).toBeGreaterThanOrEqual(LABEL_FLIP_SCALE);
  });

  it("翻上去的木牌不蓋島心、不進別的島", () => {
    for (const [w, h] of NARROW_VIEWPORTS) {
      const scale = fitScaleFor(w, h, "landscape");
      if (scale >= LABEL_FLIP_SCALE) continue;
      for (const zone of zones) {
        const label = flippedLabelBox(zone.id, zone.px, scale);
        const heart = { x: zone.px.x, y: zone.px.y - 120 };
        expect(containsPoint(label, heart), `${zone.id} 蓋住島心 @${w}×${h}`).toBe(false);
        for (const [other, box] of foot) {
          if (other === zone.id) continue;
          expect(intersects(label, box), `${zone.id} 木牌進了 ${other} @${w}×${h}`).toBe(
            false,
          );
        }
      }
    }
  });
});
