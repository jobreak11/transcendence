import z, { boolean } from "zod";
import { QueryLimitOffsetDto, zodQueryLimitOffsetSchema } from "../../../../../zod-schemas/zod-query-limit-offset.schema.js";
import { ApiProperty } from "@nestjs/swagger";

export const zodQueryAllUserStatsSchema = z.object({
    ...zodQueryLimitOffsetSchema.shape,
    orderByRank: z.stringbool().default(false),
})

type test = z.infer<typeof zodQueryAllUserStatsSchema>;

export class QueryAllUserStatsDto extends QueryLimitOffsetDto {

    @ApiProperty({
        type: Boolean,
        required: false,
        default: false,
        description: "highest rank will comes first"
    })
    orderByRank: boolean;
}

