/** 車庫解鎖：累積星星數解鎖故事車車朋友。畫面不畫這些符號。 */
type GarageVehicle = {
  id: string;
  name: string;
  starsRequired: number;
};

const GARAGE_VEHICLES: GarageVehicle[] = [
  { id: "小黃", name: "小黃", starsRequired: 0 },
  { id: "怪獸卡車", name: "怪獸卡車", starsRequired: 3 },
  { id: "小紅賽車", name: "小紅賽車", starsRequired: 6 },
  { id: "安安救護車", name: "安安救護車", starsRequired: 10 },
  { id: "恐龍車多多", name: "恐龍車多多", starsRequired: 15 },
];

export function vehiclesUnlockedAt(stars: number): string[] {
  return GARAGE_VEHICLES.filter((v) => stars >= v.starsRequired).map((v) => v.id);
}

/** 下一輛尚未解鎖的車庫車；全解鎖回 null。不改存檔 schema。 */
export function nextGarageUnlock(
  stars: number,
): { name: string; remaining: number } | null {
  const next = GARAGE_VEHICLES.find((v) => stars < v.starsRequired);
  if (!next) return null;
  return { name: next.name, remaining: next.starsRequired - stars };
}
