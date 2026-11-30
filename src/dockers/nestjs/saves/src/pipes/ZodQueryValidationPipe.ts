import { ArgumentMetadata, BadRequestException, PipeTransform } from "@nestjs/common";
import z from "zod";

export class ZodQueryValidationPipe implements PipeTransform {
    constructor (
        private schema: z.ZodType
    ) {

    }

    transform(value: unknown, metadata: ArgumentMetadata) {
        
        if (metadata.type !== 'query') {
            return value;
        }

        const result = this.schema.safeParse(value);

        if (!result.success) {
            throw new BadRequestException({
                message: "invalid query parameters",
                errors: z.treeifyError(result.error)
            });
        }

        return result.data;
    }
}