import { ApiProperty } from "@nestjs/swagger";

export class IsUserOnlineDto {

    @ApiProperty({
        description: "check whether user is online"
    })
    is_online: boolean;
}