import { z } from "zod";

/** 留言狀態：先審後發，hidden 為撤下但保留統計。 */
export const FEEDBACK_STATUSES = ["pending", "published", "hidden"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

/** 留言類型：由 server 判定，不採信 client。 */
export const FEEDBACK_KINDS = ["general", "story_request"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

/** INSERT 預設值：一律 pending + general。 */
export const FEEDBACK_DEFAULT_STATUS: FeedbackStatus = "pending";
export const FEEDBACK_DEFAULT_KIND: FeedbackKind = "general";

/**
 * 狀態機：pending → published → hidden，且 hidden 可回 published 或退回待審。
 * 已公開的留言不能直接跳回 pending（要先隱藏，公開牆才會立即撤下）。
 * 後台與 Email 審核共用這一份。
 */
const ALLOWED_STATUS_TRANSITIONS: Record<
  FeedbackStatus,
  readonly FeedbackStatus[]
> = {
  pending: ["pending", "published", "hidden"],
  published: ["published", "hidden"],
  hidden: ["hidden", "published", "pending"],
};

export function canTransitionFeedbackStatus(
  from: FeedbackStatus,
  to: FeedbackStatus,
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}

/** 留言 id：十進位數字字串、不補零（BIGSERIAL 可能超過 JS 安全整數，不轉 number）。 */
export function isFeedbackId(value: unknown): value is string {
  return typeof value === "string" && /^(?:0|[1-9]\d{0,18})$/.test(value);
}

const FEEDBACK_NICKNAME_MAX = 40;
export const FEEDBACK_MESSAGE_MAX = 200;

export const feedbackBodySchema = z
  .object({
    nickname: z
      .string()
      .trim()
      .min(1, "請填暱稱")
      .max(FEEDBACK_NICKNAME_MAX, "暱稱太長"),
    // email 選填（回覆與濫用防治用），但永不公開。空字串寫入 DB 以符合 NOT NULL。
    email: z.preprocess(
      (value) => (typeof value === "string" ? value.trim().toLowerCase() : ""),
      z.union([z.literal(""), z.email("Email 格式不正確")]),
    ),
    message: z
      .string()
      .trim()
      .min(1, "請寫下留言")
      .max(FEEDBACK_MESSAGE_MAX, "留言太長"),
  })
  // 政策版本與同意時間一律由 server 寫入，這裡不接受 client 欄位。
  .strip();
