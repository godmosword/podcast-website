// @vitest-environment jsdom
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

vi.stubGlobal("React", React);

const nav = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  nav.pathname = "/";
  document.documentElement.style.overflow = "";
});

async function renderNavBarHtml() {
  const { default: SiteNavBar } = await import("./SiteNavBar");
  const { ThemeProvider } = await import("@/components/ThemeProvider");
  return renderToStaticMarkup(
    <ThemeProvider>
      <SiteNavBar />
    </ThemeProvider>,
  );
}

async function renderNavBar(props: { englishSlugs?: readonly string[] } = {}) {
  const { default: SiteNavBar } = await import("./SiteNavBar");
  const { ThemeProvider } = await import("@/components/ThemeProvider");
  return render(
    <ThemeProvider>
      <SiteNavBar {...props} />
    </ThemeProvider>,
  );
}

describe("SiteNavBar", () => {
  test("頂欄常駐列：品牌＋選單觸發器＋常用組（首頁／頻道／社群／留言）", async () => {
    const html = await renderNavBarHtml();
    expect(html).toContain("車車遊樂園");
    expect(html).toContain("頻道");
    expect(html).toContain("社群");
    expect(html).not.toContain(">訂閱<");
    expect(html).toContain('aria-label="選單"');
    expect(html).toContain("首頁");
    expect(html).toContain("留言");

    const view = await renderNavBar();
    const brand = view.container.querySelector('header > div > a[href="/"]');
    expect(brand?.textContent).toContain("車車遊樂園");

    const menuBtn = view.getByRole("button", { name: "選單" });
    expect(menuBtn.textContent).not.toContain("選單");

    const actions = view.getByRole("group", { name: "常用" });
    expect(actions.contains(menuBtn)).toBe(false);
    expect(actions.nextElementSibling).toBe(menuBtn);

    const homeAction = actions.querySelector("a.homeAction, a[class*='homeAction']");
    expect(homeAction?.textContent).toContain("首頁");
    expect(homeAction?.getAttribute("href")).toBe("/");
  });

  test("遊樂園目錄不渲染頻道，故事頁仍有", async () => {
    nav.pathname = "/games";
    const games = await renderNavBarHtml();
    expect(games).not.toContain("頻道");
    expect(games).toContain("社群");

    nav.pathname = "/stories";
    const stories = await renderNavBarHtml();
    expect(stories).toContain("頻道");
  });

  test("點品牌或首頁會把 Landing 內部容器捲回第一屏", async () => {
    const root = document.createElement("div");
    root.setAttribute("data-landing-scroll", "");
    const first = document.createElement("section");
    first.id = "segment-stories";
    root.append(first);
    document.body.append(root);
    Object.defineProperty(root, "scrollTop", { value: 1800, writable: true });
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue({
      top: 64,
    } as DOMRect);
    vi.spyOn(first, "getBoundingClientRect").mockReturnValue({
      top: -1736,
    } as DOMRect);
    const scrollTo = vi.fn();
    root.scrollTo = scrollTo;

    const view = await renderNavBar();
    fireEvent.click(view.getByRole("link", { name: "首頁" }));
    expect(scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "auto",
    });

    scrollTo.mockClear();
    fireEvent.click(view.getByRole("link", { name: "車車遊樂園" }));
    expect(scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "auto",
    });
    root.remove();
    vi.restoreAllMocks();
  });

  test("沒有 requestIdleCallback 時掛 deferred-brand-font 不會炸掉", async () => {
    const main = document.createElement("main");
    main.setAttribute("data-deferred-brand-font", "stories");
    document.body.append(main);
    vi.stubGlobal("requestIdleCallback", undefined);
    vi.stubGlobal("cancelIdleCallback", undefined);
    await expect(renderNavBar()).resolves.toBeTruthy();
    main.remove();
  });

  test("「留言」在頂欄常用組，不在抽屜", async () => {
    const view = await renderNavBar();

    const actions = view.getByRole("group", { name: "常用" });
    const feedback = actions.querySelector('a[href="/feedback"]');
    expect(feedback).toBeTruthy();
    expect(feedback?.textContent).toContain("留言");
    expect(feedback?.getAttribute("target")).toBeNull();
    expect(feedback?.getAttribute("rel")).toBeNull();

    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(panel.querySelector('a[href="/feedback"]')).toBeNull();
    expect(panel.textContent).not.toContain("留言");
  });

  test("抽屜關閉時連結仍在 DOM（爬蟲讀得到），且標記 inert", async () => {
    const html = await renderNavBarHtml();
    for (const href of [
      "/stories",
      "/characters",
      "/games",
      "/adventures",
      "/about",
      "/for-parents/play-map",
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
    // 親子指南（/for-parents）已併進關於頁，選單不再連它
    expect(html).not.toContain('href="/for-parents"');
    expect(html).not.toContain('href="/games/coloring-book"');
    expect(html).toContain('href="/feedback"');

    const view = await renderNavBar();
    const panel = view.container.querySelector('nav[aria-label="網站選單"]');
    expect(panel).toBeTruthy();
    expect(panel?.getAttribute("data-open")).toBe("false");
    expect(panel?.hasAttribute("inert")).toBe(true);

    fireEvent.click(view.getByRole("button", { name: "選單" }));
    expect(panel?.getAttribute("data-open")).toBe("true");
    expect(panel?.hasAttribute("inert")).toBe(false);
  });

  test("無「更多」文案或按鈕", async () => {
    const html = await renderNavBarHtml();
    expect(html).not.toContain("更多");

    const view = await renderNavBar();
    expect(view.queryByRole("button", { name: /更多/ })).toBeNull();
  });

  test("兩斷點標題列同構：品牌＋選單＋常用組；站內入口只在抽屜", async () => {
    const html = await renderNavBarHtml();
    for (const label of [
      "全部故事",
      "角色圖鑑",
      "遊樂園",
      "宇宙地圖",
      "關於我們",
      "親子景點",
    ]) {
      expect(html).toContain(label);
    }
    expect(html).not.toContain("親子指南");
    expect(html).not.toContain("繪本塗塗鴉");
    expect(html).not.toContain("主題分類");
    expect(html).not.toContain("指南首頁");
    expect(html).not.toContain("聯絡我們");
    expect(html).not.toContain("育兒專欄");

    const view = await renderNavBar();
    expect(view.queryByRole("navigation", { name: "主要分區" })).toBeNull();
    expect(view.queryByRole("menu")).toBeNull();

    const topRow = view.container.querySelector("header > div")!;
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;

    // 標題列（抽屜外）不含兒童三入口直接連結
    const topRowOutsidePanel = Array.from(topRow.querySelectorAll("a")).filter(
      (a) => !panel.contains(a),
    );
    for (const href of ["/stories", "/games", "/adventures"]) {
      expect(
        topRowOutsidePanel.some((a) => a.getAttribute("href") === href),
      ).toBe(false);
    }

    // 抽屜內仍有完整站內入口
    for (const href of [
      "/stories",
      "/games",
      "/adventures",
      "/about",
      "/for-parents/play-map",
      "/characters",
    ]) {
      expect(panel.querySelector(`a[href="${href}"]`)).toBeTruthy();
    }
    expect(panel.querySelector('a[href="/games/coloring-book"]')).toBeNull();

    // 兩斷點同構：品牌＋常用組＋最右漢堡（含可見首頁 homeAction）
    const brand = topRow.querySelector('a[href="/"]');
    expect(brand?.textContent).toContain("車車遊樂園");
    expect(view.getByRole("button", { name: "選單" })).toBeTruthy();
    expect(view.getByRole("button", { name: "選單" }).textContent).not.toContain(
      "選單",
    );

    const actions = view.getByRole("group", { name: "常用" });
    expect(topRow.contains(actions)).toBe(true);
    const homeAction = actions.querySelector("a[class*='homeAction']");
    expect(homeAction?.textContent).toContain("首頁");
    expect(homeAction?.getAttribute("href")).toBe("/");
  });

  test("主題切換移出頂欄，只在抽屜底部", async () => {
    const view = await renderNavBar();
    const themeGroup = view.getByRole("group", { name: "主題模式" });
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(panel.contains(themeGroup)).toBe(true);

    const topRow = view.container.querySelector("header > div")!;
    expect(topRow.contains(themeGroup)).toBe(true);
    const actions = view.getByRole("group", { name: "常用" });
    expect(actions.contains(themeGroup)).toBe(false);
  });

  test("抽屜家長組有小標「給爸媽」；探索組無標題", async () => {
    const view = await renderNavBar();
    fireEvent.click(view.getByRole("button", { name: "選單" }));
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    const labels = Array.from(panel.querySelectorAll("p")).map(
      (el) => el.textContent,
    );
    expect(labels).toEqual(["給爸媽"]);
  });

  test("抽屜站內 href 含主列與給爸媽小字，不含首頁／著色本／mailto", async () => {
    const view = await renderNavBar();
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    const panelHrefs = Array.from(panel.querySelectorAll("a")).map((a) =>
      a.getAttribute("href"),
    );
    for (const href of [
      "/stories",
      "/characters",
      "/games",
      "/adventures",
      "/about",
      "/for-parents/play-map",
      "/for-parents/articles",
      "/newsletter",
      "/for-parents/overseas-travel",
      "/for-parents/travel-taiwan",
      "/for-parents/story-making",
    ]) {
      expect(panelHrefs).toContain(href);
    }
    expect(panelHrefs).not.toContain("/");
    expect(panelHrefs).not.toContain("/games/coloring-book");
    expect(panelHrefs.some((h) => h?.startsWith("mailto:"))).toBe(false);
    expect(panelHrefs).not.toContain("/for-parents");
    expect(panelHrefs.length).toBe(11);
  });

  test("抽屜兩組各為 role=list，家長組以 aria-labelledby 綁小標", async () => {
    const view = await renderNavBar();
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    const lists = panel.querySelectorAll('ul[role="list"]');
    expect(lists.length).toBe(2);

    const labelledBy = lists[1]?.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const label = panel.ownerDocument.getElementById(labelledBy!);
    expect(label?.textContent).toBe("給爸媽");
  });

  test("抽屜首列為全部故事", async () => {
    const view = await renderNavBar();
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    const firstLink = panel.querySelector("a");
    expect(firstLink?.getAttribute("href")).toBe("/stories");
    expect(firstLink?.textContent).toContain("全部故事");
  });

  test("有英文版時，語言切換在頂欄與抽屜最上面，指到對應的英文頁；沒有就不出現", async () => {
    const view = await renderNavBar();
    expect(view.queryByText("English")).toBeNull();
    expect(view.container.querySelector('[aria-label="語言"]')).toBeNull();
    cleanup();

    const withEnglish = await renderNavBar({ englishSlugs: ["ep-4"] });
    const panel = withEnglish.container.querySelector('nav[aria-label="網站選單"]')!;
    const first = panel.querySelector("a")!;
    expect(first.textContent).toBe("English");
    expect(first.getAttribute("href")).toBe("/en");
    expect(first.getAttribute("hreflang")).toBe("en");
    expect(first.getAttribute("lang")).toBe("en");

    const switches = withEnglish.container.querySelectorAll('[role="group"][aria-label="語言"]');
    expect(switches.length).toBe(2);
    for (const group of switches) {
      expect(group.querySelector('[aria-current="true"]')?.textContent).toBe("中文");
      expect(group.querySelectorAll("a").length).toBe(1);
      expect(group.querySelector("a")?.getAttribute("href")).toBe("/en");
    }
    // 頂欄那顆在選單鈕左邊，不進「常用」組
    expect(switches[0]!.nextElementSibling?.getAttribute("aria-label")).toBe("選單");
  });

  test("探索組最後一列為關於我們，不進給爸媽組", async () => {
    const view = await renderNavBar();
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    const lists = panel.querySelectorAll('ul[role="list"]');
    const exploreLinks = Array.from(lists[0]!.querySelectorAll("a"));
    const lastExplore = exploreLinks.at(-1);
    expect(lastExplore?.getAttribute("href")).toBe("/about");
    expect(lastExplore?.textContent).toContain("關於我們");
    expect(lists[1]!.querySelector('a[href="/about"]')).toBeNull();
  });

  test("行動版選單提供單欄清單連結，不含搜尋列", async () => {
    const view = await renderNavBar();
    fireEvent.click(view.getByRole("button", { name: "選單" }));

    for (const label of [
      "全部故事",
      "角色圖鑑",
      "遊樂園",
      "宇宙地圖",
      "關於我們",
      "育兒文章",
      "電子報",
      "國外旅遊",
      "國內旅遊",
      "故事創作",
      "親子景點",
    ]) {
      expect(view.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(view.queryByText("親子指南")).toBeNull();
    expect(view.queryByText("繪本塗塗鴉")).toBeNull();
    expect(view.queryByText("主題分類")).toBeNull();
    expect(view.queryByText("育兒專欄")).toBeNull();
    expect(view.queryByText("聯絡我們")).toBeNull();
    expect(view.queryByText("指南首頁")).toBeNull();

    const mobileNav = view.getByRole("navigation", { name: "網站選單" });
    expect(mobileNav.querySelector('a[href="/for-parents"]')).toBeNull();

    const playMapLink = mobileNav.querySelector('a[href="/for-parents/play-map"]');
    expect(playMapLink).toBeTruthy();
    expect(playMapLink?.textContent).toContain("親子景點");

    const parentList = mobileNav.querySelectorAll('ul[role="list"]')[1]!;
    const parentHrefs = Array.from(parentList.querySelectorAll("a")).map((a) =>
      a.getAttribute("href"),
    );
    expect(parentHrefs).toEqual([
      "/for-parents/articles",
      "/newsletter",
      "/for-parents/overseas-travel",
      "/for-parents/travel-taiwan",
      "/for-parents/story-making",
      "/for-parents/play-map",
    ]);
    const noteTexts = Array.from(parentList.querySelectorAll("a"))
      .slice(0, 5)
      .map((a) => a.textContent?.replace(/\s/g, ""));
    expect(noteTexts).toEqual([
      "育兒文章",
      "電子報",
      "國外旅遊",
      "國內旅遊",
      "故事創作",
    ]);

    // 每列前面是全站線條圖示（aria-hidden 的 svg），不再用 emoji
    const allRows = Array.from(mobileNav.querySelectorAll('ul[role="list"] a'));
    for (const row of allRows) {
      const icon = row.querySelector("svg");
      expect(icon, row.textContent ?? "").not.toBeNull();
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(row.textContent ?? "").not.toMatch(/\p{Extended_Pictographic}/u);
    }

    expect(view.container.querySelector('form[action="/stories"]')).toBeNull();
    expect(view.container.querySelector('input[name="q"]')).toBeNull();
    expect(view.queryByRole("button", { name: "搜尋" })).toBeNull();
    expect(view.getAllByRole("group", { name: "主題模式" }).length).toBeGreaterThan(0);
  });

  test("Esc 可關閉行動選單", async () => {
    const view = await renderNavBar();
    const menuBtn = view.getByRole("button", { name: "選單" });
    fireEvent.click(menuBtn);
    expect(menuBtn.getAttribute("aria-expanded")).toBe("true");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(menuBtn.getAttribute("aria-expanded")).toBe("false");
  });

  test("開啟／關閉行動選單時 header 標記 data-menu-open", async () => {
    const view = await renderNavBar();
    const header = view.container.querySelector("header");
    expect(header).toBeTruthy();
    expect(header?.hasAttribute("data-menu-open")).toBe(false);

    fireEvent.click(view.getByRole("button", { name: "選單" }));
    expect(header?.getAttribute("data-menu-open")).toBe("true");

    fireEvent.click(view.getByRole("button", { name: "選單" }));
    expect(header?.hasAttribute("data-menu-open")).toBe(false);
  });

  test("抽屜清單最後一列不在可視範圍時標 data-more-below，捲進來就拿掉", async () => {
    const { act } = await import("@testing-library/react");
    type Callback = (entries: Array<{ isIntersecting: boolean }>) => void;
    const observers: Array<{ callback: Callback; options?: IntersectionObserverInit }> = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: Callback, options?: IntersectionObserverInit) {
          observers.push({ callback, options });
        }
        observe() {}
        disconnect() {}
      },
    );
    try {
      const view = await renderNavBar();
      const panel = view.getByRole("navigation", { name: "網站選單", hidden: true });
      expect(panel.hasAttribute("data-more-below")).toBe(false);

      fireEvent.click(view.getByRole("button", { name: "選單" }));
      const observer = observers.at(-1)!;
      // 以面板為捲動範圍，並扣掉黏在底部的日夜切換
      expect(observer.options?.root).toBe(panel);
      expect(observer.options?.rootMargin).toMatch(/^0px 0px -\d+px 0px$/);

      act(() => observer.callback([{ isIntersecting: false }]));
      expect(panel.getAttribute("data-more-below")).toBe("true");

      act(() => observer.callback([{ isIntersecting: true }]));
      expect(panel.hasAttribute("data-more-below")).toBe(false);
    } finally {
      vi.unstubAllGlobals();
      vi.stubGlobal("React", React);
    }
  });

  test("首頁預設不標 data-nav-solid（無 #landing-foot 時）", async () => {
    const view = await renderNavBar();
    const header = view.container.querySelector("header");
    expect(header?.hasAttribute("data-nav-solid")).toBe(false);
  });

  test("play route hides site nav bar", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      usePathname: () => "/story/ep-14/play",
    }));
    const { default: SiteNavBar } = await import("./SiteNavBar");
    const html = renderToStaticMarkup(<SiteNavBar />);
    expect(html).toBe("");
  });

  test("Threads 缺席時導覽不受影響（親子景點仍在、無育兒專欄）", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      usePathname: () => "/",
    }));
    vi.doMock("@/lib/social", () => ({
      visibleSocials: () => [],
      visibleNavSocials: () => [],
    }));
    const { default: SiteNavBar } = await import("./SiteNavBar");
    const { ThemeProvider } = await import("@/components/ThemeProvider");
    const html = renderToStaticMarkup(
      <ThemeProvider>
        <SiteNavBar />
      </ThemeProvider>,
    );
    expect(html).not.toContain("育兒專欄");
    expect(html).toContain("宇宙地圖");
    expect(html).toContain("親子景點");
    expect(html).toContain("頻道");
    expect(html).not.toContain("社群");
  });
});

