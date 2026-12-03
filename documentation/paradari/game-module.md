# Game Gateway: Hand Lifecycle

Implements the authenticated Socket.IO `/game` namespace and the server-side poker hand lifecycle. The gateway handles connections and events; [`game-gameway.service.ts`](./game-gameway.service.ts) owns the rules, state transitions, payouts, and match completion following by the poker rules.

## Poker rules

The game uses Texas Hold'em. Each player receives two private hole cards and can use them with the five community cards to make their best five-card hand.

### Betting and hand flow

1. The dealer button rotates between hands. Players post the small and big blinds; the heads-up button posts the small blind. A table may also require an ante.
2. Preflop betting starts after the hole cards are dealt. The board is then dealt as three cards for the flop, one for the turn, and one for the river, with a betting round after each deal.
3. On their turn, a player may fold, check when no bet is due, call the outstanding bet, or raise. Raises must meet the minimum raise unless the player is committing their entire remaining stack. A player with no chips left is all-in and takes no further actions.
4. If only one player remains unfolded, they win the pot. Otherwise, after betting ends, the remaining players' best five-card hands are compared.

### Hand rankings

From strongest to weakest:

1. Straight flush
2. Four of a kind
3. Full house
4. Flush
5. Straight
6. Three of a kind
7. Two pair
8. One pair
9. High card

The server evaluates all five-card combinations available from a player's hole and community cards. Aces can be high or low in a straight (A-2-3-4-5). When hands have the same category, their rank values and kickers break the tie; equal hands tie.

### Pots and payouts

At showdown, each player competes only for the pot layers they contributed to; folded players are not eligible to win. Contributions above the amount a player could match form side pots. Each pot or side pot is awarded to its best eligible hand, and tied winners split it as evenly as possible.

## 1. Connect and enter the game room

1. The frontend creates a `/game` Socket.IO connection with its access token.
2. `GameConnectionGateway.afterInit()` installs the authentication middleware. It verifies the token and stores the user ID in `client.data.user`.
3. `GameConnectionGateway.handleConnection()` calls `GameConnectionGatewayService.addClientId()`. That service puts the socket in the user's private game room and enforces the per-user connection limit.
4. `GameGateway.handleConnection()` looks up the user's game rooms and joins their table rooms (`game:<tableSessionId>`).
5. On the game page, the client registers for state/action/private-card events, emits `game:players_loaded:to_server`, and requests `game:poker:sync:to_server` to recover an active hand if needed.

The private user room is used for that player's hole cards. The table room carries shared game state to players at that table.

## 2. How the first hand starts

There are three server-side entry paths. Which one is used depends on how the table was started:

| Path | Call sequence | Why |
| --- | --- | --- |
| Regular lobby start | `LobbyService` → `LobbyRedisService.startGameRoom()` → `GameGatewayService.startHand()` | Checks that the lobby is waiting, has at least two players, and all non-host players are ready; then starts the first hand and marks the lobby as playing. |
| Tournament start | `TournamentService.createRound()` → `GameGatewayService.scheduleTournamentFirstHand()` → timer → `startScheduledTournamentHand()` → `startHand()` | Delays the first hand until the tournament round's scheduled time and retries if the start fails. |
| Gateway events | Client emits `game:players_loaded:to_server` → `GameGateway.handlePlayerLoaded()` → after a five-second delay, `GameGateway.startFirstHand()` → `startHand()`; or host emits `game:start:to_server` → `GameGateway.handleStartHand()` → `startHand()` | Readiness can auto-start a first hand if all players have loaded and the table is still on its first hand. The explicit gateway event allows only the lobby host to request a start. |

`handlePlayerLoaded()` verifies that the socket user is a player at the table, adds them to the table room, broadcasts readiness, and checks for a tournament start time. The ordinary lobby start is performed by `startGameRoom()`; it is separate from the host-only WebSocket handler.

## 3. `GameGatewayService.startHand()` creates and publishes a hand

`startHand(tableSessionId)` runs inside `GameRedisService.withTableLock()`. The Redis lock prevents two start/action requests from changing the same table at once, and is released after the operation.

