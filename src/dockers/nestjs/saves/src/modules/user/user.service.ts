import { BadRequestException, ConflictException, ForbiddenException, HttpStatus, Inject, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto, UpdateUserResponseDto, updateUserSchema } from './dto/update-user.dto.js';
import * as argon2 from 'argon2';
import * as path from 'path';
import * as fs from 'fs/promises'
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import z from 'zod';
import { UserAndProfileDto } from './dto/user-and-profile.dto.js';
import { GetUserProfileDto } from '../../api/internal/users/dtos/get-user-profile.dto.js';
import { Role } from '../auth/enums/role.enum.js';
import { errorCodes } from 'fastify';
import { UsersRedisService } from './redis/users-redis.service.js';
import { UsersCachingService } from './caching/users-caching.service.js';
import { UsersDatabaseService } from './database/users-database.service.js';
import { DRIZZLE } from '../../infrastructure/drizzle/drizzle.module.js';
import { dbSchema } from '../../infrastructure/drizzle/schema/schema.js';
import { users, userSchema } from '../../infrastructure/drizzle/schema/users/users.schema.js';
import { errorWithCode } from '../../utility/errorWithCode.js';
import { user_profiles, userProfileSchema } from '../../infrastructure/drizzle/schema/user_profiles/user_profiles.schema.js';
import { SHARED_STORAGE_PATH, STORAGE_URL_PATH } from '../../constant.js';
import { UserDto } from '../../infrastructure/drizzle/schema/users/user.dto.js';
import { logError } from '../../utility/logError.js';

