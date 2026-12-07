import {
  BRAKE_ACCEL,
  kickEffort,
  limitAt,
  lookAssist,
  motionStep,
  netAccel,
  quant,
  restEffort,
  targetEffort,
  type Motion,
} from "@/lib/games/orange-express/physics";
import { COURSE_RULES, courseFor, stationsFor, stopEpsilon } from "@/lib/games/orange-express/routes";
import { eventsBefore, honkEvent, judgeEvents, quietSlow, waveEvent } from "@/lib/games/orange-express/events";
import { legStart, onScenic, sectionAt, sectionStart } from "@/lib/games/orange-express/journey";
import { isSmoothStop } from "@/lib/games/orange-express/medals";
import {
  BRAKE_MAX,
  EMERGENCY,
  POWER_MAX,
  type BrakeNotch,
  type CourseId,
  type DriverId,
  type LevelId,
  type OrangeExpressHook,
  type PointTask,
  type PowerNotch,
  type RouteId,
  type RunAction,
  type RunState,
  type SpeedSign,
  type Station,
  type StopGrade,
} from "@/lib/games/orange-express/types";

export {
  AUTO_BRAKE_DECEL,
  AUTO_BRAKE_MARGIN,
  BLEED,
  BRAKE_ACCEL,
  COAST_DRAG,
  CRUISE_LIMIT,
  LOOK_CREEP,
  POWER_ACCEL,
  PROGRESS_RATE,
  limitAt,
} from "@/lib/games/orange-express/physics";

export const DT_CAP = 0.1;
export const BOARD_STEP = 0.4;
/** 倒車每秒退多少進度。約兩到三秒退回窗前。 */
export const REVERSE_RATE = 0.16;
/** 倒車退到窗頭前面多少。 */
export const REVERSE_TO = 0.08;
/** 對向列車從遠方出現到車尾過去的秒數。 */
export const PASS_DURATION = 2.9;
const GRADE_EPSILON = 1e-6;
/** 過降速牌時不高於限速的這麼多倍，就算提前慢下來（容得下作用延遲）。 */
export const EARLY_SLOW_SLACK = 1.1;
/** 停車預測的固定步長與上限（20 秒內沒停就不畫三角）。 */
export const PREDICT_DT = 1 / 30;
export const PREDICT_STEPS = 600;

const POWER_ALL: readonly PowerNotch[] = [0, 1, 2, 3, 4];
/** 慢慢看：P0–P2，小橘幫忙停，只開得到慢慢的。 */
const LOOK_POWERS: readonly PowerNotch[] = [0, 1, 2];
/** 小小司機與大司機：鬆、慢、快三格（P0／P2／P4）。最快仍被速度旗壓住，只是起步沒有 P1 那麼慢。 */
const THREE_POWERS: readonly PowerNotch[] = [0, 2, POWER_MAX];

/** 動力桿上排的格，跟規則組走。只有小站長留 P0–P4 五格。 */
export function powerNotches(course: CourseId): readonly PowerNotch[] {
  if (course === "look") return LOOK_POWERS;
  if (course === "captain") return POWER_ALL;
  return THREE_POWERS;
}

export function powerCap(course: CourseId): PowerNotch {
  const notches = powerNotches(course);
  return notches[notches.length - 1]!;
}

/**
 * 圖示桿面（慢慢看、小小司機、大司機）：格上畫圖示、寫字，不寫 P／B 代碼，駕駛台只留門、停車兩盞燈。
 * 格數另外看 powerNotches／brakeNotches；只有小站長是寫代碼的完整桿面。
 */
export function simpleLevers(course: CourseId): boolean {
  return course !== "captain";
}

/** 吸到最近的一格；等距時取小的（小小司機的 P1 吸到「鬆」、P3 吸到「慢」，不會一推就最快）。 */
function snapTo<T extends number>(notches: readonly T[], raw: number): T {
  let best = notches[0]!;
  for (const notch of notches) {
    if (Math.abs(notch - raw) < Math.abs(best - raw)) best = notch;
  }
  return best;
}

