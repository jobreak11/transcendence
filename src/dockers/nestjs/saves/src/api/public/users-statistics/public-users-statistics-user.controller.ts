import { BadRequestException, Body, Controller, Get, HttpStatus, Logger, ParseBoolPipe, ParseIntPipe, ParseUUIDPipe, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { 
    ApiBadRequestResponse, 
    ApiInternalServerErrorResponse, 
    ApiOkResponse, 
    ApiOperation, 
    ApiQuery, 
    ApiSecurity, 
    ApiTags, 
    ApiTooManyRequestsResponse, 
    ApiUnauthorizedResponse 
} from "@nestjs/swagger";
import { number } from "zod";
import { PublicUsersStatisticsService } from "./public-users-statistics.service.js";
import { HttpAllExceptionsFilter } from "../../filters/HttpAllExceptionsFilter.js";
import { PublicApiAuthGuard } from "../../../modules/users-api/guards/public-api-auth.guard.js";
import { IpThrottlerGuard } from "../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { UserThrottlerGuard } from "../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { PublicUsersService } from "../users/public-users.service.js";
import { PublicUserAndProfileDto } from "../users/dtos/public-user-and-profile.dto.js";
import { logError } from "../../../utility/logError.js";
import { Throttle } from "@nestjs/throttler";
import { byRoleHttp } from "../../../utility/by-role.helper.js";
import { ZodQueryValidationPipe } from "../../../pipes/ZodQueryValidationPipe.js";
import { QueryAllUserStatsDto, zodQueryAllUserStatsSchema } from "../../internal/game/statistics/dtos/query-all-user-stats.dto.js";
import { QueryAnyDto, zodQueryAnySchema } from "../../../zod-schemas/zod-query-any.schema.js";

@Controller('public-api/user-statistics')
@ApiTags("User Statistics")
@ApiSecurity('x-api-key')
@ApiUnauthorizedResponse({ description: 'Unauthorized - Invalid or missing x-api-key' })
@ApiTooManyRequestsResponse({ description: 'Too Many Requests - Rate limit exceeded' })
@UseFilters(HttpAllExceptionsFilter)
@UseGuards(IpThrottlerGuard, PublicApiAuthGuard, UserThrottlerGuard)
export class PublicUsersStatisticsUserController {

    private readonly logger = new Logger(PublicUsersStatisticsUserController.name);

    constructor(
        private readonly publicUserStatsService: PublicUsersStatisticsService,
        private readonly publicUserService: PublicUsersService

    ) {

    }

    @Throttle({
        ip: {
            limit: 100,
            ttl: 60_000
        },
        user: {
            ttl: 60_000,
            limit: byRoleHttp({ADMIN: 50, DEVELOPER: 30, EDITOR: 15, USER: 8})
        }
    })
    @ApiOperation({
        summary: "list all users stats",
        description: "Retrieve statistics for all users with optional pagination and rank ordering. Rate limits: IP (100/min), Role-based (ADMIN: 50, DEVELOPER: 30, EDITOR: 15, USER: 8 per min)."
    })
    @ApiOkResponse({ description: 'Successfully retrieved list of user statistics' })
    @ApiBadRequestResponse({ description: 'Invalid limit or offset query (limit must be 0-1000, offset >= 0), or invalid boolean for orderByRank' })
    @Get()
    allUserStats(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryAllUserStatsSchema)) query: QueryAllUserStatsDto
    ) {

        return this.publicUserStatsService.allUserStats(query.limit, query.offset, query.orderByRank);
    }
    
    @ApiOperation({
        summary: "Find user statistics by ID, email, or tag ID",
        description: "Retrieve statistics for a specific user. Exactly ONE query parameter (userId, email, or tagId) must be provided. Rate limits: IP (200/min), Role-based (ADMIN: 200, DEVELOPER: 100, EDITOR: 50, USER: 20 per min). If not have any parameter it does show your own stats"
    })
    @ApiOkResponse({ description: 'Successfully retrieved user statistics' })
    @ApiBadRequestResponse({ description: 'Must provide 1 query param only, or invalid UUID format for userId' })
    @ApiInternalServerErrorResponse({ description: 'Internal server error' })
    @Throttle({
        ip: {
            limit: 200,
            ttl: 60_000
        },
        user: {
            ttl: 60_000,
            limit: byRoleHttp({ADMIN: 200, DEVELOPER: 100, EDITOR: 50, USER: 20})
        }
    })
    @Get('find')
    async findUserStats(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryAnySchema)) query: QueryAnyDto
    ) {

        if (query.email) {
            const result = await this.publicUserService.findByEmail(query.email);

            return this.publicUserStatsService.findOne(result.id);
        }
        else if (query.tagId) {
            const result = await this.publicUserService.findByTagId(query.tagId);

            return this.publicUserStatsService.findOne(result.id);

        }
        else if (query.userId) {
            return this.publicUserStatsService.findOne(query.userId);
        }
        else {
            return this.publicUserStatsService.findOne(req.user.id);
        }

    }

}
