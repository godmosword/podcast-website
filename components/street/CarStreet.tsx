"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import LandingPlayLink from "@/components/landing/LandingPlayLink";
import Icon from "@/components/ui/Icon";
import IconButton from "@/components/ui/IconButton";
import { useCompletedSlugs } from "@/hooks/useZoneProgress";
import { playSfx } from "@/lib/sfx";
import { pickStory, type StreetCharacter } from "./street-cast";
import styles from "./CarStreet.module.css";

export type StreetStory = { slug: string; title: string; cover: string; audio: string };
export type StreetResident = Omit<StreetCharacter, "slugs"> & {
  stories: readonly StreetStory[];
};

/** 角色就是按鈕：點角色 → 一張大封面 → 開始聽。 */
export default function CarStreet({ residents }: { residents: readonly StreetResident[] }) {
  const completed = useCompletedSlugs();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [visit, setVisit] = useState<{ name: string; story: StreetStory } | null>(null);

  const greet = (resident: StreetResident) => {
    const story = pickStory(resident.stories, completed);
    if (!story) return;
    playSfx("horn");
    setVisit({ name: resident.name, story });
    dialogRef.current?.showModal();
  };

  return (
    <>
      <ul className={styles.street}>
        {residents.map((resident) => {
          const heard = resident.stories.filter(({ slug }) => completed.has(slug)).length;
          return (
            <li key={resident.id} className={styles.lot} data-scene={resident.scene}>
              <button
                type="button"
                className={styles.resident}
                aria-haspopup="dialog"
                aria-label={`找${resident.name}聽故事${heard ? `，已經聽完 ${heard} 個` : ""}`}
                onClick={() => greet(resident)}
              >
                <Image
                  src={resident.sticker}
                  alt=""
                  width={360}
                  height={360}
                  priority
                  sizes="(max-width: 767px) 240px, 30vw"
                  className={styles.sticker}
                />
                <span className={styles.plate}>
                  {resident.name}
                  {Array.from({ length: heard }, (_, i) => (
                    <Icon key={i} name="star" size={14} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        className={styles.card}
        aria-label={visit ? `${visit.name}的故事` : undefined}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {visit ? (
          <div className={styles.cardBody}>
            <IconButton
              aria-label="關閉"
              variant="soft"
              className={styles.close}
              onClick={() => dialogRef.current?.close()}
            >
              <Icon name="close" size={22} />
            </IconButton>
            <LandingPlayLink
              href={`/story/${visit.story.slug}/play`}
              slug={visit.story.slug}
              audioSrc={visit.story.audio}
              className={styles.play}
            >
              <span className={styles.cover}>
                <Image src={visit.story.cover} alt="" fill sizes="(max-width: 480px) 90vw, 420px" />
                <span className={styles.playDisc}>
                  <Icon name="play" size={48} />
                </span>
              </span>
              <span className={styles.title}>
                <span className="sr-only">開始聽：</span>
                {visit.story.title}
              </span>
            </LandingPlayLink>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
