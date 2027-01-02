import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NEWSLETTERS } from "../../data/newsletters";
import { parseNewsletterMarkdown } from "../../lib/subscribe/newsletter-markdown";
import {
  blocksToNewsletterBody,
  candidateFromPage,
  deriveSlug,
  hasPlaceholder,
  mergeNewslettersSource,
  parseNewslettersSource,
  planNewsletterSync,
  richTextToMarkdown,
  serializeNewsletter,
  titleKey,
  type NewsletterCandidate,
  type NotionBlock,
  type NotionPage,
  type NotionRichText,
} from "./newsletter-sync";

let seq = 0;
function rt(text: string, opts: { bold?: boolean; href?: string } = {}): NotionRichText {
  return { plain_text: text, href: opts.href ?? null, annotations: { bold: opts.bold ?? false } };
}

function block(type: string, data: Record<string, unknown>, children?: NotionBlock[]): NotionBlock {
  seq += 1;
  return {
    id: `b${seq}`,
    type,
    [type]: data,
    has_children: Boolean(children?.length),
    ...(children ? { children } : {}),
  };
}

const p = (text: string | NotionRichText[], children?: NotionBlock[]) =>
  block("paragraph", { rich_text: typeof text === "string" ? [rt(text)] : text }, children);
const h2 = (text: string) => block("heading_2", { rich_text: [rt(text)] });

function page(props: {
  topic?: string;
  subject?: string;
  issueDate?: string | null;
  sendDate?: string | null;
  status?: string | null;
  slug?: string;
  icon?: string | null;
}): NotionPage {
  seq += 1;
  return {
    id: `page-${seq}`,
    icon: props.icon === null ? null : { type: "emoji", emoji: props.icon ?? "🚗" },
    properties: {
      主題: { type: "title", title: [rt(props.topic ?? "主題文字")] },
      主旨: { type: "rich_text", rich_text: [rt(props.subject ?? "主旨文字")] },
      期別日期: {
        type: "date",
        date: props.issueDate === null ? null : { start: props.issueDate ?? "2026-11-16" },
      },
      發送日: {
        type: "date",
        date: props.sendDate === null ? null : { start: props.sendDate ?? "2099-01-02" },
      },
      狀態: { type: "select", select: props.status === null ? null : { name: props.status ?? "已審" } },
      ...(props.slug !== undefined ? { slug: { type: "rich_text", rich_text: [rt(props.slug)] } } : {}),
    },
  };
}

function candidate(overrides: Partial<NewsletterCandidate> = {}): NewsletterCandidate {
  return {
    pageId: "p",
    status: "已審",
    slug: "2099-01-02",
    title: "🚗 新的一期",
    publishedAt: "2099-01-01",
    description: "主旨",
    body: "## 本期一句話\n\n內容\n",
    ...overrides,
  };
}

describe("rich text → markdown", () => {
  it("粗體轉 <b>，相鄰同樣式合併", () => {
    expect(richTextToMarkdown([rt("3–4 歲", { bold: true }), rt("", { bold: true })])).toBe(
      "<b>3–4 歲</b>",
    );
    expect(richTextToMarkdown([rt("活動名：", { bold: true }), rt(" 螢幕下班儀式")])).toBe(
      "<b>活動名：</b> 螢幕下班儀式",
    );
  });

  it("粗體前後空白留在 <b> 外面", () => {
    expect(richTextToMarkdown([rt(" 粗體 ", { bold: true })])).toBe(" <b>粗體</b> ");
  });

  it("區塊內換行轉 <br />，跨行粗體逐行包", () => {
    expect(richTextToMarkdown([rt("第一行\n第二行")])).toBe("第一行<br />第二行");
    expect(richTextToMarkdown([rt("甲\n乙", { bold: true })])).toBe("<b>甲</b><br /><b>乙</b>");
  });

  it("連結轉 [文字](網址)", () => {
    expect(
      richTextToMarkdown([rt("看 "), rt("大阪大學", { href: "https://example.com/a" }), rt("。")]),
    ).toBe("看 [大阪大學](https://example.com/a)。");
  });
});

