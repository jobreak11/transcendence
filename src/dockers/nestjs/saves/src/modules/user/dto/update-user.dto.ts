import { PartialType, PickType, OmitType, IntersectionType, ApiProperty} from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto.js';
import z, { object } from 'zod';
import { userSchema } from '../../../infrastructure/drizzle/schema/users/users.schema.js';
import { userProfileSchema } from '../../../infrastructure/drizzle/schema/user_profiles/user_profiles.schema.js';
import { UserProfileDto } from '../../../infrastructure/drizzle/schema/user_profiles/user-profile.dto.js';
import { UserDto } from '../../../infrastructure/drizzle/schema/users/user.dto.js';

export const updateUserSchema = z.object({
  // ...userSchema.update.pick({password: true}).shape,
  password: z.string().min(8).optional(),
  user_profile: z.object({...userProfileSchema.update.omit({userId: true, avatarUrl: true}).shape, avatarUrl: z.url().nullish()}).optional()
}).strict()


type test = z.infer<typeof updateUserSchema>
//export const updateUserSchema = userSchema.update.omit({
//})

// FIXED: must not be able to update email of the user
/*
    If want the user to be able to modify the email also
    we would need re-verify the new email that user needs
    to validate first
 */
//export class UpdateUserDto extends PartialType(OmitType(UserDto,
//  ['id', 'hashedRefreshToken', 'email', 'tagId', 'role', 'createdAt'] as const
//)) {

//}

class BaseUserProfileResponseDto extends OmitType(UserProfileDto, ['userId'] as const) {

}

class BaseUserProfileDto extends PartialType(BaseUserProfileResponseDto) {

}

export class UpdateUserResponseDto {

  @ApiProperty({
    description: "the new password you want to change",
    required: false
  })
  password?: string;

  @ApiProperty({
    type: () => BaseUserProfileResponseDto,
    description: "the user profile details"
  })
  user_profile: BaseUserProfileResponseDto
}

export class UpdateUserDto extends PartialType(OmitType(UpdateUserResponseDto, ['user_profile'])) {

  @ApiProperty({
    type: () => BaseUserProfileDto,
    description: "the user profile details",
    required: false
  })
  user_profile?: BaseUserProfileDto
}
