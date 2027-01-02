// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NEWSLETTERS } from "@/data/newsletters";
import { newsletterPath, newsletterReadingMinutes, newslettersLayout } from "@/lib/subscribe/newsletters";
import { ParentArticleList } from "@/components/for-parents/ParentArticleList";
import { ParentArticlesMasthead } from "@/components/for-parents/ParentArticlesMasthead";
import { NewsletterView } from "./NewsletterView";

vi.stubGlobal("React", React);

const SOURCE_LINKS = [
  ["大阪大學新聞稿：機器人的聲音能提高幼兒的堅持", "https://resou.osaka-u.ac.jp/ja/research/2026/20260715_1"],
  ["Child Development", "https://doi.org/10.1093/chidev/aacag125"],
  ["MIT 新聞：寶寶看大人努力後，自己也會更努力", "https://news.mit.edu/2017/babies-try-harder-seeing-adults-0921"],
  ["Science 2017", "https://www.science.org/doi/10.1126/science.aan2317"],
] as const;

const TITLE = "⏱️ 「你已經試了 20 秒囉」：陪在旁邊說出孩子努力多久，他更願意再撐一下";

afterEach(cleanup);

describe("電子報列表", () => {
  it("封面是 10/28，其餘依日期由新到舊", () => {
    const layout = newslettersLayout();
    const longestMinutes = Math.max(1, ...NEWSLETTERS.map(newsletterReadingMinutes));
    render(
      <>
        <ParentArticlesMasthead
          title="電子報"
          count={NEWSLETTERS.length}
          latestPublishedAt={NEWSLETTERS[NEWSLETTERS.length - 1]!.publishedAt}
          longestMinutes={longestMinutes}
          variant="newsletter"
        />
        <ParentArticleList layout={layout} hrefFor={newsletterPath} variant="newsletter" />
      </>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "電子報" })).toBeTruthy();
    const newest = NEWSLETTERS[NEWSLETTERS.length - 1]!;
    const [, newestYear, newestMonth, newestDay] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
      newest.publishedAt,
    )!;
    expect(
      screen.getByText(
        `${NEWSLETTERS.length} 期 · 最近更新 ${newestYear}年${Number(newestMonth)}月${Number(newestDay)}日`,
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: "在方格子追蹤（另開視窗）" })).toBeNull();

    const newestTitle = newest.title.replace(/^\S+\s+/, "").split("：")[0]!;
    const feature = screen.getByRole("link", {
      name: new RegExp(newestTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    });
    expect(feature.getAttribute("href")).toBe(newsletterPath(newest.slug));
    expect(feature.textContent).toContain(newest.description);
    expect(feature.textContent).toContain("讀這篇");

    const older = screen.getAllByRole("link", { name: /，\d{4}年\d{1,2}月/ });
    expect(older.map((link) => link.getAttribute("href"))).toEqual(
      NEWSLETTERS.slice(0, -1)
        .reverse()
        .map((issue) => newsletterPath(issue.slug)),
    );
    const issue1103 = NEWSLETTERS.find((issue) => issue.slug === "2026-11-03")!;
    const card1103 = older.find(
      (link) => link.getAttribute("href") === "/newsletter/2026-11-03",
    );
    expect(card1103?.textContent).toContain("你猜哪台車會滑比較遠");
    expect(card1103?.textContent).toContain("科學思考打底");
    expect(card1103?.textContent).not.toContain("斜坡賽車");
    expect(card1103?.textContent).toMatch(/3日 · 約 \d+ 分鐘/);
    expect(card1103?.querySelector("time")?.textContent).toBe("3日");
    expect(issue1103.publishedAt).toBe("2026-11-03");
    const featureTitle = feature.querySelector("h2");
    expect(featureTitle?.getAttribute("aria-label")).toBe(newest.title);
    expect(featureTitle?.textContent).toContain(newestTitle);
    expect(older[older.length - 1]?.textContent).toContain("睡前螢幕下班");
  });
});

describe("電子報單篇", () => {
  it("標題、今晚就能試的步驟，以及來源連結開新分頁", () => {
    const issue = NEWSLETTERS.find((entry) => entry.slug === "2026-10-28");
    expect(issue).toBeTruthy();
    render(<NewsletterView issue={issue!} />);

    expect(screen.getByRole("heading", { level: 1, name: TITLE })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "今晚就能試" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "來源" })).toBeTruthy();

    const steps = screen.getAllByRole("list").find((list) => list.tagName === "OL");
    expect(steps).toBeTruthy();
    const items = steps!.querySelectorAll("li");
    expect(items).toHaveLength(3);
    expect(items[0]?.textContent).toContain("坐在孩子旁邊，先不急著出手幫忙。");
    expect(items[2]?.textContent).toContain("家長可照唸：");
    expect(items[2]?.querySelector("br")).toBeTruthy();
    expect(screen.getByText("3–4 歲").tagName).toBe("STRONG");
    expect(screen.getByText("活動名：").tagName).toBe("STRONG");

    for (const [name, href] of SOURCE_LINKS) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("href")).toBe(href);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });

  it("10/09 步驟與來源連結照原稿，下一期連到 10/13", () => {
    const issue = NEWSLETTERS.find((entry) => entry.slug === "2026-10-09");
    expect(issue).toBeTruthy();
    render(<NewsletterView issue={issue!} />);

    expect(screen.getByRole("heading", { level: 1, name: issue!.title })).toBeTruthy();
    const steps = screen.getAllByRole("list").find((list) => list.tagName === "OL");
    expect(steps?.querySelectorAll("li")).toHaveLength(3);
    expect(screen.getByText("家長可照唸：").tagName).toBe("STRONG");
    expect(screen.getByText("3–4 歲").tagName).toBe("STRONG");

    const source = screen.getByRole("link", { name: "大阪大學研究新聞稿" });
    expect(source.getAttribute("href")).toBe(
      "https://resou.osaka-u.ac.jp/ja/research/2026/20260619_2",
    );
    expect(source.getAttribute("target")).toBe("_blank");
    expect(screen.getByRole("link", { name: /下一期/ }).getAttribute("href")).toBe(
      "/newsletter/2026-10-13",
    );
    expect(screen.queryByText("上一期")).toBeNull();
  });
});