export function snapPower(course: CourseId, n: number): PowerNotch {
  return snapTo(powerNotches(course), clampPower(n));
}

/** 鍵盤 ↑↓ 照這一組有的格子走一格；dir 1 是多推一格。 */
export function stepPower(course: CourseId, from: number, dir: 1 | -1): PowerNotch {
  const notches = powerNotches(course);
  const index = notches.indexOf(snapPower(course, from));
  return notches[Math.min(notches.length - 1, Math.max(0, index + dir))]!;
}

export function clampPower(n: number, max: PowerNotch = POWER_MAX): PowerNotch {
  if (!Number.isFinite(n)) return 0;
  const next = Math.round(n);
  if (next <= 0) return 0;
  if (next >= max) return max;
  return next as PowerNotch;
}

export function clampBrake(n: number): BrakeNotch {
  if (!Number.isFinite(n)) return 0;
  const next = Math.round(n);
  if (next <= 0) return 0;
  if (next >= BRAKE_MAX) return BRAKE_MAX;
  return next as BrakeNotch;
}

/** 低齡的煞車桿只排三格：鬆、停（B3）、緊急。 */
const SIMPLE_BRAKES: readonly BrakeNotch[] = [0, 3, EMERGENCY];
/** 大司機四格：鬆、輕（B2）、停（B3）、緊急。留「輕」才學得到平穩停車。 */
const BIG_BRAKES: readonly BrakeNotch[] = [0, 2, 3, EMERGENCY];
const ALL_BRAKES: readonly BrakeNotch[] = [0, 1, 2, 3, 4, EMERGENCY];

export function brakeNotches(course: CourseId): readonly BrakeNotch[] {
  if (course === "big") return BIG_BRAKES;
  if (course === "captain") return ALL_BRAKES;
  return SIMPLE_BRAKES;
}

/** 吸到這一組有的最近一格；等距時取小的（B4 吸到「停」、B1 吸到「鬆」，不會誤拉緊急）。 */
export function snapBrake(course: CourseId, n: number): BrakeNotch {
  return snapTo(brakeNotches(course), clampBrake(n));
}

/** 鍵盤 ←→ 照這一組有的格子走一格；dir 1 是多拉一格煞車。 */
export function stepBrake(course: CourseId, from: number, dir: 1 | -1): BrakeNotch {
  const notches = brakeNotches(course);
  const index = notches.indexOf(snapBrake(course, from));
  return notches[Math.min(notches.length - 1, Math.max(0, index + dir))]!;
}

export function currentStation(state: RunState): Station {
  return state.stations[state.stationIndex] ?? state.stations[0]!;
}

export function currentLimit(state: RunState): number {
  return limitAt(currentStation(state), state.progress);
}

/** 前面最近、還沒經過的速限牌（給前窗的提示用）。 */
export function nextSign(state: RunState, ahead = 0.08): { at: number; limit: number } | null {
  const station = currentStation(state);
  for (const sign of station.signs) {
    if (sign.at > state.progress && sign.at - state.progress <= ahead) return sign;
  }
  return null;
}

/** 出發號誌是紅燈：推動力車也不走，等對向列車過去。 */
export function signalRed(state: RunState): boolean {
  return state.signal === "red";
}

/**
 * 前面要降速的那面牌（提示已經出現、比現在的速度旗低）。只有看速限牌的規則組（大司機、小站長）才有。
 * 提前慢下來就是在這面牌提示出現後、過牌之前先放動力或拉煞車。
 */
export function slowingSignAhead(state: RunState): SpeedSign | null {
  if (!COURSE_RULES[state.course].signs) return null;
  const sign = nextSign(state);
  if (!sign) return null;
  return sign.limit < currentLimit(state) ? sign : null;
}

export function inTunnel(state: RunState): boolean {
  const tunnel = currentStation(state).tunnel;
  return tunnel !== null && state.progress >= tunnel.from && state.progress <= tunnel.to;
}

export function onBridge(state: RunState): boolean {
  const bridge = currentStation(state).bridge;
  return bridge !== null && state.progress >= bridge.from && state.progress <= bridge.to;
}

