// @vitest-environment jsdom
import React, { type ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AboutParentFaq from "@/components/about/AboutParentFaq";
import CharacterCastBar from "@/components/characters/CharacterCastBar";
import CharacterCatalogGrid from "@/components/characters/CharacterCatalogGrid";
import CharacterCatalogMeta from "@/components/characters/CharacterCatalogMeta";
import type { CatalogCharacter } from "@/components/characters/CharacterCard";
import DuduSprite from "@/components/dudu/DuduSprite";
import FavoriteButton from "@/components/story/FavoriteButton";
import { HomeSectionList } from "@/components/home/HomeSectionRenderer";
import LandingHub from "@/components/landing/LandingHub";
import SiteNavBar from "@/components/landing/SiteNavBar";
import LatestHero from "@/components/home/LatestHero";
import NotFoundHero from "@/components/not-found/NotFoundHero";
import PlayButton from "@/components/story/PlayButton";
import RelatedStories from "@/components/story/RelatedStories";
import ShareButton from "@/components/story/ShareButton";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import SkipLink from "@/components/site/SkipLink";
import CoverOnlyTag from "@/components/story/CoverOnlyTag";
import StoryCoListen from "@/components/story/StoryCoListen";
import { StoryTitleText } from "@/components/story/StoryTitleText";
import StoryBedtimeScreen from "@/components/player/StoryBedtimeScreen";
import StoryEndScreen from "@/components/player/StoryEndScreen";
import StoryMeta from "@/components/story/StoryMeta";
import StoryPlayer from "@/components/player/StoryPlayer";
import StoryPlayerSkeleton from "@/components/player/StoryPlayerSkeleton";
import ReflectionPrompt from "@/components/story/ReflectionPrompt";
import { ThemeProvider } from "@/components/site/ThemeProvider";
import { getStories } from "@/data/content";
import type { EnglishStoryEntry } from "@/data/en/types";
import { lineShareUrl, storyLineShareText, storyShareUrl } from "@/lib/story/share-story";
import { recordStoryCompletion } from "@/lib/activity-log";
import { toggleFavorite } from "@/lib/favorites";
import {
  buildEnglishStories,
  englishEpisodesFor,
  englishThemes,
  englishVehicles,
} from "./en-stories";
import { enI18n } from "./en-i18n";
import { LocaleProvider } from "./LocaleProvider";

/**
 * 共用元件切到英文時的守門：畫面與屬性不能混進中文，站內連結都要留在 `/en`。
 * 還沒有英文頁，所以這裡直接用測試文案把元件逐一渲染出來。
 */
vi.stubGlobal("React", React);

const nav = vi.hoisted(() => ({ pathname: "/en", query: "" }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- 測試 mock
    <img alt={alt} />
  ),
}));

const CHINESE = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
const TEXT_ATTRIBUTES = ["aria-label", "aria-description", "alt", "title", "placeholder"];
/** 刻意連到中文頁：隱私與條款只有中文，連結文字已寫明 (in Chinese)。 */
const CHINESE_ONLY_PATHS = new Set(["/privacy"]);

function languageOf(element: Element | null): string {
  return element?.closest("[lang]")?.getAttribute("lang") ?? "en";
}

/** 沒標 `lang="zh-Hant"` 的中文字，以及屬性裡的任何中文。 */
function unexpectedChinese(root: ParentNode): string[] {
  const found: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (!parent || ["SCRIPT", "STYLE"].includes(parent.tagName)) continue;
    if (CHINESE.test(node.nodeValue ?? "") && languageOf(parent) === "en") {
      found.push(`文字：${node.nodeValue}`);
    }
  }
  for (const element of root.querySelectorAll("*")) {
    for (const name of TEXT_ATTRIBUTES) {
      const value = element.getAttribute(name);
      if (value && CHINESE.test(value)) found.push(`${name}：${value}`);
    }
  }
  return found;
}

