import type { ParentGuide } from "@/lib/geo/geo-content-contract";
import type { FamilyActivity } from "../family-activities";

/**
 * 一集故事的英文文案。**寫進 `stories.ts` 就代表已審**，草稿不要放進去。
 * 文案不是逐字翻譯：讀完整份字幕後，用自然英文重寫給家長看。
 */
export type EnglishStoryEntry = {
  slug: string;
  /** 主標，不含集數與站名。 */
  title: string;
  /** 主標下一行，沒有就不填。 */
  subtitle?: string;
  /** 故事卡上的一句話，寫給家長：什麼時候適合聽這一集。 */
  blurb: string;
  /** 單集頁「About this story」。不透露結局。 */
  about: string;
  /** 「Talk about it together」給孩子的提問。第一題也用在聽完畫面。 */
  questions: readonly [string, ...string[]];
  /** 給家長的延伸，不含開頭的「For parents:」。 */
  forParents: string;
  /** 有翻頁插圖的集數寫每一幕（`outline`）；只有封面的集數挑重點（`keyScenes`）。 */
  scenes: { kind: "outline" | "keyScenes"; lines: readonly string[] };
  /** 親子小活動與家長指引。中文有、英文還沒寫時，英文頁不顯示那一塊。 */
  familyActivity?: FamilyActivity;
  parentGuide?: ParentGuide;
  /** 審定日期 `YYYY-MM-DD`，sitemap 的 lastmod 用它。 */
  reviewedOn: string;
  /**
   * 審稿當時的中文標題與字幕指紋，用 `npm run en:source-hash -- ep-4` 產生。
   * 中文之後改過，指紋就對不上，`staleEnglishStories()` 會列出來。
   */
  sourceHash: string;
};
