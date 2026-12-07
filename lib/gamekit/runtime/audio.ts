import { AmbiencePlayer } from "./ambience";
import { ChiptuneBgmPlayer } from "./chiptune-bgm";
import { scheduleVoice, type SynthVoice } from "./synth";
import type { BgmTheme } from "./chiptune-bgm";
import type { GameKitGameId } from "../types";

/**
 * 音訊模組（Phase 3）。
 *
 * 遊戲元件使用 `hooks/useGameAudio.ts`（WebAudio SFX + chiptune BGM＋店內環境音）。
 * 場景／外框可用 `GameKitAudioBus` 共用同一混音拓撲。
 */

export type { SynthVoice } from "./synth";

/** 一次最多排這麼多個音色，避免連點時堆出上百個節點。 */
export const MAX_VOICES_PER_CALL = 16;

export type AudioBusConfig = {
  musicVolume: number;
  sfxVolume: number;
  /** 抬頭「音效」：關掉時音效與馬達那條都不出聲。 */
  muted: boolean;
  /** 設定裡的「背景音樂」：關掉只停循環配樂與店內環境音。 */
  musicMuted: boolean;
};

const DEFAULT_MUSIC_VOLUME = 0.28;
const DEFAULT_SFX_VOLUME = 0.85;

export type AudioBusNodes = {
  master: GainNode;
  music: GainNode;
  sfx: GainNode;
};

/** 建立 master → music／sfx 分軌拓撲。 */
function createAudioBus(ctx: AudioContext): AudioBusNodes {
  const master = ctx.createGain();
  master.gain.value = 1;

  const music = ctx.createGain();
  music.gain.value = DEFAULT_MUSIC_VOLUME;

  const sfx = ctx.createGain();
  sfx.gain.value = DEFAULT_SFX_VOLUME;

  music.connect(master);
  sfx.connect(master);
  master.connect(ctx.destination);

  return { master, music, sfx };
}

export class GameKitAudioBus {
  private ctx: AudioContext | null = null;
  private nodes: AudioBusNodes | null = null;
  private bgm: ChiptuneBgmPlayer | null = null;
  private ambience: AmbiencePlayer | null = null;
  /** 遊戲暫停中：重新開聲音時不要在暫停畫面底下把音樂與環境音開回來。 */
  private bgmPaused = false;
  private activeGame: GameKitGameId | null = null;
  /** 著色本這類不在 Game Kit 名單裡的循環。關掉再打開時用它接回來。 */
  private looseTheme: BgmTheme | null = null;

  private config: AudioBusConfig = {
    musicVolume: DEFAULT_MUSIC_VOLUME,
    sfxVolume: DEFAULT_SFX_VOLUME,
    muted: false,
    musicMuted: false,
  };

