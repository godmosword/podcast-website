/** 全站聯絡信箱（許願／合作邀約）。單一資料源，勿各處硬刻。 */
export const CONTACT_EMAIL = "carcarplayground@gmail.com";

/**
 * 產生「寫信許願」mailto 連結（樂園地圖未開放島用）。
 * 這只是開寄信軟體，沒有登記任何通知，所以不叫「通知我開幕」（看板 2-3）。
 */
export function wishMailto(label: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`許願｜${label}`)}`;
}

/** 頁尾／全站「聯絡我們」連結（表單 URL 或 mailto）。 */
export function contactHref(): string {
  const formUrl = process.env.NEXT_PUBLIC_CONTACT_FORM_URL?.trim();
  if (formUrl) return formUrl;
  return `mailto:${CONTACT_EMAIL}`;
}

/**
 * 選單底部「留言」入口（`SiteNavBar` 抽屜）。與 `contactHref()` 刻意分開：
 * 「聯絡我們」是頁尾的一般聯絡管道，「留言」是站內 `/feedback` 留言牆。
 * **恆有目的地**（頁面本身），不再被 `NEXT_PUBLIC_FEEDBACK_FORM_URL` 覆寫。
 * SiteHeader「留言給我」圓鈕仍走該 env，未設定就不渲染。
 */
export function feedbackHref(): string {
  return "/feedback";
}

type FeedbackMailtoDraft = {
  nickname?: string;
  message?: string;
};

/**
 * 表單備援 mailto。無草稿時只帶主旨；有暱稱／正文時一併帶入，避免關站態重打。
 * 不把信箱寫進 URL。
 */
export function feedbackMailtoHref(draft?: FeedbackMailtoDraft): string {
  const subject = encodeURIComponent("留言給車車遊樂園");
  const nickname = draft?.nickname?.trim() ?? "";
  const message = draft?.message?.trim() ?? "";
  if (!nickname && !message) {
    return `mailto:${CONTACT_EMAIL}?subject=${subject}`;
  }

  const lines = [nickname ? `暱稱：${nickname}` : "", message].filter(Boolean);
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${encodeURIComponent(lines.join("\n\n"))}`;
}

/** 是否為外連（http/https）；mailto 等不算外連。 */
export function isContactExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
