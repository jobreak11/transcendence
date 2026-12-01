import { ApiProperty } from "@nestjs/swagger";

export class LobbyMemberProfilePublicDto {
  @ApiProperty({
    description: "User ID of the lobby member",
  })
  userId: string;

  @ApiProperty({
    description: "Tag ID used to open the member's public profile",
  })
  tagId: string;

  @ApiProperty({
    description: "Display name shown in the lobby",
  })
  displayName: string;
}

export class GetLobbyMemberListPublicDto {
  @ApiProperty({
    description: "Display names of the lobby players",
    type: [String],
  })
  playerList: string[];

  @ApiProperty({
    description: "Display names of the lobby spectators",
    type: [String],
  })
  spectatorList: string[];

  @ApiProperty({
    description: "Profile identities for lobby players, in playerList order",
    type: [LobbyMemberProfilePublicDto],
  })
  playerProfileList: LobbyMemberProfilePublicDto[];

  @ApiProperty({
    description: "Profile identities for lobby spectators, in spectatorList order",
    type: [LobbyMemberProfilePublicDto],
  })
  spectatorProfileList: LobbyMemberProfilePublicDto[];

  @ApiProperty({
    description: "Display names of lobby players who are ready",
    type: [String],
  })
  readyPlayerList: string[];
}
