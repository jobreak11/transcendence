import z from "zod";
import { QueryLimitOffsetDto, zodQueryLimitOffsetSchema } from "../../../../../zod-schemas/zod-query-limit-offset.schema.js";
import { zodQueryUUID } from "../../../../../zod-schemas/zod-query-uuid.schema.js";
import { ApiProperty } from "@nestjs/swagger";

export const zodQueryGetMatchSchema = z.object({
    ...zodQueryLimitOffsetSchema.shape,
    userId: zodQueryUUID().optional()
})

type test = z.infer<typeof zodQueryGetMatchSchema>;

export class QueryGetMatchesDto extends QueryLimitOffsetDto {

    @ApiProperty({
        type: String,
        required: false,
        description: "the target user Id"
    })
    userId: string | undefined;
}