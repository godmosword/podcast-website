import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  cleanEpisodeSummary,
  EPISODE_SUMMARY_MAX_LEN,
  formatItunesDuration,
  parseRssEpisodes,
  pubDateToIsoDate,
  slugForEpisode,
  stripHtml,
} from "./apple-rss";

/** 以 Unicode code point 計長度（與 cleanEpisodeSummary 裁切邏輯一致）。 */
function unicodeLen(text: string): number {
  return Array.from(text).length;
}

const PROMO_PATTERN = /歡迎留言|五星|linktr|IG|馬米是非專業|也可許願|http/i;

const fixturePath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures/sample-rss.xml",
);

describe("parseRssEpisodes", () => {
  it("解析 item 的 guid、標題、集數、音檔與封面", () => {
    const xml = fs.readFileSync(fixturePath, "utf8");
    const episodes = parseRssEpisodes(xml);
    expect(episodes.length).toBe(2);

    const ep7 = episodes.find((e) => e.guid === "ep-7-guid");
    expect(ep7).toBeDefined();
    expect(ep7?.title).toBe("EP7 消防車出動");
    expect(ep7?.episode).toBe(7);
    expect(ep7?.audioUrl).toContain("ep7.mp3");
    expect(ep7?.imageUrl).toBe("https://example.com/ep7.jpg");
    expect(ep7?.duration).toBe("5:48");
    expect(ep7?.keywords).toEqual(["睡前故事", "高鐵故事", "冷靜"]);
  });
});

describe("stripHtml", () => {
  it("移除 HTML 標籤", () => {
    expect(stripHtml("<p>你好 <b>世界</b></p>")).toBe("你好 世界");
  });
});

