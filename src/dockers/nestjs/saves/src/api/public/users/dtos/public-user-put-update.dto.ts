import z from "zod";
import { OmitType, PickType } from "@nestjs/swagger";
import { userProfileSchema } from "../../../../infrastructure/drizzle/schema/user_profiles/user_profiles.schema.js";
import { UserProfileDto } from "../../../../infrastructure/drizzle/schema/user_profiles/user-profile.dto.js";


export const updatePutUserSchema = z.object({
	...userProfileSchema.update.omit({userId: true, avatarUrl: true}).required().shape
})

type test = z.infer<typeof updatePutUserSchema>;

export class PublicUserPutUpdateDto extends OmitType(UserProfileDto, ['userId', 'avatarUrl'] as const) {

}