import { BadRequestException, Controller, Get, Logger, ParseIntPipe, ParseUUIDPipe, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { IpThrottlerGuard } from "../../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { JwtAuthGuard } from "../../../../modules/auth/guards/jwt-auth/jwt-auth.guard.js";
import { UserThrottlerGuard } from "../../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { HttpAllExceptionsFilter } from "../../../filters/HttpAllExceptionsFilter.js";
import { InternalGameMatchesService } from "./internal-game-matches.service.js";
import { ZodQueryValidationPipe } from "../../../../pipes/ZodQueryValidationPipe.js";
import { QueryGetMatchesDto, zodQueryGetMatchSchema } from "./dtos/query-get-matches.dto.js";

@ApiBearerAuth()
@ApiTags("Game Matches")
@Controller('game/matches')
@UseFilters(HttpAllExceptionsFilter)
@UseGuards(IpThrottlerGuard, JwtAuthGuard, UserThrottlerGuard)
export class InternalGameMatchesUserController {
   
    private readonly logger = new Logger(InternalGameMatchesUserController.name);

    constructor(
        private readonly internalGameMatchesService: InternalGameMatchesService
    ) {
    }

    @ApiOperation({
        summary: "get the game matches data of the user"
    })
    @Get()
    getMatches(
        @Req() req: any,
        @Query(new ZodQueryValidationPipe(zodQueryGetMatchSchema)) query: QueryGetMatchesDto,
    ) {

        if (query.userId) {
            return this.internalGameMatchesService.getMatches(query.userId, query.limit, query.offset);
        }
        else {
            return this.internalGameMatchesService.getMatches(req.user.id, query.limit, query.offset);
        }
    }

    @Get('find')
    findMatch(
        @Req() req: any,
        @Query('gameMatchId', ParseUUIDPipe) gameMatchId: string,
        @Query('userId', new ParseUUIDPipe({optional: true})) userId?: string,
    ) {

        return this.internalGameMatchesService.findMatch(gameMatchId, userId ?? req.user.id);
    }

}