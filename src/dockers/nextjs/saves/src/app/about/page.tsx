"use client";

import Link from "next/link";
import { useState } from "react";

type LearnMoreCopy = {
  label: string;
  title: string;
  back: string;
  intro: string;
  rulesTitle: string;
  setup: string;
  objective: string;
  actions: readonly [string, string][];
  bluff: string;
  rankingsTitle: string;
  rankingsIntro: string;
  rankings: readonly string[];
  stagesTitle: string;
  stages: readonly [string, string][];
  privacy: string;
};

const learnMoreCopy = {
  en: {
    label: "English",
    title: "Learn to Play Poker",
    back: "Back to home",
    intro:
      "Transcend888 is a free online poker game created as part of the 42 Transcendence project. All bets use in-game chips, and no real money is wagered.",
    rulesTitle: "How to Play",
    setup:
      "In Texas Hold’em, each player is dealt two private cards and starts the game with the same number of chips. Players bet with their chips. In an elimination game, a player who loses all their chips is out. The goal is to be the last player with chips.",
    objective:
      "If two or more players reach the showdown, the strongest five-card hand wins the pot. If everyone else folds, the last player still in the hand wins the pot immediately.",
    actions: [
      ["Check", "Pass the action without betting when there is no bet to match."],
      ["Bet", "Place the first bet in a betting round."],
      ["Call", "Match the current bet to stay in the hand."],
      ["Fold", "Give up the hand and any chips you have already put into the pot."],
      ["Raise", "Increase the current bet. Other players generally need to match it to stay in the hand, unless they are all-in."],
    ],
    bluff:
      "A weak hand can still win. If you bet or raise and everyone else folds, you take the pot without a showdown.",
    rankingsTitle: "Hand Rankings",
    rankingsIntro:
      "At showdown, make your best five-card hand from your two private cards and the five community cards shared by everyone. The hands below are ranked from strongest to weakest.",
    rankings: [
      "Royal Flush",
      "Straight Flush",
      "Four of a Kind",
      "Full House",
      "Flush",
      "Straight",
      "Three of a Kind",
      "Two Pair",
      "One Pair",
      "High Card",
    ],
    stagesTitle: "Stages of a Hand",
    stages: [
      ["Pre-flop", "Each player receives two private cards. No community cards are revealed yet."],
      ["Flop", "The first three community cards are revealed."],
      ["Turn", "The fourth community card is revealed."],
      ["River", "The fifth community card is revealed."],
      ["Showdown", "If two or more players remain, they reveal their hands to determine the winner."],
    ],
    privacy: "Read more on our privacy and terms of service",
  },
  th: {
    label: "ไทย",
    title: "วิธีเล่นโป๊กเกอร์",
    back: "กลับหน้าแรก",
    intro:
      "Transcend888 เป็นเกมโป๊กเกอร์ออนไลน์ที่พัฒนาขึ้นเป็นส่วนหนึ่งของโปรเจกต์ 42 Transcendence เปิดให้เล่นฟรี โดยใช้ชิปในเกมเท่านั้นและไม่มีการเดิมพันด้วยเงินจริง",
    rulesTitle: "กติกาการเล่น",
    setup:
      "ในโป๊กเกอร์แบบเท็กซัสโฮลด์เอ็ม ผู้เล่นแต่ละคนจะได้รับไพ่ส่วนตัว 2 ใบ และเริ่มเกมด้วยชิปจำนวนเท่ากัน ผู้เล่นใช้ชิปในการเดิมพัน ในเกมแบบคัดออก ผู้เล่นที่เสียชิปจนหมดจะตกรอบ เป้าหมายคือเป็นผู้เล่นคนสุดท้ายที่ยังมีชิปเหลือ",
    objective:
      "ถ้ามีผู้เล่นอย่างน้อย 2 คนไปถึงรอบเปิดไพ่ ผู้ที่จัดไพ่ 5 ใบได้ดีที่สุดจะชนะชิปกองกลาง แต่ถ้าคู่แข่งหมอบหมด ผู้เล่นคนสุดท้ายที่ยังอยู่จะชนะชิปกองกลางทันที",
    actions: [
      ["เช็ก (Check)", "ผ่านเทิร์นโดยไม่ลงชิป เมื่อยังไม่มียอดเดิมพันที่ต้องตาม"],
      ["เดิมพัน (Bet)", "เป็นคนแรกที่ลงชิปเดิมพันในรอบนั้น"],
      ["ตาม (Call)", "ลงชิปให้เท่ากับยอดเดิมพันปัจจุบันเพื่อเล่นต่อ"],
      ["หมอบ (Fold)", "ยอมแพ้ในมือนั้นและเสียชิปที่ลงไปในกองกลางแล้ว"],
      ["เกทับ (Raise)", "เพิ่มยอดเดิมพัน ผู้เล่นคนอื่นต้องลงชิปให้ถึงยอดใหม่เพื่อเล่นต่อ เว้นแต่จะลงชิปที่เหลือทั้งหมด (ออลอิน)"],
    ],
    bluff:
      "แม้ไพ่ในมือจะไม่ดี คุณก็ยังชนะได้ ถ้าคุณเดิมพันหรือเกทับแล้วคู่แข่งหมอบหมด คุณจะได้ชิปกองกลางโดยไม่ต้องเปิดไพ่",
    rankingsTitle: "ลำดับไพ่",
    rankingsIntro:
      "เมื่อถึงรอบเปิดไพ่ ให้จัดชุดไพ่ 5 ใบที่ดีที่สุดจากไพ่ส่วนตัว 2 ใบและไพ่กองกลาง 5 ใบที่ผู้เล่นใช้ร่วมกัน ลำดับไพ่จากสูงสุดไปต่ำสุดมีดังนี้",
    rankings: [
      "รอยัลฟลัช",
      "สเตรทฟลัช",
      "ไพ่สี่ใบหน้าเดียวกัน",
      "ฟูลเฮาส์",
      "ฟลัช",
      "ไพ่เรียง",
      "ไพ่ตอง",
      "สองคู่",
      "หนึ่งคู่",
      "ไพ่สูง",
    ],
    stagesTitle: "รอบการเล่น",
    stages: [
      ["ก่อนเปิดไพ่กองกลาง (Pre-flop)", "ผู้เล่นได้รับไพ่ส่วนตัวคนละ 2 ใบ ยังไม่เปิดไพ่กองกลาง"],
      ["ฟลอป (Flop)", "เปิดไพ่กองกลาง 3 ใบแรก"],
      ["เทิร์น (Turn)", "เปิดไพ่กองกลางใบที่ 4"],
      ["ริเวอร์ (River)", "เปิดไพ่กองกลางใบที่ 5"],
      ["เปิดไพ่ (Showdown)", "ถ้ายังมีผู้เล่นอย่างน้อย 2 คน ผู้เล่นจะเปิดไพ่เพื่อหาผู้ชนะ"],
    ],
    privacy: "อ่านนโยบายความเป็นส่วนตัวแล้วข้อตกลงการใช้งาน",
  },
  "zh-Hans": {
    label: "简体中文",
    title: "德州扑克玩法",
    back: "返回首页",
    intro:
      "Transcend888 是一款免费的在线扑克游戏，作为 42 学校的 Transcendence 项目开发。游戏内仅使用虚拟筹码下注，不涉及任何真实货币投注。",
    rulesTitle: "游戏规则",
    setup:
      "在德州扑克中，每位玩家会拿到两张只有自己能看到的底牌，并以相同数量的筹码开始游戏。玩家使用筹码下注。在淘汰制游戏中，输光筹码的玩家会被淘汰，最终目标是成为最后一位仍有筹码的玩家。",
    objective:
      "如果至少两名玩家进入摊牌阶段，组成最强五张牌牌型的玩家赢得底池。如果其他玩家全部弃牌，最后留在本手牌中的玩家立即赢得底池。",
    actions: [
      ["过牌", "当前没有需要跟注的下注时，可以不下注，把行动机会交给下一位玩家。"],
      ["下注", "在本轮首次投入筹码。"],
      ["跟注", "补足筹码至当前下注额，继续参与本手牌。"],
      ["弃牌", "放弃本手牌，已经投入底池的筹码不会退回。"],
      ["加注", "提高当前下注额。其他玩家通常需要跟到新的金额才能继续，除非选择全下。"],
    ],
    bluff:
      "即使手牌较弱，你也可以诈唬。如果你下注或加注后其他玩家全部弃牌，无需摊牌即可赢得底池。",
    rankingsTitle: "牌型大小",
    rankingsIntro:
      "摊牌时，从两张底牌和五张公共牌中选出最强的五张牌组合。以下牌型按从大到小排列。",
    rankings: [
      "皇家同花顺",
      "同花顺",
      "四条",
      "葫芦",
      "同花",
      "顺子",
      "三条",
      "两对",
      "一对",
      "高牌",
    ],
    stagesTitle: "一手牌的流程",
    stages: [
      ["翻牌前（Pre-flop）", "每位玩家拿到两张底牌，此时尚未亮出公共牌。"],
      ["翻牌（Flop）", "亮出前三张公共牌。"],
      ["转牌（Turn）", "亮出第四张公共牌。"],
      ["河牌（River）", "亮出第五张公共牌。"],
      ["摊牌（Showdown）", "如果至少还有两名玩家，玩家亮出底牌比大小，决定谁赢得底池。"],
    ],
    privacy: "了解隐私政策于服务条款",
  },
} satisfies Record<string, LearnMoreCopy>;

