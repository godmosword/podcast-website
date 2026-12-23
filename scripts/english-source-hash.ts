/**
 * 印出英文審稿要記下的中文指紋，貼進 data/en/stories.ts 的 sourceHash。
 *
 *   npm run en:source-hash -- ep-4 ep-6
 */
import { englishSourceHash } from "../lib/i18n/source-hash";

const slugs = process.argv.slice(2);
if (slugs.length === 0) {
  console.error("用法：npm run en:source-hash -- ep-4 ep-6");
  process.exit(1);
}
for (const slug of slugs) console.log(`${slug}  ${englishSourceHash(slug)}`);
