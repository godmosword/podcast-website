import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { isFeedbackId } from "@/lib/feedback-schema";

/**
 * 留言審核通知信裡的簽章連結（`/feedback/moderate?id&action&exp&sig`）。
 *
 * 連結由站外的寄信排程產生，兩邊要算出一樣的簽章。改動下面任何一項都會讓已寄出的信失效，
 * 排程腳本也要一起改（測試向量在 feedback-moderation-token.test.ts）：
 * - 金鑰：HMAC-SHA256(key = FEEDBACK_MODERATION_SECRET, message = KEY_PURPOSE) 的 32 bytes
 * - 內容：`v1.{id}.{action}.{exp}`，exp 是 Unix 秒
 * - 簽章：base64url(HMAC-SHA256(金鑰, 內容))，不補 `=`
 *
 * 和後台登入共用同一個密語，但衍生方式不同，兩邊的 token 不能互相冒用。
 */

export const FEEDBACK_EMAIL_LINK_ACTIONS = ["published", "hidden"] as const;
export type FeedbackEmailLinkAction = (typeof FEEDBACK_EMAIL_LINK_ACTIONS)[number];

/** 連結效期：7 天。 */
export const FEEDBACK_EMAIL_LINK_TTL_SEC = 7 * 24 * 60 * 60;
/** 容忍簽發端與驗證端的時鐘誤差。 */
const CLOCK_SKEW_SEC = 10 * 60;
const KEY_PURPOSE = "chechecar:feedback-email-link:v1";

const EXP_PATTERN = /^[1-9]\d{0,11}$/;
const SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export type FeedbackEmailLinkPayload = {
  id: string;
  action: FeedbackEmailLinkAction;
  /** Unix 秒 */
  exp: number;
};

export type FeedbackEmailLinkVerification =
  | { ok: true; payload: FeedbackEmailLinkPayload }
  | {
      ok: false;
      reason: "not_configured" | "malformed" | "bad_signature" | "expired";
    };

function readSecret(): string {
  return process.env.FEEDBACK_MODERATION_SECRET?.trim() ?? "";
}

function currentSec(): number {
  return Math.floor(Date.now() / 1000);
}

export function isFeedbackEmailLinkConfigured(): boolean {
  return readSecret().length > 0;
}

function deriveEmailLinkKey(): Buffer {
  const secret = readSecret();
  if (!secret) throw new Error("FEEDBACK_MODERATION_SECRET 未設定");
  return createHmac("sha256", secret).update(KEY_PURPOSE).digest();
}

export function buildFeedbackEmailLinkSigningInput({
  id,
  action,
  exp,
}: FeedbackEmailLinkPayload): string {
  return `v1.${id}.${action}.${exp}`;
}

export function signFeedbackEmailLink(payload: FeedbackEmailLinkPayload): string {
  return createHmac("sha256", deriveEmailLinkKey())
    .update(buildFeedbackEmailLinkSigningInput(payload))
    .digest("base64url");
}

/** 完整確認頁網址；`baseUrl` 不含尾斜線。 */
export function buildFeedbackEmailLinkUrl(
  baseUrl: string,
  input: { id: string; action: FeedbackEmailLinkAction; nowSec?: number },
): string {
  const exp = (input.nowSec ?? currentSec()) + FEEDBACK_EMAIL_LINK_TTL_SEC;
  const { id, action } = input;
  const params = new URLSearchParams({
    id,
    action,
    exp: String(exp),
    sig: signFeedbackEmailLink({ id, action, exp }),
  });
  return `${baseUrl}/feedback/moderate?${params}`;
}

function isEmailLinkAction(value: unknown): value is FeedbackEmailLinkAction {
  return (FEEDBACK_EMAIL_LINK_ACTIONS as readonly unknown[]).includes(value);
}

/** 只收字串：Next 的 searchParams 遇到重複參數會給陣列，一律當成格式錯誤。 */
function matches(value: unknown, pattern: RegExp): value is string {
  return typeof value === "string" && pattern.test(value);
}

/** 先驗簽、再判過期：偽造的連結只會知道簽章錯，問不到其他狀態。 */
export function verifyFeedbackEmailLink(
  input: { id?: unknown; action?: unknown; exp?: unknown; sig?: unknown },
  nowSec: number = currentSec(),
): FeedbackEmailLinkVerification {
  if (!isFeedbackEmailLinkConfigured()) return { ok: false, reason: "not_configured" };

  const { id, action, exp: rawExp, sig } = input;
  if (
    !isFeedbackId(id) ||
    !isEmailLinkAction(action) ||
    !matches(rawExp, EXP_PATTERN) ||
    !matches(sig, SIGNATURE_PATTERN)
  ) {
    return { ok: false, reason: "malformed" };
  }

  const exp = Number(rawExp);
  if (exp > nowSec + FEEDBACK_EMAIL_LINK_TTL_SEC + CLOCK_SKEW_SEC) {
    return { ok: false, reason: "malformed" };
  }

  const payload: FeedbackEmailLinkPayload = { id, action, exp };
  const expected = Buffer.from(signFeedbackEmailLink(payload), "base64url");
  const actual = Buffer.from(sig, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return { ok: false, reason: "bad_signature" };
  }

  if (exp <= nowSec) return { ok: false, reason: "expired" };
  return { ok: true, payload };
}
