import type { ParentArticleBlock } from "./parent-articles";

/**
 * 育兒文章的網站編輯版：把一句一行的原文整理成段落、小標題與引言。
 *
 * `data/parent-articles.ts` 的 `blocks` 一律保留方格子原文（同步與測試靠它對照），
 * 改寫只寫在這裡，`lib/parents/parent-articles.ts` 顯示時才換上，所以同步不會蓋掉。
 * 沒有列在這裡的文章照原文顯示。改寫文字要先請作者看過才上官網。
 * 方格子原文日後若有修改，這裡不會自動跟著改。
 */
export type ParentArticleEdit = {
  /** 標題下的引言，一兩句，從原文整理。 */
  readonly lede: string;
  readonly blocks: readonly ParentArticleBlock[];
};

export const PARENT_ARTICLE_EDITS: Readonly<Record<string, ParentArticleEdit>> = {
  "vision-care-1": {
    lede: "如果孩子常歪頭、瞇眼，或家裡有高度近視，可以提早帶孩子做檢查。",
    blocks: [
      {
        type: "paragraph",
        text: "我的孩子因為先天性單眼散光，容易產生視差。從2歲開始，我就發現他有時候會歪著頭看東西，再加上我和先生都是高度近視，所以一直都有帶他到眼科追蹤。一直追蹤到4歲，醫生確認是先天性單眼散光。",
      },
      { type: "heading", level: 2, text: "第一次視力檢查" },
      {
        type: "paragraph",
        text: "左眼1.0、右眼0.7。醫生表示可以先觀察，也可以配眼鏡。",
      },
      { type: "heading", level: 2, text: "半年後，第二次檢查" },
      {
        type: "paragraph",
        text: "左眼1.0、右眼0.6，右眼又退步了。醫生建議開始配戴眼鏡加遮眼，每天遮眼罩2小時，讓右眼多練習出力。",
      },
      { type: "heading", level: 2, text: "再三個月後，第三次檢查" },
      {
        type: "paragraph",
        text: "左眼1.2、右眼1.2 🎉 醫生說眼鏡對他有幫助，建議繼續配戴，遮眼時間改成每天1小時。",
      },
      {
        type: "paragraph",
        text: "雖然視力已經恢復1.2，但還需要一點時間持續強化右眼。等下次返診能維持好視力，就能停止遮眼，也有機會不戴眼鏡。",
      },
      { type: "heading", level: 2, text: "想提醒爸爸媽媽" },
      {
        type: "paragraph",
        text: "我們家孩子因為眼睛的先天條件比較不好，所以更需要靠後天持續追蹤與治療。分享這段經驗，是想提醒爸爸媽媽：如果發現孩子常歪頭、瞇眼、靠很近看，或是家裡有高度近視、散光等家族史，可以提早帶孩子做檢查。",
      },
      {
        type: "paragraph",
        text: "現在的醫療很進步，只要把握黃金治療期，很多問題都有機會改善。希望每個孩子都能擁有清楚又健康的視力❤️",
      },
    ],
  },
};
