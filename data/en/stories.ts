import "server-only";
import type { EnglishStoryEntry } from "./types";

/**
 * 已審定的英文集數。這裡沒有的集數，英文版就不存在（列表不列、單集頁 404）。
 *
 * `server-only`：Client 元件 import 這份會讓中文頁也下載整份英文稿，所以直接擋 build。
 * Client 元件要用的欄位由頁面當參數傳進去。
 *
 * 每一集都對照完整字幕寫。角色不標性別，不寫 he／she；不在圖鑑裡的媽媽寫成 Duoduo's Mom 這種稱呼。
 */
export const ENGLISH_STORIES: readonly EnglishStoryEntry[] = [
  {
    slug: "ep-4",
    title: "Lingling Keeps a Promise",
    blurb: "For talking about keeping promises, even when something goes wrong.",
    about:
      "Every morning, Lingling the Street Sweeper plays a cheerful song to wake everyone up, with a promise to always be on time. Then one rainy night, something happens to the music speaker. What will Lingling do when morning comes?",
    questions: [
      "When Lingling's speaker stopped working, what else could Lingling have used to wake everyone up?",
      "Has anyone ever kept a promise to you? How did it make you feel?",
    ],
    forParents:
      "Share a small promise someone in your family kept, and let your child tell you about a promise of their own.",
    scenes: {
      kind: "outline",
      lines: [
        "Meet Lingling the Street Sweeper",
        "The morning song in the square",
        "Xiao Hong and An-An wake up",
        "Lingling makes a promise",
        "The speaker breaks, and Lingling panics",
        "Lingling decides to go out anyway",
        "Flashing headlights wake Xiao Hong",
        "Xiao Hong hears about the promise",
        "Swishing wipers wake An-An",
        "Everyone goes with Lingling to the repair shop",
        "The speaker just had water in it",
        "Xiao Hong says Lingling kept the promise",
        "Everyone trusts Lingling even more",
        "A few words about keeping promises, and goodbye",
      ],
    },
    reviewedOn: "2026-12-29",
    sourceHash: "684eda4e12cc",
  },
  {
    slug: "ep-6",
    title: "An-An the Ambulance Learns to Ask for Help",
    subtitle: "It's brave to say \"I need help\"",
    blurb: "For kids who'd rather do everything themselves than ask for help.",
    about:
      "When the Tricycle gets stuck in the mud on the hill, An-An the Ambulance rushes over to help. But pulling the Tricycle out turns out to be harder than An-An expected. What should a rescue vehicle do when one try isn't enough?",
    questions: [
      "Why do you think An-An didn't want to call anyone at first?",
      "Who can you ask for help at home or at school?",
    ],
    forParents:
      "Let your child know that asking for help is brave, and talk about who they can go to.",
    scenes: {
      kind: "outline",
      lines: [
        "Meet An-An the Ambulance",
        "What An-An looks like",
        "A sunny day at the playground",
        "An urgent announcement",
        "An-An heads out to help",
        "The Tricycle is stuck",
        "An-An tries to pull it out",
        "Another big pull",
        "An-An starts to worry",
        "The Tricycle asks if An-An is okay",
        "An-An calms down and asks for help",
        "Calling Dongdong",
        "Dongdong digs away the mud",
        "Xiao Lan and Xiao Hong help out",
        "Everyone works together",
        "The Tricycle is free, and says thank you",
        "What An-An learned",
        "The park director says well done",
        "Encouraging kids to ask for help",
        "A warm goodbye",
      ],
    },
    reviewedOn: "2026-12-29",
    sourceHash: "2c92f6846c1a",
  },
  {
    slug: "ep-8",
    title: "Mengmeng Drives Softly",
    subtitle: "Thinking about how others feel",
    blurb: "A gentle bedtime story about being loud and strong, and learning when to be quiet.",
    about:
      "Mengmeng the Monster Truck loves roaring through the mud. One night, Mengmeng gets a special job in Moonlight Forest, where the fireflies light the way for little animals. The catch? This job has to be done quietly.",
    questions: [
      "If you were Mengmeng, how would you drive past the fireflies?",
      "When is a good time to use a quiet voice at home?",
    ],
    forParents:
      "Help your child describe what \"slower and quieter\" looks like, and connect it to times at home when noise bothers someone.",
    scenes: {
      kind: "outline",
      lines: [
        "Bonbon and Mami introduce Mengmeng the Monster Truck",
        "Mengmeng loves mud and big, rumbling sounds",
        "A special job in Moonlight Forest",
        "The job: move quietly",
        "Moonlight Forest and the fireflies",
        "Mengmeng drives gently into the forest",
        "A dry branch snaps, and the fireflies hide",
        "A very quiet \"sorry\"",
        "Practicing around stones and dry leaves",
        "The fireflies light up the forest again",
        "A bunny and a kitten find their way home",
        "Today's little challenge: brave and gentle",
        "A little chat, and goodbye",
      ],
    },
    reviewedOn: "2026-12-29",
    sourceHash: "ec518c5a93df",
  },
  {
    slug: "ep-27",
    title: "Little Red Bean's Brave First Day of Preschool",
    subtitle: "What to do when you miss Mom",
    blurb: "For the first weeks of school, when drop-off ends in tears.",
    about:
      "It's the first day of preschool, and Little Red Bean would much rather stay with Mom. Mom says three little missions are waiting at school, and promises to come back after snack time. Will Little Red Bean make it through the day?",
    questions: [
      "What were Little Red Bean's three missions? Which one would you like best?",
      "Do you have a comfort buddy, like Little Red Bean's little deer blanket?",
    ],
    forParents:
      "If your child misses you at school, name the feeling first, then think together of one small thing that helps, like a comfort item or a goodbye routine.",
    scenes: {
      kind: "keyScenes",
      lines: [
        "A listener's mom asks for a story about starting school.",
        "On the first day of preschool, Little Red Bean doesn't want to leave Mom.",
        "Mom says three missions are waiting and promises to be back after snack time.",
        "Mission one: Little Red Bean finds the cubby with the little red car picture.",
        "Mission two: Diandian asks to play, and they build a three-story parking garage.",
        "At nap time, Little Red Bean misses Mom, and Teacher Nuannuan suggests a comfort buddy.",
        "Little Red Bean hugs the little deer blanket and falls asleep.",
        "Mission three: at snack time, Little Red Bean finishes the cake and milk.",
        "Mom comes back as promised, and Little Red Bean proudly shares the day.",
      ],
    },
    reviewedOn: "2026-12-29",
    sourceHash: "3d4799a69f97",
  },
  {
    slug: "ep-42",
    title: "Duoduo Doesn't Want to Go to Bed",
    subtitle: "Just five more minutes!",
    blurb: "For bedtime stalling: one more drink, one more question, one more hug.",
    about:
      "Every night at bedtime, Duoduo the Dinosaur Car suddenly has lots of things left to do: a drink of water, a trip to the bathroom, a question about where giraffes put their necks when they sleep. The next morning, though, Duoduo can hardly get up. Duoduo's mom has an idea to help.",
    questions: [
      "What do you like to do right before bed?",
      "Where do you think a giraffe puts its long neck when it sleeps?",
    ],
    forParents:
      "Ask what makes bedtime hard for your child, and try a short bedtime checklist together, like Duoduo's three tasks.",
    scenes: {
      kind: "keyScenes",
      lines: [
        "Bonbon and Mami chat about not wanting to go to bed.",
        "At bedtime, Duoduo asks for water, then the bathroom, then a back scratch.",
        "Duoduo asks where giraffes put their necks when they sleep, and stays up late.",
        "In the morning, Duoduo doesn't want to get up and is late to meet Xiao Hong.",
        "Sleepy Duoduo bumps into a pillar.",
        "That night, Duoduo tells Mom: I wasn't done playing, and I love chatting with you.",
        "Mom compares rest to charging an electric car and brings out a bedtime checklist.",
        "Duoduo finishes the three tasks, hears the giraffe answer, and says good night.",
      ],
    },
    reviewedOn: "2026-12-29",
    sourceHash: "e6526b9e8250",
  },
];