type Language = keyof typeof learnMoreCopy;
const languages: Language[] = ["en", "th", "zh-Hans"];

const latinFont = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const fonts: Record<Language, string> = {
  en: latinFont,
  th: `"Noto Sans Thai", "Leelawadee UI", "Thonburi", Tahoma, ${latinFont}`,
  "zh-Hans": `"Noto Sans SC", "PingFang SC", "Microsoft YaHei", ${latinFont}`,
};

const bodyClass = "text-[1.0625rem] leading-7 text-neutral-300";
const sectionHeadingClass = "text-xl font-semibold leading-snug sm:text-2xl";
const panelClass = "rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-7";

export default function LearnMorePage() {
  const [language, setLanguage] = useState<Language>("en");
  const copy = learnMoreCopy[language];

  return (
    <main
      lang={language}
      style={{ fontFamily: fonts[language] }}
      className="min-h-screen px-4 py-10 text-base leading-7 tracking-normal normal-case text-white sm:px-6 sm:py-16"
    >
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="inline-flex rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold leading-6 text-white no-underline transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <span aria-hidden="true" className="mr-2">←</span>
          {copy.back}
        </Link>
        <header className="mx-auto mt-8 max-w-2xl text-center">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            {copy.title}
          </h1>

          <fieldset className="mt-5 flex flex-wrap justify-center gap-2">
            <legend className="sr-only">Language / ภาษา / 语言</legend>
            {languages.map((option) => (
              <label
                key={option}
                lang={option}
                style={{ fontFamily: fonts[option] }}
                className="cursor-pointer"
              >
                <input
                  type="radio"
                  name="learn-more-language"
                  value={option}
                  checked={language === option}
                  onChange={() => setLanguage(option)}
                  className="peer sr-only"
                />
                <span className="inline-flex rounded-full border border-neutral-600 px-4 py-2 text-sm font-medium leading-6 text-neutral-300 transition-colors hover:border-neutral-300 peer-checked:border-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400">
                  {learnMoreCopy[option].label}
                </span>
              </label>
            ))}
          </fieldset>

          <p className={`mt-5 ${bodyClass}`}>
            {copy.intro}
          </p>
          <Link href={{ pathname: "/privacy"}} className="text-base mt-5 underline">
          {copy.privacy}
         </Link>
        </header>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <section aria-labelledby="poker-rules" className={panelClass + " lg:col-span-2"}>
            <h2 id="poker-rules" className={sectionHeadingClass}>{copy.rulesTitle}</h2>
            <div className={`mt-3 max-w-prose space-y-3 ${bodyClass}`}>
              <p>{copy.setup}</p>
              <p>{copy.objective}</p>
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {copy.actions.map(([label, description]) => (
                <div key={label} className="rounded-xl bg-neutral-950 p-4">
                  <dt className="font-semibold leading-snug">{label}</dt>
                  <dd className={`mt-1 ${bodyClass}`}>{description}</dd>
                </div>
              ))}
            </dl>
            <p className={`mt-4 max-w-prose ${bodyClass}`}>{copy.bluff}</p>
          </section>

          <section aria-labelledby="poker-rankings" className={panelClass}>
            <h2 id="poker-rankings" className={sectionHeadingClass}>{copy.rankingsTitle}</h2>
            <p className={`mt-3 ${bodyClass}`}>{copy.rankingsIntro}</p>
            <ol className="mt-4 list-decimal space-y-2 pl-6 text-base leading-7 text-neutral-200 marker:text-neutral-400">
              {copy.rankings.map((rank) => <li key={rank}>{rank}</li>)}
            </ol>
          </section>

          <section aria-labelledby="poker-stages" className={panelClass}>
            <h2 id="poker-stages" className={sectionHeadingClass}>{copy.stagesTitle}</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-6 marker:text-neutral-400">
              {copy.stages.map(([label, description]) => (
                <li key={label}>
                  <h3 className="font-semibold leading-snug">{label}</h3>
                  <p className={`mt-1 ${bodyClass}`}>{description}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </main>
    
   
  );
}