function linksLeavingEnglish(root: ParentNode): string[] {
  return [...root.querySelectorAll("a[href]")]
    .filter((link) => link.getAttribute("hreflang") !== "zh-Hant")
    .map((link) => link.getAttribute("href")!)
    .filter((href) => href.startsWith("/") && !CHINESE_ONLY_PATHS.has(href))
    .filter((href) => !/^\/en(?:[/?#]|$)/.test(href));
}

function renderEnglish(node: ReactNode) {
  return render(
    <ThemeProvider>
      <LocaleProvider i18n={enI18n}>{node}</LocaleProvider>
    </ThemeProvider>,
  );
}

function expectEnglishOnly(root: ParentNode = document.body) {
  expect(root.textContent?.trim()).not.toBe("");
  expect(unexpectedChinese(root)).toEqual([]);
  expect(linksLeavingEnglish(root)).toEqual([]);
}

const SLUGS = ["ep-42", "ep-6", "ep-5", "ep-4", "ep-1"];
const entries: EnglishStoryEntry[] = SLUGS.map((slug) => ({
  slug,
  title: `Title ${slug}`,
  blurb: `Blurb ${slug}`,
  about: "About",
  questions: ["Question one?", "Question two?"],
  forParents: "Parent note",
  scenes: { kind: "outline", lines: ["Scene"] },
  familyActivity: { question: "Family question?", activity: "Family activity" },
  parentGuide: { summary: "Guide summary", prompts: ["Guide prompt"] },
  reviewedOn: "2026-12-22",
  sourceHash: "0".repeat(12),
}));
const stories = buildEnglishStories(getStories(), entries);
const story = stories.find((item) => item.slug === "ep-4")!;

const characters: CatalogCharacter[] = [
  {
    id: "lingling",
    name: "Lingling",
    zhName: "鈴鈴",
    vehicle: "Street Sweeper",
    emoji: "🧹",
    color: "#339af0",
    personality: "Keeps every promise.",
    appearsIn: ["ep-4", "ep-42", "ep-7"],
  } as CatalogCharacter,
  {
    id: "little-red-bean",
    name: "Little Red Bean",
    zhName: "小紅豆",
    vehicle: "Beetle",
    emoji: "🚗",
    color: "#e03131",
    personality: "Loves a sing-along.",
    appearsIn: ["ep-1"],
  } as CatalogCharacter,
];
const episodesById = Object.fromEntries(
  characters.map((character) => [
    character.id,
    englishEpisodesFor(stories, character.appearsIn),
  ]),
);

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  })) as typeof window.matchMedia;
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});

beforeEach(() => {
  nav.pathname = "/en";
  nav.query = "";
  localStorage.clear();
});
afterEach(cleanup);

describe("守門工具本身抓得到問題", () => {
  it("沒標語言的中文、屬性裡的中文、離開 /en 的連結都會列出", () => {
    const { container } = render(
      <div>
        <p>聽故事</p>
        <span lang="zh-Hant">鈴鈴</span>
        <button aria-label="播放" />
        <a href="/stories">Stories</a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 測守門工具，不是真的連結 */}
        <a href="/en/stories">Stories</a>
      </div>,
    );
    expect(unexpectedChinese(container)).toEqual(["文字：聽故事", "aria-label：播放"]);
    expect(linksLeavingEnglish(container)).toEqual(["/stories"]);
  });
});

