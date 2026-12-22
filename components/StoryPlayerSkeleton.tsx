import type { CSSProperties } from "react";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { isStoryPlayRaster, storyPlayImageSources } from "@/lib/story-play-image";
import styles from "./StoryPlayer.module.css";

type StoryPlayerSkeletonProps = {
  /** 第一張插圖；跟播放器第一頁同一份 picture，播放器接手時圖已經在快取裡。 */
  image?: string;
  color?: string;
  /** 跟播放器第一次畫面一樣讓出字幕帶（桌機／平板橫放才有），接手時插圖不縮。 */
  captionBand?: "md" | "off";
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

/**
 * 播放器載入前的骨架（看板 3-1）。播放器以 ssr:false 動態載入，
 * 以前骨架只有空舞台，首圖要等播放器的 JS 跑完才開始下載；
 * 現在伺服器端就輸出第一張插圖，版面跟播放器的舞台一樣，不跳版。
 */
export default function StoryPlayerSkeleton({ image, color, captionBand = "off", i18n = zhI18n }: StoryPlayerSkeletonProps) {
  const sources = image ? storyPlayImageSources(image) : null;
  const modern = image ? isStoryPlayRaster(image) : false;
  return (
    <div
      // playerSkeleton：夜間底色跟著 <html data-theme> 走（主題腳本在第一次繪製前就設好），
      // 不必等 React 讀主題。
      className={`${styles.player} ${styles.playerSkeleton}`}
      data-captions={captionBand}
      style={color ? ({ "--ambient": color } as CSSProperties) : undefined}
      role="region"
      aria-busy="true"
      aria-label={i18n.dict.player.loadingPlayer}
    >
      <div className={styles.stage}>
        {image && sources ? (
          <div className={styles.imageFrame}>
            <picture className={styles.imagePicture}>
              {modern ? (
                <>
                  <source type="image/avif" srcSet={sources.avif} />
                  <source type="image/webp" srcSet={sources.webp} />
                </>
              ) : null}
              <img
                src={sources.jpg}
                alt=""
                className={styles.image}
                draggable={false}
                loading="eager"
                fetchPriority="high"
              />
            </picture>
          </div>
        ) : null}
      </div>
    </div>
  );
}
