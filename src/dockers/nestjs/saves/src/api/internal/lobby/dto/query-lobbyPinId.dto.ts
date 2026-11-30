import z from "zod";
import { zodQueryLobbyPinId } from "../../../../zod-schemas/zod-query-lobby-pin-id.schema.js";
import { ApiProperty } from "@nestjs/swagger";

export const zodQueryLobbyPinIdSchema = z.object({
    lobbyPinId: zodQueryLobbyPinId()
})

type test = z.infer<typeof zodQueryLobbyPinIdSchema>;

export class QueryLobbyPinIdDto implements test {
    @ApiProperty({
        description: "target lobby pin id"
    })
    lobbyPinId: string;
}
