export const FEEDBACK_HONEYPOT_FIELD = "website";
export const FEEDBACK_STARTED_AT_FIELD = "startedAt";
export const FEEDBACK_MIN_FILL_MS = 3000;

/**
 * 家長／監護人確認。只當送出門檻：表單勾選送出 "on"，JSON 為 true。
 * 不寫進資料庫，也不新增個人資料欄位。
 */
export const FEEDBACK_PARENT_FIELD = "parentGuardian";

export function isParentGuardianConfirmed(value: unknown): boolean {
  return value === "on" || value === true;
}

export type FeedbackActionState = {
  status: "idle" | "success" | "error" | "unavailable";
  message: string;
};

export const FEEDBACK_ACTION_IDLE: FeedbackActionState = {
  status: "idle",
  message: "",
};
