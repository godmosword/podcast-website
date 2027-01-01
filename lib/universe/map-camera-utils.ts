import {
  MAP_STAGE,
  getMapStage,
  getZones,
  type MapLayout,
  type MapStage,
  type ZoneId,
} from "@/data/universe-zones";
import { MAP_PORTRAIT_LAYOUT_ENABLED } from "@/lib/universe/dev-map-flags";
import { getZoneArtTile } from "@/lib/universe/zone-art-tile";

/** 鏡頭縮放下限（zoom-out 到底）。 */
export const MIN_SCALE = 0.34;

/** 鏡頭縮放上限（zoom-in 到底）。2.4→2.0：幼兒 zoom 過近後整片海找不到島，
 *  收斂上限讓「最放大」仍看得到至少一座島的機率大增（A′ 馴化鏡頭）。 */
export const MAX_SCALE = 2.0;

/** 預設鏡頭比 fit 再退一點，讓島群不貼視窗邊、保留拖曳呼吸感。
 *  0.96：配合島群 bbox + 溫和直向放大（PORTRAIT_MAX_ZOOM）與 chrome inset。 */
export const FIT_MARGIN = 0.96;

/**
 * 島群 fit 外緣留白（stage px）：木牌／狀態 pill 與島 tile 外框之間的呼吸。
 * 不含 MAP_STAGE 空白海面——fit 對齊島群而非整張舞台。
 */
export const CONTENT_FIT_PAD = 36;

export type IslandContentBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
};

/** 五島 tile 聯集 bbox（含 CONTENT_FIT_PAD），供預設 fit 使用。預設橫式。 */
export function islandContentBounds(
  layout: MapLayout = "landscape",
): IslandContentBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const zone of getZones(layout)) {
    const tile = getZoneArtTile(zone.id);
    if (tile.mode !== "island") continue;
    const [ax, ay] = tile.anchorUV;
    const { w, h } = tile.stageSize;
    minX = Math.min(minX, zone.coord.x - ax * w);
    maxX = Math.max(maxX, zone.coord.x + (1 - ax) * w);
    minY = Math.min(minY, zone.coord.y - ay * h);
    maxY = Math.max(maxY, zone.coord.y + (1 - ay) * h);
  }

  minX -= CONTENT_FIT_PAD;
  minY -= CONTENT_FIT_PAD;
  maxX += CONTENT_FIT_PAD;
  maxY += CONTENT_FIT_PAD;

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/** 把 scale 夾在 MIN_SCALE–MAX_SCALE。 */
export function clampScale(scale: number): number {
  return Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE);
}

/** landmark 模式（歷史 fallback）的構圖框，對齊 `lib/universe-map.ts` 的 tileBox。 */
const LANDMARK_BOX = { w: 184, h: 150 } as const;

/**
 * 木牌欄在錨點下方佔的讓位（stage px）：木牌反縮放後約 44 螢幕 px，
 * 焦點往下推半個木牌高，島與木牌才一起落在畫面中央。
 */
export const NAMEPLATE_FOCUS_ALLOWANCE = 14;

export type IslandFocus = {
  /** 應置中於視窗的舞台座標（島圖視覺中心，非沙岸錨點）。 */
  center: { x: number; y: number };
  /** 島構圖框（stage px）：供 flyTo 夾住「島放得進畫面」的縮放上限。 */
  box: { w: number; h: number };
};

/**
 * 進島鏡頭焦點：island tile 的 anchorUV 是**沙岸底中心**（[0.5, 0.84]），
 * 直接把 zone.coord 置中會讓 84% 的島高落在畫面上緣（島頂被切）。
 * 故焦點取 tile box 視覺中心，再為木牌欄讓位。
 */
