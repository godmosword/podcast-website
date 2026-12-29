import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EN_NOT_FOUND } from "@/data/en/site";

export const metadata: Metadata = { title: EN_NOT_FOUND.title };

/** 接住不存在的英文網址。沒有這一頁，會落到根層的中文 404。 */
export default function EnglishCatchAll(): never {
  notFound();
}
