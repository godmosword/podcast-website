import "server-only";
import type { ParentFaqContent } from "@/components/about/AboutParentFaq";
import { getCharacters } from "@/data/characters";
import { getStories } from "@/data/content";
import type { LandingSegmentId } from "@/data/landing-segments";

/** `/en` 各頁自己的文案，依計畫附錄 A6、B2、B3、E2、E3、E6。共用元件的字在 lib/i18n/en.ts。 */

export const EN_SITE_NAME = "Car Car Playground";

export const EN_HOME = {
  title: "Car Car Playground · Mandarin Car Stories for Kids",
  description:
    "Original Mandarin car stories from Taiwan for kids ages 3–7. Listen to the original Chinese audio, with English guides for parents.",
  heading: "Car Car Playground: Mandarin Car Stories for Kids",
  siteIntro:
    "Car Car Playground is a Mandarin-language children's podcast and picture-story site made in Taiwan by Bonbon and Mami, for kids ages 3 to 7. Every story is in the original Chinese audio. This English site helps parents living abroad find stories and read a short guide for each one.",
} as const;

type EnglishSegment = { title: string; subtitle?: string; cta: string; navLabel: string };

/** 首頁段落。沒寫在這裡的段落不顯示：繪本頁還沒有英文版。 */
export const EN_HOME_SEGMENTS: Partial<Record<LandingSegmentId, EnglishSegment>> = {
  stories: {
    title: "Stories from Car Car Playground",
    subtitle: "Stories in Mandarin, guides in English.",
    cta: "See All Stories",
    navLabel: "Stories",
  },
  health: {
    title: "Stories That Help Build Good Habits",
    cta: "Everyday Habits",
    navLabel: "Everyday Habits",
  },
};

export const EN_STORIES = {
  title: "All Stories",
  description:
    "Browse Mandarin car stories by vehicle or theme. Each one comes with a short English guide for parents.",
  /** 看得到的一句話。 */
  note: "Stories in Mandarin, guides in English.",
  lede: (count: number) =>
    `${count} Car Car Playground stories with English guides, told in Mandarin for kids ages 3–7. Filter by vehicle or by theme, and open any story to read a short guide for parents.`,
} as const;

export const EN_STORY = {
  back: "Back to stories",
  coverOnlyNote: "The picture won't change during playback.",
  playLabel: "Listen in Mandarin: {title}",
  about: "About this story",
  outline: "Story outline",
  keyScenes: "Key scenes",
  keyScenesNote:
    "Here are a few key moments to give you an idea of the story. For the full story, listen together.",
  transcript: "Download transcript (in Chinese)",
  characters: "Characters in this story",
  metaDescription: "{blurb} A Mandarin story for ages 3–7, with an English guide.",
  playTitle: "Play: {title}",
  notFoundTitle: "Story not found",
} as const;

export const EN_CHARACTERS = {
  title: "Characters",
  description:
    "Meet Bonbon, Mami, and all the car friends of Car Car Playground. See what each one is like and which stories they're in.",
  intro: ["Who's your favorite?", "Listen to a story and you'll get to know them."],
} as const;

export const EN_ABOUT = {
  title: "About",
  description:
    "Car Car Playground is Bonbon & Mami's Mandarin podcast and picture-story site for kids ages 3–7. Who it's for, how to listen together, and where to start.",
  back: "Back to stories",
  heading: "About Car Car Playground",
  photoCaption: "Mami & Bonbon",
  letterLabel: "A letter from Mami",
  letter: [
    "Hi, I'm Mami!",
    "I'm Bonbon's mom, and I tell the stories on Car Car Playground.",
    "Bonbon is in preschool and loves anything with wheels. A lot of our stories start with something from Bonbon's day: something fun that happened, a first-time experience, or one of those moments that leave parents stuck and kids unsure what to do. We turn those into car stories.",
    "What if it's your first day of school and you really miss Mom?",
    "What if you don't want to brush your teeth?",
    "When things get hard, who can you ask for help?",
    "We hope the stories help kids slowly find their own way. They learn to use what's around them, to say how they feel, and to speak up when they have something to say.",
    "Kids don't have to get everything right. We just hope that with each little adventure, they learn to think, give things a try, and get to know themselves a little better.",
    "We start from kindness, warmth, and courage, and we grow up alongside our kids.",
  ],
  tagline: ["Little cars, big adventures.", "Come ride along to Car Car Playground!"],
} as const;

/**
 * 集數與角色數是全站的數字（含還沒有英文導讀的），由資料帶入，不寫死。
 * `guides` 是有英文導讀的集數：全部都有時才說 every one。
 */
export function englishParentFaq(guides: number): ParentFaqContent {
  const episodes = getStories().length;
  const coverage =
    guides >= episodes ? "Every episode has an English guide." : `${guides} of them have English guides.`;
  return {
    heading: "Questions parents ask",
    facts: [
      { label: "Episodes", value: String(episodes) },
      { label: "Story language", value: "Mandarin Chinese" },
      { label: "Ages", value: "About 3–7" },
    ],
    questions: [
      {
        id: "co-listen",
        question: "How can I listen with my child?",
        answer:
          "Pick a story your child is curious about, look at the cover together, and guess what might happen. While it plays, pause now and then and ask how a character is feeling. Afterward, ask which character or choice they liked best, then connect it to something in their own day, like washing hands, working with a friend, or asking for help.",
        steps: [
          "Let your child choose an episode by its cover or by the kind of vehicle.",
          "Pause during the story and ask how a character feels right now.",
          "After the story, come back to everyday moments like brushing teeth, sharing, or meeting someone new.",
        ],
        notes: [
          'Each story page has a "Talk about it together" section near the bottom with questions for that episode.',
          "Since your child already understands Mandarin, or is learning it, you don't need to follow every line yourself. The English guide on each story page tells you what the story is about and gives you a couple of questions to ask.",
        ],
      },
      {
        question: "Is Car Car Playground in English?",
        answer:
          "The stories are told in Mandarin, exactly as they air on the podcast. This English part of the site is for parents: it helps you browse the stories, read a short guide for each one, and find questions to talk about with your child.",
      },
      {
        question: "What is Car Car Playground?",
        answer: `Car Car Playground is a Mandarin children's podcast and story website from Taiwan, made by Bonbon and Mami. Original car characters help kids explore feelings, safety, courage, and everyday habits. The site has ${episodes} episodes and ${getCharacters().length} characters so far. ${coverage}`,
      },
      {
        question: "How often are new stories added?",
        answer:
          "New episodes come out on the podcast first. The English guide follows a little later, so the newest story may not be here yet.",
      },
    ],
    start: {
      heading: "Where should we start?",
      intro:
        "The newest stories come first. After those, here are a few good episodes to begin with, and you can follow your child's favorite vehicles from there.",
    },
  };
}

export const EN_NOT_FOUND = {
  title: "Page not found",
  heading: "No story here yet",
  message:
    "The address might be wrong, or this story doesn't have an English guide yet. Tap 中文 at the top to look for it on the Chinese site.",
  back: "Back to stories",
} as const;
