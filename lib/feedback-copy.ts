/**
 * 留言牆公開頁文案（非法務）。情感句依使用者指定斷行；欄位說明只當 label。
 */

export const FEEDBACK_PAGE_TITLE = "留言給馬米跟Bonbon";

export const FEEDBACK_HERO_SRC = "/feedback/hero.jpg";

export const FEEDBACK_HERO_ALT = "Bonbon 穿著綠色帽T，開著藍色卡丁車在遊樂園賽道上";

/** 正規化後的正方形邊長；OG 與 `<img>` width／height 共用。 */
export const FEEDBACK_HERO_SIZE = 1400;

export const FEEDBACK_PAGE_DESCRIPTION =
  "告訴我們你最想說的話，也歡迎許願下一集想聽什麼。留言經審核後才會公開。";

export const FEEDBACK_PAGE_TITLE_ID = "feedback-page-title";

export const FEEDBACK_INVITE_CHILD =
  "嗨嗨，謝謝你來聽故事！\n告訴我們你最想說的話，也歡迎許願下一集想聽什麼。";

/** textarea id，給 label htmlFor 與測試定位。 */
export const FEEDBACK_MESSAGE_FIELD_ID = "feedback-message";

export const FEEDBACK_NICKNAME_LABEL = "暱稱";

export const FEEDBACK_EMAIL_LABEL = "信箱（選填）";

export const FEEDBACK_MESSAGE_LABEL = "留言";

export const FEEDBACK_SUBMIT_LABEL = "我要留言";

export const FEEDBACK_PARENT_CONSENT_LABEL = "我是家長／監護人並代為填寫";

export const FEEDBACK_PARENT_NOTE =
  "請不要填孩子的真實姓名、學校或聯絡方式。暱稱和留言通過審核後可能公開；信箱不會公開，只用來聯絡和防止濫用。";

export const FEEDBACK_PARENT_REQUIRED =
  "請先勾選「我是家長／監護人並代為填寫」，才能送出。";

export const FEEDBACK_SUCCESS =
  "馬米收到了。看過以後會貼上牆，不會馬上出現喔。";

export const FEEDBACK_ERROR = "送出失敗，請再試一次。";

export const FEEDBACK_UNAVAILABLE =
  "站內留言暫時無法使用，請改用下方 email 留言。";

export const FEEDBACK_VALIDATION_ERROR = "請檢查必填欄位與信箱格式。";

export const FEEDBACK_RATE_LIMITED = "留言有點多，請稍後再試。";

export const FEEDBACK_MAILTO_LINK = "用 email 留言";

export const FEEDBACK_LOADING_LABEL = "正在準備留言牆…";

export const FEEDBACK_WALL_HEADING = "大家的留言";

export const FEEDBACK_WALL_COUNT = (count: number): string => `共 ${count} 則留言`;

export const FEEDBACK_TOO_FAST = "再檢查一下留言內容，然後重新送出。";

export const FEEDBACK_CHAR_REMAINING = (n: number): string => `還可以寫 ${n} 字`;
