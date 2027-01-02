"use client";

import { useCallback, useState, useSyncExternalStore, type ComponentProps } from "react";
import {
  STORY_COVER_MOBILE_MEDIA,
  storyCoverMobileAvif,
  storyPlayImageSources,
} from "@/lib/player/story-play-image";
import styles from "./StoryPlayer.module.css";

type StoryPlayPictureProps = Omit<ComponentProps<"img">, "src" | "ref" | "className"> & {
  /** 插圖的 JPG 路徑。 */
  src: string;
  /** 有預生成的 AVIF／WebP；載入失敗改用 JPG 時傳 false。 */
  modern: boolean;
};

const neverChanges = () => () => {};

/** 這個元件是不是在瀏覽器裡新建的；接手伺服器 HTML（hydration）的那一份是 false，之後也不變。 */
function useCreatedInBrowser(): boolean {
  const inBrowser = useSyncExternalStore(neverChanges, () => true, () => false);
  const [created] = useState(inBrowser);
  return created;
}

/**
 * 播放頁插圖。骨架和播放器共用，兩邊才會挑到同一個檔、不重抓。
 *
 * 在瀏覽器裡新建時，React 會先給 <img> 設 src、再放進 <picture>，WebKit 在那一刻就去抓 JPG：
 * iPhone 每集白抓一張（ep-39 是 360KB）。所以新建的那一份等掛好之後才給 src。
 */
export default function StoryPlayPicture({ src, modern, alt, ...img }: StoryPlayPictureProps) {
  const { avif, webp, jpg } = storyPlayImageSources(src);
  const mobile = storyCoverMobileAvif(src);
  const lateSrc = useCreatedInBrowser() && modern;
  const attach = useCallback(
    (el: HTMLImageElement | null) => {
      if (el && lateSrc) el.src = jpg;
    },
    [lateSrc, jpg],
  );
  return (
    <picture className={styles.imagePicture}>
      {modern ? (
        <>
          {mobile ? <source type="image/avif" media={STORY_COVER_MOBILE_MEDIA} srcSet={mobile} /> : null}
          <source type="image/avif" srcSet={avif} />
          <source type="image/webp" srcSet={webp} />
        </>
      ) : null}
      <img data-protected="image" ref={attach} src={lateSrc ? undefined : jpg} alt={alt} className={styles.image} draggable={false} {...img} />
    </picture>
  );
}