@Injectable()
export class UserService {

  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly usersRedisService: UsersRedisService,
    private readonly usersCachingService: UsersCachingService,
    private readonly userDatabaseService: UsersDatabaseService,
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof dbSchema.dbRelations>,
  )
  {}

  isUserOnline(userId: string) {
    return this.usersRedisService.isUserOnline(userId);
  }

  async setRole(userId: string, newRole: Role) {
    // // check if user exist it will throw if not exist
    // const user = await this.findOne(userId);

    const [result] = await this.db.update(users)
      .set({
        role: newRole
      })
      .where(eq(users.id, userId))
      .returning()

    if (!result) {
      throw errorWithCode(
        HttpStatus.NOT_FOUND,
        "user to set role is not found"
      )
    }

    return this.findOne(userId);
    
  }

  async getUsers(limit: number, offset: number): Promise<UserAndProfileDto[]> {

    const res = await this.db.query.users.findMany({
      with: {
        user_profile: true
      },
      limit: limit,
      offset: offset
    })

    return res 

  }


  async allUserCount() {
    const res = await this.db.$count(users);
    return res;
  }

  async updateHashedRefreshToken(userId: string, hashedRefreshToken: string | null): Promise<UserAndProfileDto>{

    try {
      const res = await this.db.transaction(async (tx): Promise<UserAndProfileDto> => {

        const [updateUser] = await tx
          .update(users)
          .set({hashedRefreshToken: hashedRefreshToken})
          .where(eq(users.id, userId))
          .returning();

        if (!updateUser) {
          this.logger.error(`update user id ${userId} not found`);
          tx.rollback();
          throw new Error(`user id ${userId} not found`)
        }

        const userProfile = await tx.query.user_profiles.findFirst({
          where: {
            userId: userId
          }
        })

        if (!userProfile) {
          this.logger.error(`user profile ${userId} not found`)
          throw new Error(`user id ${userId} not found`)
        }

        return {
          ...updateUser,
          user_profile: userProfile
        }

      })

      await this.usersCachingService.cacheDeleteUser(res.id);
      await this.usersCachingService.cachingUser(res);
      return res
    } catch (error: any) {
      this.logger.error({
        message: "error from updateHashedRefreshToken",
        error: error
      })

      throw new NotFoundException("user not found")
    }
  }

  async create(createUserDto: CreateUserDto) {
    
    const hashedPassword: string | null = createUserDto.password !== null ? await argon2.hash(createUserDto.password) : null;
    const {email, avatarUrl, displayName} = createUserDto;

    try {
      const result = await this.db.transaction(async (tx) => {
        const [newUser] = await tx.insert(users)
          .values({
            email: email,
            password: hashedPassword
          })
          .returning();
        
        const [newProfile] = await tx.insert(user_profiles)
          .values({
            userId: newUser.id,
            displayName: displayName,
            avatarUrl: avatarUrl,
          })
          .returning();

        return newUser
      })

      

      return result;
    } catch (error: any) {
      if (error?.cause?.code === '23505') {
        throw new ConflictException(`This user is already exist`);
      }

      this.logger.error({
        message: "error from create()",
        error: {...error}
      })
      throw new InternalServerErrorException("unknown error");
    }
  }

  async findByEmail(email: string): Promise<UserAndProfileDto> {

    // find from redis first this will return the id of the user
    const cacheByUserEmailFound = await this.usersCachingService.getCacheByEmail(email);
    if (cacheByUserEmailFound) {
      // the id of the user to find the 
        return cacheByUserEmailFound;
      }

    // cache by email not found
    const user = await this.db.query.users.findFirst({
      where: {
        email: email
      },
      with: {
        user_profile: true
      }
    });

    if (!user)
      throw new NotFoundException(`User ${email} not found`)

    await this.usersCachingService.cachingUser(user);

    return user;
  }

  async findByTagId(tagId: string): Promise<UserAndProfileDto> {
    const cacheByTagIdFound = await this.usersCachingService.getCacheByTagId(tagId);

    if (cacheByTagIdFound) {
      return cacheByTagIdFound
    }

    const user = await this.db.query.users.findFirst({
      where: {
        tagId: tagId
      },
      with: {
        user_profile: true
      }
    });

    if (!user)
      throw new NotFoundException(`User tagId ${tagId} not found.`);

    this.usersCachingService.cachingUser(user);

    return (user);
  }

  async findAll() {

    return await this.db.select().from(users);
  }

  findAllV2( limit: number = 50, offset: number = 0) {

    return this.userDatabaseService.findAllV2(limit, offset);

  }

  async findOne(id: string): Promise<UserAndProfileDto> {

    const foundCache = await this.usersCachingService.getCacheById(id);

    if (foundCache) {
      return foundCache
    }

    //const [user] = await this.db.select().from(users).where(eq(users.id, id))
    //.limit(1);

    const user = await this.db.query.users.findFirst({
      where: {
        id: id
      },
      with: {
        user_profile: true
      }
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.usersCachingService.cachingUser(user);

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {

    const oldData = await this.findOne(id);


    // strip thrw updateUserDto
    const userProfile = userProfileSchema.update.strip().safeParse(updateUserDto.user_profile);
    const userData = userSchema.update.strip().safeParse(updateUserDto);

    if (!userProfile.success || !userData.success) {
      throw new BadRequestException({
        message: "updateDto validation failed",
        userProfileError: userProfile.error ? z.treeifyError(userProfile.error)  : null,
        userDataError: userData.error ? z.treeifyError(userData.error)  : null
      })
    }

    //const checkResult = updateUserSchema.safeParse(updateUserDto);

    //if (!checkResult.success) {
    //  throw new BadRequestException({
    //    message: "updateDto validation failed",
    //    error: z.treeifyError(checkResult.error)
    //  })
    //}

    let data = userData.data;

    if (data.password) {
      data.password = await argon2.hash(data.password);
    }


    try {

      const result = await this.db.transaction(async (tx): Promise<UserAndProfileDto> => {
        const [userDataUpdateResult] = await tx
          .update(users)
          .set(data)
          .where(eq(users.id, id))
          .returning();

        if (!userDataUpdateResult) {
          await tx.rollback();
          throw new Error(`user id ${id} not found`);
        }

        const [userProfileUpdateResult] = await tx
          .update(user_profiles)
          .set(userProfile.data)
          .where(eq(user_profiles.userId, id))
          .returning();

        if (!userProfileUpdateResult) {
          await tx.rollback();
          throw new Error(`user id ${id} not found`);
        }

        return {
          ...userDataUpdateResult,
          user_profile: userProfileUpdateResult
        }

      })
      
      if (!result) {
        throw logError(
          this.logger,
          "error from update()",
          "unknown result from database",
          HttpStatus.INTERNAL_SERVER_ERROR
        )
      }

      await this.usersCachingService.cachingUser(result);
      return result;
    } catch (error: any) {

      if (error instanceof Error) {
        throw new NotFoundException("user id not found");
      }

      if (error?.cause?.code) {
        // Postgresql error

        // unique primary key violation
        if (error?.cause?.code === '23505') {
          throw new ConflictException(`This user is already exist`);
        }

        // foriegn key violation
        if (error?.cause?.code === '23503') {
          throw new ForbiddenException("the title id is invalid")
        }

      }

      // something else shuld throw internal error and log 
      this.logger.error({
        message: "error from update()",
        error: error
      })
       
      throw new InternalServerErrorException("unknown error");
    }
  }

  async uploadProfilePic(id: string, fileBuffer: Buffer, extension: string): Promise<UserAndProfileDto> {

    const userData = await this.findOne(id);

    const uploadDir = path.join(SHARED_STORAGE_PATH, String(id));
    const fileName = `profile.${extension}`;
    const destinationPath = path.join(uploadDir, fileName);

    await fs.mkdir(uploadDir, {recursive: true});

    for (const oldExt of ['jpg', 'png']) {
      if (oldExt !== extension) {
        await fs.rm(path.join(uploadDir, `profile.${oldExt}`), { force: true });
      }
    }
    await fs.writeFile(destinationPath, fileBuffer);

    // const newAvatarURL = new URL(path.posix.join('/', `${id}/profile.jpg`), BASEURL).toString();
    const newAvatarURL = path.posix.join('/', STORAGE_URL_PATH, `${id}/${fileName}`);
    // # would store only /storage/${id}/profile.jpg which result in invalid URL in schema
    //const newAvatarURL = path.join( STORAGE_URL_PATH, `${id}/profile.jpg`);

    return this.update(id, {user_profile: {avatarUrl: newAvatarURL}})
    
  }


  async remove(id: string): Promise<UserDto> {
    const [deletedUser] = await this.db
      .delete(users)
      .where(eq(users.id, id))
      .returning();

    if (!deletedUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.usersCachingService.cacheDeleteUser(deletedUser.id);

    return deletedUser
  }

  countTotalUser() {
    return this.userDatabaseService.countAllUser();
  }
}
