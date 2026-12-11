import { NextResponse } from "next/server";

/**
 * `/privacy` 是給家長找隱私說明的短網址。
 * 政策本文只放在 `/legal#privacy`，這裡不另寫一份。
 * `Response.redirect` 遇到網址片段會丟錯，所以自己寫 Location。
 */
export function privacyLocation(requestUrl: string): string {
  const destination = new URL("/legal", requestUrl);
  destination.hash = "privacy";
  return destination.href;
}

function redirectToPrivacy(request: Request): NextResponse {
  return new NextResponse(null, {
    status: 308,
    headers: { Location: privacyLocation(request.url) },
  });
}

export function GET(request: Request): NextResponse {
  return redirectToPrivacy(request);
}

export function HEAD(request: Request): NextResponse {
  return redirectToPrivacy(request);
}