describe("isInternalPathActive 最長匹配", () => {
  const hrefs = [
    "/stories",
    "/characters",
    "/topic",
    "/games",
    "/adventures",
    "/about",
    "/for-parents",
    "/for-parents/play-map",
  ];

  test("在 /games 時只有遊樂園 active", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    expect(isInternalPathActive("/games", "/games", hrefs)).toBe(true);
    expect(
      isInternalPathActive("/games", "/games/coloring-book", hrefs),
    ).toBe(false);
  });

  test("在 /games/coloring-book 時遊樂園 active（著色本已收進園內）", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    expect(isInternalPathActive("/games/coloring-book", "/games", hrefs)).toBe(
      true,
    );
  });

  test("siblings 含更長路徑時仍獨佔（helper 契約）", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    const nested = ["/games", "/games/coloring-book"];
    expect(
      isInternalPathActive("/games/coloring-book", "/games", nested),
    ).toBe(false);
    expect(
      isInternalPathActive(
        "/games/coloring-book",
        "/games/coloring-book",
        nested,
      ),
    ).toBe(true);
  });

  test("其他遊戲子頁仍歸遊樂園", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    expect(
      isInternalPathActive("/games/candy-match", "/games", hrefs),
    ).toBe(true);
  });

  test("外連／mailto 不視為站內 active", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    expect(isInternalPathActive("/games", "mailto:a@b.c", hrefs)).toBe(false);
  });

  test("父路徑本身 active；子路徑也在 siblings 時讓給子路徑", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    expect(isInternalPathActive("/for-parents", "/for-parents", hrefs)).toBe(
      true,
    );
    expect(
      isInternalPathActive("/for-parents/dashboard", "/for-parents", [
        ...hrefs,
        "/for-parents/dashboard",
      ]),
    ).toBe(false);
    expect(
      isInternalPathActive("/for-parents/dashboard", "/for-parents/dashboard", [
        ...hrefs,
        "/for-parents/dashboard",
      ]),
    ).toBe(true);
  });

  test("在子路徑頁時父路徑不得 active（完整 siblings）", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    expect(
      isInternalPathActive("/for-parents/play-map", "/for-parents", hrefs),
    ).toBe(false);
    expect(
      isInternalPathActive("/for-parents/play-map", "/for-parents/play-map", hrefs),
    ).toBe(true);
  });

  test("在 /for-parents/play-map 時桌面主列 siblings 讓親子景點獨佔 active", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    const primaryHrefs = [
      "/stories",
      "/characters",
      "/games",
      "/adventures",
      "/for-parents/play-map",
      "/for-parents",
    ];
    expect(
      isInternalPathActive("/for-parents/play-map", "/for-parents", primaryHrefs),
    ).toBe(false);
    expect(
      isInternalPathActive(
        "/for-parents/play-map",
        "/for-parents/play-map",
        primaryHrefs,
      ),
    ).toBe(true);
  });

  test("首頁與 /about 不會誤命中其他前綴", async () => {
    const { isInternalPathActive } = await import("./SiteNavBar");
    expect(isInternalPathActive("/", "/for-parents", hrefs)).toBe(false);
    expect(isInternalPathActive("/about", "/for-parents", hrefs)).toBe(false);
  });
});

