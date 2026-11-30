import z from "zod";
import { QueryLimitOffsetDto, zodQueryLimitOffsetSchema } from "../../../../zod-schemas/zod-query-limit-offset.schema.js";
import { zodQueryUUID } from "../../../../zod-schemas/zod-query-uuid.schema.js";
import { ApiProperty } from "@nestjs/swagger";

export const zodQueryAllUserTrophiesSchema = z.object({
    ...zodQueryLimitOffsetSchema.shape,
    userId: zodQueryUUID().optional()
})

export class QueryAllUserTrophiesDto extends QueryLimitOffsetDto {
    @ApiProperty({
        description: "target user Id"
    })
    userId?: string | undefined;
}