export function islandFocus(
  zoneId: ZoneId,
  layout: MapLayout = "landscape",
): IslandFocus {
  const zone = getZones(layout).find((z) => z.id === zoneId);
  const stage = getMapStage(layout);
  const coord = zone?.coord ?? { x: stage.width / 2, y: stage.height / 2 };
  const tile = getZoneArtTile(zoneId);
  if (tile.mode !== "island") {
    return { center: { x: coord.x, y: coord.y }, box: { ...LANDMARK_BOX } };
  }

  const [ax, ay] = tile.anchorUV;
  const { w, h } = tile.stageSize;
  return {
    center: {
      x: coord.x + (0.5 - ax) * w,
      y: coord.y + (0.5 - ay) * h + NAMEPLATE_FOCUS_ALLOWANCE,
    },
    box: { w, h },
  };
}

/** 島構圖框外緣留白（stage px）：島與視窗邊之間的呼吸，供 fitBox 上限使用。 */
export const ISLAND_FIT_PAD = 16;

/**
 * 「島放得進畫面」的縮放上限：島比視窗還寬（手機直向）時，
 * 置中也看不到全島，故把進島 scale 夾到 contain-fit。
 * 可用空間扣除木牌 pad + 右下 MapControls（與世界層 fit 一致）。
 */
export function fitScaleForBox(
  box: { w: number; h: number },
  viewportW: number,
  viewportH: number,
  layout: MapLayout = "landscape",
  phone?: PhoneLandscapeChrome,
): number {
  if (viewportW === 0 || viewportH === 0) return MAX_SCALE;
  // 直式進島：底部帶（控制鈕疊高）預留＋盒內置中，不扣右欄（設計審必改 6）。
  // 手機橫放進島：只扣島名把手與指示條，不然島太小、地標牌會疊在一起。
  const { availW, availH } =
    layout === "portrait" || phone
      ? insetAvailable(
          viewportW,
          viewportH,
          viewportInsetFor(viewportW, viewportH, layout, "island", phone),
        )
      : fitAvailableViewport(viewportW, viewportH);
  const pad = ISLAND_FIT_PAD * 2;
  return clampScale(
    Math.min(availW / (box.w + pad), availH / (box.h + pad)),
  );
}

/**
 * srcset `sizes`／島 props 用的縮放級距（0.25 一階）。
 * 連續 pinch zoom 時若每 tick 傳真實 scale，會打穿 memo；量化後同桶內不重渲染。
 */
export const MAP_SCALE_BUCKET = 0.25;

export function bucketMapScale(scale: number): number {
  const bucketed =
    Math.round(scale / MAP_SCALE_BUCKET) * MAP_SCALE_BUCKET;
  // 避免 round 到 0；下限對齊 MIN_SCALE 桶
  return Math.max(MAP_SCALE_BUCKET, bucketed);
}

export type CameraState = { scale: number; tx: number; ty: number };

/**
 * 以焦點像素（viewport 座標）縮放鏡頭，維持焦點下的舞台點不動。
 * 不含 viewport clamp；呼叫端接 `clampCamera`。
 */
export function zoomCameraAt(
  cam: CameraState,
  factor: number,
  focusX: number,
  focusY: number,
): CameraState {
  const ns = clampScale(cam.scale * factor);
  const realFactor = ns / cam.scale;
  if (realFactor === 1) return cam;
  return {
    scale: ns,
    tx: focusX - (focusX - cam.tx) * realFactor,
    ty: focusY - (focusY - cam.ty) * realFactor,
  };
}

/** 島群 bbox 中心：預設鏡頭對齊此點，讓島群在視窗置中，而非偏向某一座島（避免單側空海）。 */
export function islandContentCenter(
  layout: MapLayout = "landscape",
): { x: number; y: number } {
  const b = islandContentBounds(layout);
  return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
}

/**
 * 直向（portrait）相對 contain 的最大放大倍率。
 * 1＝嚴格 contain（五島完整、空海多）；1.5＝舊填高（外側易被橫切）。
 * 1.15＝溫和放大：島圖更顯著，允許輕微橫向溢出。
 */