/** 在鐵橋上、這一組有鐵橋打招呼、還沒按過（大司機沒有：喇叭留給地標招呼）。 */
export function bridgeGreetPending(state: RunState): boolean {
  return COURSE_RULES[state.course].bridgeGreet && !state.bridgeGreeted && onBridge(state);
}

/** 現在可以做的指差確認。倒車、開門、到終點時不出題。 */
export function pendingPoint(state: RunState): PointTask | null {
  if (state.phase === "reversing" || state.phase === "doors-open" || state.phase === "route-done") {
    return null;
  }
  for (const task of currentStation(state).points) {
    if (state.pointsDone.includes(task.id)) continue;
    // 紅燈時不出「號誌，綠燈！」：轉綠了才確認。
    if (task.kind === "signal" && signalRed(state)) continue;
    if (state.progress >= task.at && state.progress <= task.until) return task;
  }
  return null;
}

export function pointTotal(state: RunState): number {
  return state.stations.reduce((sum, station) => sum + station.points.length, 0);
}

/** seed：沿途事件的排法（只有大司機的旅程用得到；測試預設 0 固定排法）。 */
export function createRun(level: LevelId, driver: DriverId = "big", seed = 0, route: RouteId = "orange"): RunState {
  const stations = stationsFor(level, driver, seed, route);
  return {
    level,
    course: courseFor(level, driver),
    stations,
    stationIndex: 0,
    phase: "running",
    power: level === "look" ? 1 : 0,
    brake: 0,
    ...restEffort(0),
    stopJerk: 0,
    smoothStops: 0,
    speed: 0,
    // 有旅程時從第一段風景段出發。
    progress: legStart(stations[0]!),
    boarded: 0,
    boardTimer: 0,
    misses: 0,
    grades: [],
    autoBrake: false,
    autoBrakeCount: 0,
    passing: null,
    passedTrain: false,
    signal: "green",
    earlySlows: 0,
    slowPrep: null,
    bridgeGreeted: false,
    bridgeGreets: 0,
    landmarkGreets: [],
    pointsDone: [],
    events: {},
  };
}

function inWindow(station: Station, progress: number): boolean {
  return progress >= station.window.start && progress <= station.window.end;
}

export function gradeFor(station: Station, progress: number): StopGrade {
  return Math.abs(progress - station.target) <= station.greenHalf + GRADE_EPSILON ? "green" : "yellow";
}

function withGrade(state: RunState, progress: number): readonly StopGrade[] {
  if (state.grades[state.stationIndex]) return state.grades;
  const next = state.grades.slice();
  next[state.stationIndex] = gradeFor(currentStation(state), progress);
  return next;
}

/** 停好、倒車、出站：作用回到「車停著」（沒有動力，煞車就是桿位）。 */
function stopHere(state: RunState, progress: number, stopJerk = 0): RunState {
  const firstStop = state.grades[state.stationIndex] === undefined;
  const measuredJerk = quant(Math.max(0, stopJerk));
  const smoothStops =
    firstStop && isSmoothStop({ ...state, stopJerk: measuredJerk })
      ? state.smoothStops + 1
      : state.smoothStops;
  return {
    ...state,
    ...restEffort(state.brake),
    stopJerk: measuredJerk,
    smoothStops,
    progress,
    speed: 0,
    autoBrake: false,
    phase: "stopped",
    grades: withGrade(state, progress),
  };
}

/**
 * 桿位的目標加速度（作用都跟上之後）。煞車一拉，動力就斷開；自動輕煞時動力也斷開。
 * 實際每一幀用的是延遲後的作用，見 physics.ts 的 motionStep。
 */
export function accelFor(state: RunState): number {
  const station = currentStation(state);
  const assist = lookAssist(state.level, station, state.progress, state.speed);
  if (assist !== null) return Math.min(assist, -BRAKE_ACCEL[state.brake]);
  return netAccel(targetEffort(state));
}

function motionOf(state: RunState): Motion {
  return {
    course: state.course,
    level: state.level,
    station: currentStation(state),
    power: state.power,
    brake: state.brake,
    autoBrake: state.autoBrake,
    tractive: state.tractive,
    braking: state.braking,
    speed: state.speed,
    progress: state.progress,
    autoBrakeRule: COURSE_RULES[state.course].autoBrake,
  };
}