In order, `startHand()`:

1. Rejects a hand started before a scheduled tournament time, a missing lobby, an existing active hand, or a completed match.
2. Loads lobby settings, player IDs, saved chip stacks, and match progress. It requires at least two players with chips.
3. Calls `prepareMatchProgress()` to initialize or advance the match/cycle tracking.
4. Selects the button and blind seats, calculates ante/blinds, shuffles the deck, and deals two private cards to each player.
5. Posts antes and blinds, determines the first player to act, and saves the hand state, stacks, and match progress through `GameRedisService`.
6. Calls `joinGameSession()` for the players and emits `game:poker:private_cards:to_client` to each player's private room.
7. If no action is possible (for example, players are already all-in), advances rounds as needed. Otherwise `emitState()` sends the public state to the table room and starts the action timer.

`publicState()` deliberately sends shared table information, not the deck or players' hole cards. Those cards are sent separately to each player's private room.

## 4. Player actions and betting rounds

When a client emits `game:poker:action:to_server`, `GameGateway.handleAction()` attaches the authenticated user ID and calls `GameGatewayService.playerTurn()`.

`playerTurn()` takes the same table lock, loads the hand, and checks that the player is active and it is their turn. It then calls `applyAction()`:

- `FOLD` marks the player folded.
- `CHECK` is accepted only when there is no outstanding bet to call.
- `CALL` commits up to the amount needed to match the current bet.
- `RAISE` validates the amount and minimum raise, then commits chips.

`commitChips()` updates the player's stack and contributions and the pot. After an action, `playerTurn()` updates who remains pending, advances the current player, saves state/stacks, emits `game:poker:action:to_client`, and calls `emitState()` to broadcast the new public state.

`dealNextRound()` resets round contributions and deals the community cards:

1. `PREFLOP` — hole cards and blind betting.
2. `FLOP` — three community cards.
3. `TURN` — one community card.
4. `RIVER` — one community card.

`shouldAdvanceRoundWithoutAction()` advances when there are no remaining actions to make, such as when every active player is all-in or the only player able to act has already matched the bet. Otherwise, each public state schedules a 30-second action timeout. `scheduleActionTimeout()` calls `playerTurn()` with a timed-out action; an expired turn is folded.

## 5. End of a hand and end of a match

A hand ends in either of these ways:

- Only one player remains unfolded after an action. `playerTurn()` calls `finishHand()` and awards that player the pot without revealing folded players' cards.
- Betting reaches the end of the river, or no further action is possible. `settleShowdown()` evaluates eligible hands, splits the pot (including side pots), and `finishHand()` is called with card reveal enabled.

`finishHand()` then:

1. Pays winners and saves their stacks.
2. Updates match progress: hands played, hand wins, eliminations/places, cycle completion, and whether one player remains.
3. Builds the result payload, including winners, stacks, and (at showdown) revealed cards.
4. Deletes the active hand and emits the result as `game:poker:state:to_client`.
5. If the match is complete, creates the persistent match record, marks the lobby waiting, records tournament results, and clears transient match data. Otherwise, `scheduleNextHand()` waits five seconds and calls `startHand()` for the next hand.

In this implementation, the completed-match snapshot is saved and then removed during the same match-completion cleanup. The emitted result is the immediate completion notification; do not assume that `handlePokerSync()` can retrieve that snapshot after cleanup.

## 6. Reconnect and state recovery

`GameGateway.handlePokerSync()` permits a current lobby player, or a player listed in a completed-match result, to rejoin the table room. It calls `getCompletedMatchState()` and `getCurrentHand()` and returns the public state plus only the requesting player's hole cards. This lets a client recover an active hand after reconnecting.

## Event contract

For the complete client event catalog, payloads, directions, and acknowledgement behavior, see the [Game WebSocket Events README](../../../../../../nextjs/saves/src/websocket-events/game/README.md). This document focuses on the server-side hand and match lifecycle.

Chat history and chat messages use separate handlers in `game-gateway.ts`; they are not part of the poker hand state machine.
