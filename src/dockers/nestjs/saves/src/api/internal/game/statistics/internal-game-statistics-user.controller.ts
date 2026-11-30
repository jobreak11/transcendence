import { BadRequestException, Controller, Get, HttpStatus, Logger, Module, ParseBoolPipe, ParseIntPipe, ParseUUIDPipe, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { IpThrottlerGuard } from "../../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { JwtAuthGuard } from "../../../../modules/auth/guards/jwt-auth/jwt-auth.guard.js";
import { UserThrottlerGuard } from "../../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { ApiBadRequestResponse, ApiBearerAuth, ApiInternalServerErrorResponse, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { HttpAllExceptionsFilter } from "../../../filters/HttpAllExceptionsFilter.js";
import { InternalGameStatisticsService } from "./internal-game-statistics.service.js";
import { Throttle } from "@nestjs/throttler";
import { PublicUsersStatisticsService } from "../../../public/users-statistics/public-users-statistics.service.js";
import { PublicUsersService } from "../../../public/users/public-users.service.js";
import { logError } from "../../../../utility/logError.js";
import { ZodQueryValidationPipe } from "../../../../pipes/ZodQueryValidationPipe.js";
import { QueryAllUserStatsDto, zodQueryAllUserStatsSchema } from "./dtos/query-all-user-stats.dto.js";
import { QueryAnyDto, zodQueryAnySchema } from "../../../../zod-schemas/zod-query-any.schema.js";

@ApiBearerAuth()
@ApiTags("Game Statistics")
@Controller('game/statistics')
@UseFilters(HttpAllExceptionsFilter)
@UseGuards(IpThrottlerGuard, JwtAuthGuard, UserThrottlerGuard)
export class InternalGameStatisticsUserController  {

    private readonly logger = new Logger(InternalGameStatisticsUserController.name);

    constructor(
        private readonly internalGameStatisticsService: InternalGameStatisticsService,
        private readonly publicUsersStat: PublicUsersStatisticsService,
        private readonly publicUserService: PublicUsersService,
    ) {
    }

    // @Get()
    // getGameStatistics(
    //     @Req() req: any,
    //     @Query('userId', new ParseUUIDPipe({optional: true})) userId?: string,
    // ) {

    //     if (userId) {
    //         return this.internalGameStatisticsService.getOneUserGameStatistics(userId);
    //     }
    //     else {
    //         return this.internalGameStatisticsService.getOneUserGameStatistics(req.user.id);
    //     }
    // }

    
    // @Throttle({
    //     ip: {
    //         limit: 100,
    //         ttl: 60_000
    //     },
    //     user: {
    //         ttl: 60_000,
    //         limit: byRoleHttp({ADMIN: 50, DEVELOPER: 30, EDITOR: 15, USER: 8})
    //     }
    // })
    @ApiOperation({
        summary: "list all users stats",
        description: "Retrieve statistics for all users with optional pagination and rank ordering. Rate limits: IP (100/min), Role-based (ADMIN: 50, DEVELOPER: 30, EDITOR: 15, USER: 8 per min)."
    })
    @ApiOkResponse({ description: 'Successfully retrieved list of user statistics' })
    @ApiBadRequestResponse({ description: 'Invalid limit or offset query (limit must be 0-1000, offset >= 0), or invalid boolean for orderByRank' })
    @Get()
    allUserStats(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryAllUserStatsSchema)) query: QueryAllUserStatsDto,
    ) {

        return this.publicUsersStat.allUserStats(query.limit, query.offset, query.orderByRank);
    }
    
    @ApiOperation({
        summary: "Find user statistics by ID, email, or tag ID",
        description: "Retrieve statistics for a specific user. Exactly ONE query parameter (userId, email, or tagId) must be provided. Rate limits: IP (200/min), Role-based (ADMIN: 200, DEVELOPER: 100, EDITOR: 50, USER: 20 per min)."
    })
    @ApiOkResponse({ description: 'Successfully retrieved user statistics' })
    @ApiBadRequestResponse({ description: 'Must provide 1 query param only, or invalid UUID format for userId' })
    @ApiInternalServerErrorResponse({ description: 'Internal server error' })
    // @Throttle({
    //     ip: {
    //         limit: 200,
    //         ttl: 60_000
    //     },
    //     user: {
    //         ttl: 60_000,
    //         limit: byRoleHttp({ADMIN: 200, DEVELOPER: 100, EDITOR: 50, USER: 20})
    //     }
    // })
    @Get('find')
    async findUserStats(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryAnySchema)) query: QueryAnyDto,
    ) {

        if (query.email) {
            const result = await this.publicUserService.findByEmail(query.email);

            return this.publicUsersStat.findOne(result.id);
        }
        else if (query.tagId) {
            const result = await this.publicUserService.findByTagId(query.tagId);

            return this.publicUsersStat.findOne(result.id);

        }
        else if (query.userId) {
            return this.publicUsersStat.findOne(query.userId);
        }
        else {
            return this.publicUsersStat.findOne(req.user.id);
        }

    }

    @Get('findRankIndex')
    async findUserRankIndex(
        @Req() req: any,
        @Query('userId', new ParseUUIDPipe({optional: true})) userId?: string
    ) {

        if (userId) {
            return this.internalGameStatisticsService.findUserRankIndex(userId);
        }
        else {
            return this.internalGameStatisticsService.findUserRankIndex(req.user.id);
        }
    }

}