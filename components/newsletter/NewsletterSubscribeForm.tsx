"use client";

import { useState, type FormEvent } from "react";
import { NEWSLETTER_HONEYPOT_FIELD } from "@/lib/subscribe/newsletter-subscribe";
import styles from "./NewsletterSubscribeForm.module.css";

const COPY = {
  success: "訂閱成功，之後會在信箱看到新的一期。",
  duplicate: "這個信箱已經訂閱過了。",
  invalid: "請填一個可以收信的電子信箱。",
  unavailable: "電子報訂閱暫時沒有開放，請稍後再試。",
  failed: "訂閱沒有送出，請稍後再試。",
} as const;

type NewsletterSubscribeFormProps = {
  /**
   * 伺服器判定的收件狀態（`isNewsletterSubscribeOpen`，送出端用同一個設定）。
   * 沒開放時不出 email 欄位：家長填完才被告知沒開，等於白填，也不該先收下信箱。
   */
  open: boolean;
};

export function NewsletterSubscribeForm({ open }: NewsletterSubscribeFormProps) {
  if (!open) {
    return (
      <section className={styles.form} aria-label="訂閱電子報">
        <p className={styles.lead}>電子報訂閱還沒開放。每一期都放在下面，隨時回來看。</p>
      </section>
    );
  }
  return <NewsletterSubscribeOpenForm />;
}

function NewsletterSubscribeOpenForm() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          [NEWSLETTER_HONEYPOT_FIELD]: String(data.get(NEWSLETTER_HONEYPOT_FIELD) ?? ""),
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; reason?: string; duplicate?: boolean };
      if (payload.ok && payload.duplicate) {
        setMessage(COPY.duplicate);
        return;
      }
      if (payload.ok) {
        setMessage(COPY.success);
        form.reset();
        return;
      }
      if (payload.reason === "invalid_email") {
        setMessage(COPY.invalid);
        return;
      }
      if (payload.reason === "unavailable") {
        setMessage(COPY.unavailable);
        return;
      }
      setMessage(COPY.failed);
    } catch {
      setMessage(COPY.failed);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} aria-label="訂閱電子報">
      <p className={styles.lead}>想收到新的一期，留下信箱。</p>
      <div className={styles.fields}>
        <div className={styles.email}>
          <label className={styles.label} htmlFor="newsletter-email">
            電子信箱
          </label>
          <input
            id="newsletter-email"
            className={styles.input}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={254}
          />
        </div>
        <button className={styles.submit} type="submit" disabled={pending}>
          {pending ? "送出中" : "訂閱"}
        </button>
      </div>
      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor="newsletter-website">網站</label>
        <input
          id="newsletter-website"
          name={NEWSLETTER_HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      {message ? (
        <p className={styles.status} role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
