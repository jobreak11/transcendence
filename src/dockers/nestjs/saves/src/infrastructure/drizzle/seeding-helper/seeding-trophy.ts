import { sql } from "drizzle-orm";
import { db } from "../db.js";
import { trophies } from "../schema/throphies/trophies.schema.js";

async function insert_trophies(trophiesInfo: {
    name: string,
    description?: string,
    imageUrl?: string | null
}[]) {

    if (trophiesInfo.length === 0)  {
        return [];
    }

    return await db.insert(trophies)
        .values( trophiesInfo)
        .onConflictDoUpdate({
            target: trophies.name,
            set: {
                name: sql`${trophies.name}`
            }
        })
        .returning()
}

export async function seeding_trophies() {

    const result = await insert_trophies([
        {
            name: "1st Place 42 Tournament 2026",
            description: "",
            imageUrl: "/img/Trophies/trophyIcon1stPlace.svg"
        },
        {
            name: "2nd Place 42 Tournament 2026",
            description: "",
            imageUrl: "/img/Trophies/trophyIcon2ndPlace.svg"
        },
        {
            name: "3rd Place 42 Tournament 2026",
            description: "",
            imageUrl: "/img/Trophies/trophyIcon3rdPlace.svg"
        },
        {
            name: "Exp Level 25",
            description: "",
            imageUrl: "/img/Trophies/trophyIconLevel25.svg"
        },
        {
            name: "Exp Level 50",
            description: "",
            imageUrl: "/img/Trophies/trophyIconLevel50.svg"
        },
        {
            name: "Exp Level 75",
            description: "",
            imageUrl: "/img/Trophies/trophyIconLevel75.svg"
        },
        {
            name: "Exp Level 100",
            description: "",
            imageUrl: "/img/Trophies/trophyIconLevel100.svg"
        },
        {
            name: "Participant 42 Tournament 2026",
            description: "",
            imageUrl: "/img/Trophies/trophyIconParticipate.svg"
        }
    ]);

    const map = new Map<string, string>();

    result.map((value) => {
        map.set(value.name, value.id);
    })

    return map
}