describe("SiteNavBar active 狀態", () => {
  async function renderNavBarAt(pathname: string) {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      usePathname: () => pathname,
    }));
    const { default: SiteNavBar } = await import("./SiteNavBar");
    const { ThemeProvider } = await import("@/components/ThemeProvider");
    return render(
      <ThemeProvider>
        <SiteNavBar />
      </ThemeProvider>,
    );
  }

  test("選單沒有親子進度", async () => {
    const view = await renderNavBarAt("/for-parents/play-map");
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(panel.querySelector('a[href="/for-parents/dashboard"]')).toBeNull();
    expect(panel.textContent).not.toContain("親子進度");
    cleanup();
  });

  test("電子報列表與單篇只標電子報", async () => {
    for (const path of ["/newsletter", "/newsletter/2026-11-06", "/newsletter/2026-10-09"]) {
      const view = await renderNavBarAt(path);
      const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
      expect(
        panel.querySelector('a[href="/newsletter"]')?.getAttribute("aria-current"),
      ).toBe("page");
      expect(panel.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
      cleanup();
    }
  });

  test("給爸媽小字路徑只標自己", async () => {
    const view = await renderNavBarAt("/for-parents/articles");
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(
      panel.querySelector('a[href="/for-parents/articles"]')?.getAttribute("aria-current"),
    ).toBe("page");
    expect(panel.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(
      panel.querySelector('a[href="/for-parents/play-map"]')?.hasAttribute("aria-current"),
    ).toBe(false);
  });

  test("/for-parents/play-map 僅親子景點 active", async () => {
    const view = await renderNavBarAt("/for-parents/play-map");
    fireEvent.click(view.getByRole("button", { name: "選單" }));

    const mobileNav = view.getByRole("navigation", { name: "網站選單" });
    const playMapLink = mobileNav.querySelector('a[href="/for-parents/play-map"]');
    expect(playMapLink?.getAttribute("aria-current")).toBe("page");
    expect(mobileNav.querySelector('a[href="/for-parents/dashboard"]')).toBeNull();
  });

  test("/feedback 僅頂欄留言 active，抽屜無留言列", async () => {
    const view = await renderNavBarAt("/feedback");
    const actions = view.getByRole("group", { name: "常用" });
    expect(
      actions.querySelector('a[href="/feedback"]')?.getAttribute("aria-current"),
    ).toBe("page");
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(panel.querySelector('a[href="/feedback"]')).toBeNull();
    expect(panel.textContent).not.toContain("留言");
  });

  test("/about 僅抽屜關於我們 active", async () => {
    const view = await renderNavBarAt("/about");
    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(
      panel.querySelector('a[href="/about"]')?.getAttribute("aria-current"),
    ).toBe("page");
    expect(
      panel.querySelector('a[href="/adventures"]')?.hasAttribute("aria-current"),
    ).toBe(false);
    expect(panel.querySelector('a[href="/for-parents/dashboard"]')).toBeNull();
  });

  test("/adventures 僅抽屜宇宙地圖 active", async () => {
    const view = await renderNavBarAt("/adventures");
    expect(view.queryByRole("navigation", { name: "主要分區" })).toBeNull();

    const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(
      panel.querySelector('a[href="/adventures"]')?.getAttribute("aria-current"),
    ).toBe("page");
    expect(panel.querySelector('a[href="/for-parents/dashboard"]')).toBeNull();
  });

  test("/games/coloring-book 已是沉浸路由（G-M7 翻 D5-A），整個 SiteNavBar 不渲染", async () => {
    const view = await renderNavBarAt("/games/coloring-book");
    expect(view.container.querySelector("header")).toBeNull();
    expect(view.container.querySelector('nav[aria-label="網站選單"]')).toBeNull();
  });

  test("首頁 aria-current 在常用組 .homeAction，抽屜無首頁列", async () => {
    const home = await renderNavBarAt("/");
    const actions = home.getByRole("group", { name: "常用" });
    const homeAction = actions.querySelector("a[class*='homeAction']");
    expect(homeAction?.getAttribute("aria-current")).toBe("page");

    const homePanel = home.container.querySelector('nav[aria-label="網站選單"]')!;
    expect(homePanel.querySelector('a[href="/"]')).toBeNull();
    cleanup();

    for (const pathname of ["/stories", "/about", "/for-parents/play-map"]) {
      const view = await renderNavBarAt(pathname);
      const actionsGroup = view.getByRole("group", { name: "常用" });
      const link = actionsGroup.querySelector("a[class*='homeAction']");
      expect(link?.hasAttribute("aria-current")).toBe(false);

      const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
      expect(panel.querySelector('a[href="/"]')).toBeNull();
      expect(view.container.querySelectorAll('[aria-current="page"]').length)
        .toBeLessThanOrEqual(2);
      cleanup();
    }
  });

  test("選單裡沒有親子指南（已併進關於頁）", async () => {
    for (const pathname of ["/", "/about"]) {
      const view = await renderNavBarAt(pathname);
      const panel = view.container.querySelector('nav[aria-label="網站選單"]')!;
      expect(panel.querySelector('a[href="/for-parents"]')).toBeNull();
      expect(panel.textContent).not.toContain("親子指南");
      cleanup();
    }
  });
});