/**
 * 照現在的桿位，車會停在哪裡（這一站的 0–1）。
 * 用跟 reducer 同一個 motionStep、固定步長往前推（含作用延遲、速度旗、慢慢看爬行），停的判定也一樣：
 * 在區間裡慢到「算停住」就停在那；區間前就停住則停在那；會開過頭時照樣往後推，回傳窗尾後面的點（畫面顯示超過）。
 * 沒拉煞車（推動力、滑行、只有自動輕煞）或 20 秒內停不下來：null，不畫預測點。
 */
export function predictStop(state: RunState): number | null {
  if (state.phase === "stopped" || state.phase === "doors-open") return state.progress;
  if (state.phase !== "running" && state.phase !== "in-window") return null;
  if (state.speed <= 0) return state.progress;
  // 風景段沒有停車窗，不畫預測點。
  if (onScenic(state.progress)) return null;
  const station = currentStation(state);
  if (state.brake === 0 && lookAssist(state.level, station, state.progress, state.speed) === null) return null;
  const epsilon = stopEpsilon(state.course);
  let motion = motionOf(state);
  let overrun = false;
  for (let i = 0; i < PREDICT_STEPS; i += 1) {
    const next = motionStep(motion, PREDICT_DT);
    motion = { ...motion, ...next };
    if (!overrun && next.progress > station.window.end) {
      if (next.speed <= epsilon) return station.window.end;
      overrun = true;
    }
    if (overrun) {
      if (next.speed <= epsilon || next.progress >= 1.2) return quant(Math.min(1.2, next.progress));
    } else if (next.speed <= 0 || (inWindow(station, next.progress) && next.speed <= epsilon)) {
      return next.progress;
    }
  }
  return null;
}

/** 速度 0 又在窗裡，就當成已經停好。 */
export function normalizePhase(state: RunState): RunState {
  if (state.phase === "doors-open" || state.phase === "route-done" || state.phase === "reversing") {
    return state;
  }
  const station = currentStation(state);
  const epsilon = stopEpsilon(state.course);
  if (inWindow(station, state.progress) && state.speed <= epsilon) {
    if (state.phase === "stopped" && state.speed === 0) return state;
    return stopHere(state, state.progress);
  }
  if (inWindow(station, state.progress)) {
    if (state.phase === "in-window") return state;
    return { ...state, phase: "in-window" };
  }
  if (state.phase === "running") return state;
  return { ...state, phase: "running" };
}