describe("導覽列", () => {
  it.each(["/en", "/en/stories", "/en/story/ep-4", "/en/about"])("%s", (pathname) => {
    nav.pathname = pathname;
    renderEnglish(
      <>
        <SkipLink />
        <SiteNavBar />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expectEnglishOnly();
    expect(screen.getByTestId("site-nav-bar").getAttribute("lang")).toBe("en");
  });

  it("頂欄是 Stories、Characters、About；「中文」連到對應的中文頁", () => {
    nav.pathname = "/en/story/ep-4";
    renderEnglish(<SiteNavBar />);
    const bar = document.querySelector('[role="group"]')!;
    expect([...bar.querySelectorAll("a")].map((link) => link.textContent)).toEqual([
      "Stories",
      "Characters",
      "About",
    ]);
    // 768 以上頂欄的膠囊、手機抽屜最上面的膠囊，去處相同（CSS 只顯示該寬度用得到的）。
    const zhLinks = screen.getAllByRole("link", { name: "中文" });
    expect(zhLinks).toHaveLength(2);
    for (const zhLink of zhLinks) {
      expect(zhLink.getAttribute("href")).toBe("/story/ep-4");
      expect(zhLink.getAttribute("lang")).toBe("zh-Hant");
      expect(zhLink.getAttribute("hreflang")).toBe("zh-Hant");
    }

    cleanup();
    nav.pathname = "/en";
    renderEnglish(<SiteNavBar />);
    expect(
      screen.getByRole("link", { name: "Car Car Playground" }).getAttribute("aria-current"),
    ).toBe("page");
  });

  it("抽屜只有英文版有的頁面", () => {
    renderEnglish(<SiteNavBar />);
    const drawer = document.querySelector('nav[aria-label="Site menu"]')!;
    const hrefs = [...drawer.querySelectorAll("a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/", "/en/stories", "/en/characters", "/en/about"]);
    expect(drawer.querySelector("a")!.textContent).toBe("中文");
  });
});

describe("首頁與故事列表", () => {
  it("首頁段落、最新一集、頁尾", () => {
    renderEnglish(
      <>
        <LandingHub
          heading="Car Car Playground"
          siteIntro="Intro"
          seriesJsonLd={{} as never}
          segments={[
            {
              id: "stories",
              anchorId: "segment-stories",
              title: "Stories",
              heroImage: "/landing/segment-stories.jpg",
              heroImagePortrait: "/landing/segment-stories-portrait.jpg",
              cta: { label: "All stories", href: "/en/stories" },
              navLabel: "Stories",
              items: [{ kind: "story", story }],
            },
          ]}
          i18n={enI18n}
        />
        <LatestHero story={story} i18n={enI18n} />
        <SiteHeader i18n={enI18n} />
      </>,
    );
    expectEnglishOnly();
  });

  it("列表：封面與清單兩種檢視、篩選結果、沒有結果、收藏", () => {
    // ep-7 沒有英文版：收藏過也不能出現，點進去會是 404。
    toggleFavorite("ep-4");
    toggleFavorite("ep-7");
    const props = {
      latest: stories[0]!,
      listStories: stories,
      vehicles: englishVehicles(stories),
      tags: englishThemes(stories),
      i18n: enI18n,
    };
    nav.pathname = "/en/stories";
    renderEnglish(<HomeSectionList props={props as never} />);
    expect(screen.getByRole("heading", { name: "Your favorites" })).toBeTruthy();
    expect(document.querySelector('a[href="/en/story/ep-7"]')).toBeNull();
    expectEnglishOnly();
    for (const button of screen.queryAllByRole("button")) fireEvent.click(button);
    expectEnglishOnly();

    const cases = [
      ["tag=責任品格", "1 story"],
      ["vehicle=清潔車", "1 story"],
      ["vehicle=清潔車&tag=成長勇氣", "No stories match. Clear filters to see all stories."],
      ["q=Title", "5 stories"],
    ] as const;
    for (const [query, expected] of cases) {
      cleanup();
      nav.query = query;
      renderEnglish(<HomeSectionList props={props as never} />);
      expect(document.body.textContent, query).toContain(expected);
      expectEnglishOnly();
    }
  });
});

describe("單集頁", () => {
  it("封面資訊、按鈕、共讀、相關故事、頁尾", () => {
    recordStoryCompletion("ep-4");
    renderEnglish(
      <>
        <h1>
          <StoryTitleText text={story.title} />
        </h1>
        <StoryMeta story={story} i18n={enI18n} />
        <PlayButton href="/en/story/ep-4/play" slug="ep-4" audioSrc="/stories/ep-4/audio.mp3" i18n={enI18n} />
        <CoverOnlyTag i18n={enI18n} />
        <ShareButton
          storySlug={story.slug}
          shareUrl={storyShareUrl(story.slug, "en")}
          lineUrl={lineShareUrl(storyLineShareText(story, enI18n))}
          leading={<FavoriteButton slug={story.slug} />}
        />
        <StoryCoListen story={story} i18n={enI18n} />
        <CharacterCastBar characters={characters} i18n={enI18n} />
        <RelatedStories
          stories={stories.filter((item) => item.slug !== "ep-4").slice(1)}
          nextStory={stories[0]}
          i18n={enI18n}
        />
        <SiteFooter compact campaign={story.slug} i18n={enI18n} />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add to favorites" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(screen.getByRole("button", { name: "Remove from favorites" })).toBeTruthy();
    expectEnglishOnly();
  });

  it("LINE 分享文字與網址都是英文版", () => {
    const text = storyLineShareText(story, enI18n);
    expect(text).not.toMatch(CHINESE);
    expect(text).toContain("/en/story/ep-4");
  });
});

describe("播放器", () => {
  const props = {
    slug: story.slug,
    title: story.title,
    color: story.color,
    audio: "/stories/ep-4/audio.mp3",
    subtitles: [
      { t: 0, text: "大家好" },
      { t: 2, text: "今天要說清潔車的故事" },
    ],
    backHref: "/en/story/ep-4",
    nextStorySlug: "ep-1",
    nextStoryTitle: "Title ep-1",
    reflectionPrompt: story.reflectionPrompt,
    durationLabel: "3:20",
  };

  it("控制列、字級、定時選單；字幕留中文並標語言", () => {
    nav.pathname = "/en/story/ep-4/play";
    renderEnglish(<StoryPlayer {...props} images={["/stories/ep-4/01.jpg", "/stories/ep-4/02.jpg"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Bedtime timer" }));
    expect(screen.getByText("Stop in 15 min")).toBeTruthy();
    fireEvent.click(screen.getByText("Stop in 15 min"));
    fireEvent.click(screen.getByRole("button", { name: /^Subtitle size/ }));
    expectEnglishOnly();
    expect(languageOf(screen.getByText("大家好"))).toBe("zh-Hant");
  });

  it("英文版不開字幕對時工具", async () => {
    window.history.replaceState(null, "", "?cue=1");
    const player = <StoryPlayer {...props} images={["/stories/ep-4/01.jpg"]} />;
    try {
      // 面板是動態載入的。先確認中文版等得到它，英文版「沒有」才有意義。
      render(<ThemeProvider>{player}</ThemeProvider>);
      await screen.findByRole("region", { name: "字幕對時模式" });
      cleanup();

      renderEnglish(player);
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.queryByRole("region", { name: "字幕對時模式" })).toBeNull();
      expectEnglishOnly();
    } finally {
      window.history.replaceState(null, "", "/");
    }
  });

  it("載入失敗、載入骨架、聽完與睡前定時畫面", () => {
    renderEnglish(<StoryPlayer {...props} images={["/stories/ep-4/01.jpg"]} />);
    fireEvent.error(document.querySelector("audio")!);
    expect(screen.getByRole("alert").textContent).toContain("Try again");
    expectEnglishOnly();
    cleanup();

    renderEnglish(
      <>
        <StoryPlayerSkeleton i18n={enI18n} />
        <StoryEndScreen
          {...props}
          ReflectionComponent={ReflectionPrompt}
          initialReflectionOpen
          onReplay={() => {}}
        />
        <StoryBedtimeScreen title={props.title} backHref={props.backHref} onResume={() => {}} />
      </>,
    );
    expectEnglishOnly();
  });
});

describe("角色、關於與找不到頁面", () => {
  it("角色圖鑑：中文名並列並標語言，只列有英文的集數", () => {
    recordStoryCompletion("ep-4");
    renderEnglish(
      <>
        <CharacterCatalogMeta characters={characters} />
        <CharacterCatalogGrid characters={characters} episodesById={episodesById} />
      </>,
    );
    expectEnglishOnly();
    expect(languageOf(screen.getByText("鈴鈴"))).toBe("zh-Hant");
    expect(document.body.textContent).not.toContain("EP 7");
  });

  it("關於頁問答", () => {
    renderEnglish(
      <AboutParentFaq
        content={{
          heading: "Questions from parents",
          facts: [{ label: "Language", value: "Mandarin Chinese" }],
          questions: [{ id: "co-listen", question: "How?", answer: "Like this.", steps: ["One"] }],
          start: { heading: "Where to start", intro: "Newest first." },
        }}
        stories={stories.slice(0, 3)}
        i18n={enI18n}
      />,
    );
    expectEnglishOnly();
  });

  it("404 主視覺與嘟嘟圖示", () => {
    renderEnglish(
      <>
        <p>Not found</p>
        <NotFoundHero i18n={enI18n} />
        <DuduSprite emotion="happy" decorative={false} i18n={enI18n} />
      </>,
    );
    expectEnglishOnly();
  });
});
