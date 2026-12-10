"use client";

import { useEffect, useRef } from "react";
import { DINO_SUSHI_CLAY_SRCS } from "@/lib/games/dino-sushi/art";
import { DUODUO_PRELOAD_SRCS, duoduoStickerSrc } from "@/lib/games/dino-sushi/duoduo-sticker";
import {
  createImagePreload,
  PRELOAD_COVER_FALLBACK_MS,
  type ImagePreload,
} from "@/lib/games/dino-sushi/image-preload";

const DUODUO_FIRST_FACE = duoduoStickerSrc("closed");

/** 進廚房第一屏就要畫的：店面、飯底、食材，加上多多一開始的表情。沒好不進廚房。 */
export const DINO_SUSHI_ESSENTIAL_SRCS: readonly string[] = [...DINO_SUSHI_CLAY_SRCS, DUODUO_FIRST_FACE];

/** 多多其他表情與牙刷：做壽司做到一半才會換上，一起開抓但不等。 */
export const DINO_SUSHI_EXTRA_SRCS: readonly string[] = DUODUO_PRELOAD_SRCS.filter((src) => src !== DUODUO_FIRST_FACE);

/**
 * 標題封面載完才預載壽司屋素材（看板 3-2），不跟封面搶頻寬。
 *
 * 標題頁是瀏覽器端畫的，頁面的 load 事件常在封面開始載之前就到了，不能拿來當「標題畫完」；
 * 所以由標題封面的 onLoad 通知（coverLoaded），一到就開抓，不再等瀏覽器閒置（孩子按得快）。
 * 封面一直沒好時，掛上後 PRELOAD_COVER_FALLBACK_MS 照樣開始；孩子先按開始也會立刻開始。
 *
 * 預載在 effect 裡建立：開發模式 StrictMode 會先卸載再掛一次，第二次拿到新的一份，
 * 不會留著一份已經取消的。回傳 ref，沒掛上時是 null（按開始就不等，直接進廚房）。
 */
export function useDinoSushiPreload(coverLoaded: boolean) {
  const ref = useRef<ImagePreload | null>(null);

  useEffect(() => {
    const preload = createImagePreload({ essential: DINO_SUSHI_ESSENTIAL_SRCS, extra: DINO_SUSHI_EXTRA_SRCS });
    ref.current = preload;
    return () => {
      preload.dispose();
      if (ref.current === preload) ref.current = null;
    };
  }, []);

  useEffect(() => {
    if (coverLoaded) {
      ref.current?.start();
      return;
    }
    const fallback = setTimeout(() => ref.current?.start(), PRELOAD_COVER_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, [coverLoaded]);

  return ref;
}