function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function withHook(state: RunState, hook: OrangeExpressHook | null | undefined): RunState {
  if (!hook) return state;
  const stationCount = state.stations.length;
  const stationIndex = Math.min(
    stationCount - 1,
    Math.max(0, Math.floor(finiteOr(hook.stationIndex, state.stationIndex))),
  );
  const target = state.stations[stationIndex]!;
  // 沒寫 progress、寫了 section：跳到那一段風景段的起點。跳站沒寫的話停在站段（測試與基準不變）。
  const sectionFrom =
    hook.progress === undefined && typeof hook.section === "number" && Number.isFinite(hook.section)
      ? sectionStart(target, Math.max(0, Math.floor(hook.section)))
      : undefined;
  const fallback = stationIndex === state.stationIndex ? state.progress : Math.max(0, state.progress);
  const progress = quant(
    Math.min(1, Math.max(legStart(target), sectionFrom ?? finiteOr(hook.progress, fallback))),
  );
  const speed = quant(Math.max(0, finiteOr(hook.speed, state.speed)));
  const misses = Math.max(0, Math.floor(finiteOr(hook.misses, state.misses)));
  const power = snapPower(state.course, finiteOr(hook.power, state.power));
  const brake = snapBrake(state.course, finiteOr(hook.brake, state.brake));
  // 測試直接跳桿位時作用也直接到位，不用等延遲；沒給桿位就保留原本的作用。
  const leversGiven = hook.power !== undefined || hook.brake !== undefined;
  const effort = leversGiven
    ? targetEffort({ course: state.course, power, brake, autoBrake: false })
    : { tractive: state.tractive, braking: state.braking };
  const sameStation = stationIndex === state.stationIndex;
  const grades = sameStation ? state.grades : state.grades.slice(0, stationIndex);
  // 跳站預設綠燈（測試與基準不會卡在紅燈）；寫 red 才從起點等對向列車。
  const signal =
    hook.signal === "red" || hook.signal === "green" ? hook.signal : sameStation ? state.signal : "green";
  const hookPassing =
    typeof hook.passing === "number" && Number.isFinite(hook.passing)
      ? quant(Math.min(PASS_DURATION, Math.max(0, hook.passing)))
      : sameStation
        ? state.passing
        : null;
  const passing = signal === "red" ? (hookPassing ?? 0) : hookPassing;
  const red = signal === "red";
  const landed = red ? legStart(target) : progress;
  // 跳到別段（或別站）時，目的地這一段以後的事件結果清掉，到了再重新結算。
  const fromSection = sectionAt(currentStation(state), state.progress);
  const toSection = sectionAt(target, landed);
  const events =
    sameStation && fromSection === toSection ? state.events : eventsBefore(state.events, stationIndex, toSection);
  return normalizePhase({
    ...state,
    stationIndex,
    // 紅燈從這一站出站那一刻等（有風景段時是第一段風景段起點）。
    progress: landed,
    speed: red ? 0 : speed,
    misses,
    power,
    brake,
    ...(red ? restEffort(brake) : effort),
    grades,
    events,
    passing,
    signal,
    slowPrep: null,
    passedTrain: passing !== null || (sameStation && state.passedTrain),
    bridgeGreeted: sameStation && state.bridgeGreeted,
    autoBrake: false,
    boarded: 0,
    boardTimer: 0,
    phase: "running",
  });
}

/**
 * 大司機、小站長開門等人時，這一站還沒跟地標打招呼。
 * 停好還沒開門時不出：那時「開門」是唯一要按的，一次只做一件事；等朋友上車的空檔才打招呼。
 */
export function landmarkTaskPending(state: RunState): boolean {
  if (!COURSE_RULES[state.course].landmarkGreet) return false;
  if (state.phase !== "doors-open") return false;
  return !state.landmarkGreets.includes(state.stationIndex);
}

/**
 * 喇叭記一筆「打招呼」只有兩種時候：停好後跟這一站的地標（大司機、小站長），
 * 或在鐵橋上第一次按。其他時候回傳同一個物件。
 */
export function honk(state: RunState): RunState {
  if (landmarkTaskPending(state)) {
    return { ...state, landmarkGreets: [...state.landmarkGreets, state.stationIndex] };
  }
  // 平交道（風景段，跟站段的鐵橋不會同時）。
  const evented = honkEvent(state);
  if (evented) return evented;
  if (!bridgeGreetPending(state)) return state;
  return { ...state, bridgeGreeted: true, bridgeGreets: state.bridgeGreets + 1 };
}

function applyMotion(state: RunState, dt: number): RunState {
  const station = currentStation(state);
  const epsilon = stopEpsilon(state.course);
  const motion = motionStep(motionOf(state), dt);
  const { speed, progress } = motion;
  // 小鴨已經做到時，降速區的輕煞是小橘幫忙，不響、不算。
  const autoBrakeCount = state.autoBrakeCount + (motion.autoBrakeStarted && !quietSlow(state) ? 1 : 0);

  let passing = state.passing;
  let passedTrain = state.passedTrain;
  if (passing !== null) {
    passing = quant(passing + dt);
    if (passing >= PASS_DURATION) passing = null;
  } else if (!passedTrain && station.passAt !== null && progress >= station.passAt) {
    passing = 0;
    passedTrain = true;
  }

  const moved = {
    ...state,
    ...earlySlowAfter(state, progress, speed),
    autoBrake: motion.autoBrake,
    autoBrakeCount,
    tractive: motion.tractive,
    braking: motion.braking,
    passing,
    passedTrain,
  };

  if (progress > station.window.end) {
    if (speed <= epsilon) return stopHere(moved, station.window.end, motion.deceleration);
    return {
      ...moved,
      ...restEffort(state.brake),
      progress: station.window.end,
      speed: 0,
      power: 0,
      autoBrake: false,
      phase: "reversing",
      misses: state.misses + 1,
      boarded: 0,
      boardTimer: 0,
    };
  }

  if (inWindow(station, progress) && speed <= epsilon) {
    return stopHere(moved, progress, motion.deceleration);
  }
  if (inWindow(station, progress)) return { ...moved, progress, speed, phase: "in-window" };
  return { ...moved, progress, speed, phase: "running" };
}

