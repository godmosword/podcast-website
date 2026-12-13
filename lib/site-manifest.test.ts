import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LIGHT_THEME_COLOR } from "@/lib/theme";

type ManifestIcon = { src: string; purpose: string; sizes: string };
type ManifestScreenshot = { src: string; sizes: string; form_factor: string; label: string };

describe("web manifest", () => {
  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), "public/manifest.json"), "utf8"),
  ) as {
    id: string;
    theme_color: string;
    icons: ManifestIcon[];
    screenshots: ManifestScreenshot[];
  };

  it("補上 id、主題色與首頁截圖，並把 any 與 maskable 拆開", () => {
    expect(manifest.id).toBe("/");
    expect(manifest.theme_color).toBe(LIGHT_THEME_COLOR);
    expect(manifest.screenshots.map((shot) => shot.form_factor).sort()).toEqual([
      "narrow",
      "wide",
    ]);
    expect(manifest.screenshots.every((shot) => shot.label.length > 0)).toBe(true);
    expect(manifest.screenshots.every((shot) => /^\d+x\d+$/.test(shot.sizes))).toBe(true);
    const purposes = manifest.icons.map((icon) => icon.purpose);
    expect(purposes).not.toContain("any maskable");
    expect(purposes.filter((purpose) => purpose === "any").length).toBeGreaterThan(0);
    expect(purposes.filter((purpose) => purpose === "maskable").length).toBeGreaterThan(0);
    const anySrc = new Set(
      manifest.icons.filter((icon) => icon.purpose === "any").map((icon) => icon.src),
    );
    const maskableSrc = manifest.icons
      .filter((icon) => icon.purpose === "maskable")
      .map((icon) => icon.src);
    expect(maskableSrc.every((src) => !anySrc.has(src))).toBe(true);
  });
});
