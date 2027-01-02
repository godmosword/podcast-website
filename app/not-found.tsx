import Link from "next/link";
import NotFoundHero from "@/components/not-found/NotFoundHero";
import SiteFooter from "@/components/site/SiteFooter";
import Icon from "@/components/ui/Icon";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <main className={styles.main}>
      <NotFoundHero />
      <h1 className={styles.title}>這裡還沒有故事</h1>
      <p className={styles.message}>
        找不到這一頁。按下面可以回故事屋。
      </p>
      <Link href="/" className={styles.cta}>
        <Icon name="arrow-left" size={16} className="icon-lead" />回故事屋
      </Link>
      <SiteFooter />
    </main>
  );
}
