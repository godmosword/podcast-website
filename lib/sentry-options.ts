import type { Breadcrumb, DataCollection, ErrorEvent, StreamedSpanJSON } from "@sentry/core";
import {
  redactContexts,
  redactDeep,
  redactText,
  sanitizeSentryBreadcrumb,
  stripQuery,
} from "./sentry-redact";

/**
 * Sentry 11 沒有 `sendDefaultPii`，不設 `dataCollection` 就預設全收。這裡全部關掉，
 * 用 `Required` 逼之後升版新增的類別也要明確表態。
 * 錯誤事件另外再過 `sanitizeSentryEvent`，效能 span 過 `sanitizeSentrySpan`。
 */
export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: false, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  // 堆疊前後的程式碼行數，不含使用者資料；維持 Sentry 預設。
  frameContextLines: 5,
} satisfies Required<DataCollection>;

/**
 * 伺服器不送單一 session：`ProcessSession` 會把 scope 上的使用者寫進 session 的 `did` 與 `ip_address`，
 * 而且 session 不經過 `beforeSend`。只要有 release（Vercel、CI 都會自動帶上）就會送出。
 * 請求層級的 session 只送計數，不受影響。edge 沒有這個整合，過濾不會出錯。
 */
const DROPPED_SERVER_INTEGRATIONS = new Set(["ProcessSession"]);

export function withoutProcessSession<T extends { name: string }>(defaults: T[]): T[] {
  return defaults.filter((integration) => !DROPPED_SERVER_INTEGRATIONS.has(integration.name));
}

/** node 與 edge 的 `Sentry.init` 共用。 */
export function createServerSentryOptions() {
  return {
    dsn: process.env.SENTRY_DSN,
    enabled: Boolean(process.env.SENTRY_DSN),
    environment: sentryEnvironment(),
    dataCollection: SENTRY_DATA_COLLECTION,
    tracesSampleRate: 0.1,
    // 對外請求不帶 sentry-trace／baggage：別人的伺服器不需要知道我們的追蹤編號。
    tracePropagationTargets: [],
    integrations: withoutProcessSession,
    beforeSend: sanitizeSentryEvent,
    beforeSendSpan: sanitizeSentrySpan,
    beforeBreadcrumb: sanitizeSentryBreadcrumb,
  };
}

type SentryRequest = NonNullable<ErrorEvent["request"]>;

function sanitizeRequest(request: SentryRequest): SentryRequest {
  let safeUrl: string;
  try {
    const url = new URL(request.url ?? "");
    safeUrl = `${url.origin}${url.pathname}`;
  } catch {
    safeUrl = "(redacted)";
  }
  // 白名單：只留去參數的網址與方法。headers、cookies、內文、query_string、
  // 以及 Node 會放 REMOTE_ADDR 的 env 都不送。
  return { url: safeUrl, ...(request.method ? { method: request.method } : {}) };
}

type SentryException = NonNullable<NonNullable<ErrorEvent["exception"]>["values"]>[number];
type SentryFrame = NonNullable<NonNullable<SentryException["stacktrace"]>["frames"]>[number];

/** 堆疊：區域變數不送（`stackFrameVariables` 已關，這裡再保險一次），檔案網址去參數。 */
function sanitizeFrame(frame: SentryFrame): SentryFrame {
  return {
    ...frame,
    vars: undefined,
    ...(frame.filename === undefined ? {} : { filename: stripQuery(frame.filename) }),
    ...(frame.abs_path === undefined ? {} : { abs_path: stripQuery(frame.abs_path) }),
  };
}

function sanitizeExceptionValue(value: SentryException): SentryException {
  return {
    ...value,
    ...(value.value === undefined ? {} : { value: redactText(value.value) }),
    ...(value.mechanism?.data
      ? { mechanism: { ...value.mechanism, data: redactDeep(value.mechanism.data) as Record<string, string | boolean> } }
      : {}),
    ...(value.stacktrace?.frames
      ? { stacktrace: { ...value.stacktrace, frames: value.stacktrace.frames.map(sanitizeFrame) } }
      : {}),
  };
}