/**
 * 提前慢下來：降速牌的提示出現後、車比牌子的速度快時先放動力或拉煞車，記下準備好了；
 * 過牌那一幀速度不高於限速 × EARLY_SLOW_SLACK 就加一次。來不及也沒關係，自動輕煞照樣幫忙。
 */
function earlySlowAfter(
  state: RunState,
  progress: number,
  speed: number,
): Pick<RunState, "earlySlows" | "slowPrep"> {
  let slowPrep = state.slowPrep;
  let earlySlows = state.earlySlows;
  const ahead = slowingSignAhead(state);
  if (ahead && slowPrep !== ahead.at && state.speed > ahead.limit && (state.power === 0 || state.brake > 0)) {
    slowPrep = ahead.at;
  }
  for (const sign of currentStation(state).signs) {
    if (state.progress >= sign.at || progress < sign.at) continue;
    if (slowPrep === sign.at) {
      if (speed <= sign.limit * EARLY_SLOW_SLACK) earlySlows += 1;
      slowPrep = null;
    }
  }
  return { earlySlows, slowPrep };
}

/**
 * 紅燈等對向列車：車不走、動力不作用；對向列車車尾過去的那一刻轉綠。
 * 動力桿已經推著的話，轉綠時跟剛推下去一樣先跳一點再跟上，不必再推一次。
 */
function holdAtSignal(state: RunState, dt: number): RunState {
  const passing = quant((state.passing ?? 0) + dt);
  if (passing < PASS_DURATION) {
    return { ...state, ...restEffort(state.brake), speed: 0, passing, passedTrain: true };
  }
  const green: RunState = { ...state, ...restEffort(state.brake), speed: 0, signal: "green", passing: null, passedTrain: true };
  return { ...green, ...kickEffort(green, { ...green, power: 0 }, green) };
}

function applyReverse(state: RunState, dt: number): RunState {
  const station = currentStation(state);
  const stopAt = quant(Math.max(0, station.window.start - REVERSE_TO));
  const progress = quant(Math.max(stopAt, state.progress - REVERSE_RATE * dt));
  if (progress <= stopAt) return { ...state, ...restEffort(state.brake), progress, speed: 0, phase: "running" };
  return { ...state, progress };
}

/** 換桿：桿位立刻變，實際作用先跳一點再慢慢跟上（見 physics.ts）。 */
function withLevers(state: RunState, patch: { power?: PowerNotch; brake?: BrakeNotch }): RunState {
  const next = { ...state, ...patch };
  return { ...next, ...kickEffort(state, state, next) };
}

function unchanged(state: RunState, next: RunState): boolean {
  return (
    next.phase === state.phase &&
    next.power === state.power &&
    next.brake === state.brake &&
    next.tractive === state.tractive &&
    next.braking === state.braking &&
    next.speed === state.speed &&
    next.progress === state.progress &&
    next.boarded === state.boarded &&
    next.boardTimer === state.boardTimer &&
    next.misses === state.misses &&
    next.stopJerk === state.stopJerk &&
    next.smoothStops === state.smoothStops &&
    next.stationIndex === state.stationIndex &&
    next.grades === state.grades &&
    next.autoBrake === state.autoBrake &&
    next.autoBrakeCount === state.autoBrakeCount &&
    next.passing === state.passing &&
    next.passedTrain === state.passedTrain &&
    next.signal === state.signal &&
    next.earlySlows === state.earlySlows &&
    next.slowPrep === state.slowPrep &&
    next.events === state.events
  );
}

