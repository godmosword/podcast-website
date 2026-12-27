"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FeedbackEmailLinkAction } from "@/lib/feedback-moderation-token";
import type { FeedbackStatus } from "@/lib/feedback-schema";
import styles from "./FeedbackModerateActions.module.css";

type Token = { action: FeedbackEmailLinkAction; sig: string };

type Props = {
  id: string;
  exp: number;
  /** 從信裡點進來的動作；對應的按鈕排第一、用主要樣式。 */
  intent: FeedbackEmailLinkAction;
  approve: Token;
  hide: Token;
  currentStatus: FeedbackStatus;
};

type ModerateResponse = {
  ok?: boolean;
  outcome?: "updated" | "unchanged";
  status?: FeedbackStatus;
  /** 409 才有：留言實際的狀態。 */
  currentStatus?: FeedbackStatus;
};

type Notice = { tone: "success" | "error"; text: string; studioLink?: boolean };
type ModerationReply = { notice: Notice; status?: FeedbackStatus };

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  pending: "待審",
  published: "已上牆",
  hidden: "已隱藏",
};

const BUTTON_LABEL: Record<FeedbackEmailLinkAction, string> = {
  published: "確認核准上牆",
  hidden: "確認隱藏",
};

const DONE_TEXT: Record<FeedbackEmailLinkAction, string> = {
  published: "已核准上牆。",
  hidden: "已隱藏，不會出現在留言牆。",
};

const UNCHANGED_TEXT = "這則留言原本就已經是這個狀態，沒有變更。";
const RETRY_TEXT = "目前無法更新，請稍後再試。";
/** 沒收到回應時可能其實已經寫入；同一個動作重送不會重複寫。 */
const NO_REPLY_TEXT = "沒有收到結果，請再按一次確認。";
const INVALID_TEXT = "連結無效。請回到通知信重新點一次按鈕。";
const REQUEST_TIMEOUT_MS = 15_000;

const ERROR_TEXT: Partial<Record<number, string>> = {
  400: INVALID_TEXT,
  401: INVALID_TEXT,
  403: "請直接從通知信的連結開啟此頁。",
  404: "這則留言已不存在。",
  409: "留言狀態已被其他人變更，請重新整理頁面。",
  410: "連結已過期，請改到後台處理。",
};

function failure(text: string): ModerationReply {
  return { notice: { tone: "error", text } };
}

async function toReply(res: Response): Promise<ModerationReply> {
  if (!res.ok && res.status !== 409) {
    const { notice } = failure(ERROR_TEXT[res.status] ?? RETRY_TEXT);
    return { notice: { ...notice, studioLink: res.status === 410 } };
  }

  const payload = (await res.json()) as ModerateResponse;
  if (!res.ok) {
    const latest = payload.currentStatus;
    if (!latest) return failure(ERROR_TEXT[409] ?? RETRY_TEXT);
    const text = `另一位審核者已改成「${STATUS_LABEL[latest]}」，這次沒有更新。仍要變更請再按一次。`;
    return { ...failure(text), status: latest };
  }
  if (!payload.ok || (payload.status !== "published" && payload.status !== "hidden")) {
    return failure(RETRY_TEXT);
  }
  const text = payload.outcome === "unchanged" ? UNCHANGED_TEXT : DONE_TEXT[payload.status];
  return { notice: { tone: "success", text }, status: payload.status };
}

async function requestModeration(body: Record<string, unknown>): Promise<ModerationReply> {
  try {
    const res = await fetch("/api/feedback/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return await toReply(res);
  } catch {
    // 斷線、逾時，或回應不是 JSON（例如部署保護頁）：結果不明。
    return failure(NO_REPLY_TEXT);
  }
}

/** 打開時已經有人處理過：說明現況，以及再按會發生什麼事。 */
function handledHint(status: FeedbackStatus, intent: FeedbackEmailLinkAction): string | null {
  if (status === "pending") return null;
  if (status === intent) return `這則留言已經是「${STATUS_LABEL[status]}」，不用再按。`;
  return status === "hidden"
    ? `這則留言已處理為「已隱藏」，按「${BUTTON_LABEL.published}」會改成公開。`
    : `這則留言已處理為「已上牆」，按「${BUTTON_LABEL.hidden}」會從留言牆撤下。`;
}

export default function FeedbackModerateActions({
  id,
  exp,
  intent,
  approve,
  hide,
  currentStatus,
}: Props) {
  const [status, setStatus] = useState<FeedbackStatus>(currentStatus);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const liveRef = useRef<HTMLDivElement>(null);

  // 留言長的時候，結果會落在畫面下方，看起來像沒反應。
  useEffect(() => {
    if (notice) liveRef.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);

  async function submit({ action, sig }: Token): Promise<void> {
    setSubmitting(true);
    setNotice(null);
    // 一起送出畫面上的狀態：別人已經改過時，伺服器會擋下來，不會蓋掉對方的決定。
    const reply = await requestModeration({ id, action, exp, sig, expectedStatus: status });
    if (reply.status) setStatus(reply.status);
    setNotice(reply.notice);
    setSubmitting(false);
  }

  const tokens = intent === "published" ? [approve, hide] : [hide, approve];
  const hint = submitting ? "更新中…" : notice ? null : handledHint(status, intent);

  return (
    <div className={styles.panel}>
      <p className={styles.status}>
        目前狀態：<strong className={styles.badge}>{STATUS_LABEL[status]}</strong>
      </p>

      <div className={styles.actions}>
        {tokens.map((token) => {
          // 已經是這個狀態的動作也停用：同一位置補按一下不會有任何效果。
          const blocked = submitting || token.action === status;
          const primary = token.action === intent && status === "pending";
          return (
            <button
              key={token.action}
              type="button"
              className={`${styles.button} ${primary ? styles.primary : ""}`}
              // 不用 disabled：按下後按鈕一停用，鍵盤焦點會掉回頁首。
              aria-disabled={blocked}
              onClick={() => {
                if (!blocked) void submit(token);
              }}
            >
              {BUTTON_LABEL[token.action]}
            </button>
          );
        })}
      </div>

      {/* 所有說明都放在按鈕下面：文字出現或消失時按鈕不能移動，否則會按到相反的動作。 */}
      <div ref={liveRef} role="status" aria-live="polite" className={styles.live}>
        {hint ? <p className={styles.hint}>{hint}</p> : null}
        {notice ? (
          <p className={notice.tone === "success" ? styles.success : styles.error}>{notice.text}</p>
        ) : null}
        {notice?.studioLink ? (
          <Link href="/studio/feedback" className={styles.studioLink}>
            前往留言審核後台
          </Link>
        ) : null}
      </div>
    </div>
  );
}
