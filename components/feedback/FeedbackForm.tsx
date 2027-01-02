"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { submitFeedback } from "@/app/feedback/actions";
import {
  FEEDBACK_ACTION_IDLE,
  FEEDBACK_HONEYPOT_FIELD,
  FEEDBACK_PARENT_FIELD,
  FEEDBACK_STARTED_AT_FIELD,
} from "@/lib/feedback/feedback-action";
import { feedbackMailtoHref } from "@/lib/contact";
import {
  FEEDBACK_CHAR_REMAINING,
  FEEDBACK_EMAIL_LABEL,
  FEEDBACK_MAILTO_LINK,
  FEEDBACK_MESSAGE_FIELD_ID,
  FEEDBACK_MESSAGE_LABEL,
  FEEDBACK_NICKNAME_LABEL,
  FEEDBACK_PAGE_TITLE_ID,
  FEEDBACK_PARENT_CONSENT_LABEL,
  FEEDBACK_PARENT_NOTE,
  FEEDBACK_PARENT_REQUIRED,
  FEEDBACK_SUBMIT_LABEL,
  FEEDBACK_UNAVAILABLE,
} from "@/lib/feedback/feedback-copy";
import { FEEDBACK_MESSAGE_MAX } from "@/lib/feedback/feedback-schema";
import styles from "./FeedbackForm.module.css";

type Props = {
  available: boolean;
};

function syncParentCheckbox(
  box: HTMLInputElement | null,
  confirmed: boolean,
): void {
  if (box && box.checked !== confirmed) {
    box.checked = confirmed;
  }
}

export default function FeedbackForm({ available }: Props) {
  const nicknameId = useId();
  const emailId = useId();
  const parentId = useId();
  const parentHintId = useId();
  const messageId = FEEDBACK_MESSAGE_FIELD_ID;
  const honeypotId = useId();

  const formRef = useRef<HTMLFormElement>(null);
  const parentRef = useRef<HTMLInputElement>(null);
  const parentConfirmedRef = useRef(false);

  const [state, formAction, pending] = useActionState(submitFeedback, FEEDBACK_ACTION_IDLE);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [parentConfirmed, setParentConfirmed] = useState(false);
  const [parentHint, setParentHint] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState("");

  parentConfirmedRef.current = parentConfirmed;

  const remaining = FEEDBACK_MESSAGE_MAX - message.length;
  const showMailtoFallback = !available || state.status === "unavailable";
  const mailtoHref = feedbackMailtoHref(
    showMailtoFallback ? { nickname, message } : undefined,
  );
  const submitDisabled = pending || !available;

  useEffect(() => {
    setStartedAt(String(Date.now()));
  }, []);

  // React 19 在 form action 結束後會 reset 表單，受控 checkbox 的 DOM
  // 可能被清掉但 state 沒變，畫面看起來像沒勾。每次提交狀態變動都把
  // DOM checked 寫回 React state。
  useLayoutEffect(() => {
    syncParentCheckbox(parentRef.current, parentConfirmed);
  }, [parentConfirmed, pending, state]);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const restore = () => {
      syncParentCheckbox(parentRef.current, parentConfirmedRef.current);
    };
    const onReset = () => {
      restore();
      requestAnimationFrame(restore);
    };

    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  useEffect(() => {
    if (state.status !== "success") return;
    setNickname("");
    setEmail("");
    setMessage("");
    setParentConfirmed(false);
    setParentHint(null);
    setStartedAt(String(Date.now()));
  }, [state]);

  function showParentRequired(): void {
    setParentHint(FEEDBACK_PARENT_REQUIRED);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!available) {
      event.preventDefault();
      return;
    }

    const box = parentRef.current;
    const checked = parentConfirmed || Boolean(box?.checked);
    if (!checked) {
      event.preventDefault();
      showParentRequired();
      box?.focus();
    } else {
      setParentHint(null);
    }
  }

  return (
    <form
      ref={formRef}
      className={styles.form}
      action={formAction}
      aria-labelledby={FEEDBACK_PAGE_TITLE_ID}
      onSubmit={handleSubmit}
    >
      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor={honeypotId}>網站</label>
        <input
          id={honeypotId}
          name={FEEDBACK_HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <input type="hidden" name={FEEDBACK_STARTED_AT_FIELD} value={startedAt} />

      {state.status === "success" ? (
        <p className={styles.success} role="status" aria-live="polite">
          {state.message}
        </p>
      ) : null}

      {!available ? (
        <p className={styles.unavailable} role="status">
          {FEEDBACK_UNAVAILABLE}
        </p>
      ) : null}

      <label className={styles.label} htmlFor={nicknameId}>
        {FEEDBACK_NICKNAME_LABEL}
      </label>
      <input
        id={nicknameId}
        className={styles.input}
        type="text"
        name="nickname"
        autoComplete="nickname"
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        disabled={pending}
        required
        maxLength={40}
      />

      <label className={styles.label} htmlFor={emailId}>
        {FEEDBACK_EMAIL_LABEL}
      </label>
      <input
        id={emailId}
        className={styles.input}
        type="email"
        name="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={pending}
      />

      <label className={styles.label} htmlFor={messageId}>
        {FEEDBACK_MESSAGE_LABEL}
      </label>
      <textarea
        id={messageId}
        className={styles.textarea}
        name="message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        disabled={pending}
        required
        maxLength={FEEDBACK_MESSAGE_MAX}
      />
      <div className={styles.messageMeta}>
        <p
          className={styles.charCount}
          aria-live={remaining <= 20 ? "polite" : undefined}
        >
          {FEEDBACK_CHAR_REMAINING(remaining)}
        </p>
      </div>

      <p className={styles.parentNote}>
        {FEEDBACK_PARENT_NOTE}{" "}
        <Link href="/privacy">隱私說明</Link>
      </p>
      <label className={styles.consent} htmlFor={parentId}>
        <input
          ref={parentRef}
          id={parentId}
          className={styles.consentCheckbox}
          type="checkbox"
          name={FEEDBACK_PARENT_FIELD}
          value="on"
          checked={parentConfirmed}
          onChange={(event) => {
            const next = event.target.checked;
            setParentConfirmed(next);
            if (next) setParentHint(null);
          }}
          onInvalid={(event) => {
            event.preventDefault();
            showParentRequired();
          }}
          disabled={pending}
          required
          aria-invalid={parentHint ? true : undefined}
          aria-describedby={parentHint ? parentHintId : undefined}
        />
        <span>{FEEDBACK_PARENT_CONSENT_LABEL}</span>
      </label>
      {parentHint ? (
        <p id={parentHintId} className={styles.error} role="alert">
          {parentHint}
        </p>
      ) : null}

      <button
        className={styles.submit}
        type="submit"
        disabled={submitDisabled}
        aria-busy={pending || undefined}
      >
        {FEEDBACK_SUBMIT_LABEL}
      </button>

      {state.status === "error" || state.status === "unavailable" ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : null}

      {showMailtoFallback ? (
        <Link className={styles.mailtoButton} href={mailtoHref}>
          {FEEDBACK_MAILTO_LINK}
        </Link>
      ) : null}
    </form>
  );
}
