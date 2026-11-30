import z from "zod";
import { zodQueryTagId } from "../../../../zod-schemas/zod-query-tag-id.schema.js";
import { zodQueryUUID } from "../../../../zod-schemas/zod-query-uuid.schema.js";
import { ApiProperty } from "@nestjs/swagger";

export const zodFriendQuerySchema = z
  .object({
    targetUserId: zodQueryUUID().optional(),
    targetTagId: zodQueryTagId().optional(),
  })
  .refine(
    (val) =>
      (val.targetUserId !== undefined) !== (val.targetTagId !== undefined),
    {
      message:
        'You must provide either targetUserId or targetTagId, but not both.',
    },
  );

type test = z.infer<typeof zodFriendQuerySchema>;

export class QueryFriendDto implements test {
    @ApiProperty({
        description: "target User Id"

    })
    targetUserId?: string | undefined;
    @ApiProperty({
        description: "target tag Id"
    })
    targetTagId?: string | undefined;
}