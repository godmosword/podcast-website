"use client";

import { markedImage } from "@/lib/marked-image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import LandingPlayLink from "./LandingPlayLink";
import type { ResolvedLandingSegment } from "@/lib/landing-query";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { landingHeroPictureSources } from "@/lib/modern-image-src";
import {
  LANDING_FIRST_ANCHOR_ID,
  transitionLandingToAnchor,
} from "@/lib/landing-scroll";
import styles from "./LandingSegment.module.css";

type LandingSegmentProps = {
  segment: ResolvedLandingSegment;
  index: number;
  /** 首段 answer-first 網站導言：DOM 留 sr-only 供 GEO／輔助科技，畫面不顯示。 */
  siteIntro?: string;
  /** 換段錨點；最後一段指向第一屏。 */
  nextAnchorId: string | null;
  /** 最後一段：圓鈕折線朝上，捲回第一屏。 */
  loopToFirst?: boolean;
};

export default function LandingSegment({
  segment,
  index,
  siteIntro,
  nextAnchorId,
  loopToFirst = false,
}: LandingSegmentProps) {
  const { dict } = useI18n();
  const eager = index === 0;
  const heroSources = segment.heroImage
    ? landingHeroPictureSources(markedImage(segment.heroImage), segment.heroImagePortrait ? markedImage(segment.heroImagePortrait) : null)
    : null;

  const skipAnchorId = loopToFirst
    ? (nextAnchorId ?? LANDING_FIRST_ANCHOR_ID)
    : nextAnchorId;

  function goToSkip(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!skipAnchorId) return;
    e.preventDefault();
    void transitionLandingToAnchor(skipAnchorId).then((ok) => {
      if (ok) return;
      document.getElementById(skipAnchorId)?.scrollIntoView({ block: "start" });
    });
  }

  const imgProps = {
    alt: "",
    "aria-hidden": true as const,
    loading: (eager ? "eager" : "lazy") as "eager" | "lazy",
    fetchPriority: (eager ? "high" : "low") as "high" | "low",
    decoding: "async" as const,
    className: styles.bg,
  };

  return (
    <section
      id={segment.anchorId}
      className={styles.panel}
      aria-labelledby={`${segment.anchorId}-title`}
    >
      <div className={styles.visual} aria-hidden={!!segment.heroImage}>
        {heroSources ? (
          <picture className={styles.picture}>
            {heroSources.portrait ? (
              <>
                <source
                  media="(max-width: 768px)"
                  type="image/avif"
                  srcSet={
                    eager && heroSources.portrait.avif === markedImage("/landing/segment-stories-portrait.avif")
                      ? `${markedImage("/landing/segment-stories-portrait-mobile.avif")} 1024w`
                      : heroSources.portrait.avif
                  }
                />
                <source
                  media="(max-width: 768px)"
                  type="image/webp"
                  srcSet={heroSources.portrait.webp}
                />
              </>
            ) : null}
            <source type="image/avif" srcSet={heroSources.landscape.avif} />
            <source type="image/webp" srcSet={heroSources.landscape.webp} />
            <img
              data-protected="image"
              draggable={false}
              src={heroSources.landscape.webp}
              alt=""
              aria-hidden="true"
              loading={imgProps.loading}
              fetchPriority={imgProps.fetchPriority}
              decoding={imgProps.decoding}
              className={imgProps.className}
              sizes="100vw"
            />
          </picture>
        ) : (
          <div className={styles.bgFallback} />
        )}
        <div className={styles.scrim} />
      </div>

      <div className={styles.content}>
        <div className={styles.headline}>
          <h2
            id={`${segment.anchorId}-title`}
            className={styles.titleHidden}
          >
            {segment.title.replace(/\n/g, " ").replace(/\s+/g, " ").trim()}
          </h2>
          {segment.subtitle ? (
            <p className={`${styles.subtitle} scrollEnter scrollEnterStagger2`}>
              {segment.subtitle}
            </p>
          ) : null}
          {siteIntro ? <p className="sr-only">{siteIntro}</p> : null}
        </div>
        <div className={styles.chrome} data-landing-chrome>
          <div className={styles.ctaRow}>
            {segment.play ? (
              <LandingPlayLink
                href={segment.play.href}
                slug={segment.play.slug}
                audioSrc={segment.play.audioSrc}
                className={`${styles.playCta} scrollEnter scrollEnterStagger3`}
              >
                <Icon name="play" size={18} className={styles.playIcon} />
                {segment.play.label}
              </LandingPlayLink>
            ) : null}
            <Link
              href={segment.cta.href}
              className={`${segment.play ? styles.subscribeCta : styles.cta} scrollEnter scrollEnterStagger3`}
              aria-label={
                segment.cta.external
                  ? fill(dict.common.newWindow, { label: segment.cta.label })
                  : undefined
              }
              {...(segment.cta.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {segment.cta.label}
              {segment.cta.external ? (
                <Icon name="external" size={16} className={styles.ctaIcon} />
              ) : (
                <Icon name="arrow-right" size={16} className={styles.ctaIcon} />
              )}
            </Link>
            {skipAnchorId ? (
              <a
                href={`#${skipAnchorId}`}
                className={styles.moreSkip}
                data-landing-more-hint
                data-skip-direction={loopToFirst ? "first" : "next"}
                aria-label={loopToFirst ? dict.home.firstSection : dict.home.nextSection}
                onClick={goToSkip}
              >
                <Icon name="chevron-down" size={18} />
              </a>
            ) : null}
          </div>
          <div className={styles.duduSlot} aria-hidden />
        </div>
      </div>
    </section>
  );
}