export const PORTRAIT_MAX_ZOOM = 1.15;

/**
 * 島名木牌呼吸（螢幕 px，單邊）。
 *
 * `CONTENT_FIT_PAD` 是 stage 單位，會隨 fit 縮放一起縮小；但木牌反縮放後是**固定
 * 螢幕尺寸**，所以手機 fit 下那份留白不夠，最外側島的木牌會被視窗裁掉（375px 實測
 * 溢出 24px）。這裡改在螢幕空間預留，維持 MAP-MOBILE-FIT 的「五島可讀」。
 */
export const LABEL_SCREEN_PAD = 28;

/**
 * 右下 MapControls 佔用（螢幕 px，不含 safe-area）。
 * 對齊 `MapControls.module.css` 邊距 12、鈕 56。
 * 不全額扣三顆鈕疊高（375 寬會無謂壓到 MIN_SCALE）；改扣鈕寬 + 底部一顆半高度，
 * 讓外側島／進島構圖不被鈕心蓋住即可。
 */
export const MAP_CHROME_RIGHT = 12 + 56;
export const MAP_CHROME_BOTTOM = 12 + 56 + 20;

/**
 * 進島後底部召喚把手（螢幕 px，不含 safe）：min-height 56 + margin 12。
 * 高度小於 MapControls 疊高，故世界層／進島共用 bottom chrome 時取 max 即可。
 */
export const MAP_SUMMON_BOTTOM = 12 + 56;

/**
 * 手機世界層底部島選擇列高度（螢幕 px，不含 safe）。
 * 對齊 `IslandPickerStrip`；僅 ≤480 直向世界層顯示，fit 需預留。
 */
export const MAP_PICKER_HEIGHT = 72;

/**
 * 控制鈕下緣與島選擇列的間距（螢幕 px）。規範下限 8px，鈕有 4px 硬底邊，所以留 12。
 * 只算進世界層的 `--map-picker-offset`；島內沒有選擇列，控制鈕位置不變。
 */
export const MAP_PICKER_GAP = 12;

/** 手機直向寬度門檻：與 IslandPickerStrip／MapControls 手機樣式一致。 */
export const MAP_MOBILE_MAX_WIDTH = 480;

/**
 * 「手機直向」單一判準：≤480 且高大於寬。`fitAvailableViewport` 的 chrome 預留、
 * `layoutForViewport` 的版面選擇都吃這一條式子，兩處不得各自漂移。
 */
export function isMobilePortrait(w: number, h: number): boolean {
  return w > 0 && h > 0 && w <= MAP_MOBILE_MAX_WIDTH && h > w;
}

/**
 * 依量測到的 viewport 選版面。SSR／未量測一律橫式；
 * `MAP_PORTRAIT_LAYOUT_ENABLED=false` 時恆橫式（回滾閥）。
 */
export function layoutForViewport(w: number, h: number): MapLayout {
  if (!MAP_PORTRAIT_LAYOUT_ENABLED) return "landscape";
  return isMobilePortrait(w, h) ? "portrait" : "landscape";
}

/** 手機橫放才有的底部讓位；`safeBottom` 是 Home 指示條高度（px），沒有指示條的手機是 0。 */
export type PhoneLandscapeChrome = { safeBottom: number };

/** 手機橫放進島時，島頂到地圖上緣的呼吸（螢幕 px）。 */
const PHONE_ISLAND_TOP = 8;

/** 直式舞台 chrome 預留（螢幕 px）：上下左右扣掉後就是「chrome-free 盒」。 */
export type ViewportInset = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

/** 直式木牌翻轉門檻：fit ≈ 0.47 仍維持 6px 下掛（橫式門檻 0.5 見 map-camera-visual）。 */
export const PORTRAIT_LABEL_FLIP_SCALE = 0.4;

