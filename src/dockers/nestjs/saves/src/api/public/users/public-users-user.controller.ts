import { BadRequestException, Body, Controller, Get, InternalServerErrorException, Logger, ParseIntPipe, ParseUUIDPipe, Put, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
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
import { PublicUsersService } from "./public-users.service.js";
import { IpThrottlerGuard } from "../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { PublicApiAuthGuard } from "../../../modules/users-api/guards/public-api-auth.guard.js";
import { UserThrottlerGuard } from "../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { RolesGuard } from "../../../modules/auth/guards/roles/roles.guard.js";
import { InternalUsersService } from "../../internal/users/internal-users.service.js";
import { HttpAllExceptionsFilter } from "../../filters/HttpAllExceptionsFilter.js";
import { Throttle } from "@nestjs/throttler";
import { byRoleHttp } from "../../../utility/by-role.helper.js";
import { ZodQueryValidationPipe } from "../../../pipes/ZodQueryValidationPipe.js";
import { QueryLimitOffsetDto, zodQueryLimitOffsetSchema } from "../../../zod-schemas/zod-query-limit-offset.schema.js";
import { QueryAnyDto, zodQueryAnySchema } from "../../../zod-schemas/zod-query-any.schema.js";
import { ZodValidationPipe } from "../../../pipes/ZodValidationPipe.js";
import { UpdateUserDto, updateUserSchema } from "../../../modules/user/dto/update-user.dto.js";
import { PublicUserPutUpdateDto, updatePutUserSchema } from "./dtos/public-user-put-update.dto.js";

@ApiTags('Users API')
@UseGuards(
    IpThrottlerGuard,
    PublicApiAuthGuard,
    UserThrottlerGuard,
//    RolesGuard, // Roles guard would prevent fsome endpoint for specific role only
)
@ApiSecurity('x-api-key')
@ApiUnauthorizedResponse({ description: 'Unauthorized - Invalid or missing x-api-key' })
@ApiTooManyRequestsResponse({ description: 'Too Many Requests - Rate limit exceeded' })
@UseFilters(HttpAllExceptionsFilter)
@Controller('public-api/users')
export class PublicUsersUserController {

    private readonly logger = new Logger(PublicUsersUserController.name);

    constructor(
        private readonly publicUsersService: PublicUsersService,
        private readonly internUsersService: InternalUsersService
    ) {

    }

    /*
    Get users informations of all users
    
    */
    @ApiOperation({ 
        summary: 'Get all users', 
        description: 'Retrieve information of all users with optional pagination. Rate limits: IP (100/min), Role-based (ADMIN: 50, DEVELOPER: 30, EDITOR: 15, USER: 8 per min).' 
    })
    @ApiOkResponse({ description: 'Successfully retrieved list of users' })
    @ApiBadRequestResponse({ description: 'Invalid limit and offset value (limit must be 0-1000, offset >= 0)' })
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
    @Get()
    endpoint1(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryLimitOffsetSchema)) query: QueryLimitOffsetDto
    ) {

        return this.publicUsersService.getAllUsers(query.limit, query.offset);
    }

    @ApiOperation({ 
        summary: 'Find a user by ID, email, or tag ID', 
        description: 'Find a specific user. Exactly ONE query parameter (userId, email, or tagId) must be provided. Rate limits: IP (200/min), Role-based (ADMIN: 100, DEVELOPER: 70, EDITOR: 50, USER: 30 per min).' 
    })
    @ApiOkResponse({ description: 'Successfully found user information' })
    @ApiBadRequestResponse({ description: 'Must provide 1 query param only, or invalid UUID format for userId' })
    @ApiInternalServerErrorResponse({ description: 'Internal server error' })
    @Throttle({
        ip: {
            limit: 200,
            ttl: 60_000
        },
        user: {
            ttl: 60_000,
            limit: byRoleHttp({ADMIN: 100, DEVELOPER: 70, EDITOR: 50, USER: 30})
        }
    })
    @Get('find')
    endpoint2(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryAnySchema)) query: QueryAnyDto
    ) {

        if (query.userId) {
            return this.publicUsersService.findById(query.userId);
        }
        else if (query.email) {
            return this.publicUsersService.findByEmail(query.email);
        }

        else if (query.tagId) {
            return this.publicUsersService.findByTagId(query.tagId);
        }
        else {
            return this.publicUsersService.findById(req.user.id);
        }
    }


    @ApiOperation({ 
        summary: 'Get total user count', 
        description: 'Returns the total count of users. Rate limits: IP (400/min), Role-based (ADMIN: 400, DEVELOPER: 300, EDITOR: 200, USER: 100 per min).' 
    })
    @ApiOkResponse({ description: 'Successfully retrieved total user count' })
    @Throttle({
        ip: {
            limit: 400,
            ttl: 60_000
        },
        user: {
            ttl: 60_000,
            limit: byRoleHttp({ADMIN: 400, DEVELOPER: 300, EDITOR: 200, USER: 100})
        }
    })
    @Get('totalCount')
    totalUserCount() {

        return this.publicUsersService.getTotalCountUser();

    }

	@Put('update')
	updateUser(
        @Req() req: any,
        @Body(new ZodValidationPipe(updatePutUserSchema)) updateUserDto: PublicUserPutUpdateDto
    ) {

        return this.publicUsersService.updateUser(req.user.id, updateUserDto);

    }

}
