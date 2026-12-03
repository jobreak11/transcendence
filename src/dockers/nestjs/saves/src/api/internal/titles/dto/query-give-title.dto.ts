import z from "zod";
import { QueryAnyDto, zodQueryAnySchema } from "../../../../zod-schemas/zod-query-any.schema.js";
import { ApiProperty } from "@nestjs/swagger";


export const zodQueryGiveTitleSchema = z.object({
	...zodQueryAnySchema.shape,
	titleId: z.uuid()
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

export class QueryGiveTitleDto extends QueryAnyDto {
	@ApiProperty({
		type: String,
		required: true,
		description: "the target title Id"
	})
	titleId: string;
}

