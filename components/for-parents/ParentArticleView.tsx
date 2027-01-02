import Image from "next/image";
import Link from "next/link";
import type { Story } from "@/data/content";
import type { ParentArticle, ParentArticleBlock } from "@/data/parent-articles";
import {
  formatParentArticleDate,
  PARENT_ARTICLE_AUTHOR,
  parentArticlePath,
  parentArticlesIndexPath,
} from "@/lib/parents/parent-articles";
import StoryCard from "@/components/story/StoryCard";
import Icon from "@/components/ui/Icon";
import styles from "./ParentArticleView.module.css";

const STORY_HEADING_ID = "article-story-heading";

function ArticleBlock({
  block,
  index,
}: {
  block: ParentArticleBlock;
  index: number;
}) {
  switch (block.type) {
    case "spacer":
      return <div className={styles.spacer} aria-hidden="true" />;
    case "paragraph":
      return <p>{block.text}</p>;
    case "heading":
      return block.level === 2 ? <h2>{block.text}</h2> : <h3>{block.text}</h3>;
    case "list":
      return (
        <ul>
          {block.items.map((item, itemIndex) => (
            <li key={`${index}-${itemIndex}`}>{item}</li>
          ))}
        </ul>
      );
    case "image":
      return (
        <figure className={styles.figure}>
          <Image
            src={block.src}
            alt={block.alt}
            width={block.width}
            height={block.height}
          />
        </figure>
      );
    default: {
      const unreachable: never = block;
      return unreachable;
    }
  }
}

export function ParentArticleView({
  article,
  previous,
  next,
  story = null,
  indexHref = parentArticlesIndexPath(),
  indexLabel = "回到育兒文章",
  hrefFor = parentArticlePath,
}: {
  article: ParentArticle;
  previous: ParentArticle | null;
  next: ParentArticle | null;
  /** 文末的推薦故事；沒有就不顯示這一區。 */
  story?: Story | null;
  indexHref?: string;
  indexLabel?: string;
  hrefFor?: (slug: string) => string;
}) {
  const date = formatParentArticleDate(article.publishedAt);
  const author = (
    <a
      href={PARENT_ARTICLE_AUTHOR.profileUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      {PARENT_ARTICLE_AUTHOR.name}
    </a>
  );

  return (
    <article className={styles.article}>
      <Link className={styles.back} href={indexHref}>
        <Icon name="arrow-left" size={16} className="icon-lead" />{indexLabel}
      </Link>
      <header className={styles.header}>
        <h1 className={styles.title}>{article.title}</h1>
        {article.lede ? (
          <>
            <p className={styles.byline}>
              <time dateTime={article.publishedAt}>{date}</time>
              <span aria-hidden="true">·</span>
              <span>作者：{author}</span>
            </p>
            <p className={styles.lede}>{article.lede}</p>
          </>
        ) : (
          <>
            <time className={styles.date} dateTime={article.publishedAt}>
              {date}
            </time>
            <p className={styles.author}>作者：{author}</p>
          </>
        )}
      </header>
      {article.coverImage ? (
        article.coverWidth && article.coverHeight ? (
          <figure className={styles.heroNatural}>
            <Image
              src={article.coverImage}
              alt={article.coverAlt ?? ""}
              width={article.coverWidth}
              height={article.coverHeight}
              priority
              sizes="(max-width: 720px) 100vw, 640px"
            />
          </figure>
        ) : (
          <figure className={styles.hero}>
            <Image
              src={article.coverImage}
              alt={article.coverAlt ?? ""}
              fill
              priority
              sizes="(max-width: 720px) 100vw, 640px"
            />
          </figure>
        )
      ) : null}
      <div className={article.lede ? `${styles.body} ${styles.prose}` : styles.body}>
        {article.blocks.map((block, index) => (
          <ArticleBlock key={index} block={block} index={index} />
        ))}
      </div>
      {story ? (
        <section className={styles.story} aria-labelledby={STORY_HEADING_ID}>
          <h2 id={STORY_HEADING_ID} className={styles.storyHeading}>
            推薦故事
          </h2>
          <StoryCard story={story} hideMeta sharedCoverMorph={false} scrollEnter={false} />
        </section>
      ) : null}
      <p className={styles.source}>
        原文刊於
        <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer">
          方格子〈{article.title}〉
        </a>
      </p>
      <nav className={styles.seriesNav} aria-label="系列文章">
        {previous ? (
          <Link className={styles.seriesLink} href={hrefFor(previous.slug)}>
            <span className={styles.seriesLabel}>上一篇</span>
            <span className={styles.seriesTitle}>{previous.title}</span>
          </Link>
        ) : null}
        {next ? (
          <Link
            className={`${styles.seriesLink} ${styles.seriesNext}`}
            href={hrefFor(next.slug)}
          >
            <span className={styles.seriesLabel}>下一篇</span>
            <span className={styles.seriesTitle}>{next.title}</span>
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
