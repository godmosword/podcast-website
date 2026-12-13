import type { Character } from "@/data/characters";
import type { Story } from "@/data/content";
import type { FaqItem } from "@/lib/json-ld";
import { getSiteUrl } from "@/lib/site-url";

const DEFAULT_AGE_RANGE = "約 3–7 歲";
const SOCIAL_COPY_PATTERN =
  /(\uD83D\uDC76|\uD83D\uDE97|希望大家|也可許願|留言告訴我們|IG|threads|FB).*/i;

function chars(text: string): string[] {
  return Array.from(text);
}

function clip(text: string, maxLength: number): string {
  const list = chars(text.trim());
  if (list.length <= maxLength) return text.trim();
  return `${list.slice(0, Math.max(1, maxLength - 1)).join("").trim()}…`;
}

function sentenceEnd(text: string): string {
  return /[。！？!?]$/.test(text) ? text : `${text}。`;
}

function cleanSummary(summary?: string): string {
  if (!summary) return "";
  return summary
    .replace(SOCIAL_COPY_PATTERN, "")
    .replace(/h\s*ttps?:\/\/\S+/gi, "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

const OPENING_BRACKETS = "《「『（(〈【";
const CLOSING_BRACKETS = "》」』）)〉】";

/**
 * 第一句：遇到句號、問號、驚嘆號才斷，但書名號、引號、括號裡的不算。
 * 以前直接 split，EP38「錄《收割機後面的小鳥在做什麼？》這一集…」被切成「錄《收割機後面的小鳥在做什麼」。
 */
export function firstSentence(text: string): string {
  let depth = 0;
  const list = chars(text);
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (OPENING_BRACKETS.includes(ch)) depth++;
    else if (CLOSING_BRACKETS.includes(ch)) depth = Math.max(0, depth - 1);
    else if (depth === 0 && /[。！？!?]/.test(ch)) return list.slice(0, i).join("").trim();
  }
  // 括號沒閉合（RSS 摘要打錯字）時退回舊規則：遇到第一個句尾就斷，不要整段吞下去。
  if (depth > 0) return text.split(/[。！？!?]/)[0]?.trim() ?? text.trim();
  return text.trim();
}

function compactSummaryPoint(story: Story): string {
  const cleaned = cleanSummary(story.summary);
  if (cleaned) {
    const firstChunk = firstSentence(cleaned) || cleaned;
    return sentenceEnd(clip(firstChunk, 40));
  }

  const vehicle = story.vehicle === "其他" ? "車車朋友" : story.vehicle;
  return `這一集用${vehicle}故事陪孩子理解${topicText(story)}。`;
}

function coreTitle(story: Story): string {
  return story.title.split("｜")[0]?.trim() || story.title;
}

function storyAgeRange(story: Story): string {
  return story.ageRange ?? DEFAULT_AGE_RANGE;
}

function topicText(story: Story): string {
  const tags = story.tags?.filter(Boolean) ?? [];
  if (tags.length > 0) return tags.slice(0, 2).join("、");
  return story.vehicle === "其他" ? "生活經驗" : story.vehicle;
}

export function storyDefinitionSummary(story: Story): string {
  const title = coreTitle(story);
  const ageRange = storyAgeRange(story);
  const topic = topicText(story);
  let point = compactSummaryPoint(story);

  let summary = `《${title}》是車車遊樂園第 ${story.ep} 集，${point}這一集適合${ageRange}親子共聽，家長可以陪孩子聊${topic}與故事裡的感受。`;

  while (chars(summary).length > 120 && chars(point).length > 22) {
    point = sentenceEnd(clip(point.replace(/[。！？!?]$/, ""), chars(point).length - 6));
    summary = `《${title}》是車車遊樂園第 ${story.ep} 集，${point}這一集適合${ageRange}親子共聽，家長可以陪孩子聊${topic}與故事裡的感受。`;
  }

  if (chars(summary).length < 80) {
    const extended = `${summary}聽完也可以一起回想最喜歡的角色和下一步。`;
    if (chars(extended).length <= 120) return extended;
  }

  return summary;
}

export function storyOutlineItems(story: Story): string[] {
  if (story.captions?.length) return story.captions;

  const items = [
    `本集主題：${coreTitle(story)}`,
    `故事重點：${cleanSummary(story.summary) || compactSummaryPoint(story)}`,
    `適合年齡：${storyAgeRange(story)}親子共聽`,
    `親子延伸：聊聊${topicText(story)}，也可以請孩子說說最想幫哪位角色。`,
  ];

  if (story.tags?.length) {
    items.splice(3, 0, `關鍵主題：${story.tags.slice(0, 3).join("、")}`);
  }

  return items;
}

/** 單集頁預設可見的精簡大綱（完整版留在收合區或機器語料）。 */
export function storyOutlinePreviewItems(
  story: Story,
  maxItems = 3,
): string[] {
  return storyOutlineItems(story).slice(0, maxItems);
}

/** 出場角色一行摘要，供收合區 summary 與預覽使用。 */
export function storyCharactersTeaser(characters: Character[]): string {
  if (characters.length === 0) {
    return "這一集以故事情境為主，聽完可以回到角色圖鑑認識更多車車朋友。";
  }

  const names = characters.slice(0, 3).map((character) => character.name);
  const nameText = names.join("、");
  if (characters.length <= 3) {
    return `本集出場：${nameText}`;
  }

  return `本集出場：${nameText} 等 ${characters.length} 位車車朋友`;
}

export function storyParentExtension(story: Story): {
  heading: string;
  prompts: string[];
} {
  const prompts = [
    `聽完後，可以問孩子：「故事裡哪個地方讓你最有感覺？」`,
    `如果孩子願意分享，再一起聊：「下次遇到${topicText(story)}時，我們可以怎麼做？」`,
  ];

  if (story.reflectionPrompt) {
    prompts.unshift(story.reflectionPrompt.child);
    prompts.push(story.reflectionPrompt.parentFollowUp);
  }

  return {
    heading: "家長可以這樣延伸",
    prompts,
  };
}

/** RSS show notes 末段的「聽完聊一聊」文字；無 familyActivity 回傳 null。 */
export function familyActivityShowNote(story: Story): string | null {
  const fa = story.familyActivity;
  if (!fa) return null;
  const lines = [`🏡 聽完聊一聊：${fa.question}`];
  if (fa.activity) {
    lines.push(`延伸小活動：${fa.activity}`);
  }
  return lines.join("\n");
}

/** RSS show notes 末段的樂園地圖深連結；無 zoneId 回傳 null。 */
export function storyZoneMapShowNote(story: Story): string | null {
  if (!story.zoneId) return null;
  return `📍 在樂園地圖上看：${getSiteUrl()}/adventures/${story.zoneId}`;
}

/**
 * 聽完可以聊什麼。以前會併進單集 FAQPage；單集頁已不再輸出看不到的 FAQPage。
 * 可見內容在「給爸媽：一起聊聊」。無 familyActivity 回傳 null。
 */
export function familyActivityFaq(story: Story): FaqItem | null {
  const fa = story.familyActivity;
  if (!fa) return null;
  const answerParts = [
    `聽完《${coreTitle(story)}》後，可以和孩子聊聊：「${fa.question}」`,
  ];
  if (fa.activity) {
    answerParts.push(`也可以一起做延伸小活動：${fa.activity}`);
  }
  return {
    question: "聽完這一集可以和孩子聊什麼？",
    answer: answerParts.join(""),
  };
}

/** 3 題模板化通用 FAQ；episodeFaq（若有）由 storyFaqs() 併在最前面。 */
function genericStoryFaqs(story: Story): FaqItem[] {
  return [
    {
      question: `這一集適合幾歲的孩子？`,
      answer: `《${coreTitle(story)}》適合${storyAgeRange(story)}親子共聽。若孩子年紀較小，建議由家長陪同看圖、停下來聊角色感受。`,
    },
    {
      question: `這一集在講什麼？`,
      answer: storyDefinitionSummary(story),
    },
    {
      question: `家長可以怎麼陪孩子聽？`,
      answer: `可以先一起看封面，再邊聽邊問孩子注意到哪台車、哪個表情或哪個選擇，最後用自己的生活經驗延伸${topicText(story)}。`,
    },
  ];
}

/**
 * 單集問答資料。單集頁不再把它輸出成 FAQPage（頁面上看不到這些題）。
 * 有 `episodeFaq`（sidecar，見 data/episode-faqs.ts）時放在最前面，
 * 其餘 3 題通用問答順序不變。`episodeFaq` 仍可進 llms-full。
 */
export function storyFaqs(story: Story): FaqItem[] {
  const generic = genericStoryFaqs(story);
  return story.episodeFaq ? [story.episodeFaq, ...generic] : generic;
}
