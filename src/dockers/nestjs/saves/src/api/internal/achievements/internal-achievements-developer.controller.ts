import { BadRequestException, Body, Controller, Delete, Get, Logger, ParseIntPipe, ParseUUIDPipe, Patch, Post, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { IpThrottlerGuard } from "../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { JwtAuthGuard } from "../../../modules/auth/guards/jwt-auth/jwt-auth.guard.js";
import { RolesGuard } from "../../../modules/auth/guards/roles/roles.guard.js";
import { UserThrottlerGuard } from "../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { Roles } from "../../../modules/auth/decorators/roles.decorators.js";
import { Role } from "../../../modules/auth/enums/role.enum.js";
import { HttpAllExceptionsFilter } from "../../filters/HttpAllExceptionsFilter.js";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ZodValidationPipe } from "../../../pipes/ZodValidationPipe.js";
import { AchievementCreateDto, achievementsCreateSchema } from "../../../modules/achievements/database/dtos/achievement-create.dto.js";
import { InternalAchievementsService } from "./internal-achievements.service.js";
import { achievementsUpdateSchema, AchievementUpdateDto } from "../../../modules/achievements/database/dtos/achievement-update.dto.js";
import { ZodQueryValidationPipe } from "../../../pipes/ZodQueryValidationPipe.js";
import { QueryLimitOffsetDto, zodQueryLimitOffsetSchema } from "../../../zod-schemas/zod-query-limit-offset.schema.js";
import { QueryGiveAchievementDto , zodQueryGiveAchievementSchema } from "./dtos/query-give-acheivement.dto.js";
import { UserService } from "../../../modules/user/user.service.js";

@ApiTags('Achievements')
@Controller('achievements/dev')
@UseGuards(IpThrottlerGuard, JwtAuthGuard, RolesGuard, UserThrottlerGuard)
@UseFilters(HttpAllExceptionsFilter)
export class InternalAchievementsDeveloperController {

    private readonly logger = new Logger(InternalAchievementsDeveloperController.name);

    constructor(
        private readonly internalAchievementsService: InternalAchievementsService,
        private readonly userService: UserService
    ) {

    }

    @ApiOperation({
        summary: "for ADMIN, DEVELOPER, and EDITOR role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
    @Get('all')
    allAchievements(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryLimitOffsetSchema)) query: QueryLimitOffsetDto
    ) {

        return this.internalAchievementsService.getAllAchievements(query.limit, query.offset);
    }

    @ApiOperation({
        summary: "for ADMIN, DEVELOPER, and EDITOR role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
    @Post('create')
    async createAchievement(
        @Req() req: any,
        @Body(new ZodValidationPipe(achievementsCreateSchema)) body: AchievementCreateDto
    ) {

        return this.internalAchievementsService.createNewAchievement(body);
    }

    @ApiOperation({
        summary: "for ADMIN, DEVELOPER, and EDITOR role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
    @Patch('update')
    updateAchievements(
        @Req() req: any,
        @Query('achievementId', ParseUUIDPipe) achievementId: string,
        @Body(new ZodValidationPipe(achievementsUpdateSchema)) body: AchievementUpdateDto
    ) {

        return  this.internalAchievementsService.updateAchievement(achievementId, body);
    }


    @ApiOperation({
        summary: "for ADMIN and DEVELOPER role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER)
    @Post('give')
    async giveUserAchievement(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryGiveAchievementSchema)) query: QueryGiveAchievementDto,
    ) {

        if (query.email) {

            const foundUser = await this.userService.findByEmail(query.email);

            return this.internalAchievementsService.giveUserAchievement(foundUser.id, query.achievementId);
        }
        else if (query.tagId) {

            const foundUser = await this.userService.findByTagId(query.tagId);

            return this.internalAchievementsService.giveUserAchievement(foundUser.id, query.achievementId);
        }
        else if (query.userId) {
            return this.internalAchievementsService.giveUserAchievement(query.userId, query.achievementId);

        }
        else {
            throw new BadRequestException("must have target user Id");
        }

    }

    @ApiOperation({
        summary: "For ADMIN and DEVELOPER role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER)
    @Delete('revoke')
    async revokeUserAchievement(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryGiveAchievementSchema)) query: QueryGiveAchievementDto
    ) {

        if (query.email) {

            const foundUser = await this.userService.findByEmail(query.email);

            return this.internalAchievementsService.revokeUserAchievement(foundUser.id, query.achievementId);
        }
        else if (query.tagId) {

            const foundUser = await this.userService.findByTagId(query.tagId);

            return this.internalAchievementsService.revokeUserAchievement(foundUser.id, query.achievementId);
        }
        else if (query.userId) {
            return this.internalAchievementsService.revokeUserAchievement(query.userId, query.achievementId);

        }
        else {
            throw new BadRequestException("must have target user Id");
        }

    }

    @ApiOperation({
        summary: "for ADMIN and DEVELOPER role"
    })
    @Roles(Role.ADMIN, Role.DEVELOPER)
    @Delete('delete')
    deleteAchievement(
        @Req() req: any,
        @Query('achievementId', ParseUUIDPipe) achievementId: string
    ) {

        return this.internalAchievementsService.deleteAchievement(achievementId);
    }
}