describe("cleanEpisodeSummary", () => {
  it("移除 SoundOn 託管尾註", () => {
    const raw =
      "遇到高鐵晚到延遲怎麼辦呢？Bonbon和馬米學會冷靜。 這篇為真實故事改編，很謝謝您的收聽。 -- Hosting provided by SoundOn";
    expect(cleanEpisodeSummary(raw)).toBe(
      "遇到高鐵晚到延遲怎麼辦呢？Bonbon和馬米學會冷靜。",
    );
  });

  it("移除節目宣傳段與社群連結", () => {
    const raw =
      "大聲又勇敢的怪獸卡車，完成月光森林任務。 喜歡《車車遊樂園》，歡迎留言。孩子許願想聽的故事 🚗IG https://instagram.com/x";
    expect(cleanEpisodeSummary(raw)).toBe(
      "大聲又勇敢的怪獸卡車，完成月光森林任務。",
    );
  });

  it("解碼 HTML 實體", () => {
    expect(cleanEpisodeSummary("A &amp; B 喜歡《車車遊樂園》尾註")).toBe("A & B");
  });

  const EP27_RSS_DUMP =
    "今天是金龜車小紅豆開學的第一天，小紅豆要挑戰去幼兒園的三個任務！想媽媽的時候，就抱抱心愛的小鹿被被。陪孩子認識上學的樂趣，回家後也和爸爸媽媽分享今天在學校發生的事 👶回想Bonbon也有不想去上學的時候，很謝謝老師的引導以及讓他帶心愛的玩偶被子上學陪伴 🫶🏻這集的構想很謝謝拉拉媽媽的留言與支持，祝福你們一切順心、每天都開開心心哦 歡迎大家留言或是IG跟我們說育兒的路上遇到什麼有趣或頭疼的事？也許下一集就會在《車車遊樂園》裡，聽見你們家的故事囉。馬米是非專業錄音者，但每集都是花很多心力製作故事給孩子們聽，你的五星留言好評，對我們是最大的支持，謝謝你 🚗車車遊樂園 htt ps://linktr.ee/bonboncarstory";

  it("ep-27 dump：劇情前兩句保留、宣傳尾段全切、Unicode ≤上限", () => {
    const expected =
      "今天是金龜車小紅豆開學的第一天，小紅豆要挑戰去幼兒園的三個任務！想媽媽的時候，就抱抱心愛的小鹿被被。";
    const result = cleanEpisodeSummary(EP27_RSS_DUMP);
    expect(result).toBe(expected);
    expect(unicodeLen(result!)).toBeLessThanOrEqual(EPISODE_SUMMARY_MAX_LEN);
    expect(result).not.toMatch(PROMO_PATTERN);
    expect(result).not.toContain("👶");
  });

  it("ep-13：👶Bonbon 家長註切掉、劇情保留", () => {
    const raw =
      "酷酷的阿酷鑽地車，會幫忙挖地修水管、還會幫忙攪麵糊，做出香噴噴的甜甜圈。小車車們也學會了， 認識一個人不能只有看外表。 👶回想Bonbon看人的方式。";
    const result = cleanEpisodeSummary(raw);
    expect(result).toBe(
      "酷酷的阿酷鑽地車，會幫忙挖地修水管、還會幫忙攪麵糊，做出香噴噴的甜甜圈。小車車們也學會了， 認識一個人不能只有看外表。",
    );
    expect(result).not.toContain("👶");
    expect(result).not.toContain("Bonbon");
  });

  it("ep-8 乾淨對照：句界回退切在上限內最後句號、無 promo", () => {
    const raw =
      "大聲又勇敢的怪獸卡車 Monster Truck 猛猛，這次要學會輕輕開、放慢速度，顧及螢火蟲跟別人的感受，完成一場溫柔的月光森林任務。適合親共聽、情緒教育、睡前故事。";
    const result = cleanEpisodeSummary(raw);
    expect(result).toBe(
      "大聲又勇敢的怪獸卡車 Monster Truck 猛猛，這次要學會輕輕開、放慢速度，顧及螢火蟲跟別人的感受，完成一場溫柔的月光森林任務。",
    );
    expect(unicodeLen(result!)).toBeLessThanOrEqual(EPISODE_SUMMARY_MAX_LEN);
    expect(result).not.toMatch(PROMO_PATTERN);
  });

  it("URL 空格變形：htt ps／linktr 整段移除", () => {
    const raw =
      "劇情開頭正文 🚗車車遊樂園 htt ps://linktr.ee/bonboncarstory";
    const result = cleanEpisodeSummary(raw);
    expect(result).toBeDefined();
    expect(result).not.toMatch(/http/i);
    expect(result).not.toMatch(/linktr/i);
    expect(result).not.toMatch(/htt\s*ps/i);
  });

  it("空字串回傳 undefined", () => {
    expect(cleanEpisodeSummary("")).toBeUndefined();
    expect(cleanEpisodeSummary("   ")).toBeUndefined();
  });

  it("冪等：二次 clean 與首次結果相同（ep-27 dump）", () => {
    const once = cleanEpisodeSummary(EP27_RSS_DUMP);
    expect(once).toBeDefined();
    const twice = cleanEpisodeSummary(once!);
    expect(twice).toBe(once);
  });

  it("false-positive：ep-12 劇情 🫶🏻 不得從 emoji 切斷", () => {
    const raw =
      "6/15是警察節，警察叔叔、阿姨，謝謝你們🫶🏻 小藍巴士載著快生產的媽媽趕往醫院，請亮亮警車幫忙，兩台車一起合作開始救援任務。";
    const result = cleanEpisodeSummary(raw);
    expect(result).toContain("小藍巴士");
    expect(result).not.toContain("👶");
  });

  const SAMPLE_STORY =
    "三輪車小捷開心地追著泡泡，卻不小心跟爸爸媽媽走散了！害怕又緊張的小捷，該怎麼做才能安全地找到爸爸媽媽呢？";

  const SITE_ANNOUNCEMENT =
    '我們的官網上線囉，裡面有角色圖鑑及主題故事 \n<a href="https://carcarplayground.com/">https://carcarplayground.com/</a>  🚗官網持續更新中';

  const HISTORICAL_ANNOUNCEMENT_DUMP =
    '我們的官網上線囉，裡面有角色圖鑑及主題故事 \n<a href="https://carcarplayground.com/">https://carcarplayground.com/</a>  官網持續更新中 \n \n三輪車小捷開心地追著泡泡，卻不小心跟爸爸媽媽走散了！害怕又緊張的小捷，該怎麼做才能安全地找到爸爸媽媽呢？ \n \n馬米每一集都花了好多心思，從故事創作到配音，希望透過有趣的車車故事，陪伴孩子們渡過快樂的時光。 \n你們的追蹤和五星好評，是馬米持續創作最大的動力與鼓勵！謝謝你們的收聽與陪伴 \n \n \n💌 歡迎Apple Podcast 留言給我們 \n<a href="https://podcasts.apple.com/tw/podcast/id1896610920">https://podcasts.apple.com/tw/podcast/id1896610920</a> \n小朋友，你最喜歡哪一台車車呢？還有想聽什麼故事呢？ \n進入節目後，往下滑至「撰寫評論」，即可留言 \n--\nHosting provided by <a href="https://www.soundon.fm/">SoundOn</a>';

  const EP44_RSS_ORIGINAL =
    '我們的官網上線囉，裡面有角色圖鑑及主題故事 \n<a href="https://carcarplayground.com/">https://carcarplayground.com/</a>  🚗官網持續更新中 \n \n三輪車小捷開心追著泡泡，卻不小心跟爸爸媽媽走散了！害怕又緊張的小捷，該怎麼做才能安全的找到爸爸媽媽呢？ \n \n \n馬米是非專業錄音者，但每集都花很多心力製作故事給孩子們聽，讓我們陪伴孩子一起渡過快樂時光。也歡迎留言跟我們分享有趣或頭疼的事。你們的追蹤和五星好評，是馬米持續創作最大的動力與鼓勵！謝謝你們的收聽與陪伴 \n \n \n💌 歡迎Apple Podcast 留言給我們 \n<a href="https://podcasts.apple.com/tw/podcast/id1896610920">https://podcasts.apple.com/tw/podcast/id1896610920</a> \n小朋友，你喜歡什麼車呢？還有想聽什麼故事呢？ \n進入節目後，往下滑至「撰寫評論」，即可留言 \n我們很期待你的分享哦❤️ \n--\nHosting provided by <a href="https://www.soundon.fm/">SoundOn</a> ';

  const EP44_RSS_STORY =
    "三輪車小捷開心追著泡泡，卻不小心跟爸爸媽媽走散了！害怕又緊張的小捷，該怎麼做才能安全的找到爸爸媽媽呢？";

  const EP45_RSS_ORIGINAL =
    '㊗️大家新年快樂 \n我們的官網上線囉，裡面有角色圖鑑及主題故事 \n<a href="https://carcarplayground.com/">https://carcarplayground.com/</a>  🚗官網持續更新中 \n \n堆高機阿力和大吊車阿公在今年的最後一天緊急收到搭舞台的跨年任務！我們一起來認識工程車與救援車的工作吧！開開心心倒數迎接新年 \n \n \n馬米是非專業錄音者，但每集都花很多心力製作故事給孩子們聽，讓我們陪伴孩子一起渡過快樂時光。也歡迎留言跟我們分享有趣或頭疼的事。你們的追蹤和五星好評，是馬米持續創作最大的動力與鼓勵！謝謝你們的收聽與陪伴 \n \n \n💌 歡迎Apple Podcast 留言給我們 \n<a href="https://podcasts.apple.com/tw/podcast/id1896610920">https://podcasts.apple.com/tw/podcast/id1896610920</a> \n小朋友，你喜歡什麼車呢？還有想聽什麼故事呢？ \n進入節目後，往下滑至「撰寫評論」，即可留言 \n我們很期待你的分享哦❤️ \n--\nHosting provided by <a href="https://www.soundon.fm/">SoundOn</a> ';

  const EP45_RSS_STORY =
    "堆高機阿力和大吊車阿公在今年的最後一天緊急收到搭舞台的跨年任務！我們一起來認識工程車與救援車的工作吧！開開心心倒數迎接新年";

  it("開頭官網公告與網址清掉，故事簡介完整且無 http", () => {
    const result = cleanEpisodeSummary(HISTORICAL_ANNOUNCEMENT_DUMP);
    expect(result).toBe(SAMPLE_STORY);
    expect(result).not.toMatch(/http/i);
    expect(result).not.toContain("官網");
    expect(result).not.toContain("carcarplayground");
    expect(unicodeLen(result!)).toBeLessThanOrEqual(EPISODE_SUMMARY_MAX_LEN);
  });

  it("RSS 原文：開頭就是官網公告時，只留故事簡介", () => {
    const result = cleanEpisodeSummary(EP44_RSS_ORIGINAL);
    expect(result).toBe(EP44_RSS_STORY);
    expect(result).not.toMatch(/http/i);
    expect(result).not.toContain("官網");
    expect(result).not.toContain("carcarplayground");
    expect(result).not.toContain("新年快樂");
    expect(unicodeLen(result!)).toBeLessThanOrEqual(EPISODE_SUMMARY_MAX_LEN);
  });

  it("RSS 原文：公告前有節日問候時，問候、公告與網址都清掉", () => {
    const result = cleanEpisodeSummary(EP45_RSS_ORIGINAL);
    expect(result).toBe(EP45_RSS_STORY);
    expect(result).not.toMatch(/http/i);
    expect(result).not.toContain("官網");
    expect(result).not.toContain("carcarplayground");
    expect(result).not.toContain("新年快樂");
    expect(result).not.toContain("㊗");
    expect(unicodeLen(result!)).toBeLessThanOrEqual(EPISODE_SUMMARY_MAX_LEN);
  });

  it.each([
    [
      "換行",
      `我們的官網上線囉，裡面有角色圖鑑及主題故事\nhttps://carcarplayground.com/\n官網持續更新中\n\n${SAMPLE_STORY}`,
    ],
    [
      "無結尾斜線",
      `我們的官網上線囉…https://carcarplayground.com 官網持續更新中 ${SAMPLE_STORY}`,
    ],
    [
      "http 協定",
      `我們的官網上線囉 http://carcarplayground.com/ 官網持續更新中 ${SAMPLE_STORY}`,
    ],
    [
      "HTTPS 大寫",
      `我們的官網上線囉 HTTPS://carcarplayground.com/ 官網持續更新中 ${SAMPLE_STORY}`,
    ],
    [
      "網址前後括號",
      `我們的官網上線囉（https://carcarplayground.com/）官網持續更新中 ${SAMPLE_STORY}`,
    ],
    [
      "網址前後標點",
      `我們的官網上線囉：https://carcarplayground.com/，官網持續更新中！${SAMPLE_STORY}`,
    ],
    [
      "開頭直接放官網網址",
      `https://carcarplayground.com/ 官網持續更新中 ${SAMPLE_STORY}`,
    ],
    [
      "公告中間有表情符號",
      `${SITE_ANNOUNCEMENT} \n \n${SAMPLE_STORY}`,
    ],
    ["公告前面有表情符號", `🚗✨我們的官網上線囉 https://carcarplayground.com/ 官網持續更新中 ${SAMPLE_STORY}`],
    ["公告後面有表情符號", `我們的官網上線囉 https://carcarplayground.com/ 官網持續更新中❤️👍🏻 ${SAMPLE_STORY}`],
    ["只剩表情符號和更新公告", `🚗 官網持續更新中 ${SAMPLE_STORY}`],
  ])("開頭官網公告變體（%s）清完後保留故事簡介", (_label, raw) => {
    const result = cleanEpisodeSummary(raw);
    expect(result).toBe(SAMPLE_STORY);
    expect(result).not.toMatch(/http/i);
  });

  it.each([
    ["新年快樂", `新年快樂 ${SITE_ANNOUNCEMENT} ${SAMPLE_STORY}`],
    ["大家新年快樂含表情", `㊗️大家新年快樂 ${SITE_ANNOUNCEMENT} ${SAMPLE_STORY}`],
    ["聖誕快樂", `聖誕快樂！${SITE_ANNOUNCEMENT} ${SAMPLE_STORY}`],
    ["聖誕節快樂含表情", `🎄聖誕節快樂 ${SITE_ANNOUNCEMENT} ${SAMPLE_STORY}`],
    ["中秋節快樂", `中秋節快樂 ${SITE_ANNOUNCEMENT} ${SAMPLE_STORY}`],
    ["祝大家新年快樂", `祝大家新年快樂 ${SITE_ANNOUNCEMENT} ${SAMPLE_STORY}`],
    [
      "兩句短問候",
      `新年快樂！恭喜發財！${SITE_ANNOUNCEMENT} ${SAMPLE_STORY}`,
    ],
  ])("公告前短問候（%s）清完後保留故事簡介", (_label, raw) => {
    const result = cleanEpisodeSummary(raw);
    expect(result).toBe(SAMPLE_STORY);
    expect(result).not.toMatch(/http/i);
    expect(result).not.toContain("官網");
    expect(result).not.toContain("快樂");
  });

  it("沒有官網公告時，簡介自己開頭的表情符號不動", () => {
    expect(cleanEpisodeSummary(`🚒 ${SAMPLE_STORY}`)).toBe(`🚒 ${SAMPLE_STORY}`);
  });

  it("沒有官網公告時，故事自己開頭的節日問候不動", () => {
    const raw =
      "祝大家聖誕節快樂！挖土機東東、恐龍車多多和香香餐車一起佈置聖誕樹。這時，一隻冷得發抖的小麻雀飛來求助，大家會如何幫助牠呢？";
    expect(cleanEpisodeSummary(raw)).toBe(
      "祝大家聖誕節快樂！挖土機東東、恐龍車多多和香香餐車一起佈置聖誕樹。這時，一隻冷得發抖的小麻雀飛來求助，大家會如何幫助牠呢？",
    );
  });

  it("既有尾端宣傳詞截斷行為維持不變", () => {
    const raw =
      "大聲又勇敢的怪獸卡車，完成月光森林任務。 喜歡《車車遊樂園》，歡迎留言。孩子許願想聽的故事 🚗IG https://instagram.com/x";
    expect(cleanEpisodeSummary(raw)).toBe(
      "大聲又勇敢的怪獸卡車，完成月光森林任務。",
    );
  });

  it("冪等：二次 clean 與首次結果相同（開頭公告 dump）", () => {
    const once = cleanEpisodeSummary(HISTORICAL_ANNOUNCEMENT_DUMP);
    expect(once).toBeDefined();
    const twice = cleanEpisodeSummary(once!);
    expect(twice).toBe(once);
  });

  it("冪等：二次 clean 與首次結果相同（公告前有節日問候）", () => {
    const once = cleanEpisodeSummary(EP45_RSS_ORIGINAL);
    expect(once).toBeDefined();
    const twice = cleanEpisodeSummary(once!);
    expect(twice).toBe(once);
  });

  it("既有 apple-synced 摘要再清一次結果不變", () => {
    const syncedPath = path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "../../data/apple-synced.json",
    );
    const synced = JSON.parse(fs.readFileSync(syncedPath, "utf8")) as Array<{
      slug: string;
      summary?: string;
    }>;
    expect(synced.length).toBeGreaterThan(0);
    for (const story of synced) {
      if (!story.summary) continue;
      expect(cleanEpisodeSummary(story.summary), story.slug).toBe(story.summary);
      expect(story.summary, story.slug).not.toMatch(/http/i);
      expect(story.summary, story.slug).not.toContain("官網");
    }
  });
});

describe("pubDateToIsoDate", () => {
  it("轉成 YYYY-MM-DD", () => {
    expect(pubDateToIsoDate("Wed, 04 Jun 2026 08:00:00 GMT")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("formatItunesDuration", () => {
  it("秒數轉 mm:ss", () => {
    expect(formatItunesDuration(348)).toBe("5:48");
  });

  it("保留 MM:SS 字串", () => {
    expect(formatItunesDuration("5:48")).toBe("5:48");
  });
});

describe("slugForEpisode", () => {
  it("產生 ep-N slug", () => {
    expect(slugForEpisode(7)).toBe("ep-7");
  });
});
