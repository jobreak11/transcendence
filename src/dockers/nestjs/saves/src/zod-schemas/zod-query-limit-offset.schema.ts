import { ApiProperty } from "@nestjs/swagger";
import z from "zod";

export const zodQueryInt = (options?: { min?: number; max?: number }) => {
  let schema = z.coerce.number().int();

  if (options?.min !== undefined) {
    schema = schema.min(options.min);
  }
  if (options?.max !== undefined) {
    schema = schema.max(options.max);
  }

  return z.preprocess((val) => (val === '' ? undefined : val), schema);
};


export const zodQueryLimitOffsetSchema = z.object({
    limit: zodQueryInt({min: 1, max: 1000}).default(50),
    offset: zodQueryInt({min: 0}).default(50),
})

type test = z.infer<typeof zodQueryLimitOffsetSchema>;

export class QueryLimitOffsetDto implements test{

    @ApiProperty({
        type: Number,
        required: false,
        description: "the limit"
    })
    limit: number;

    @ApiProperty({
        type: Number,
        required: false,
        description: "the offset'"
    })
    offset: number;
}