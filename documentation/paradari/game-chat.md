# Main Chat Gateway and Game Chat

This folder implements the general-purpose chat gateway on the main Socket.IO namespace (`/`). Game chat is handled separately by the `/game` gateway. They both deliver messages, but use different room identities, authorization rules, and retention.

## Main chat flow

1. `ChatGateway.handleConnection()` calls `ChatGatewayService.clientSocketJoinAllChatRoom()`.
2. That service calls `ChatService.findAllChatRooms()` and joins the socket to each `main:chat:specific:<chatRoomId>` room, then notifies the client.
3. For `main:chat:message:to_server`, `ChatGateway.messageFromClient()` validates the payload and calls `ChatGatewayService.newChatMessage()`.
4. `newChatMessage()` validates the message. For a room message it calls `ChatService.writeMessage()` and broadcasts to that room; for a public message it uses `PublicChatRedisService`.

`ChatService` manages chat rooms, members, room visibility/roles, message history, and direct-message rooms. Permanent room messages are stored in PostgreSQL; temporary room messages use the chat Redis service. This supports chat that exists independently of a game table.

## Why game chat is separate

Game chat is implemented by `GameGateway.handleChatHistory()` and `GameGateway.handleChatMessage()` in `../../game-gateway/game-gateway.ts`. The frontend event contracts are in the Next.js `websocket-events/game/chat/chat-events.ts` file.

| Concern | Main chat | Game chat |
| --- | --- | --- |
| Socket.IO namespace | `/` | `/game` |
| Room identity | `chatRoomId` | `tableSessionId` |
| Access check | General chat-room membership and its room rules | The authenticated user must be a player in that table, checked against `LobbyRedisService.getPlayerMemberList()` for each request |
| Message path | `ChatGateway` → `ChatGatewayService` → `ChatService` (or public-chat service) | `GameGateway` → `GameRedisService` |
| History | Room history from the chat service's database or temporary-room Redis store | Latest 100 table messages in a Redis list; each message write sets the key to expire after seven days |
| Audience | Members of a general chat room or public chat | Current table players, addressed through each player's private game socket room |

Keeping the game handler separate means the table ID itself scopes chat. It avoids creating and maintaining a second generic `chatRoomId` and room membership list for every game table, and lets the game gateway enforce the same player membership that controls access to the match. Game chat also uses a short, bounded history suitable for a table session rather than the general chat room's history and membership lifecycle.

This is a separation of gateway/domain responsibilities, not a claim that the message operations are fundamentally unrelated. If game chat later needs durable cross-match history, generic chat-room roles, moderation tools, or room administration, integrate those requirements deliberately with `ChatService` (or extract shared lower-level helpers) and define how table membership maps to chat membership. Avoid routing game messages through the generic room service without that mapping, because a table session and a chat room are currently different identities.

## Game chat request flow

1. The game page emits `game:chat:history:to_server` with `{ tableSessionId }`.
2. `GameGateway.handleChatHistory()` checks that the authenticated user appears in the table's player list, joins the table room, and returns `GameRedisService.getChatMessages()` through the Socket.IO acknowledgement.
3. The client sends `game:chat:message:to_server` with `{ tableSessionId, messageText }`.
4. `GameGateway.handleChatMessage()` validates the message, checks table-player membership again, creates a server-generated ID, player ID, and timestamp, then calls `GameRedisService.addChatMessage()`.
5. `GameRedisService` keeps the newest 100 messages and refreshes the Redis key's seven-day expiry when a message is written. The gateway emits `game:chat:message:to_client` to each current table player's private game socket room and acknowledges the sender. The payload includes `tableSessionId`, which the client uses to ignore messages for another table.

The game-chat payload is `{ id, tableSessionId, playerId, messageText, createdAt }`. The client does not choose the sender ID. The current backend schema accepts trimmed text from 1 to 5,000 characters; the game UI additionally limits its input to 500 characters.

## Relevant files

- [`chat.gateway.ts`](./chat.gateway.ts) — main-namespace chat event handler.
- [`chat-gateway.service.ts`](./chat-gateway.service.ts) — main chat room joins, persistence routing, and broadcasts.
- [`chat-gateway.module.ts`](./chat-gateway.module.ts) — dependencies for the main chat gateway.
- [`ChatService`](../../../../modules/chat/chat.service.ts) — general room and message operations.
- [`GameGateway`](../../game-gateway/game-gateway.ts) — table membership checks and game-chat handlers.
- `../../game-gateway/dtos/game-chat.dto.ts` — runtime validation for game-chat payloads.
