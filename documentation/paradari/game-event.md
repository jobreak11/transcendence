# Game WebSocket Events

Define the client-side event names and payload contracts for the Socket.IO `/game` namespace. The event-name prefix is `game`; it is separate from the Socket.IO namespace itself. The corresponding NestJS handlers are in `src/api/websocket/game-gateway/`.

The client contracts are compile-time types. The server validates incoming payloads with Zod pipes, and gets the authenticated player ID from the socket token rather than trusting a client-supplied player ID.

## Event catalog

| Event | Direction | Payload / response | Purpose |
| --- | --- | --- | --- |
| `game:players_loaded:to_server` | Client → server | `{ tableSessionId }` | Reports that this player has loaded the table. The server verifies table membership, joins the table room, and responds with readiness status. |
| `game:players_loaded:to_client` | Server → table | `{ tableSessionId, readyCount, playerCount, allPlayersLoaded, shouldAutoStartFirstHand, scheduledStartAt }` | Shares player readiness and scheduled-start information. |
| `game:start:to_server` | Client → server | `{ tableSessionId }` | Requests a hand start. The gateway handler requires the authenticated user to be the lobby host. |
| `game:poker:sync:to_server` | Client → server | `{ tableSessionId }` | Requests the current state and the requesting player's private cards after connecting or reconnecting. |
| `game:poker:action:to_server` | Client → server | `{ tableSessionId, actionType, amount? }` | Submits `FOLD`, `CHECK`, `CALL`, or `RAISE`. |
| `game:poker:action:to_client` | Server → table | `{ playerId, actionType, amount }` | Announces the accepted player action. |
| `game:poker:state:to_client` | Server → table | Public hand state or settled-hand result | Publishes table state updates and hand/match results. |
| `game:poker:private_cards:to_client` | Server → one player's private room | `{ tableSessionId, handId, cards }` | Delivers hole cards privately to their owner. |
| `game:chat:history:to_server` | Client → server | `{ tableSessionId }` | Requests recent messages for the current table. The handler returns the history through the Socket.IO acknowledgement callback. |
| `game:chat:message:to_server` | Client → server | `{ tableSessionId, messageText }` | Sends a message to the current table chat. |
| `game:chat:message:to_client` | Server → table players | `{ id, tableSessionId, playerId, messageText, createdAt }` | Broadcasts a stored table-chat message to the table's players. |
| `exception` | Server → client | Exception payload | Reports a WebSocket validation or handler error. |

`game:start:to_client` and `game:chat:history:to_client` names are declared in the client contracts, but the current server handlers do not emit those events. Start and history results are returned through the Socket.IO acknowledgement callback instead.

## Typical client flow

1. Connect to `/game` with an access token and register listeners for state, private-card, chat, and exception events.
2. Emit `game:players_loaded:to_server` with the table ID. The server returns readiness and broadcasts it to the table.
3. Emit `game:poker:sync:to_server` to restore the current state and this player's cards.
4. To play, emit `game:poker:action:to_server`. The server validates and applies the action, then broadcasts the action and updated public state.
5. To chat, emit `game:chat:history:to_server` and consume its acknowledgement; then listen for `game:chat:message:to_client` and emit `game:chat:message:to_server` for new messages.

The lobby normally starts a regular game through its lobby service. The `game:start:to_server` event is a separate host-only gateway entry point; it should not be assumed to be the only start path.

## State and privacy

- `PokerEvent.state.to_client` describes public table state and the settled-hand result shape.
- `PokerEvent.private_cards.to_client` is separate so hole cards are not included in the public state.
- `GameChatEvent.message.to_client` uses the authenticated `playerId` assigned by the server.
- Keep `tableSessionId` consistent across sync, action, and chat requests so the server can scope each operation to the correct table.

## Source files

- [`game-events.ts`](src/dockers/nestjs/saves/src/api/websocket/game-gateway/events/game.event.ts) — start and player-readiness events.
- [`poker/poker-events.ts`](src/dockers/nestjs/saves/src/api/websocket/game-gateway/events/poker.event.ts) — poker state, actions, sync, and private cards.
- [`chat/chat-events.ts`](src/dockers/nestjs/saves/src/api/websocket/game-gateway/events/game-chat.event.ts) — table chat payloads and events.
- [`exception/exception-events.ts`](./exception/exception-events.ts) — shared WebSocket exception event name.
- [`game-event.namespace.ts`](./game-event.namespace.ts) — `game` event prefix.
