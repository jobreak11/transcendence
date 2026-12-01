import { ApiProperty } from "@nestjs/swagger";
import { GetUserProfileDto } from "./get-user-profile.dto.js";
import test from "node:test";

export class GetUserProfileOnlineDto extends GetUserProfileDto {

    @ApiProperty({
        description: "whether user is currently online or not"
    })
    is_online: boolean;
}