describe("blocks → body", () => {
  it("標題、段落之間空一行，清單項目之間只換一行", () => {
    const body = blocksToNewsletterBody([
      h2("來源"),
      block("bulleted_list_item", { rich_text: [rt("甲", { href: "https://a.example" })] }),
      block("bulleted_list_item", { rich_text: [rt("乙")] }),
      h2("步驟"),
      block("numbered_list_item", { rich_text: [rt("一")] }),
      block("numbered_list_item", { rich_text: [rt("二")] }),
      block("numbered_list_item", { rich_text: [rt("三")] }),
      p("結尾"),
    ]);
    expect(body).toBe(
      "## 來源\n\n- [甲](https://a.example)\n- 乙\n\n## 步驟\n\n1. 一\n2. 二\n3. 三\n\n結尾\n",
    );
  });

  it("callout 轉 <callout icon color>，children 遞迴，_background 轉 _bg", () => {
    const body = blocksToNewsletterBody([
      h2("今晚就能試"),
      block(
        "callout",
        {
          rich_text: [rt("活動名：", { bold: true }), rt(" 螢幕下班儀式")],
          icon: { type: "emoji", emoji: "🧺" },
          color: "blue_background",
        },
        [
          p([rt("需時：", { bold: true }), rt(" 5 分鐘")]),
          block("numbered_list_item", { rich_text: [rt("步驟一")] }),
          block("numbered_list_item", { rich_text: [rt("步驟二")] }),
        ],
      ),
    ]);
    expect(body).toBe(
      '## 今晚就能試\n\n<callout icon="🧺" color="blue_bg">\n<b>活動名：</b> 螢幕下班儀式\n\n<b>需時：</b> 5 分鐘\n\n1. 步驟一\n2. 步驟二\n</callout>\n',
    );
    expect(parseNewsletterMarkdown(body).map((b) => b.type)).toEqual(["heading", "callout"]);
  });

  it("巢狀清單縮排在項目底下", () => {
    const body = blocksToNewsletterBody([
      block("bulleted_list_item", { rich_text: [rt("父")] }, [
        block("bulleted_list_item", { rich_text: [rt("子")] }),
      ]),
    ]);
    expect(body).toBe("- 父\n  - 子\n");
  });

  it("開頭的「預覽文字：」段落拿掉，內文其他地方的不動", () => {
    const preview = p([rt("預覽文字：", { bold: true }), rt(" 累的時候，先陪五分鐘。")]);
    const body = blocksToNewsletterBody([preview, h2("本期一句話"), p("累的時候，先陪五分鐘。")]);
    expect(body).toBe("## 本期一句話\n\n累的時候，先陪五分鐘。\n");
    const later = blocksToNewsletterBody([h2("本期一句話"), p("預覽文字：不是開頭")]);
    expect(later).toBe("## 本期一句話\n\n預覽文字：不是開頭\n");
  });

  it("不支援的區塊型別直接報錯，不默默丟字", () => {
    expect(() => blocksToNewsletterBody([block("image", {})])).toThrow(/不支援/);
  });

  it("既有 9 期的 body 都能被網站 parser 解析（格式基準）", () => {
    for (const issue of NEWSLETTERS) {
      expect(parseNewsletterMarkdown(issue.body).length).toBeGreaterThan(0);
    }
  });
});

describe("頁面屬性", () => {
  it("title 前面加上頁面 emoji，publishedAt 用期別日期，slug 用發送日", () => {
    const c = candidateFromPage(page({ topic: "「等一下喔」", icon: "🚗" }), [h2("本期一句話")]);
    expect(c).toMatchObject({
      slug: "2099-01-02",
      title: "🚗 「等一下喔」",
      publishedAt: "2026-11-16",
      description: "主旨文字",
      status: "已審",
    });
  });

  it("主題本身已有 emoji 時不重複加", () => {
    const c = candidateFromPage(page({ topic: "🚗 已有", icon: "🚗" }), [p("x")]);
    expect("error" in c ? "" : c.title).toBe("🚗 已有");
  });

  it("slug 屬性有值時優先使用", () => {
    expect(deriveSlug(page({ slug: "custom-slug" }))).toBe("custom-slug");
    expect(deriveSlug(page({ slug: "  " }))).toBe("2099-01-02");
  });

  it("缺少發送日又沒有 slug 屬性 → 視為錯誤", () => {
    const c = candidateFromPage(page({ sendDate: null }), [p("x")]);
    expect(c).toEqual({ error: { kind: "missing-date" } });
  });

  it("沒有期別日期時 publishedAt 退回發送日", () => {
    const c = candidateFromPage(page({ issueDate: null }), [p("x")]);
    expect("error" in c ? "" : c.publishedAt).toBe("2099-01-02");
  });
});