describe("SiteNavBar：選單是完整模態抽屜", () => {
  // 前面幾組用 vi.doMock 把 usePathname 換成常數；這組要能換頁，重新掛回讀 nav.pathname 的版本。
  beforeEach(() => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({ usePathname: () => nav.pathname }));
  });

  async function renderPage() {
    const { default: SiteNavBar } = await import("./SiteNavBar");
    const { ThemeProvider } = await import("@/components/ThemeProvider");
    const view = render(
      <ThemeProvider>
        <SiteNavBar />
        <main data-testid="main" data-landing-scroll="">
          <button type="button">背景按鈕</button>
        </main>
        <footer data-testid="footer" />
      </ThemeProvider>,
    );
    const trigger = view.getByRole("button", { name: "選單" });
    const panel = view.container.querySelector<HTMLElement>('nav[aria-label="網站選單"]')!;
    return { view, trigger, panel };
  }

  test("觸發器名稱固定是「選單」，開關只改 aria-expanded", async () => {
    const { view, trigger } = await renderPage();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    expect(view.getByRole("button", { name: "選單", expanded: true })).toBe(trigger);
  });

  test("開著：背景（main、footer、頂欄其他按鈕）都 inert，觸發器與抽屜可操作；html 與首頁捲動區都鎖住", async () => {
    const { view, trigger, panel } = await renderPage();
    fireEvent.click(trigger);
    expect(view.getByTestId("main").hasAttribute("inert")).toBe(true);
    expect(view.getByTestId("footer").hasAttribute("inert")).toBe(true);
    expect(view.getByRole("group", { name: "常用", hidden: true }).closest("[inert]")).not.toBeNull();
    expect(trigger.closest("[inert]")).toBeNull();
    expect(panel.closest("[inert]")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(view.getByTestId("main").style.overflow).toBe("hidden");
  });

  test("Esc 關閉：背景與捲動還原，焦點回到觸發器", async () => {
    const { view, trigger, panel } = await renderPage();
    fireEvent.click(trigger);
    panel.querySelector<HTMLElement>("a")!.focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(view.getByTestId("main").hasAttribute("inert")).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.activeElement).toBe(trigger);
  });

  test("點遮罩關閉，焦點回到觸發器", async () => {
    const { view, trigger } = await renderPage();
    fireEvent.click(trigger);
    const scrim = view.container.querySelector<HTMLElement>("[data-nav-scrim]");
    expect(scrim).not.toBeNull();
    fireEvent.click(scrim!);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(view.container.querySelector("[data-nav-scrim]")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  test("換頁就關閉", async () => {
    const { view, trigger } = await renderPage();
    fireEvent.click(trigger);
    nav.pathname = "/stories";
    const { default: SiteNavBar } = await import("./SiteNavBar");
    const { ThemeProvider } = await import("@/components/ThemeProvider");
    view.rerender(
      <ThemeProvider>
        <SiteNavBar />
        <main data-testid="main" data-landing-scroll="" />
        <footer data-testid="footer" />
      </ThemeProvider>,
    );
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(view.getByTestId("main").hasAttribute("inert")).toBe(false);
  });
});
