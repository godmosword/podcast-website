import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import FeedbackModerateActions from "@/components/feedback/FeedbackModerateActions";
import {
  selectFeedbackForEmailModeration,
  type FeedbackModerationViewDto,
} from "@/lib/feedback-db";
import {
  signFeedbackEmailLink,
  verifyFeedbackEmailLink,
  type FeedbackEmailLinkPayload,
} from "@/lib/feedback-moderation-token";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "留言審核確認",
  robots: { index: false, follow: false, nocache: true },
  // 網址帶簽章，等同審核權限，不能經 Referer 流出去。
  referrer: "no-referrer",
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const INVALID_LINK_TEXT = "這個審核連結無效，可能已被修改或不完整。";

const LINK_ERROR_TEXT = {
  not_configured: "審核功能尚未設定完成，請聯絡網站管理者。",
  malformed: INVALID_LINK_TEXT,
  bad_signature: INVALID_LINK_TEXT,
  expired: "這個審核連結已超過 7 天效期。",
} as const;

const taipeiDateTime = new Intl.DateTimeFormat("zh-TW", {
  timeZone: "Asia/Taipei",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1 className={styles.title}>留言審核確認</h1>
        {children}
        <p className={styles.footer}>
          <Link href="/feedback" className={styles.link}>
            前往留言牆
          </Link>
        </p>
      </main>
    </div>
  );
}

function Notice({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <Shell>
      <section className={styles.card}>
        <p className={styles.errorText}>{text}</p>
        {children}
      </section>
    </Shell>
  );
}

function LinkError({ reason }: { reason: keyof typeof LINK_ERROR_TEXT }) {
  const text = LINK_ERROR_TEXT[reason];
  // 後台用同一個密語：沒設定時後台也打不開，不給連結。
  if (reason === "not_configured") return <Notice text={text} />;
  return (
    <Notice text={text}>
      <p className={styles.hint}>請改到後台處理，或請網站管理者重新寄送通知信。</p>
      <Link href="/studio/feedback" className={styles.link}>
        前往留言審核後台
      </Link>
    </Notice>
  );
}

type LoadResult =
  | { ok: true; message: FeedbackModerationViewDto | null }
  | { ok: false };

async function loadMessage(id: string): Promise<LoadResult> {
  try {
    return { ok: true, message: await selectFeedbackForEmailModeration(id) };
  } catch (error) {
    // 只記錯誤種類：錯誤訊息可能帶連線字串。
    console.error(
      "[feedback-moderate] 讀取留言失敗",
      error instanceof Error ? error.name : "unknown",
    );
    return { ok: false };
  }
}

function MessageCard({
  message,
  link,
}: {
  message: FeedbackModerationViewDto;
  link: FeedbackEmailLinkPayload;
}) {
  const { id, exp, action } = link;
  const createdAt = taipeiDateTime.format(new Date(message.createdAt));
  const expiresAt = taipeiDateTime.format(new Date(exp * 1000));

  return (
    <Shell>
      <section className={styles.card} aria-label={`留言 #${message.id}`}>
        <p className={styles.meta}>
          留言 #{message.id}・<time dateTime={message.createdAt}>{createdAt}</time>（台北時間）
        </p>
        {message.needsReview ? (
          <p className={styles.piiFlag}>可能含個人資料，請確認後再核准</p>
        ) : null}
        <p className={styles.nickname}>{message.nickname}</p>
        <p className={styles.message}>{message.message}</p>

        <FeedbackModerateActions
          id={id}
          exp={exp}
          intent={action}
          approve={{
            action: "published",
            sig: signFeedbackEmailLink({ id, action: "published", exp }),
          }}
          hide={{ action: "hidden", sig: signFeedbackEmailLink({ id, action: "hidden", exp }) }}
          currentStatus={message.status}
        />
        <p className={styles.hint}>這個連結在 {expiresAt}（台北時間）前有效。</p>
      </section>
    </Shell>
  );
}

/**
 * 通知信按鈕打開的確認頁。只驗簽、只讀：信箱的安全掃描會預先打開連結，
 * 真正的寫入要等審核者按下按鈕，由 `POST /api/feedback/moderate` 處理。
 */
export default async function FeedbackModeratePage({ searchParams }: PageProps) {
  const { id, action, exp, sig } = await searchParams;
  const link = verifyFeedbackEmailLink({ id, action, exp, sig });
  if (!link.ok) return <LinkError reason={link.reason} />;

  const loaded = await loadMessage(link.payload.id);
  if (!loaded.ok) return <Notice text="目前無法讀取留言，請稍後再試。" />;
  if (!loaded.message) return <Notice text="這則留言已不存在（可能已被刪除）。" />;
  return <MessageCard message={loaded.message} link={link.payload} />;
}
