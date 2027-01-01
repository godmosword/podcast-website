"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { ZoneId } from "@/data/universe-zones";
import type { WishCategory } from "@/lib/universe/zone-wish-schema";
import { parseWishContact } from "@/lib/universe/zone-wish-schema";
import Icon from "@/components/ui/Icon";
import styles from "./ZoneWishForm.module.css";

type Props = {
  zoneId: ZoneId;
  fallbackHref: string;
  onSubmitSuccess?: (result: { hasEmail: boolean; category: WishCategory }) => void;
};

type FormState = "loading" | "form" | "success" | "error" | "mailto";

export default function ZoneWishForm({ zoneId, fallbackHref, onSubmitSuccess }: Props) {
  const contactId = useId();
  const messageId = useId();
  const consentId = useId();
  const [state, setState] = useState<FormState>("loading");
  const [category, setCategory] = useState<WishCategory>("feature");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [parentConsent, setParentConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  /** 送出時有留 Email：只有這樣開幕時才寄得到信。 */
  const [leftEmail, setLeftEmail] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function probe() {
      try {
        const res = await fetch("/api/zone-wish", { method: "GET" });
        if (!res.ok) throw new Error("probe failed");
        const data = (await res.json()) as { available?: boolean };
        if (!cancelled) {
          setState(data.available ? "form" : "mailto");
        }
      } catch {
        if (!cancelled) setState("mailto");
      }
    }

    void probe();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = parseWishContact(contact);
    const trimmedMessage = message.trim();

    if (!parentConsent) return;
    if (category === "feature" && !parsed.email && !parsed.nickname) return;
    if (category === "story" && !trimmedMessage) return;

    setSubmitting(true);
    setState("form");

    try {
      const res = await fetch("/api/zone-wish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zoneId,
          category,
          parentConsent,
          ...(category === "story" ? { message: trimmedMessage } : {}),
          ...parsed,
        }),
      });

      if (res.status === 503) {
        setState("mailto");
        return;
      }

      if (!res.ok) {
        setState("error");
        return;
      }

      setLeftEmail(Boolean(parsed.email));
      setState("success");
      onSubmitSuccess?.({ hasEmail: Boolean(parsed.email), category });
    } catch {
      setState("error");
    } finally {
      setSubmitting(false);
    }
  }

  if (state === "loading") {
    return <p className={styles.hint}>載入中…</p>;
  }

  if (state === "mailto") {
    return (
      <a className={styles.mailtoBtn} href={fallbackHref}>
        <Icon name="mail" size={16} /> 寫信許願
      </a>
    );
  }

  if (state === "success") {
    return (
      <p className={styles.success}>
        {category === "story"
          ? "收到你的故事許願！"
          : leftEmail
            ? "收到你的許願！開幕時寄信告訴你"
            : "收到你的許願！"}
      </p>
    );
  }

  const isStory = category === "story";

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.segment} role="group" aria-label="許願類型">
        <button
          type="button"
          className={`${styles.segmentBtn} ${!isStory ? styles.segmentActive : ""}`}
          aria-pressed={!isStory}
          onClick={() => setCategory("feature")}
          disabled={submitting}
        >
          島嶼許願
        </button>
        <button
          type="button"
          className={`${styles.segmentBtn} ${isStory ? styles.segmentActive : ""}`}
          aria-pressed={isStory}
          onClick={() => setCategory("story")}
          disabled={submitting}
        >
          我想聽的車車故事
        </button>
      </div>

      {isStory ? (
        <>
          <label className={styles.srOnly} htmlFor={messageId}>
            想聽的車車故事
          </label>
          <textarea
            id={messageId}
            className={styles.textarea}
            placeholder="小朋友想聽什麼車車的故事呢？（例如：垃圾車半夜去哪裡？請勿填寫姓名、電話或地址）"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={submitting}
            required
            rows={3}
            maxLength={200}
          />
          <label className={styles.srOnly} htmlFor={contactId}>
            暱稱或 Email（選填）
          </label>
          <input
            id={contactId}
            className={styles.input}
            type="text"
            inputMode="text"
            autoComplete="nickname"
            placeholder="暱稱或 Email（選填）"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            disabled={submitting}
          />
        </>
      ) : (
        <>
          <label className={styles.srOnly} htmlFor={contactId}>
            暱稱或 Email
          </label>
          <input
            id={contactId}
            className={styles.input}
            type="text"
            inputMode="text"
            autoComplete="nickname"
            placeholder="暱稱或 Email"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            disabled={submitting}
            required
          />
        </>
      )}

      <label className={styles.consent} htmlFor={consentId}>
        <input
          id={consentId}
          className={styles.consentCheckbox}
          type="checkbox"
          checked={parentConsent}
          onChange={(e) => setParentConsent(e.target.checked)}
          disabled={submitting}
          required
        />
        <span>
          我是家長／照顧者，已閱讀並同意
          <Link href="/legal#privacy" aria-label="閱讀隱私說明">
            隱私說明
          </Link>
          ，同意提供以上資料以接收開幕通知（留 Email 才收得到）與需求統計
        </span>
      </label>

      <button
        className={styles.submit}
        type="submit"
        disabled={submitting || !parentConsent}
      >
        {submitting ? (
          "送出中…"
        ) : isStory ? (
          "送出故事許願"
        ) : (
          "送出島嶼許願"
        )}
      </button>
      <p className={styles.privacyNote}>
        留言僅用於節目製作與開幕通知，不會公開，也請不要留下孩子的個人資料。詳見{" "}
        <a className={styles.fallbackLink} href="/legal#privacy">
          隱私說明
        </a>
      </p>
      {state === "error" ? (
        <p className={styles.error} role="alert">
          送出失敗，請再試一次；或直接{" "}
          <a className={styles.fallbackLink} href={fallbackHref}>
            寫信許願
          </a>
        </p>
      ) : null}
    </form>
  );
}
