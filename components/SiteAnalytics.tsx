"use client";

import { Analytics } from "@vercel/analytics/react";
import { dropSignedLinkEvents } from "@/lib/analytics-privacy";

/** `beforeSend` 是函式，Server Component 的 layout 傳不進去，所以包一層 Client Component。 */
export default function SiteAnalytics() {
  return <Analytics beforeSend={dropSignedLinkEvents} />;
}
