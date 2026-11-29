import { sql } from "drizzle-orm";
import { db } from "../db.js";
import { achievements } from "../schema/achievements/achievements.schema.js";

async function insert_achievements(
    achievementsInfo: {
        name: string,
        description?: string | null,
        condition?: string | null;
        titleId?: string | null,
        trophyId?: string | null,
    }[]
) {

    if (achievementsInfo.length === 0) {
        return []
    }

    return await db.insert(achievements)
        .values(achievementsInfo)
        .onConflictDoUpdate({
            target: achievements.name,
            set: {
                name: sql`${achievements.name}`
            }
        })
        .returning()
}


export async function seeding_achievements(titleMap: Map<string,string>, trophyMap: Map<string,string>) {

    const result = await insert_achievements([

        {
          name: "All or Nothing",
          condition: "ได้จากทุ่ม All-in แล้วหมดตัว โหมดใดก็ได้",
          titleId: titleMap.get("All or Nothing")
        },
        {
          name: "It's over 9000",
          condition: "ได้จากจบเกมโดยถือชิพอยู่ 9000 หรือมากกว่า โหมดใดก็ได้",
          titleId: titleMap.get("It's over 9000")
        },
        {
          name: "Cat Despair",
          condition: "ได้จากการ fold หรือเสียชิพติดต่อกัน 8 hand โหมดใดก็ได้",
          titleId: titleMap.get("Cat Despair")
        },
        {
          name: "Lady Luck",
          condition: "ได้จากการได้ชิพติดต่อกัน 8 hand โหมดใดก็ได้",
          titleId: titleMap.get("Lady Luck")
        },
        {
          name: "Sleight of Hand",
          condition: "ได้จากการชนะ hand ด้วยไพ่ 1 pair บนมือ โหมดใดก็ได้",
          titleId: titleMap.get("Sleight of Hand")
        },
        {
          name: "Thug Life",
          condition: "ได้จากการชนะเกมหรือติด top 4 ด้วยการชนะเพียง 1 hand โหมดใดก็ได้",
          titleId: titleMap.get("Thug Life")
        },
        {
          name: "Jackpot 888",
          condition: "ได้จากการชนะ hand ด้วย royal flush โหมดใดก็ได้",
          titleId: titleMap.get("Jackpot 888")
        },
        {
          name: "The First Take",
          condition: "ได้จากการเล่น ranked ครั้งแรก จนจบเกม ไม่นับตาที่ disconnect",
          titleId: titleMap.get("The First Take")
        },
        {
          name: "Dies of Cringe",
          condition: "ได้จากการ fold ทุก hand ตลอดเกมในโหมด ranked",
          titleId: titleMap.get("Dies of Cringe")
        },
        {
          name: "High-class Chips",
          condition: "ได้จากการถึง rank master เป็นครั้งแรก",
          titleId: titleMap.get("High-class Chips")
        },
        {
          name: "First-class Poker",
          condition: "ได้จากการถึง rank transcended เป็นครั้งแรก",
          titleId: titleMap.get("First-class Poker")
        },
        {
          name: "Super Idol 888",
          condition: "ได้จากการชนะ hand ด้วย royal flush ในโหมด ranked ห้องผู้เล่นระดับ transcended",
          titleId: titleMap.get("Super Idol 888")
        },

        // Tournament ( 42 Open 2026 )
        {
          name: "42 Trailblazer 2026",
          condition: "ได้จากการเข้าร่วม 42 Open 2026",
          titleId: titleMap.get("42 Trailblazer 2026"),
          trophyId: trophyMap.get("Participant 42 Tournament 2026")
        },
        {
          name: "42 Finalist 2026",
          condition: "ได้จากการเข้ารอบ 8 คนสุดท้ายใน 42 Open 2026",
          titleId: titleMap.get("42 Finalist 2026")
        },
        {
          name: "42 Poker Awards 2026",
          condition: "ได้จากการชนะอันดับ 1 ใน 42 Open 2026",
          titleId: titleMap.get("42 Poker Awards 2026"),
          trophyId: trophyMap.get("1st Place 42 Tournament 2026")
        },

        // EXTRA SECRET
        {
          name: "Inw Poker since 1942",
          condition: "แจกให้เฉพาะคนที่ตรวจ transcendence กลุ่มเรา",
          titleId: titleMap.get("Inw Poker since 1942")
        },
    ])

    const map = new Map<string, string>();

    result.map((value) => {
        map.set(value.name, value.id);
    })
    return map;
}
