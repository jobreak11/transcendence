import { ApiProperty, IntersectionType, PartialType, PickType } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, IsUrl, MinLength } from 'class-validator'
import { z } from 'zod'
import { userSchema } from '../../../infrastructure/drizzle/schema/users/users.schema.js';
import { userProfileSchema } from '../../../infrastructure/drizzle/schema/user_profiles/user_profiles.schema.js';
import { UserDto } from '../../../infrastructure/drizzle/schema/users/user.dto.js';
import { UserProfileDto } from '../../../infrastructure/drizzle/schema/user_profiles/user-profile.dto.js';


const base = z.object({
  ...userSchema.insert.shape,
  ...userProfileSchema.insert.shape,
}).pick({
  email: true,
  displayName: true,
  avatarUrl: true,
});

export const passwordSchema = () => z
  .string({
  })
  .min(8, { message: 'Password must be at least 8 characters long' })
  .max(200, { message: 'Password must not exceed 200 characters' })
  .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter (A-Z)' })
  .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter (a-z)' })
  .regex(/[0-9]/, { message: 'Password must contain at least one number (0-9)' })
  // .regex(/[^A-Za-z0-9]/, {
  //   message: 'Password must contain at least one special character (e.g., !@#$%^&*)',
  // })

export const createUserSchema = z.object({
  ...base.shape,
  password: passwordSchema(),
});

type test = z.infer<typeof createUserSchema>

export class CreateUserDto extends IntersectionType(
  PickType(UserDto, ['email', 'password'] as const),
  PartialType(PickType(UserProfileDto, ['displayName', 'avatarUrl'] as const))
) 
{
}
