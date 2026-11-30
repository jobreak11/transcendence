import { BadRequestException, Controller, Get, HttpCode, HttpStatus, Logger, ParseUUIDPipe, Patch, Post, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiQuery, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../../modules/auth/guards/jwt-auth/jwt-auth.guard.js";
import { UserThrottlerGuard } from "../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { HttpAllExceptionsFilter } from "../../filters/HttpAllExceptionsFilter.js";
import { Throttle } from "@nestjs/throttler";
import { THROTTLER_FRIEND_CONTROLLER_LIMIT, THROTTLER_FRIEND_CONTROLLER_TTL } from "./internal-friends.constants.js";
import { FriendService } from "../../../modules/friend/friend.service.js";
import { FriendshipStatus } from "../../../infrastructure/drizzle/schema/friendships.schema.js";
import { IpThrottlerGuard } from "../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { UserService } from "../../../modules/user/user.service.js";
import { QueryFriendDto, zodFriendQuerySchema } from "./dto/zod-friend-query.dto.js";
import { ZodQueryValidationPipe } from "../../../pipes/ZodQueryValidationPipe.js";


@ApiTags('friendships')
@ApiBearerAuth()
@UseGuards(IpThrottlerGuard, JwtAuthGuard, UserThrottlerGuard)
@UseFilters(HttpAllExceptionsFilter)
@Throttle({
  ip: {
    limit: THROTTLER_FRIEND_CONTROLLER_LIMIT,
    ttl: THROTTLER_FRIEND_CONTROLLER_TTL
  }
})
@Controller('friend')
export class InternalFriendsController {
  
  private readonly logger = new Logger(InternalFriendsController.name);

  constructor(
    private readonly friendService: FriendService,
    private readonly userService: UserService
  ) {}

  @Get()
  getAllFriends(@Req() req: any) {
    return this.friendService.findAllFriendships(req.user.id);
  }

  // Route becomes: POST /friend/request?targetUserId=<uuid>
  @Post('request')
  async makeFriendRequest(
    @Req() req: any,
    @Query(new ZodQueryValidationPipe(zodFriendQuerySchema)) query: QueryFriendDto
  ) {

    if (query.targetTagId) {

      const found = await this.userService.findByTagId(query.targetTagId);

      return this.friendService.makeFriendRequest(req.user.id, found.id);
    }
    else if (query.targetUserId) {
      return this.friendService.makeFriendRequest(req.user.id, query.targetUserId);
    }
  }

  // Route becomes: PATCH /friend/accept?targetUserId=<uuid>
  @Patch('accept')
  async acceptFriendRequest(
    @Req() req: any,
    @Query(new ZodQueryValidationPipe(zodFriendQuerySchema)) query: QueryFriendDto
  ) {

    if (query.targetUserId) {
      return this.friendService.setFriendshipStatus(
        req.user.id,
        query.targetUserId,
        FriendshipStatus.ACCEPTED,
      );
    }
    else if (query.targetTagId) {

      const found = await this.userService.findByTagId(query.targetTagId);

      return this.friendService.setFriendshipStatus(
        req.user.id,
        found.id,
        FriendshipStatus.ACCEPTED,
      );

    }

  }

  // Route becomes: PATCH /friend/reject?targetUserId=<uuid>
  @Patch('reject')
  async rejectFriendRequest(
    @Req() req: any,
    @Query(new ZodQueryValidationPipe(zodFriendQuerySchema)) query: QueryFriendDto
  ) {

    if (query.targetUserId) {
      return this.friendService.setFriendshipStatus(
        req.user.id,
        query.targetUserId,
        FriendshipStatus.DECLINED,
      );
    }
    else if (query.targetTagId) {

      const found = await this.userService.findByTagId(query.targetTagId);

      return this.friendService.setFriendshipStatus(
        req.user.id,
        found.id,
        FriendshipStatus.DECLINED,
      );
    }
 
  }

  // Route becomes: POST /friend/block?targetUserId=<uuid>
  @Post('block')
  @HttpCode(HttpStatus.OK)
  async blockUser(
    @Req() req: any,
    @Query(new ZodQueryValidationPipe(zodFriendQuerySchema)) query: QueryFriendDto
  ) {

    if (query.targetUserId) {
      return this.friendService.setFriendshipStatus(
        req.user.id,
        query.targetUserId,
        FriendshipStatus.BLOCKED,
      );
    }
    else if (query.targetTagId) {
      const found = await this.userService.findByTagId(query.targetTagId);

      return this.friendService.setFriendshipStatus(
        req.user.id,
        found.id,
        FriendshipStatus.BLOCKED,
      );
    }

  }

}