/** ≤480 MapControls 疊高：三顆 56 + 兩段 gap 8 + 底距 10（對齊 `MapControls.module.css`）。 */
export const MAP_CONTROLS_STACK_MOBILE = 10 + 56 * 3 + 8 * 2;

/**
 * 直式的 chrome 預留：不再扣整欄 `MAP_CHROME_RIGHT`（那是 390 寬的 17%，
 * 也是島做不到 120px 的元兇），改成「底部帶」——世界層＝島選擇列＋一顆控制鈕淨空，
 * 進島＝控制鈕疊高（召喚把手比它矮，取 max 即可）。構圖（ocean 偏左）負責讓右下角空出來，
 * T1 幾何測試鎖住「島 footprint／木牌 ∩ MapControls 矩形 = ∅」。
 *
 * 橫式只有手機橫放會給 `phone`：世界層讓開 Home 指示條，島群往上移半條；
 * 進島再讓開底部中間的「來這裡逛逛」把手。平板與桌機四邊都不預留。
 */
export function viewportInsetFor(
  w: number,
  h: number,
  layout: MapLayout,
  level: "world" | "island",
  phone?: PhoneLandscapeChrome,
): ViewportInset {
  if (layout === "landscape") {
    if (!phone) return { left: 0, top: 0, right: 0, bottom: 0 };
    if (level === "world") return { left: 0, top: 0, right: 0, bottom: phone.safeBottom };
    return {
      left: 0,
      top: PHONE_ISLAND_TOP,
      right: 0,
      bottom: MAP_SUMMON_BOTTOM + phone.safeBottom,
    };
  }
  // 世界層只留島選擇列＋呼吸：控制鈕在右下角，直式構圖（ocean 偏左）已把那個角空出來，
  // 不再像橫式那樣多扣一顆鈕高——實機 map 視窗是 100dvh−頂欄（390 寬約 779 高），
  // 多扣 68px 會把小島壓回 113px。
  const bottom =
    level === "world"
      ? MAP_PICKER_HEIGHT + 8
      : Math.max(MAP_CONTROLS_STACK_MOBILE, MAP_SUMMON_BOTTOM);
  return {
    left: LABEL_SCREEN_PAD,
    top: LABEL_SCREEN_PAD,
    right: LABEL_SCREEN_PAD,
    bottom,
  };
}

function insetAvailable(
  w: number,
  h: number,
  inset: ViewportInset,
): { availW: number; availH: number } {
  return {
    availW: Math.max(1, w - inset.left - inset.right),
    availH: Math.max(1, h - inset.top - inset.bottom),
  };
}

/**
 * chrome-free 盒中心相對視窗中心的位移（螢幕 px）；供 `poseFor` 的 offsetY。
 * 底部帶比頂部厚時為負：舞台往上推，島群落在盒中央而不是視窗中央。
 */
export function insetCenterOffsetY(inset: ViewportInset): number {
  return (inset.top - inset.bottom) / 2;
}

/**
 * fit 可用視窗：扣木牌 pad 與右下／底部 chrome，避免島被控制鈕／選擇列蓋住。
 * `safeBottom`＝手機橫放的 Home 指示條（控制鈕也往上讓了同樣高度），其他情況是 0。
 */
export function fitAvailableViewport(
  w: number,
  h: number,
  safeBottom = 0,
): { availW: number; availH: number } {
  const left = LABEL_SCREEN_PAD;
  const top = LABEL_SCREEN_PAD;
  const right = Math.max(LABEL_SCREEN_PAD, MAP_CHROME_RIGHT);
  const mobilePortrait = isMobilePortrait(w, h);
  // 選擇列貼底，MapControls 疊在列上方 → 直向手機預留列高 + 一顆控制鈕淨空
  const mobileWorldBottom = mobilePortrait
    ? MAP_PICKER_HEIGHT + 8 + 12 + 56
    : 0;
  const bottom = Math.max(
    LABEL_SCREEN_PAD,
    MAP_CHROME_BOTTOM,
    MAP_SUMMON_BOTTOM,
    mobileWorldBottom,
  );
  return {
    availW: Math.max(1, w - left - right),
    availH: Math.max(1, h - top - bottom - safeBottom),
  };
}

