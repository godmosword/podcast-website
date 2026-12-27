import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  isFeedbackDbConfigured,
  moderateFeedbackByEmailLink,
  type FeedbackEmailModerationResult,
} from "@/lib/feedback-db";
import {
  isFeedbackEmailLinkConfigured,
  verifyFeedbackEmailLink,
} from "@/lib/feedback-moderation-token";
import { FEEDBACK_STATUSES, type FeedbackStatus } from "@/lib/feedback-schema";
import { isSameOriginRequest } from "@/lib/studio-feedback-auth";

export const dynamic = "force-dynamic";

const RESPONSE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

const LINK_ERROR_STATUS = {
  not_configured: 503,
  malformed: 400,
  bad_signature: 401,
  expired: 410,
} as const;

function fail(
  status: number,
  reason: string,
  extra: { currentStatus?: FeedbackStatus } = {},
): NextResponse {
  return NextResponse.json(
    { ok: false, reason, ...extra },
    { status, headers: RESPONSE_HEADERS },
  );
}

function isJsonRequest(request: Request): boolean {
  const mediaType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

function isExpectedStatus(value: unknown): value is FeedbackStatus | undefined {
  return value === undefined || (FEEDBACK_STATUSES as readonly unknown[]).includes(value);
}

/** 只記錯誤種類：錯誤訊息可能帶連線字串或留言內容。 */
function logFailure(step: string, error: unknown): void {
  console.error(
    `[feedback-moderate] ${step} 失敗`,
    error instanceof Error ? error.name : "unknown",
  );
}

function revalidateWall(): void {
  try {
    revalidatePath("/feedback");
  } catch (error) {
    // 公開牆本來就不快取，這只是保險；失敗不影響已經寫入的結果。
    logFailure("revalidate", error);
  }
}

/**
 * `POST /api/feedback/moderate`：Email 審核連結的確認頁按下按鈕後才會打到這裡。
 * 刻意不匯出 GET：信箱的安全掃描會預先打開信裡的連結，GET 不能改任何資料。
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isFeedbackEmailLinkConfigured()) return fail(503, "not_configured");
  if (!isFeedbackDbConfigured()) return fail(503, "db_unavailable");
  if (!isSameOriginRequest(request)) return fail(403, "cross_origin");
  if (!isJsonRequest(request)) return fail(400, "unsupported_media_type");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json");
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const link = verifyFeedbackEmailLink({
    ...input,
    exp: typeof input.exp === "number" ? String(input.exp) : input.exp,
  });
  if (!link.ok) return fail(LINK_ERROR_STATUS[link.reason], link.reason);
  if (!isExpectedStatus(input.expectedStatus)) return fail(400, "malformed");

  const { id, action } = link.payload;
  let result: FeedbackEmailModerationResult;
  try {
    result = await moderateFeedbackByEmailLink(id, action, input.expectedStatus);
  } catch (error) {
    logFailure("db", error);
    return fail(503, "db_error");
  }

  if (!result.ok) {
    if (result.reason === "not_found") return fail(404, "not_found");
    return fail(409, result.reason, { currentStatus: result.currentStatus });
  }

  revalidateWall();
  const { outcome, status, previousStatus } = result;
  return NextResponse.json(
    { ok: true, outcome, id, status, previousStatus },
    { headers: RESPONSE_HEADERS },
  );
}
