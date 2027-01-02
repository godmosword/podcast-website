"use client";

import Link from "next/link";
import { useEffect } from "react";
import DuduMoment from "@/components/dudu/DuduMoment";
import SiteFooter from "@/components/site/SiteFooter";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { reportClientBoundaryError } from "@/lib/sentry/sentry-client";
import styles from "../not-found.module.css";

/** 英文頁的 500 fallback。字寫在這裡：`data/en/site.ts` 是 server-only，這支是 Client 元件。 */
export default function EnglishError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const i18n = useI18n();

  useEffect(() => {
    reportClientBoundaryError(error, "route");
  }, [error]);

  return (
    <main className={styles.main}>
      <DuduMoment variant="inline" emotion="surprised" label="Taking a short break" />
      <h1 className={styles.title}>This page is taking a little break</h1>
      <p className={styles.message}>
        Something went wrong on our end. Try again, or head back to the stories.
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.cta} onClick={() => reset()}>
          Try again
        </button>
        <Link href="/en/stories" className={`${styles.cta} ${styles.ctaSecondary}`}>
          Back to stories
        </Link>
      </div>
      <SiteFooter i18n={i18n} />
    </main>
  );
}