/** 依 viewport 尺寸算預設島群 contain-fit 鏡頭倍率（含 FIT_MARGIN 與 clamp）。
 *  橫式版面且 h>w（平板直立）允許溫和放大（PORTRAIT_MAX_ZOOM），並扣 chrome／選擇列 inset。
 *  直式版面走純 contain：群島本身就是直式，底部帶已是呼吸，FIT_MARGIN 不再扣（設計審可選項）。 */
export function fitScaleFor(
  w: number,
  h: number,
  layout: MapLayout = "landscape",
  phone?: PhoneLandscapeChrome,
): number {
  if (w === 0 || h === 0) return 1;
  const bounds = islandContentBounds(layout);
  if (layout === "portrait") {
    const inset = viewportInsetFor(w, h, layout, "world");
    const { availW, availH } = insetAvailable(w, h, inset);
    return clampScale(
      Math.min(availW / bounds.width, availH / bounds.height),
    );
  }
  const { availW, availH } = fitAvailableViewport(w, h, phone?.safeBottom);
  const contain = Math.min(availW / bounds.width, availH / bounds.height);
  const scale =
    h > w
      ? Math.min(availH / bounds.height, contain * PORTRAIT_MAX_ZOOM)
      : contain;
  return clampScale(scale * FIT_MARGIN);
}

type Camera = { scale: number; tx: number; ty: number };

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * 夾住鏡頭平移。
 * 舞台放得下時置中；放不下時允許任一舞台點移到中心。
 * 「中心」＝chrome-free 盒中心（`inset`）；未給 inset 即整個 viewport（橫式零差）。
 */
export function clampCamera(
  next: Camera,
  viewportW: number,
  viewportH: number,
  stage: MapStage = MAP_STAGE,
  inset?: ViewportInset,
): Camera {
  if (viewportW === 0 || viewportH === 0) return next;

  const stageW = stage.width * next.scale;
  const stageH = stage.height * next.scale;
  const left = inset?.left ?? 0;
  const top = inset?.top ?? 0;
  const boxW = viewportW - left - (inset?.right ?? 0);
  const boxH = viewportH - top - (inset?.bottom ?? 0);
  const cx = left + boxW / 2;
  const cy = top + boxH / 2;

  const tx =
    stageW <= boxW
      ? left + (boxW - stageW) / 2
      : clamp(next.tx, cx - stageW, cx);
  const ty =
    stageH <= boxH
      ? top + (boxH - stageH) / 2
      : clamp(next.ty, cy - stageH, cy);

  return { scale: next.scale, tx, ty };
}

/** 迷路判定的視窗外緣寬容（螢幕 px）：島心離視窗邊在此距離內仍算「看得到」。 */
export const RECENTER_VISIBLE_MARGIN_PX = 40;

/** 鏡頭靜止多久後檢查迷路（ms）：拖曳／慣性期間值持續變動會一直順延。 */
export const RECENTER_IDLE_MS = 700;

/**
 * 迷路自救判定：目前鏡頭下是否至少有一個座標點（島心）落在視窗（含 margin）內。
 * 全部落在視窗外＝孩子把地圖拖到只剩海，該自動飛回樂園。
 */
export function anyPointVisible(
  cam: Camera,
  viewportW: number,
  viewportH: number,
  points: readonly { x: number; y: number }[],
  margin: number = RECENTER_VISIBLE_MARGIN_PX,
): boolean {
  if (viewportW === 0 || viewportH === 0) return true;
  return points.some((p) => {
    const sx = p.x * cam.scale + cam.tx;
    const sy = p.y * cam.scale + cam.ty;
    return (
      sx >= -margin &&
      sx <= viewportW + margin &&
      sy >= -margin &&
      sy <= viewportH + margin
    );
  });
}

