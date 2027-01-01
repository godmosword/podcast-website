"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { clearStoryListReturn, isStoryPath, pendingStoryListReturn } from "@/lib/story/story-list-return";

/** 離開單集去了別的地方，就忘掉先前的列表；之後從別處進單集，不會套用舊的篩選。 */
export default function StoryListReturnGuard() {
  const pathname = usePathname();
  useEffect(() => {
    if (!isStoryPath(pathname) && !pendingStoryListReturn(pathname)) clearStoryListReturn();
  }, [pathname]);
  return null;
}
