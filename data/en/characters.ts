import "server-only";
import { getCharacters, getCharactersForStory, type Character } from "@/data/characters";
import type { CatalogCharacter } from "@/components/characters/CharacterCard";

/**
 * 角色的英文名、車種與個性，依計畫附錄 A3、E1（2026-12-22 已審）。
 * 角色不標性別，不寫 he／she。中文新增角色時，同一個 PR 要補英文（characters.test.ts 會擋）。
 */
type EnglishCharacter = {
  name: string;
  /** 名字已經說明車種時，填名字裡的字，卡片就不重複顯示。 */
  vehicle: string;
  personality: string;
};

export const ENGLISH_CHARACTERS: Readonly<Record<string, EnglishCharacter>> = {
  "bong-bong": {
    name: "Bonbon",
    vehicle: "Kid Host",
    personality: "Full of energy and curious about everything.",
  },
  mami: {
    name: "Mami",
    vehicle: "Host",
    personality: "Warm and gentle, and loves chatting with kids.",
  },
  "ling-ling": {
    name: "Lingling",
    vehicle: "Street Sweeper",
    personality: "Makes a promise and keeps it.",
  },
  "duo-duo": {
    name: "Duoduo",
    vehicle: "Dinosaur Car",
    personality: "Loves candy and is learning good habits.",
  },
  "an-an": {
    name: "An-An",
    vehicle: "Ambulance",
    personality: "Brave enough to ask for help.",
  },
  "xiao-hong": {
    name: "Xiao Hong",
    vehicle: "Race Car",
    personality: "Loves to race, and is learning it's okay not to win.",
  },
  "xiao-hong-dad": {
    name: "Papa Hong",
    vehicle: "Race Car",
    personality: "Gentle and patient on Xiao Hong's first big mountain drive.",
  },
  "xiao-hong-baby": {
    name: "Baby Xiao Hong",
    vehicle: "Baby Race Car",
    personality: "Small and cuddly, with a vanilla pacifier and Dad close by.",
  },
  "lan-ba-shi": {
    name: "Xiao Lan",
    vehicle: "Minibus",
    personality: "Comforts friends and cheers them on to the finish line.",
  },
  "huang-ji-cheng": {
    name: "A-Le",
    vehicle: "Taxi",
    personality: "Cheerful and hardworking, and a gracious winner.",
  },
  "monster-truck": {
    name: "Mengmeng",
    vehicle: "Monster Truck",
    personality: "Loud and brave, and learning to be gentle.",
  },
  "dong-dong": {
    name: "Dongdong",
    vehicle: "Excavator",
    personality: "A little timid, but willing to try.",
  },
  "diao-che": {
    name: "Grandpa Crane",
    vehicle: "Crane Truck",
    personality: "Teaches Dongdong to take one small step at a time.",
  },
  "xiao-ju-hsr": {
    name: "Xiao Ju",
    vehicle: "High-Speed Train",
    personality: "Explains delays calmly and always puts safety first.",
  },
  "xiao-nan": {
    name: "Xiao Nan",
    vehicle: "Metro Train",
    personality: "A steady ride and good company when you change trains.",
  },
  "san-lun-che": {
    name: "Xiao Jie",
    vehicle: "Tricycle",
    personality: "Gets scared when stuck, then thanks everyone for helping.",
  },
  "xiang-xiang": {
    name: "Xiangxiang",
    vehicle: "Food Truck",
    personality: "Shares good food, old stories, and warm wishes.",
  },
  watt: {
    name: "Watt",
    vehicle: "Little Robot",
    personality: "Polite and helpful, looking after everyone in the car.",
  },
  "xiao-fei": {
    name: "Xiao Fei",
    vehicle: "Drone",
    personality: "Loves to help, and always follows the flying safety rules.",
  },
  "gao-gao": {
    name: "Gaogao",
    vehicle: "Ferris Wheel",
    personality: "Turns slowly so everyone can enjoy the view.",
  },
  "xiao-rou": {
    name: "Xiao Rou",
    vehicle: "Camper Van",
    personality: "Sweet and thoughtful, and sometimes needs some quiet.",
  },
  "xiao-chong": {
    name: "Xiao Chong",
    vehicle: "Race Car",
    personality: "Loves speed and says exactly what comes to mind.",
  },
  "liang-liang": {
    name: "Liangliang",
    vehicle: "Police Car",
    personality: "Calm and steady, keeping everyone safe.",
  },
  "a-ku": {
    name: "A-Ku",
    vehicle: "Drill Truck",
    personality: "Looks tough and works hard, but has a soft heart.",
  },
  dudu: {
    name: "Little Red Bean",
    vehicle: "Beetle",
    personality: "Makes all kinds of faces and loves to say hello.",
  },
  "quan-quan": {
    name: "Quanquan",
    vehicle: "Fire Truck",
    personality: "The older twin. Competitive, but learning to team up.",
  },
  "dian-dian": {
    name: "Diandian",
    vehicle: "Fire Truck",
    personality: "The younger twin. Hates to lose, and works best with Quanquan.",
  },
  "popcorn-truck": {
    name: "Grandpa Popcorn",
    vehicle: "Popcorn Truck",
    personality: "Shares popcorn with everyone, and sometimes needs a rescue.",
  },
  "pen-pen": {
    name: "Penpen",
    vehicle: "Spray Truck",
    personality: "A show-off who learns that spray can't replace handwashing.",
  },
  "dirty-germs": {
    name: "Germy Little Monsters",
    vehicle: "Little Monsters",
    personality: "Sneaky hiders who are scared of soap and water.",
  },
  "pu-pu-pig": {
    name: "Puffy",
    vehicle: "Tour Car",
    personality: "Cheerful, and loves showing everyone new places.",
  },
  "nuan-nuan-turtle": {
    name: "Teacher Nuannuan",
    vehicle: "Sea Turtle",
    personality: "A great swimmer and a very patient teacher.",
  },
  "a-ni": {
    name: "A-Ni",
    vehicle: "Cement Mixer",
    personality: "Quietly works hard to build strong foundations.",
  },
  "zhi-zhi": {
    name: "Zhizhi",
    vehicle: "Self-Driving Taxi",
    personality: "Gives gentle reminders and gets everyone there safely.",
  },
  "da-huang": {
    name: "Dahuang",
    vehicle: "Stake Truck",
    personality: "Takes every delivery seriously, and learns to make two trips.",
  },
};

const HAS_CHINESE = /[\u3400-\u9fff]/;

function toEnglish(character: Character): CatalogCharacter[] {
  const english = ENGLISH_CHARACTERS[character.id];
  if (!english) return [];
  return [
    {
      id: character.id,
      ...english,
      appearsIn: character.appearsIn,
      ...(character.ref ? { ref: character.ref } : {}),
      // 並列的中文名跟著中文圖鑑走；Bonbon 本來就是英文，不重複。
      ...(HAS_CHINESE.test(character.name) ? { zhName: character.name } : {}),
    },
  ];
}

export function englishCharacters(): CatalogCharacter[] {
  return getCharacters().flatMap(toEnglish);
}

export function englishCharactersForStory(slug: string): CatalogCharacter[] {
  return getCharactersForStory(slug).flatMap(toEnglish);
}
