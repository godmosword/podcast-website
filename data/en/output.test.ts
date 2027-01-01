import { afterEach, describe, expect, it, vi } from "vitest";
import { getCharacters } from "@/data/characters";
import { getStory } from "@/data/content";
import sitemap from "@/app/sitemap";
import { englishStoryEntry } from "./catalog";
import { englishCharacters } from "./characters";
import {
  englishCharactersJsonLd,
  englishEpisodePageJsonLd,
  englishSeriesJsonLd,
} from "./json-ld";
import { pairedAlternates, visibleEnglishSlugs } from "./output";
import { ENGLISH_STORIES } from "./stories";

const release = vi.hoisted(() => ({ visible: true }));
vi.mock("./release", () => ({ isEnglishSiteVisible: () => release.visible }));

afterEach(() => {
  release.visible = true;
});

const englishUrls = () =>
  sitemap().filter(({ url }) => /^\/en(?:\/|$)/.test(new URL(url).pathname));

describe("英文版的對外輸出", () => {
  it("有輸出時：中英兩頁給同一組 hreflang，sitemap 有固定頁與每一集，都有更新日", () => {
    const zh = pairedAlternates("/story/ep-4", "/story/ep-4");
    const en = pairedAlternates("/en/story/ep-4", "/story/ep-4");
    expect(zh.canonical).toBe("/story/ep-4");
    expect(en.canonical).toBe("/en/story/ep-4");
    expect(en.languages).toEqual(zh.languages);
    expect(en.languages).toMatchObject({ en: "/en/story/ep-4", "zh-Hant": "/story/ep-4" });
    expect(pairedAlternates("/story/ep-999", "/story/ep-999")).toEqual({ canonical: "/story/ep-999" });

    const entries = englishUrls();
    expect(entries).toHaveLength(4 + ENGLISH_STORIES.length);
    expect(entries.filter(({ lastModified }) => !lastModified)).toEqual([]);
  });

  it("沒有輸出時：沒有語言入口的集數、沒有 hreflang、sitemap 沒有 /en", () => {
    release.visible = false;
    expect(visibleEnglishSlugs()).toBeUndefined();
    expect(pairedAlternates("/stories", "/stories")).toEqual({ canonical: "/stories" });
    expect(englishUrls()).toEqual([]);
  });
});

describe("英文結構化資料", () => {
  it("網頁是英文，節目與單集仍是中文，而且沿用中文版的 @id", () => {
    const page = englishEpisodePageJsonLd(getStory("ep-4")!, englishStoryEntry("ep-4")!, "Description");
    expect(page).toMatchObject({ "@type": "WebPage", inLanguage: "en" });
    expect(page.mainEntity).toMatchObject({ "@type": "PodcastEpisode", inLanguage: "zh-Hant" });
    expect((page.mainEntity as { "@id": string })["@id"]).toMatch(/\/story\/ep-4#episode$/);
    expect(englishSeriesJsonLd()).toMatchObject({ inLanguage: "zh-Hant", genre: "Kids" });
  });

  it("角色名冊用英文介紹，順序和 id 對得上", () => {
    const characters = englishCharacters();
    expect(characters.length).toBeLessThanOrEqual(getCharacters().length);
    const nodes = englishCharactersJsonLd(characters).character as { "@id": string; name: string }[];
    expect(nodes.map((node) => node["@id"].split("#")[1])).toEqual(characters.map(({ id }) => id));
    expect(nodes.map((node) => node.name)).toEqual(characters.map(({ name }) => name));
  });
});