export function step(state: RunState, action: RunAction): RunState {
  if (action.type === "set-power") {
    const notch = snapPower(state.course, action.notch);
    if (notch === state.power) return state;
    if (state.phase === "route-done" || state.phase === "reversing") return state;
    if (state.phase === "doors-open" && notch > state.power) return state;
    const next = withLevers(state, { power: notch });
    // 紅燈時桿子推得下去，但動力不作用。
    return signalRed(next) ? { ...next, tractive: 0 } : next;
  }

  if (action.type === "set-brake") {
    const notch = snapBrake(state.course, action.notch);
    if (notch === state.brake || state.phase === "route-done") return state;
    return withLevers(state, { brake: notch });
  }

  if (action.type === "honk") return honk(state);
  if (action.type === "wave") return waveEvent(state) ?? state;

  if (action.type === "point") {
    const task = pendingPoint(state);
    if (!task) return state;
    return { ...state, pointsDone: [...state.pointsDone, task.id] };
  }

  if (action.type === "open-doors") {
    if (state.phase !== "stopped") return state;
    return {
      ...state,
      phase: "doors-open",
      speed: 0,
      boarded: 0,
      boardTimer: 0,
    };
  }

  if (action.type === "close-doors") {
    if (state.phase !== "doors-open") return state;
    const station = currentStation(state);
    if (state.boarded < station.passengers.length) return state;
    if (state.stationIndex >= state.stations.length - 1) {
      return { ...state, ...restEffort(0), phase: "route-done", speed: 0, power: 0, brake: 0 };
    }
    // 紅燈的站：一關門對向列車就從遠方開過來（不再等 passAt），車尾過去才轉綠。
    const hold = state.stations[state.stationIndex + 1]!.holdAtStart;
    return {
      ...state,
      ...restEffort(state.brake),
      stationIndex: state.stationIndex + 1,
      phase: "running",
      // 有風景段的站從第一段風景段出發；沒有就直接是站段起點 0。
      progress: legStart(state.stations[state.stationIndex + 1]!),
      speed: 0,
      stopJerk: 0,
      boarded: 0,
      boardTimer: 0,
      autoBrake: false,
      passing: hold ? 0 : null,
      passedTrain: hold,
      signal: hold ? "red" : "green",
      slowPrep: null,
      bridgeGreeted: false,
    };
  }

  const dt = Math.min(DT_CAP, Math.max(0, action.dt));
  if (dt === 0 || state.phase === "route-done") return state;

  if (state.phase === "doors-open") {
    const station = currentStation(state);
    let boardTimer = state.boardTimer + dt;
    let boarded = state.boarded;
    while (boarded < station.passengers.length && boardTimer >= BOARD_STEP) {
      boardTimer = quant(boardTimer - BOARD_STEP);
      boarded += 1;
    }
    const next = { ...state, boardTimer: quant(boardTimer), boarded };
    return unchanged(state, next) ? state : next;
  }

  if (state.phase === "stopped") return state;

  // 走之前先結算一次：這一幀剛做到小鴨的話，降速區的自動輕煞同一幀就不算、不響。
  const judged = withEventsJudged(state);
  const moved =
    judged.phase === "reversing"
      ? applyReverse(judged, dt)
      : signalRed(judged)
        ? holdAtSignal(judged, dt)
        : applyMotion(judged, dt);
  const next = withEventsJudged(moved);
  return unchanged(state, next) ? state : next;
}

/**
 * 走完這一幀後結算沿途事件。大司機沒有速限牌，小鴨做到算一次提前慢下來（earlySlows 從 H3 起由小鴨計）；
 * 小站長的 earlySlows 是「看到速限牌早早慢下來」，小鴨不算進去（PR-I4）。
 */
function withEventsJudged(state: RunState): RunState {
  const { events, duckDone } = judgeEvents(state, powerCap(state.course));
  if (events === state.events) return state;
  const countsSlow = duckDone && !COURSE_RULES[state.course].signs;
  return { ...state, events, earlySlows: state.earlySlows + (countsSlow ? 1 : 0) };
}
