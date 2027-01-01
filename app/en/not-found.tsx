import Link from "next/link";
import LangText from "@/components/site/LangText";
import NotFoundHero from "@/components/not-found/NotFoundHero";
import SiteFooter from "@/components/site/SiteFooter";
import Icon from "@/components/ui/Icon";
import { EN_NOT_FOUND } from "@/data/en/site";
import { enI18n } from "@/lib/i18n/en-i18n";
import styles from "../not-found.module.css";

export default function EnglishNotFound() {
  return (
    <main className={styles.main}>
      <NotFoundHero i18n={enI18n} />
      <h1 className={styles.title}>{EN_NOT_FOUND.heading}</h1>
      <p className={styles.message}>
        <LangText text={EN_NOT_FOUND.message} i18n={enI18n} />
      </p>
      <Link href="/en/stories" className={styles.cta}>
        <Icon name="arrow-left" size={16} className="icon-lead" />
        {EN_NOT_FOUND.back}
      </Link>
      <SiteFooter i18n={enI18n} />
    </main>
  );
}
