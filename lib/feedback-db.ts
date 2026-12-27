import { neon } from "@neondatabase/serverless";
import {
  canTransitionFeedbackStatus,
  FEEDBACK_DEFAULT_STATUS,
  isFeedbackId,
  type FeedbackKind,
  type FeedbackStatus,
} from "@/lib/feedback-schema";

export function isFeedbackDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/**
 * 公開查詢唯一允許外流的欄位；email／status／kind／needs_review 一律不得進入。
 * 公開 SQL 必須明確列欄位，禁止 SELECT *。
 */
export const FEEDBACK_PUBLIC_COLUMNS = [
  "id",
  "nickname",
  "message",
  "created_at",
] as const;

export type FeedbackPublicRow = {
  id: number | string;
  nickname: string;
  message: string;
  created_at: string | Date;
};

/** 公開 DTO：只有這四個欄位可以給前端。 */
export type FeedbackPublicDto = {
  id: number | string;
  nickname: string;
  message: string;
  createdAt: string;
};

export type FeedbackInsert = {
  nickname: string;
  email: string;
  message: string;
  kind: FeedbackKind;
  needsReview: boolean;
  consentVersion: string;
  consentedAt: Date;
};

const PUBLISHED_STATUS: FeedbackStatus = "published";

const DEFAULT_PUBLIC_LIMIT = 50;
const MAX_PUBLIC_LIMIT = 100;

/**
 * 只挑白名單欄位轉成公開 DTO；即使上游 row 夾帶 email 也不會被帶出去。
 */
export function toPublicDto(row: FeedbackPublicRow): FeedbackPublicDto {
  return {
    id: row.id,
    nickname: row.nickname,
    message: row.message,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL 未設定");
  }
  return url;
}

/** 公開牆查詢：明確欄位、只取 published、時間倒序。 */
export async function selectPublishedFeedbackRows(
  limit: number = DEFAULT_PUBLIC_LIMIT,
): Promise<FeedbackPublicRow[]> {
  const sql = neon(requireDatabaseUrl());
  const safeLimit = Math.min(
    MAX_PUBLIC_LIMIT,
    Math.max(1, Math.trunc(Number.isFinite(limit) ? limit : DEFAULT_PUBLIC_LIMIT)),
  );

  const rows = await sql`
    SELECT id, nickname, message, created_at
    FROM feedback_messages
    WHERE status = ${PUBLISHED_STATUS}
    ORDER BY created_at DESC
    LIMIT ${safeLimit}
  `;

  return rows as unknown as FeedbackPublicRow[];
}

/** 寫入留言：status 一律 pending，consent 版本與時間由呼叫端（server）給。 */
export async function insertFeedbackMessage(input: FeedbackInsert): Promise<void> {
  const sql = neon(requireDatabaseUrl());
  await sql`
    INSERT INTO feedback_messages (
      nickname, email, message, kind, status, needs_review,
      consent_version, consented_at
    )
    VALUES (
      ${input.nickname},
      ${input.email},
      ${input.message},
      ${input.kind},
      ${FEEDBACK_DEFAULT_STATUS},
      ${input.needsReview},
      ${input.consentVersion},
      ${input.consentedAt.toISOString()}
    )
  `;
}

/** Email 確認頁可顯示的欄位；email 一律不查。 */
export const FEEDBACK_MODERATION_VIEW_COLUMNS = [
  "id",
  "nickname",
  "message",
  "status",
  "needs_review",
  "created_at",
] as const;

type FeedbackModerationViewRow = FeedbackPublicRow & {
  status: FeedbackStatus;
  needs_review: boolean;
};

export type FeedbackModerationViewDto = {
  id: string;
  nickname: string;
  message: string;
  status: FeedbackStatus;
  needsReview: boolean;
  createdAt: string;
};

/** 讀單筆留言（任何狀態）；只給驗過簽章的確認頁用。id 不合法或查無資料回 null。 */
export async function selectFeedbackForEmailModeration(
  id: string,
): Promise<FeedbackModerationViewDto | null> {
  if (!isFeedbackId(id)) return null;
  const sql = neon(requireDatabaseUrl());
  const rows = (await sql`
    SELECT id, nickname, message, status, needs_review, created_at
    FROM feedback_messages
    WHERE id = ${id}::bigint
  `) as unknown as FeedbackModerationViewRow[];

  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    nickname: row.nickname,
    message: row.message,
    status: row.status,
    needsReview: Boolean(row.needs_review),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export type FeedbackEmailModerationResult =
  | {
      ok: true;
      outcome: "updated" | "unchanged";
      previousStatus: FeedbackStatus;
      status: FeedbackStatus;
    }
  | {
      ok: false;
      reason: "not_found" | "invalid_transition";
      currentStatus?: FeedbackStatus;
    };

/** 條件更新撲空（別人同時在改）時，最多寫幾次。 */
const MAX_MODERATION_WRITES = 2;

/**
 * 把單筆留言改成 published 或 hidden；已是目標狀態時回 unchanged、不寫入。
 *
 * `expectedStatus` 是審核者在畫面上看到的狀態。實際狀態已經不同時回衝突，
 * 否則一直開著的舊分頁會把別人剛隱藏的留言又放回公開牆。
 */
export async function moderateFeedbackByEmailLink(
  id: string,
  target: "published" | "hidden",
  expectedStatus?: FeedbackStatus,
): Promise<FeedbackEmailModerationResult> {
  if (!isFeedbackId(id)) return { ok: false, reason: "not_found" };
  const sql = neon(requireDatabaseUrl());

  for (let writes = 0; ; writes += 1) {
    const [current] = (await sql`
      SELECT status
      FROM feedback_messages
      WHERE id = ${id}::bigint
    `) as unknown as { status: FeedbackStatus }[];

    if (!current) return { ok: false, reason: "not_found" };
    const { status } = current;
    if (status === target) {
      return { ok: true, outcome: "unchanged", previousStatus: status, status };
    }
    if (
      writes >= MAX_MODERATION_WRITES ||
      (expectedStatus !== undefined && status !== expectedStatus) ||
      !canTransitionFeedbackStatus(status, target)
    ) {
      return { ok: false, reason: "invalid_transition", currentStatus: status };
    }

    const updated = (await sql`
      UPDATE feedback_messages
      SET status = ${target}
      WHERE id = ${id}::bigint AND status = ${status}
      RETURNING status
    `) as unknown as { status: FeedbackStatus }[];
    if (updated.length > 0) {
      return { ok: true, outcome: "updated", previousStatus: status, status: target };
    }
  }
}
