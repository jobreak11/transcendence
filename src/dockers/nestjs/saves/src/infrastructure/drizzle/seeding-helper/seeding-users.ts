import { Role } from "../../../modules/auth/enums/role.enum.js"
import { db } from "../db.js"
import * as argon2 from "argon2"
import { users } from "../schema/users/users.schema.js"
import { user_profiles } from "../schema/user_profiles/user_profiles.schema.js"
import { UserDto } from "../schema/users/user.dto.js"
import { user_titles } from "../schema/user_titles.schema.js"
import { eq, inArray, sql } from "drizzle-orm"
import { titles } from "../schema/titles.schema.js"
import { user_trophies } from "../schema/user_trophies/user_trophies.schema.js"
import { user_achievements } from "../schema/user_achievements/user_achievements.schema.js"

interface UsersInfoDto {
    email: string,
    password: string,
    role: Role,
    displayedName?: string,

    // to give to this user
    titleIds: string[],
    trophyIds: string[],
    achievementIds: string[],

}

async function insert_users_raw(usersInfo: UsersInfoDto[], defualtTitleId: string | null) {

    if (usersInfo.length === 0) {
        return ;
    }

    const converted = await Promise.all(usersInfo.map(async (user) => {

        const hashed = await argon2.hash(user.password);

        return {
            email: user.email,
            password: hashed,
            role: user.role
        }
    }));


    const result = await db.insert(users)
        .values(converted)
        .onConflictDoUpdate({
            target: users.email,
            set: {
                password: sql`excluded.password`
            }
        })
        .returning();

    const resultCoupled = result.map((value) => {

        const found = usersInfo.find((user) => user.email === value.email);

        if (!found) {
            throw Error("cannot find email from input, or put same email to multiple account")
        }

        return {
            userResult: value,
            userInfo: found
        }
    })
    // create user profile 

    await Promise.all(
        resultCoupled.map(async (user) => {

            const [profile] = await db.insert(user_profiles)
                .values({
                    userId: user.userResult.id,
                    displayName: user.userInfo.displayedName
                })
                .onConflictDoUpdate({
                    target: user_profiles.userId,
                    set: {
                        activeTitleId: sql`${user_profiles.activeTitleId}`
                    }
                })
                .returning()


            if (user.userInfo.titleIds.length !== 0) {

                await db.insert(user_titles)
                    .values(
                        user.userInfo.titleIds.map((titleId) => {
                            return {
                                userId: user.userResult.id,
                                titleId: titleId
                            }
                        })
                    )
                    .onConflictDoNothing();
                // default title will be set to the first element
            
            }

            if (defualtTitleId && profile && profile.activeTitleId === null) {
                await db.update(user_profiles)
                    .set({
                        activeTitleId: defualtTitleId
                    })
                    .where(eq(user_profiles.userId, user.userResult.id))
            }

            if (user.userInfo.trophyIds.length !== 0) {
                await db.insert(user_trophies)
                    .values(
                        user.userInfo.trophyIds.map((trophyId) => {
                            return {
                                userId: user.userResult.id,
                                trophyId: trophyId
                            }
                        })
                    )
                    .onConflictDoNothing()
            }

            if (user.userInfo.achievementIds.length !== 0) {
                await db.insert(user_achievements)
                    .values(
                        user.userInfo.achievementIds.map((achievementId) => {
                            return {
                                userId: user.userResult.id,
                                achievementId: achievementId
                            }
                        })
                    )
                    .onConflictDoNothing()
            }

        })


    )

}

interface DataMapDto {
    titleMap: Map<string,string>;
    trophyMap: Map<string,string>;
    achievementMap: Map<string,string>;
}

interface UsersInfoButNameDto {
    email: string,
    password: string,
    role: Role,
    displayedName?: string,

    // to give to this user
    titleNames: string[],
    trophyNames: string[],
    achievementNames: string[]
}

async function insert_users(
    usersInfo: UsersInfoButNameDto[],
    map: DataMapDto, defaultTitleId: string | null
) {
    await insert_users_raw(
        usersInfo.map((userInfo): UsersInfoDto => {
            const {titleNames, trophyNames, achievementNames, ...extracted} = userInfo;
            const titleIds = [...titleNames, "Poker Rookie"].map((titleName) => map.titleMap.get(titleName)).filter((value) => value !== undefined);
            const trophyIds = trophyNames.map((trophyName) => map.trophyMap.get(trophyName)).filter((value) => value !== undefined);
            const achievementIds = achievementNames.map((achievementName) => map.achievementMap.get(achievementName)).filter((value) => value !== undefined);
            return {
                ...extracted,
                titleIds: titleIds,
                trophyIds: trophyIds,
                achievementIds: achievementIds
            }
        }), defaultTitleId
    )
}

function fortyTwoEvaluatorUsers(): UsersInfoButNameDto[] {

    return [
        {
            email: "42user1@transcendence.com",
            password: "TestPassword1234",
            role: Role.USER,
            displayedName: "Evaluator 1",
            titleNames: ["Inw Poker since 1942"],
            achievementNames: [],
            trophyNames: []
        },
        {
            email: "42user2@transcendence.com",
            password: "TestPassword1234",
            role: Role.USER,
            displayedName: "Evaluator 2",
            titleNames: ["Inw Poker since 1942"],
            achievementNames: [],
            trophyNames: []
        },
        {
            email: "42user3@transcendence.com",
            password: "TestPassword1234",
            role: Role.USER,
            displayedName: "Evaluator 3",
            titleNames: ["Inw Poker since 1942"],
            achievementNames: [],
            trophyNames: []
        },
        {
            email: "42user4@transcendence.com",
            password: "TestPassword1234",
            role: Role.USER,
            displayedName: "Evaluator 4",
            titleNames: ["Inw Poker since 1942"],
            achievementNames: [],
            trophyNames: []
        },
    ]
}

export async function seeding_users(titleMap: Map<string,string>, trophyMap: Map<string,string>, achievementMap: Map<string,string>, defaultTitleId: string | null) {

    console.log("seeding user database");

    await insert_users([
        {
            email: process.env.TRANSCENDENCE_ADMIN_USER_EMAIL ?? "",
            password: process.env.TRANSCENDENCE_ADMIN_PASSWORD ?? "",
            role: Role.ADMIN,
            displayedName: "ADMIN",
            titleNames: ["DaveChips 888", "Dont@Me"],
            achievementNames: [],
            trophyNames: []
        },
        ...fortyTwoEvaluatorUsers(),


    ], {
        titleMap: titleMap,
        trophyMap: trophyMap,
        achievementMap: achievementMap
    }, defaultTitleId);

    console.log("seeding user database successful");
}