import z from "zod";
import { zodQueryUUID } from "../../../../zod-schemas/zod-query-uuid.schema.js";
import { ApiProperty } from "@nestjs/swagger";

export const zodQueryTitleFindSchema = z
  .object({
    titleId: zodQueryUUID().optional(),
    titleName: z.string().trim().min(1).max(300).optional(),
  })
  .refine((val) => (val.titleId !== undefined) !== (val.titleName !== undefined), {
    message: 'You must provide either titleId or titleName, but not both.',
  });

type test = z.infer<typeof zodQueryTitleFindSchema>;

export class QueryTitleFindDto implements test {

    @ApiProperty({
      type: String,
      required: false,
      description: "the target title Id"
    })
    titleId?: string | undefined;

    @ApiProperty({
      type: String,
      required: false,
      description: "the target title Name"
        
    })
    titleName?: string | undefined;

}