describe("挑選與合併", () => {
  it("只收已審、已發，略過待審與空狀態", () => {
    const plan = planNewsletterSync(
      [
        candidate({ slug: "2099-01-02", status: "已審", title: "A" }),
        candidate({ slug: "2026-11-20", status: "已發", title: "B" }),
        candidate({ slug: "2026-11-13", status: "待審", title: "C" }),
        candidate({ slug: "2026-11-24", status: null, title: "D" }),
      ],
      [],
    );
    expect(plan.added.map((c) => c.slug)).toEqual(["2099-01-02", "2026-11-20"]);
    expect(plan.skipped.map((s) => s.reason.kind)).toEqual(["status", "status"]);
  });

  it("statuses 可自訂收錄狀態", () => {
    const plan = planNewsletterSync([candidate({ status: "已發" })], [], { statuses: ["已發"] });
    expect(plan.added).toHaveLength(1);
    const none = planNewsletterSync([candidate({ status: "已審" })], [], { statuses: ["已發"] });
    expect(none.added).toHaveLength(0);
  });

  it("既有期數不重複新增：slug 相同或標題（去 emoji）相同", () => {
    const existing = [
      { slug: "2026-10-28", title: "⏱️ 「你已經試了 20 秒囉」", publishedAt: "2026-10-28", description: "", body: "" },
      { slug: "2026-11-06", title: "🧩 舊", publishedAt: "2026-11-06", description: "", body: "" },
    ];
    const plan = planNewsletterSync(
      [
        // Notion 上這期發送日是 10-27，但網站 slug 是 10-28
        candidate({ slug: "2026-10-27", title: "⏱️ 「你已經試了 20 秒囉」" }),
        candidate({ slug: "2026-11-06", title: "🧩 改過標題" }),
        candidate({ slug: "2099-01-02", title: "🚗 新" }),
      ],
      existing,
    );
    expect(plan.added.map((c) => c.slug)).toEqual(["2099-01-02"]);
    expect(plan.skipped.map((s) => s.reason.kind)).toEqual(["existing", "existing"]);
  });

  it("titleKey 去掉開頭 emoji 與空白", () => {
    expect(titleKey("🏎️ 「你猜」")).toBe("「你猜」");
    expect(titleKey("⏱️ x")).toBe("x");
  });

  it("Notion 內 slug 重複直接報錯", () => {
    expect(() =>
      planNewsletterSync(
        [candidate({ slug: "2099-01-02", title: "A" }), candidate({ slug: "2099-01-02", title: "B" })],
        [],
      ),
    ).toThrow(/slug 重複/);
  });

  it("含【待補 的期數預設略過並警告；allowPlaceholders 才收", () => {
    const ph = candidate({ body: "## 主題\n\n🎧 車車故事：【待補集數】\n" });
    expect(hasPlaceholder(ph)).toBe(true);
    const plan = planNewsletterSync([ph], []);
    expect(plan.added).toHaveLength(0);
    expect(plan.skipped[0]?.reason.kind).toBe("placeholder");
    expect(plan.warnings.join("\n")).toContain("【待補");
    const allowed = planNewsletterSync([ph], [], { allowPlaceholders: true });
    expect(allowed.added).toHaveLength(1);
    expect(allowed.warnings.join("\n")).toContain("--allow-placeholders");
    expect(hasPlaceholder(candidate({ description: "【待補】" }))).toBe(true);
    expect(hasPlaceholder(candidate({ title: "【待補標題】" }))).toBe(true);
  });

  it("內文空白的期數略過", () => {
    const plan = planNewsletterSync([candidate({ body: "" })], []);
    expect(plan.added).toHaveLength(0);
    expect(plan.skipped[0]?.reason.kind).toBe("empty-body");
  });
});

describe("寫回 data/newsletters.ts", () => {
  const source = readFileSync(path.join(process.cwd(), "data/newsletters.ts"), "utf8");
  const a = {
    slug: "2099-01-02",
    title: "🚗 「等一下喔」",
    publishedAt: "2099-01-01",
    description: "下班回家累到只想說「等一下」？",
    body: '## 本期一句話\n\n<callout icon="🚗" color="blue_bg">\nx\n</callout>\n',
  };

  it("沒有新期時原樣返回", () => {
    expect(mergeNewslettersSource(source, [])).toBe(source);
  });

  it("新期加在末端，既有條目原文不動，格式與既有一致", () => {
    const merged = mergeNewslettersSource(source, [
      a,
      {
        slug: "2099-01-06",
        title: "🚗 「我我我……」",
        publishedAt: "2099-01-05",
        description: "孩子說話卡卡？",
        body: "## 本期一句話\n\n不催\n",
      },
    ]);
    const parsed = parseNewslettersSource(merged);
    expect(parsed.map((e) => e.slug)).toEqual([
      ...NEWSLETTERS.map((n) => n.slug),
      "2099-01-02",
      "2099-01-06",
    ]);
    for (const issue of NEWSLETTERS) {
      expect(merged).toContain(`    body: ${JSON.stringify(issue.body)},`);
    }
    expect(merged.startsWith(source.slice(0, source.indexOf("export const NEWSLETTERS")))).toBe(true);
    expect(merged).toContain(serializeNewsletter(a));
    expect(merged.endsWith("  },\n];\n")).toBe(true);
    expect(merged).not.toContain(",,");
  });

  it("較早的新期會插到中間，仍由舊到新", () => {
    const merged = mergeNewslettersSource(source, [
      { slug: "2026-10-25", title: "中間", publishedAt: "2026-10-25", description: "d", body: "b\n" },
    ]);
    const slugs = parseNewslettersSource(merged).map((e) => e.slug);
    expect(slugs.indexOf("2026-10-25")).toBe(slugs.indexOf("2026-10-23") + 1);
  });

  it("序列化格式符合檔案既有寫法", () => {
    const first = NEWSLETTERS[0]!;
    expect(source).toContain(serializeNewsletter(first));
  });
});
