import { BadRequestException, Body, Controller, Delete, ForbiddenException, Logger, Post, Put, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { PublicUsersService } from "./public-users.service.js";
import { ApiOperation, ApiSecurity, ApiTags, ApiTooManyRequestsResponse, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { IpThrottlerGuard } from "../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { PublicApiAuthGuard } from "../../../modules/users-api/guards/public-api-auth.guard.js";
import { UserThrottlerGuard } from "../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { RolesGuard } from "../../../modules/auth/guards/roles/roles.guard.js";
import { HttpAllExceptionsFilter } from "../../filters/HttpAllExceptionsFilter.js";
import { Roles } from "../../../modules/auth/decorators/roles.decorators.js";
import { Role } from "../../../modules/auth/enums/role.enum.js";
import { ZodQueryValidationPipe } from "../../../pipes/ZodQueryValidationPipe.js";
import { QueryAnyDto, zodQueryAnySchema } from "../../../zod-schemas/zod-query-any.schema.js";
import { ZodValidationPipe } from "../../../pipes/ZodValidationPipe.js";
import { CreateUserDto, createUserSchema } from "../../../modules/user/dto/create-user.dto.js";
import { InternalUsersService } from "../../internal/users/internal-users.service.js";

@ApiTags('Users API')
@UseGuards(
    IpThrottlerGuard,
    PublicApiAuthGuard,
   	RolesGuard, // Roles guard would prevent fsome endpoint for specific role only
    UserThrottlerGuard,
)
@ApiSecurity('x-api-key')
@ApiUnauthorizedResponse({ description: 'Unauthorized - Invalid or missing x-api-key' })
@ApiTooManyRequestsResponse({ description: 'Too Many Requests - Rate limit exceeded' })
@UseFilters(HttpAllExceptionsFilter)
@Controller('public-api/users/dev')
export class PublicUsersDevController {

	private readonly logger = new Logger(PublicUsersDevController.name);

	constructor(
        private readonly publicUsersService: PublicUsersService,
		private readonly internalUsersService: InternalUsersService,

	) {

	}


	@ApiOperation({
		summary: "for ADMIN role only"
	})
	@Roles(Role.ADMIN)
	@Delete('delete')
	async deleteUser(
		@Req() req: any,
		@Query(new ZodQueryValidationPipe(zodQueryAnySchema)) query: QueryAnyDto
	) {


		if (query.userId) {

			if (req.user.id === query.userId) {
				throw new ForbiddenException("cannot remove yourself");
			}

			return await this.publicUsersService.removeUser(query.userId);

		} else if (query.tagId) {

			const result = await this.publicUsersService.findById(query.tagId);

			if (req.user.id === result.id) {
				throw new ForbiddenException("cannot remove yourself");
			}
			return await this.publicUsersService.removeUser(result.id);

		} else if (query.email) {
			const result = await this.publicUsersService.findById(query.email);

			if (req.user.id === result.id) {
				throw new ForbiddenException("cannot remove yourself");
			}
			return await this.publicUsersService.removeUser(result.id);
		}

		throw new BadRequestException("must have target user to remove")

	}


	@ApiOperation({
		summary: "For ADMIN, DEVELOPER, and EDITOR"
	})
  	@Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
  	@Post('create')
  	async create(
  	  @Req() req: any,
  	  @Body(new ZodValidationPipe(createUserSchema)) createUserDto: CreateUserDto
  	) {
  	  const result = await this.publicUsersService.createUser(createUserDto);

  	  await this.internalUsersService.giveUserDefaultTitle(result.id);

  	  return result;
  	}


}