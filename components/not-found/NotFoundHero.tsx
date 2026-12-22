import DuduMoment from "@/components/dudu/DuduMoment";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import styles from "./NotFoundHero.module.css";

/** 404 頁嘟嘟裝飾（server 可渲染的靜態區塊）。 */
export default function NotFoundHero({ i18n = zhI18n }: { i18n?: I18n }) {
  return (
    <DuduMoment
      variant="inline"
      emotion="surprised"
      label={i18n.dict.notFound.label}
      className={styles.hero}
    />
  );
}
