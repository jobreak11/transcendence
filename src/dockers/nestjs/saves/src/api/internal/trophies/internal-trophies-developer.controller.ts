import { BadRequestException, Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, HttpStatus, Logger, ParseIntPipe, ParseUUIDPipe, Patch, PayloadTooLargeException, Post, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { HttpAllExceptionsFilter } from "../../filters/HttpAllExceptionsFilter.js";
import { IpThrottlerGuard } from "../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { JwtAuthGuard } from "../../../modules/auth/guards/jwt-auth/jwt-auth.guard.js";
import { RolesGuard } from "../../../modules/auth/guards/roles/roles.guard.js";
import { UserThrottlerGuard } from "../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { InternalTrophiesService } from "./internal-trophies.service.js";
import { Roles } from "../../../modules/auth/decorators/roles.decorators.js";
import { Role } from "../../../modules/auth/enums/role.enum.js";
import { ZodValidationPipe } from "../../../pipes/ZodValidationPipe.js";
import { CreateNewTitleSchema } from "../../../modules/titles/title.dto.js";
import { CreateNewTrophyDto } from "./dtos/create-new-trophy.dto.js";
import { type AuthJwtFastifyRequest } from "../../../modules/auth/types/auth-jwtFastifyRequest.js";
import { relationExtrasToSQL } from "drizzle-orm";
import { GetTrophyDto } from "./dtos/get-trophy.dto.js";
import { TrophiesUpdateDto, trophiesUpdateSchema } from "../../../modules/trophies/database/dtos/trophies-update.dto.js";
import { NewUserTrophyDto } from "./dtos/new-user-trophy.dto.js";
import { TrophyDto } from "../../../infrastructure/drizzle/schema/throphies/trophies.dto.js";
import { optional } from "zod";
import { ZodQueryValidationPipe } from "../../../pipes/ZodQueryValidationPipe.js";
import { QueryLimitOffsetDto, zodQueryLimitOffsetSchema } from "../../../zod-schemas/zod-query-limit-offset.schema.js";
import { QueryGiveTrophyDto, zodQueryGiveTrophySchema } from "./dtos/query-give-trophy.dto.js";
import { UserService } from "../../../modules/user/user.service.js";

@ApiTags('Trophies')
@Controller('trophies/dev')
@UseFilters(HttpAllExceptionsFilter)
@ApiBearerAuth()
@UseGuards(IpThrottlerGuard, JwtAuthGuard, RolesGuard, UserThrottlerGuard)
export class InternalTrophiesDeveloperController {

    private readonly logger = new Logger(InternalTrophiesDeveloperController.name);

    constructor(
        private readonly internalTrophiesService: InternalTrophiesService,
        private readonly userService: UserService
    ) {

    }

    // access all the trophies data
    @ApiOperation({
        summary: "for ADMIN, DEVELOPER, and EDITOR role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
    @Get('all')
    allTrophies(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryLimitOffsetSchema)) query: QueryLimitOffsetDto
    ): Promise<TrophyDto[]> {

        return this.internalTrophiesService.getAllTrophies(query.limit, query.offset);
    }

    @ApiOperation({
        summary: "for ADMIN, DEVELOPER and EDITOR role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
    @HttpCode(HttpStatus.CREATED)
    @Post('create')
    createTrophy(
        @Req() req: any,
        @Body(new ZodValidationPipe(CreateNewTitleSchema)) body: CreateNewTrophyDto
    ) {
        return this.internalTrophiesService.createNewTrophy(body);
    }

    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({summary: 'for ADMIN, DEVELOPER, and EDITOR role', description: "upload the trophy image, 10MB, support jpg, png and svg"})
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            required: ['file'],
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                    description: 'Trophy image file (JPG)'
                },
            },
        },
    })
    @Post('uploadPic')
    async uploadTrophyPic(
        @Req() req: AuthJwtFastifyRequest,
        @Query('trophyId', ParseUUIDPipe) trophyId: string
    ): Promise<GetTrophyDto> {
        if (! req.isMultipart()) {
            throw new BadRequestException("Expected multipart/formdata")
        }

        const part = await req.file({
            limits: {
                fileSize: 1024 * 1024 * 10,
            },
        })

        if (!part) {
            throw new BadRequestException("File is required");
        }

        if (part.fieldname !== 'file') {
            part.file.resume();
            throw new BadRequestException("field name must be 'file'")
        }

        // const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg'];
        // if (!allowedMimeTypes.includes(part.mimetype)) {
        //     throw new BadRequestException("invalid file type to upload")
        // }

        const mimeToExt: Record<string, string> = {
          'image/jpeg': 'jpg',
          'image/jpg': 'jpg',
          'image/png': 'png',
          'image/svg+xml': 'svg',
        };
    
        const ext = mimeToExt[part.mimetype];
        if (!ext) {
          part.file.resume(); // Important: drain stream before throwing
          throw new BadRequestException(
            'Invalid file type. Only JPG, JPEG, PNG, and SVG are allowed',
          );
        }

        const buffer = await part.toBuffer();

        if (part.file.truncated) {
            throw new PayloadTooLargeException("file size exceeds the limit");
        }

        const res = await this.internalTrophiesService.uploadTropyPic(trophyId , buffer, ext);

        return {
            ...res
        }
    }

    @ApiOperation({
        summary: "for ADMIN, DEVELOPER and EDITOR role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
    @Patch('update')
    updateTrophyData(
        @Req() req: any,
        @Query('trophyId', ParseUUIDPipe) trophyId: string,
        @Body(new ZodValidationPipe(trophiesUpdateSchema)) body: TrophiesUpdateDto
    ): Promise<GetTrophyDto> {

        return this.internalTrophiesService.updateTrophy(trophyId, body);
    }

    @Post('give')
    @ApiOperation({
        summary: "for ADMIN and DEVELOPER role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER)
    async giveUserTrophy(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryGiveTrophySchema)) query: QueryGiveTrophyDto
    ): Promise<NewUserTrophyDto> {

        if (query.email) {

            const foundUser = await this.userService.findByEmail(query.email);

            return this.internalTrophiesService.giveUserTrophy(query.trophyId, foundUser.id);

        }
        else if (query.tagId) {

            const foundUser = await this.userService.findByTagId(query.tagId);

            return this.internalTrophiesService.giveUserTrophy(query.trophyId, foundUser.id);

        }
        else if (query.userId) {

            return this.internalTrophiesService.giveUserTrophy(query.trophyId, query.userId)
        }
        else {
            throw new BadRequestException("must specified the target user");

        }

    }


    @ApiOperation({
        summary: "for ADMIN and DEVELOPER role",
    })
    @Roles(Role.ADMIN, Role.DEVELOPER)
    @Delete('revoke')
    async revokeUserTrophy(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryGiveTrophySchema)) query: QueryGiveTrophyDto
    ) {

        if (query.email) {

            const foundUser = await this.userService.findByEmail(query.email);

            return this.internalTrophiesService.revokeUserTrophy(query.trophyId, foundUser.id);

        }
        else if (query.tagId) {

            const foundUser = await this.userService.findByTagId(query.tagId);

            return this.internalTrophiesService.revokeUserTrophy(query.trophyId, foundUser.id);

        }
        else if (query.userId) {

            return this.internalTrophiesService.revokeUserTrophy(query.trophyId, query.userId)
        }
        else {
            throw new BadRequestException("must specified the target user");
        }
    }

    @ApiOperation({
        summary: "for ADMIN and DEVELOPER role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER)
    @Delete('delete') 
    deleteUserTrophy(
        @Req() req: any,
        @Query('trophyId', ParseUUIDPipe) trophyId: string
    ) {
        return this.internalTrophiesService.deleteTrophy(trophyId);
    }

}