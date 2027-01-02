import Image from "next/image";
import Link from "next/link";
import type { Story } from "@/data/content";
import {
  parentLandingFacts,
  parentLandingFaqs,
  representativeParentStories,
} from "@/lib/parents/for-parents";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { fill, localePath } from "@/lib/i18n/locale";
import { storyDisplayTitle } from "@/lib/story/story-title";
import { storyCoverPath } from "@/lib/story/story-utils";
import styles from "./AboutParentFaq.module.css";

export type ParentFaqContent = {
  heading: string;
  facts: readonly { label: string; value: string }[];
  /** 依畫面順序。`id` 是錨點，`steps` 與 `notes` 接在答案後面。 */
  questions: readonly {
    id?: string;
    question: string;
    answer: string;
    steps?: readonly string[];
    notes?: readonly string[];
  }[];
  start: { heading: string; intro: string };
};

/** 「如何陪孩子一起聽？」：最貼近家長的一題，排第一並接步驟；舊 /for-parents#co-listen 也落在這裡。 */
const LISTEN_TOGETHER_INDEX = 2;
/** 畫面順序（JSON-LD 維持資料順序）：先講怎麼陪聽，再講是什麼、多久更新。 */
const DISPLAY_ORDER = [LISTEN_TOGETHER_INDEX, 0, 1, 3] as const;

function zhParentFaqContent(): ParentFaqContent {
  const facts = parentLandingFacts();
  const faqs = parentLandingFaqs(facts);
  return {
    heading: "給家長的常見問題",
    facts: [
      { label: "目前集數", value: `${facts.episodeCount} 集` },
      { label: "語言", value: facts.language },
      { label: "適合年齡", value: facts.ageRange },
    ],
    questions: DISPLAY_ORDER.flatMap((index) => {
      const faq = faqs[index];
      if (!faq) return [];
      if (index !== LISTEN_TOGETHER_INDEX) return [faq];
      return [
        {
          ...faq,
          id: "co-listen",
          steps: [
            "先讓孩子從封面或車種挑一集，降低選擇壓力。",
            "播放時可以短暫停下來，請孩子說說角色現在的感覺。",
            "聽完再回到生活經驗，例如洗手、合作、認識新朋友或勇敢求助。",
          ],
          notes: [
            "每集故事頁下方的「給爸媽：一起聊聊」有那一集的聽完提問，部分集數還附親子小活動。",
          ],
        },
      ];
    }),
    start: {
      heading: "可以先從哪幾集開始？",
      intro: "最前面是剛上架的故事，接著是可以先聽的幾集，再依孩子喜歡的車種延伸到更多故事。",
    },
  };
}

type AboutParentFaqProps = {
  content?: ParentFaqContent;
  /** 起手集數。英文頁傳有英文版的故事，見 `representativeParentStories`。 */
  stories?: readonly Story[];
  i18n?: I18n;
};

/**
 * 關於頁的「給家長的常見問題」。原本是 /for-parents（親子指南）的內容，
 * 2026-10-18 併進關於頁；FAQPage JSON-LD 由頁面用同一份 parentLandingFaqs 產生。
 * 不傳參數就是中文版；英文版的問答不是逐題翻譯，由 `/en/about` 傳入自己的內容。
 */
export default function AboutParentFaq({
  content = zhParentFaqContent(),
  stories = representativeParentStories(),
  i18n = zhI18n,
}: AboutParentFaqProps = {}) {
  const { locale, dict } = i18n;

  return (
    <section className={styles.section} aria-labelledby="parent-faq-heading">
      <h2 id="parent-faq-heading" className={styles.heading}>
        {content.heading}
      </h2>

      <dl className={styles.facts}>
        {content.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>

      {content.questions.map(({ id, question, answer, steps, notes }) => (
        <div key={question} id={id} className={styles.answer}>
          <h3>{question}</h3>
          <p>{answer}</p>
          {steps ? (
            <ul className={styles.steps}>
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          ) : null}
          {notes?.map((note) => <p key={note}>{note}</p>)}
        </div>
      ))}

      <div className={styles.answer}>
        <h3>{content.start.heading}</h3>
        <p>{content.start.intro}</p>
        <div className={styles.storyGrid}>
          {stories.map((story) => (
            <Link
              key={story.slug}
              href={localePath(locale, `/story/${story.slug}`)}
              className={styles.storyCard}
            >
              <span className={styles.cover}>
                <Image
                  data-protected="image"
                  draggable={false}
                  src={storyCoverPath(story.slug)}
                  alt={fill(dict.story.coverAlt, { title: storyDisplayTitle(story) })}
                  fill
                  sizes="(max-width: 640px) 45vw, 150px"
                />
              </span>
              <span className={styles.storyMeta}>EP {story.ep}</span>
              <span className={styles.storyTitle}>{storyDisplayTitle(story)}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
