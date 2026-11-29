import { ConflictException, ForbiddenException, Inject, Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { UserService } from '../user/user.service.js';
import { JwtService } from '@nestjs/jwt';
import { AuthJwtPayload } from './types/auth-jwtPayload.js';
import refreshJwtConfig from './config/refresh-jwt.config.js';
import type { ConfigType } from '@nestjs/config';
import * as argon2 from 'argon2'
import { CurrentUser } from './types/current-user.js';
import { CreateUserDto } from '../user/dto/create-user.dto.js';
import { ModuleRef } from '@nestjs/core';
import { LobbyService } from '../lobby/lobby.service.js';
import { ValidationError } from 'class-validator';
import jwtConfig from './config/jwt.config.js';
import { TitlesService } from '../titles/titles.service.js';

@Injectable()
export class AuthService implements OnModuleInit {

  private readonly logger = new Logger(AuthService.name);

  private lobbyService!: LobbyService;
  private titleService!: TitlesService;

  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    @Inject(refreshJwtConfig.KEY) private refreshTokenConfig: ConfigType<typeof refreshJwtConfig>,
    @Inject(jwtConfig.KEY) private tokenConfig: ConfigType<typeof jwtConfig>,
    private readonly moduleRef: ModuleRef,
  ) {}

  onModuleInit() {
    this.lobbyService = this.moduleRef.get(LobbyService, {
      strict: false
    });
    
    this.titleService = this.moduleRef.get(TitlesService, {
      strict: false
    })
  }

  registerUser(createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  async validateUser(email: string, password: string) {

    const user = await this.userService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException(`User ${email} not found!`);
    }

    // this account was created via oauth and still don't have password
    // so user need to login via oauth first, then perform the password change in settings
    if (user.password === null) {
      throw new UnauthorizedException(`This user ${email} needs to login via Oauth`);
    }


    const isPasswordMatch = await argon2.verify(user.password, password);
    if (!isPasswordMatch) {
      throw new UnauthorizedException(`User ${email} invalid credentails`);
    }

    return { id: user.id };
  }

  async login(userId: string) {

    //const payload:AuthJwtPayload = {sub: userId};
    //const token = this.jwtService.sign(payload);
    //const refreshToken = this.jwtService.sign(payload, this.refreshTokenConfig);

    const {accessToken, refreshToken} = await this.generateTokens(userId)
    const hashedRefreshToken = await argon2.hash(refreshToken);
    await this.userService.updateHashedRefreshToken(userId, hashedRefreshToken);

    return {
      id: userId,
      accessToken,
      refreshToken
    };
  }

  async generateTokens(userId: string) {
    const payload: AuthJwtPayload = { sub: userId}
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.tokenConfig.secret,
        expiresIn: this.tokenConfig.signOptions?.expiresIn
      }),
      this.jwtService.signAsync(payload, {
        secret: this.refreshTokenConfig.secret,
        expiresIn: this.refreshTokenConfig.expiresIn
      }),
    ]);

    console.log('Sign Secret:', this.refreshTokenConfig.secret);

    return ({
      accessToken,
      refreshToken
    })
  }

  async refreshToken(userId: string) {
    const {accessToken, refreshToken} = await this.generateTokens(userId)
    const hashedRefreshToken = await argon2.hash(refreshToken);
    await this.userService.updateHashedRefreshToken(userId, hashedRefreshToken);

    return {
      id: userId,
      accessToken,
      refreshToken
    };
  }

  async validateRefreshToken(userId: string, refreshToken: string) {
    const user = await this.userService.findOne(userId);

    if (!user || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Invalid Refresh Token');
    }

    const refreshTokenMatch = await argon2.verify(user.hashedRefreshToken, refreshToken);

    if (!refreshTokenMatch) {
      throw new UnauthorizedException('Invalid Refresh Token');
    }

    return ({
      id: userId,
      role: user.role
    })
  }

  async signOut(userId: string){

    // signout would try to leave all lobby room 
    const allLobby = await this.lobbyService.allLobbyUser(userId).catch(() => []);

    await Promise.all([
      allLobby.map((value) => {
        return this.lobbyService.leaveLobbyUser(userId, value.details.roomPinId).catch(() => {})
      })
    ])


    await this.userService.updateHashedRefreshToken(userId, null)
  }

  async validateJwtUser(userId: string) {
    const user = await this.userService.findOne(userId);

    user.role

    if (!user) {
      throw new UnauthorizedException('User Not Found!');
    }

    const currentUser: CurrentUser = {
      id: user.id,
      role: user.role
    };

    return currentUser;
  }

  async validateGoogleUser(googleUser: CreateUserDto) {
    
    const user = await this.userService.findByEmail(googleUser.email).catch((error: any) => null);

    if (user) {
      return user;
    }

    const [result, foundDefaultitle]  = await Promise.all([
      this.userService.create(googleUser),
      this.titleService.findByName("Poker Rookie").catch(() => null)
    ]) 

    if (foundDefaultitle) {
      await this.titleService.giveUserTitle(result.id, foundDefaultitle.id);
      await this.userService.update(result.id, {
        user_profile: {
          activeTitleId: foundDefaultitle.id
        }
      })
    }

    return this.userService.findOne(result.id);
  }

  async validate42User(fortyTwoUser: CreateUserDto) {
    const user = await this.userService.findByEmail(fortyTwoUser.email).catch((error: any) => null);

    if (user) {
      return user;
    }

    const [result, foundDefaultitle]  = await Promise.all([
      this.userService.create(fortyTwoUser),
      this.titleService.findByName("Poker Rookie").catch(() => null)
    ]) 

    if (foundDefaultitle) {
      await this.titleService.giveUserTitle(result.id, foundDefaultitle.id);
    }

    return this.userService.findOne(result.id);
  }

}