function sanitizeException(exception: NonNullable<ErrorEvent["exception"]>): NonNullable<ErrorEvent["exception"]> {
  return { ...exception, values: exception.values?.map(sanitizeExceptionValue) };
}

function sanitizeBreadcrumbs(breadcrumbs: Breadcrumb[]): Breadcrumb[] {
  return breadcrumbs
    .map(sanitizeSentryBreadcrumb)
    .filter((breadcrumb): breadcrumb is Breadcrumb => breadcrumb !== null);
}

/**
 * 錯誤事件離站前：網址去參數，標頭、內文、cookie、使用者、extra 拿掉；
 * 錯誤訊息、tags、contexts、breadcrumbs 的字串去網址參數與 Email，contexts 只留診斷用的幾類。
 * 回傳新物件，不改 SDK 傳進來的那份。
 */
export function sanitizeSentryEvent(event: ErrorEvent): ErrorEvent {
  return {
    ...event,
    ...(event.request ? { request: sanitizeRequest(event.request) } : {}),
    ...(event.message === undefined ? {} : { message: redactText(event.message) }),
    ...(event.logentry
      ? {
          logentry: {
            ...event.logentry,
            ...(event.logentry.message === undefined ? {} : { message: redactText(event.logentry.message) }),
            ...(event.logentry.params === undefined
              ? {}
              : { params: redactDeep(event.logentry.params) as unknown[] }),
          },
        }
      : {}),
    ...(event.transaction === undefined ? {} : { transaction: redactText(stripQuery(event.transaction)) }),
    ...(event.exception ? { exception: sanitizeException(event.exception) } : {}),
    ...(event.tags ? { tags: redactDeep(event.tags) as ErrorEvent["tags"] } : {}),
    ...(event.contexts ? { contexts: redactContexts(event.contexts) } : {}),
    ...(event.breadcrumbs ? { breadcrumbs: sanitizeBreadcrumbs(event.breadcrumbs) } : {}),
    user: undefined,
    extra: undefined,
  };
}

const DROPPED_SPAN_ATTRIBUTES = new Set(["url.query", "url.fragment"]);

function stripQueryDeep(value: unknown): unknown {
  if (typeof value === "string") return redactText(stripQuery(value));
  if (Array.isArray(value)) return value.map(stripQueryDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, stripQueryDeep(inner)]));
  }
  return value;
}

function sanitizeSpanAttributes(attributes: StreamedSpanJSON["attributes"]): StreamedSpanJSON["attributes"] {
  return Object.fromEntries(
    Object.entries(attributes)
      .filter(([key]) => !DROPPED_SPAN_ATTRIBUTES.has(key))
      .map(([key, value]) => [key, stripQueryDeep(value)]),
  );
}

/**
 * Next 自己的 OpenTelemetry span 會把含參數的網址寫進 `http.target`，`dataCollection` 管不到，
 * 所以送出前把名稱與字串屬性的 `?`、`#` 之後都拿掉、Email 換成 `[email]`。不分屬性一律截，寧可少一點診斷資訊。
 */
export function sanitizeSentrySpan(span: StreamedSpanJSON): StreamedSpanJSON {
  return {
    ...span,
    name: redactText(stripQuery(span.name)),
    attributes: sanitizeSpanAttributes(span.attributes),
    ...(span.links
      ? {
          links: span.links.map((link) =>
            link.attributes ? { ...link, attributes: sanitizeSpanAttributes(link.attributes) } : link,
          ),
        }
      : {}),
  };
}

export function sentryEnvironment(): string {
  return (
    process.env.SENTRY_ENVIRONMENT?.trim() ||
    process.env.VERCEL_ENV?.trim() ||
    process.env.NODE_ENV ||
    "development"
  );
}
