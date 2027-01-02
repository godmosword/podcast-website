/** 從哪裡按下播放；沿用 `story_play_start` 事件既有的兩種來源。 */
export type PlaybackSource = "story_page" | "landing";

export type StartedPlayback = {
  readonly slug: string;
  readonly audio: HTMLAudioElement;
  readonly source: PlaybackSource;
  /** `play()` 的結果。播放器接手後靠它分辨「還在載入」和「被瀏覽器擋住」。 */
  readonly started: Promise<void>;
};

type StartOptions = {
  slug: string;
  src: string;
  source: PlaybackSource;
  /** 從第幾秒開始（接著聽）。 */
  startAt?: number;
};

let pendingPlayback: StartedPlayback | null = null;

function dispose(playback: StartedPlayback | null): void {
  if (!playback) return;
  playback.audio.pause();
  playback.audio.removeAttribute("src");
  playback.audio.load();
}

/**
 * 必須直接在 click handler 內呼叫，讓瀏覽器把 play() 視為使用者手勢。
 * 音訊物件刻意不掛在 DOM，client navigation 後仍可繼續播放。
 */
export function startPlayback({ slug, src, source, startAt = 0 }: StartOptions): Promise<void> {
  dispose(pendingPlayback);

  const audio = new Audio(src);
  audio.preload = "auto";
  if (startAt > 0) audio.currentTime = startAt;
  const started = audio.play();
  // 播放器還沒接手就失敗時，不要變成沒人處理的 rejection；接手的人仍拿得到結果。
  started.catch(() => {});
  pendingPlayback = { slug, audio, source, started };
  return started;
}

export function hasStartedPlayback(slug: string): boolean {
  return pendingPlayback?.slug === slug;
}

/** 這一集已經按過播放，而且沒有失敗。 */
export function isPlaybackStarting(slug: string): boolean {
  return pendingPlayback?.slug === slug && !pendingPlayback.audio.paused && !pendingPlayback.audio.error;
}

/** 播放頁接管已啟播的同一個 HTMLAudioElement；每次只能取用一次。 */
export function takeStartedPlayback(slug: string): StartedPlayback | null {
  if (pendingPlayback?.slug !== slug) return null;
  const playback = pendingPlayback;
  pendingPlayback = null;
  return playback;
}

export function cancelStartedPlayback(): void {
  dispose(pendingPlayback);
  pendingPlayback = null;
}

/** 按了播放卻沒走到那一集的播放頁（半路按上一頁、點了別處）：停掉，聲音不能留在背景。 */
export function cancelPlaybackUnlessAt(playPath: string): void {
  if (window.location.pathname !== playPath) cancelStartedPlayback();
}
