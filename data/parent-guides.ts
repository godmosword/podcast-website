/**
 * 各集家長共讀指引（sidecar，以 slug 為 key）。
 * 較完整的睡前共讀說明；短鉤子仍由 family-activities.ts 負責。
 * 契約：docs/GEO-CONTENT-CONTRACT.md
 */
import type { ParentGuide } from "@/lib/geo/geo-content-contract";

const PARENT_GUIDES: Record<string, ParentGuide> = {
  "ep-1": {
    summary:
      "這一集從「去動物園要坐一個多小時的車」說起。Bonbon 覺得好久，小機器人沃特就陪他在車上剪頭髮、洗泡泡浴、跳舞，時間一下子就過了。適合聊坐車等待的時候可以做什麼，也可以聊下車前記得說謝謝。",
    prompts: [
      "可以問孩子：坐車坐很久的時候，你最想做什麼？",
      "下次出門前，一起選兩件在車上可以做的事；到了以後，跟開車的人說聲謝謝。",
    ],
  },
  "ep-5": {
    summary:
      "東東挖土機示範一步一步完成任務，適合聊「慢慢來」與工程車如何幫大家整理環境。",
    prompts: [
      "可以問孩子：故事裡誰最會慢慢把一件事做完？",
      "散步時找一台工程車或挖土機玩具，數數它有幾個輪子或鏟斗動了幾次。",
    ],
  },
};

export function getParentGuide(slug: string): ParentGuide | undefined {
  return PARENT_GUIDES[slug];
}

export function listParentGuideSlugs(): string[] {
  return Object.keys(PARENT_GUIDES);
}