/** 依 wheel deltaY 計算平滑縮放倍率（clamped）。 */
export function wheelZoomFactor(deltaY: number): number {
  const clamped = Math.max(-120, Math.min(120, deltaY));
  const factor = Math.exp(-clamped * 0.002);
  return Math.min(Math.max(factor, 0.92), 1.08);
}

/** 拖曳判定門檻（像素）：指標移動未超過此距離視為點擊、不啟動平移。 */
export const DRAG_SLOP_PX = 8;

/** 雙擊/雙點放大：兩次點擊的最大時間間隔（毫秒）。 */
export const DOUBLE_TAP_MS = 300;
/** 雙擊/雙點放大：兩次點擊的最大位移（螢幕 px），超過視為兩次獨立點擊。 */
export const DOUBLE_TAP_DIST_PX = 30;
/** 雙擊/雙點放大的縮放倍率（相對當前 scale；達 MAX_SCALE 由 flyTo 自然 no-op）。 */
export const DOUBLE_TAP_ZOOM = 1.8;

/** 一次點擊取樣（螢幕座標 + 時間戳）。 */
export type TapSample = { t: number; x: number; y: number };

/** 判定兩次點擊是否構成雙擊：時間間隔與位移皆在門檻內。 */
export function isDoubleTap(
  prev: TapSample | null,
  next: TapSample,
  maxMs: number = DOUBLE_TAP_MS,
  maxDistPx: number = DOUBLE_TAP_DIST_PX,
): boolean {
  if (!prev) return false;
  if (next.t - prev.t > maxMs) return false;
  return exceedsDragSlop(next.x - prev.x, next.y - prev.y, maxDistPx) === false;
}

/** 判斷指標位移是否已越過拖曳門檻（用平方比較避免開根號）。 */
export function exceedsDragSlop(
  dx: number,
  dy: number,
  slop: number = DRAG_SLOP_PX,
): boolean {
  return dx * dx + dy * dy >= slop * slop;
}

/** 慣性甩動的起始最低速度（px/ms）；放手時低於此不觸發慣性。 */
export const MIN_FLING_SPEED = 0.05;

/** 慣性停止速度（px/ms）；衰減到此以下即停止動畫。 */
export const INERTIA_STOP_SPEED = 0.008;

/** 慣性衰減時間常數（ms）：速度每經過此毫秒數衰減為 1/e，數值越大滑得越遠。 */
export const INERTIA_DECAY_TAU = 325;

/** 速度取樣的指數平滑係數（0–1，越大越偏向最新的瞬時速度）。 */
export const VELOCITY_BLEND_ALPHA = 0.4;

/** 放手前的靜止判定（ms）：距最後一次移動超過此時間視為停住，不甩動。 */
export const VELOCITY_IDLE_RESET_MS = 80;

/** 依經過時間對速度做指數衰減（時間無關於幀率，長短幀一致）。 */
export function decayVelocity(
  v: number,
  dtMs: number,
  tau: number = INERTIA_DECAY_TAU,
): number {
  return v * Math.exp(-dtMs / tau);
}

/** 指數平滑混合速度取樣：回傳 prev 與 instant 的加權值（alpha 偏向 instant）。 */
export function blendVelocity(
  prev: number,
  instant: number,
  alpha: number = VELOCITY_BLEND_ALPHA,
): number {
  return prev * (1 - alpha) + instant * alpha;
}

/**
 * 把「舞台某點置中於視窗」轉成相機 pose（未 clamp；呼叫端接 `clampCamera`）。
 * offsetY 為正時把舞台往下推（島在畫面上移）。
 */
