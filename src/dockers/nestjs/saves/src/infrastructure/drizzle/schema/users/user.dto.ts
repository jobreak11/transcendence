import { ApiProperty } from "@nestjs/swagger";
import { userSchema } from "./users.schema.js";
import z from "zod";
import { Role } from "../../../../modules/auth/enums/role.enum.js";

type User = z.infer<typeof userSchema.select>;

export class UserDto implements User {
  @ApiProperty({
    example: "01a105d0-bf8f-758a-a1ab-cf9098fded20",
    description: "the uuid main id for user table",
  })
  id: string;

  @ApiProperty({
    example: "YYMMDD_0000",
    description: "tag id of user"
  })
  tagId: string;

  @ApiProperty({
    example: "user@example.com",
    description: "the email of the user"
  })
  email: string;

  @ApiProperty({
    example: "SecurePassword123",
    description: "the hashed password of the user"
  })
  password: string | null;

  @ApiProperty({
    example: Role.USER,
    description: "The role of the user",
    enum: Role
  })
  role: Role;

  @ApiProperty({
    example: "asdflkaeflkasdflkasf",
    description: "the refresh token of the user"
  })
  hashedRefreshToken: string | null;


  @ApiProperty({
    description: "The time and date that this user was created"
  })
  createdAt: Date;

}
