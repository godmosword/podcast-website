import type { GameAction } from "../types";

const KEY_MAP: Record<string, GameAction> = {
  arrowleft: "move-left",
  a: "move-left",
  arrowright: "move-right",
  d: "move-right",
  arrowup: "move-up",
  w: "move-up",
  arrowdown: "move-down",
  s: "move-down",
  shift: "dash",
  x: "dash",
  " ": "action",
  enter: "confirm",
  escape: "pause",
  p: "pause",
};

/** 這顆鍵對應的 Game Kit 動作；沒有對應回 null。 */
export function keyAction(key: string): GameAction | null {
  return KEY_MAP[key.toLowerCase()] ?? null;
}

const GAMEPAD_BUTTON_MAP: Partial<Record<number, GameAction>> = {
  0: "action",
  1: "cancel",
  2: "dash",
  9: "pause",
  12: "move-up",
  13: "move-down",
  14: "move-left",
  15: "move-right",
};

export type InputManagerOptions = {
  /** 死區（類比搖桿）。 */
  stickDeadZone?: number;
};

/**
 * 鍵盤 + Gamepad 統一 action 輪詢（觸控由各遊戲 UI 轉成 action 注入）。
 *
 * 鍵盤只能靠 keyup 知道放開，而切走視窗、按著 ⌘ 時 keyup 不會送到，所以那些時候一律當作放開；
 * 手把每次輪詢都整份重算，拔掉或搖桿回正自然就放開。兩邊分開記，才不會互相放掉對方的鍵。
 */
export class InputManager {
  /** 鍵盤與注入的 action。 */
  private held = new Set<GameAction>();
  private padHeld = new Set<GameAction>();
  private pressed = new Set<GameAction>();
  private released = new Set<GameAction>();
  private stickDeadZone: number;
  private bound = false;
  private onKeyDown = (e: KeyboardEvent) => {
    // ⌘S、Ctrl+D 這類是瀏覽器的快捷鍵，不是在玩遊戲。
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const action = KEY_MAP[e.key.toLowerCase()];
    if (!action) return;
    // 系統重複送的 keydown 不是新的一次：切走再回來時手還按著，不能多算一下。
    if (!e.repeat) this.inject(action, "down");
    if (
      action === "move-up" ||
      action === "move-down" ||
      action === "move-left" ||
      action === "move-right"
      || action === "dash"
    ) {
      e.preventDefault();
    }
  };
  private onKeyUp = (e: KeyboardEvent) => {
    // macOS 按著 ⌘ 時，其他鍵放開不會有 keyup；等 ⌘ 放開時一起算。
    if (e.key === "Meta") return this.releaseKeys();
    const action = KEY_MAP[e.key.toLowerCase()];
    if (action) this.inject(action, "up");
  };
  private onVisibility = () => {
    if (document.hidden) this.releaseKeys();
  };
  private releaseKeys = () => {
    [...this.held].forEach((action) => this.inject(action, "up"));
  };

  constructor(options: InputManagerOptions = {}) {
    this.stickDeadZone = options.stickDeadZone ?? 0.35;
  }

  attach(): void {
    if (this.bound || typeof window === "undefined") return;
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.releaseKeys);
    window.addEventListener("visibilitychange", this.onVisibility);
    this.bound = true;
  }

  detach(): void {
    if (!this.bound || typeof window === "undefined") return;
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.releaseKeys);
    window.removeEventListener("visibilitychange", this.onVisibility);
    this.bound = false;
  }

  /** 注入觸控／UI 產生的 action（每幀開始前呼叫 clearFrame 後再 inject）。 */
  inject(action: GameAction, phase: "down" | "up" | "hold" = "hold"): void {
    if (phase === "down") {
      if (!this.held.has(action)) this.pressed.add(action);
      this.held.add(action);
    } else if (phase === "up") {
      this.held.delete(action);
      this.released.add(action);
    } else {
      this.held.add(action);
    }
  }

  clearFrame(): void {
    this.pressed.clear();
    this.released.clear();
  }

  poll(): Set<GameAction> {
    this.pollGamepad();
    return new Set([...this.held, ...this.padHeld]);
  }

  /** 還有鍵按著，或接著手把（手把沒有按鍵事件）→ 下一幀還要再看一次。 */
  needsPolling(): boolean {
    if (this.held.size > 0) return true;
    if (typeof navigator === "undefined" || !navigator.getGamepads) return false;
    return Array.from(navigator.getGamepads()).some(Boolean);
  }

  wasPressed(action: GameAction): boolean {
    return this.pressed.has(action);
  }

  wasReleased(action: GameAction): boolean {
    return this.released.has(action);
  }

  isHeld(action: GameAction): boolean {
    return this.held.has(action) || this.padHeld.has(action);
  }

  private pollGamepad(): void {
    if (typeof navigator === "undefined" || !navigator.getGamepads) return;
    const next = new Set<GameAction>();
    for (const pad of navigator.getGamepads()) {
      if (!pad) continue;
      pad.buttons.forEach((btn, i) => {
        const action = GAMEPAD_BUTTON_MAP[i];
        if (action && btn.pressed) next.add(action);
      });
      const [lx = 0, ly = 0] = pad.axes;
      if (lx < -this.stickDeadZone) next.add("move-left");
      if (lx > this.stickDeadZone) next.add("move-right");
      if (ly < -this.stickDeadZone) next.add("move-up");
      if (ly > this.stickDeadZone) next.add("move-down");
    }
    next.forEach((action) => {
      if (!this.isHeld(action)) this.pressed.add(action);
    });
    this.padHeld.forEach((action) => {
      if (!next.has(action)) this.released.add(action);
    });
    this.padHeld = next;
  }
}