export function poseFor(
  coord: { x: number; y: number },
  scale: number,
  viewportW: number,
  viewportH: number,
  offsetY = 0,
): CameraState {
  return {
    scale,
    tx: viewportW / 2 - coord.x * scale,
    ty: viewportH / 2 - coord.y * scale + offsetY,
  };
}

/** `poseFor` 的反函式：目前鏡頭下位於視窗中心的舞台座標。 */
export function cameraCenter(
  cam: CameraState,
  viewportW: number,
  viewportH: number,
): { x: number; y: number } {
  return {
    x: (viewportW / 2 - cam.tx) / cam.scale,
    y: (viewportH / 2 - cam.ty) / cam.scale,
  };
}

/**
 * van Wijk & Nuij 曲率參數（INFOVIS '03「Smooth and efficient zooming and panning」）。
 * 1.414 為論文與 Mapbox flyTo 的預設值。
 */
export const FLY_RHO = 1.414;

/**
 * 飛行「感知速度」（van Wijk 世界單位／秒）：時長 = 感知路徑長 S ÷ 此速度。
 * 校準基準為手機直向（390×740，主要使用情境）：進島車車樂園約 390ms、
 * 雙擊放大約 245ms——刻意對齊改動前手調的 450／250 手感。調小＝整體變慢。
 */
export const FLY_VELOCITY = 2.5;

/** 飛行時長下限（ms）：極短位移也別瞬移，孩子需要看得到鏡頭在動。 */
export const MIN_FLY_MS = 180;
/** 飛行時長上限（ms）：跨全圖也不該拖過久。 */
export const MAX_FLY_MS = 700;

/** 純縮放判定門檻（stage px）：位移小於此值走退化分支，避免除以近零。 */
const FLY_PAN_EPS = 1e-6;

/**
 * van Wijk & Nuij 的感知路徑長 S：同時計入平移與縮放，且縮放取對數尺度
 * （0.34→0.68 的感知距離大於 1.6→2.0，雖然兩者都是放大一倍以內）。
 *
 * 注意：這裡只借用論文的「距離度量」，不採用其參數化弧線路徑——實際過場仍由
 * CSS transition 直線插值（見 map-camera-visual.ts）。
 */
export function flyPathLength(
  from: CameraState,
  to: CameraState,
  viewportW: number,
  viewportH: number,
): number {
  if (viewportW === 0 || viewportH === 0) return 0;

  const c0 = cameraCenter(from, viewportW, viewportH);
  const c1 = cameraCenter(to, viewportW, viewportH);
  const du = Math.hypot(c1.x - c0.x, c1.y - c0.y);

  // 視窗涵蓋的世界寬度（stage px）：縮放越大看得越少。
  const w0 = viewportW / from.scale;
  const w1 = viewportW / to.scale;

  const rho2 = FLY_RHO * FLY_RHO;
  if (du < FLY_PAN_EPS) {
    // 純縮放：退化為對數距離。
    return Math.abs(Math.log(w1 / w0)) / FLY_RHO;
  }

  const rho4 = rho2 * rho2;
  const b0 = (w1 * w1 - w0 * w0 + rho4 * du * du) / (2 * w0 * rho2 * du);
  const b1 = (w1 * w1 - w0 * w0 - rho4 * du * du) / (2 * w1 * rho2 * du);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  return (r1 - r0) / FLY_RHO;
}

/**
 * 依起訖鏡頭推導過場時長（ms）：近距離縮放自動變快、跨島飛行自動變慢，
 * 不需要為每個呼叫點各拍一個常數。
 */
export function flyDurationFor(
  from: CameraState,
  to: CameraState,
  viewportW: number,
  viewportH: number,
): number {
  const ms = (flyPathLength(from, to, viewportW, viewportH) / FLY_VELOCITY) * 1000;
  if (!Number.isFinite(ms)) return MIN_FLY_MS;
  return clamp(ms, MIN_FLY_MS, MAX_FLY_MS);
}
