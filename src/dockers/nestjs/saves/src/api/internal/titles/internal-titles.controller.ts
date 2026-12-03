import { BadGatewayException, BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, HttpStatus, Logger, ParseUUIDPipe, Patch, Post, Query, Req, UseFilters, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiQuery } from "@nestjs/swagger";
import { CreateNewTitleSchema, CreateNewTitleZodDto, GetUserTitleDto, TitleDto, UpdateTitleSchema, UpdateTitleZodDto } from "../../../modules/titles/title.dto.js";
import { TitlesService } from "../../../modules/titles/titles.service.js";
import { RolesGuard } from "../../../modules/auth/guards/roles/roles.guard.js";
import { Roles } from "../../../modules/auth/decorators/roles.decorators.js";
import { Role } from "../../../modules/auth/enums/role.enum.js";
import { ZodValidationPipe } from "../../../pipes/ZodValidationPipe.js";
import { HttpAllExceptionsFilter } from "../../filters/HttpAllExceptionsFilter.js";
import { IpThrottlerGuard } from "../../../modules/auth/guards/ip-throttler/ip-throttler.guard.js";
import { JwtAuthGuard } from "../../../modules/auth/guards/jwt-auth/jwt-auth.guard.js";
import { UserThrottlerGuard } from "../../../modules/auth/guards/user-throttler/user-throttler.guard.js";
import { ZodQueryValidationPipe } from "../../../pipes/ZodQueryValidationPipe.js";
import { zodQueryAnySchema } from "../../../zod-schemas/zod-query-any.schema.js";
import { QueryTitleFindDto, zodQueryTitleFindSchema } from "./dto/query-title-find.dto.js";
import { QueryGiveTitleDto, zodQueryGiveTitleSchema } from "./dto/query-give-title.dto.js";
import { UserService } from "../../../modules/user/user.service.js";

@Controller('title')
@UseFilters(HttpAllExceptionsFilter)
@UseGuards(IpThrottlerGuard, JwtAuthGuard, UserThrottlerGuard)
export class InternalTitlesController {
  private readonly logger = new Logger(InternalTitlesController.name);

  constructor(
    private readonly userService: UserService,
    private readonly titleService: TitlesService,
  ) {
  }

  @ApiOkResponse({
    type: () => TitleDto,
    isArray: true
  })
  @ApiOperation({
    summary: "get all the titles available",
    description: " receive an array of all titles \
      available in the database"
  })
  @Get('all')
  getAllTitles(@Req() req: any) {
    // Get all the title the database have

    return this.titleService.getAllTitles();
  }

  @ApiOkResponse({
    type: () => GetUserTitleDto,
    isArray: true
  })
  @ApiOperation({
    summary: "get all the titles available for this current user",
    description: " receive an array of this user titles \
      available"
  })
  @Get()
  getUserTitles(
    @Req() req: any,
  ) {
    // get all the titles that user have

    return this.titleService.getAllUserTitles(req.user.id);
  }

  @ApiOperation({
    summary: "find the title details",
    description: "provide the query to get the detail of the \
      specific title by id or by name"
  })
  // @ApiQuery({
  //   name: "titleId",
  //   required: false,
  //   type: String,
  //   description: "the id of the title"
  // })
  // @ApiQuery({
  //   name: "titleName",
  //   required: false,
  //   type: String,
  //   description: "the name of the title"
  // })
  @ApiForbiddenResponse({
    description: "the titleId and titleName query cannot go together",
  })
  @Get('find')
  findTitle(
    @Req() req: any,
    @Query(new ZodQueryValidationPipe(zodQueryTitleFindSchema)) query: QueryTitleFindDto
  ) {

    if (query.titleId) {
      return this.titleService.findOne(query.titleId);
    }
    else if (query.titleName) {
      return this.titleService.findByName(query.titleName);
    }

  }
  

  @ApiOperation({
    summary: "create new title to database",
    description: "added new title to the website \
      NOTE: for ADMIN, DEVELOPER, and EDITOR role\
    "
  })
  @Post('new')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR, Role.DEVELOPER)
  createNewTitle(@Req() req: any, @Body(new ZodValidationPipe(CreateNewTitleSchema)) body: CreateNewTitleZodDto) {

    return this.titleService.createNewTitle(body);
  }

  @ApiOperation({
    summary: "giver user a title",
    description: "ADMIN, and DEVELOPER role"
  })
  @Post('give')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.DEVELOPER)
  async giveUserTitle(
    @Req() req: any,
    @Query(new ZodQueryValidationPipe(zodQueryGiveTitleSchema)) query: QueryGiveTitleDto,
  ) {
    
    this.logger.debug("REACHHHHHHHHHHHHHHHh");

    if (query.email) {
      const foundUser = await this.userService.findByEmail(query.email);

      return this.titleService.giveUserTitle(foundUser.id, query.titleId);
    }
    else if (query.tagId) {
      const foundUser = await this.userService.findByTagId(query.tagId);

      return this.titleService.giveUserTitle(foundUser.id, query.titleId);
    }
    else if (query.userId) {
      return this.titleService.giveUserTitle(query.userId, query.titleId);

    }
    else {
      throw new BadRequestException("must specified target user");
    }

  }


  @ApiOperation({
    summary: "revoke title from the user",
    description: "ADMIN and DEVELOPER role"
  })
  @Delete('revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.DEVELOPER)
  async revokeUserTitle(
    @Req() req: any,
    @Query(new ZodQueryValidationPipe(zodQueryGiveTitleSchema)) query: QueryGiveTitleDto
  ) {

    if (query.email) {
      const foundUser = await this.userService.findByEmail(query.email);

      return this.titleService.revokeTitleFromUser(foundUser.id, query.titleId);
    }
    else if (query.tagId) {
      const foundUser = await this.userService.findByTagId(query.tagId);

      return this.titleService.revokeTitleFromUser(foundUser.id, query.titleId);
    }
    else if (query.userId) {
      return this.titleService.revokeTitleFromUser(query.userId, query.titleId);

    }
    else {
      throw new BadRequestException("must specified target user");
    }

  }


  @ApiOperation({
    summary: "update the title",
    description: "update the target title id details. for ADMIN, DEVELOPER, and EDITOR role"
  })
  @ApiQuery({
    name: "titleId",
    required: true,
    type: 'string',
    description: "the title id of the title you want to change"
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch('update')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.DEVELOPER, Role.EDITOR)
  updateTitle(
    @Req() req: any, 
    @Query('titleId', ParseUUIDPipe) titleId: string,
    @Body(new ZodValidationPipe(UpdateTitleSchema)) body: UpdateTitleZodDto
  ) {

    return this.titleService.updateTitle(titleId, body);
  }

  @ApiOperation({
    summary: "delete a title",
    description: "delele a sepecific title by title id. ADMIN, and DEVELOPER role"
  })
  @ApiQuery({
    name: "titleId",
    required: true,
    type: 'string',
    description: "the title id you want to delete"
  })
  @Delete('delete')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.DEVELOPER)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteTitle(
    @Req() req: any,
    @Query('titleId', ParseUUIDPipe) titleId: string
  ) {

    await this.titleService.removeTitle(titleId);
    

  }

  
}