  get volume(): AudioBusConfig {
    return { ...this.config };
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  get sfxBus(): GainNode | null {
    return this.nodes?.sfx ?? null;
  }

  get musicBus(): GainNode | null {
    return this.nodes?.music ?? null;
  }

  ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      try {
        const W = window as Window & { webkitAudioContext?: typeof AudioContext };
        const Ctor = window.AudioContext ?? W.webkitAudioContext;
        if (!Ctor) return null;
        this.ctx = new Ctor();
        this.nodes = createAudioBus(this.ctx);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private applyVolumes(): void {
    if (!this.nodes) return;
    const on = !this.config.muted;
    this.nodes.music.gain.value = on ? this.config.musicVolume : 0;
    this.nodes.sfx.gain.value = on ? this.config.sfxVolume : 0;
  }

  setMusicVolume(v: number): void {
    this.config.musicVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
  }

  setSfxVolume(v: number): void {
    this.config.sfxVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
  }

  /**
   * 只有靜音狀態真的改變時才停／重開背景音樂與環境音。
   * ensureAudio() 每次點擊都會帶目前狀態呼叫這裡；以前沒判斷，遊戲中每選一次飯 BGM 就從頭重播。
   */
  setMuted(muted: boolean): void {
    const changed = muted !== this.config.muted;
    this.config.muted = muted;
    this.applyVolumes();
    if (!changed) return;
    if (muted) {
      this.bgm?.stop();
      this.ambience?.stop();
    } else if (!this.config.musicMuted && this.activeGame && !this.bgmPaused) {
      this.playBgm(this.activeGame);
    } else if (this.looseTheme && !this.bgmPaused) {
      this.playTheme(this.looseTheme);
    }
  }

  /**
   * 只關背景音樂與店內環境音。音效分軌與接在 music 分軌上的馬達不受影響。
   * 重複設同一個值不會把曲子從頭播。
   */
  setMusicMuted(muted: boolean): void {
    const changed = muted !== this.config.musicMuted;
    this.config.musicMuted = muted;
    if (!changed) return;
    if (muted) {
      this.bgm?.stop();
      this.ambience?.stop();
      return;
    }
    if (!this.config.muted && this.activeGame && !this.bgmPaused) {
      this.playBgm(this.activeGame);
    } else if (this.looseTheme && !this.bgmPaused) {
      this.playTheme(this.looseTheme);
    }
  }

  playTone(
    freq: number,
    dur: number,
    type: OscillatorType = "square",
    vol = 0.05,
  ): void {
    const ctx = this.ensureContext();
    const bus = this.nodes?.sfx;
    if (!ctx || !bus || this.config.muted) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(Math.max(0.0001, vol), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // 略過
    }
  }

  /** 播一組合成音色（同一個時間起點）；靜音、無 WebAudio 時 no-op。 */
  playVoices(voices: readonly SynthVoice[]): void {
    const ctx = this.ensureContext();
    const bus = this.nodes?.sfx;
    if (!ctx || !bus || this.config.muted) return;
    const start = ctx.currentTime + 0.005;
    for (const v of voices.slice(0, MAX_VOICES_PER_CALL)) {
      try {
        scheduleVoice(ctx, bus, v, start + Math.max(0, v.at ?? 0));
      } catch {
        // 單一音色失敗不影響其他
      }
    }
  }

  /** 著色本等沒有 Game Kit id 的頁面，播一支指定的輕柔循環。 */
  playTheme(theme: BgmTheme): void {
    const ctx = this.ensureContext();
    const music = this.nodes?.music;
    if (!ctx || !music || this.config.muted) return;
    this.activeGame = null;
    this.looseTheme = theme;
    this.bgmPaused = false;
    if (!this.bgm) this.bgm = new ChiptuneBgmPlayer(ctx, music);
    this.bgm.playTheme(theme);
    this.ambience?.stop();
  }

  playBgm(gameId: GameKitGameId): void {
    this.activeGame = gameId;
    this.looseTheme = null;
    this.bgmPaused = false;
    const ctx = this.ensureContext();
    const music = this.nodes?.music;
    if (!ctx || !music || this.config.muted || this.config.musicMuted) return;
    if (!this.bgm) this.bgm = new ChiptuneBgmPlayer(ctx, music);
    this.bgm.play(gameId);
    // 有店內環境音的遊戲（壽司屋）跟 BGM 一起開；沒有的遊戲 play 只會確保停掉
    if (!this.ambience) this.ambience = new AmbiencePlayer(ctx, music);
    this.ambience.play(gameId);
  }

  pauseBgm(): void {
    this.bgmPaused = true;
    this.bgm?.pause();
    this.ambience?.pause();
  }

  resumeBgm(): void {
    if (this.config.muted) return;
    this.bgmPaused = false;
    this.bgm?.resume();
    this.ambience?.resume();
  }

  stopBgm(): void {
    this.activeGame = null;
    this.looseTheme = null;
    this.bgmPaused = false;
    this.bgm?.stop();
    this.ambience?.stop();
  }
}
