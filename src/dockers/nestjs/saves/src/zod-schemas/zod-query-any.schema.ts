import z from "zod";
import { zodQueryUUID } from "./zod-query-uuid.schema.js";
import { zodQueryTagId } from "./zod-query-tag-id.schema.js";
import { zodQueryEmail } from "./zod-query-email.schema.js";
import { ApiProperty } from "@nestjs/swagger";

export const zodQueryAnySchema = z
  .object({
    userId: zodQueryUUID().optional(),
    tagId: zodQueryTagId().optional(),
    email: zodQueryEmail().optional(),
  })
  .refine(
    (data) => {
      // Count how many fields are actually provided (not undefined)

      let count: number = 0;

      if (data.email) {
        count += 1;
      }
      if (data.tagId) {
        count += 1;
      }

      if (data.userId) {
        count += 1;
      }

      // Allow 0 or 1 field only
      return count <= 1;
    },
    {
      message:
        'You can only filter by at most one field (userId, tagId, or email) at a time',
    },
  );

type test = z.infer<typeof zodQueryAnySchema>;

export class QueryAnyDto implements test {

  @ApiProperty({
    description: "target User Id",
    type: String,
    required: false
  })
  userId?: string | undefined;
  @ApiProperty({
    description: "target User tagId",
    type: String,
    required: false

  })
  tagId?: string | undefined;

  @ApiProperty({
    description: "target User email",
    type: String,
    required: false
  })
  email?: string | undefined;

}
