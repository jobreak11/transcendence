*This project has been created as part of the 42 curriculum by gyeepach, srussame, paradari, psenalia, and jjaroens.*
# Transcend 888

## Description
Transcend 888 is an online web poker game application designed for players to connect and play remotely anywhere. Similar to gaming online platforms, players can create an account, play poker with friends or strangers via casual lobby rooms, ranked, or via limited time tournaments, while tracking your progress to show off your friends.

### Key Features
- **Account Profile** that tracks your progress and can edit your profile
- **Ranking System** for those who want to get competitive in poker
- **Achievements & Trophies** to display your progress and showoff to other players
- **Tournament Events** for a chance of acquiring exclusive achievements and trophies
- **Free of Charge** no top-up, no microtransactions, all for free and for fun

### AI Disclosure
This project has used artificial intelligence to assist the process in categories below:
- **Pre-prototyping** to generate possible outcomes of certain methods/approaches to assess optimal pathways to pursue
- **Code suggestions and assistances** to suggest solutions and assists in repetitive coding format for faster progress
- **Debugging** to help identify issues and bugs caused by the programs and modules for more efficient on-point fixes

***<u>All AI generated content has been reviewed, edited, and finalized by team members</u>***

## Technical Overview
### Technical Stack
| Layer / Role | Technology | Image / Version | Base Environment | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Reverse Proxy & Web Server** | Nginx | `nginx:1.31.9-alpine` | Alpine Linux | TLS termination, single entry point, request routing, and static asset serving. |
| **Frontend Framework** | Next.js (TypeScript) | Custom Build | `node:alpine3.24` | Server-side rendering (SSR), client-side routing, and reactive UI state management. |
| **Backend Framework** | NestJS (TypeScript) | Custom Build | `node:alpine3.24` | Modular REST API, WebSocket/real-time gateways, authentication, and core business logic. |
| **Primary Database** | PostgreSQL | `postgres:19.0-alpine3.24` | Alpine Linux 3.24 | ACID-compliant relational storage for users, persistent application state, and relational records. |
| **In-Memory Data Store** | Redis | `redis:8.10.3-alpine` | Alpine Linux | Low-latency caching, session/token management, pub/sub messaging, and ephemeral state. |
| **Database Management UI** | Adminer | `6.3.0-standalone` | Standalone | Lightweight web interface for inspecting PostgreSQL schemas, running queries, and live debugging. |
| **Redis Management UI** | Redis Commander | `0.9.0` | `node:alpine3.24` | Web GUI for inspecting Redis keys, TTLs, and real-time in-memory data structures. |
| **Container Log Viewer** | Dozzle | `amir20/dozzle:pr-5708-alpine` | Alpine Linux | Real-time web-based log aggregation and monitoring across all running Docker containers. |

**Justification** <!--AI gen-->

- **Nginx:** We use Nginx as the mandatory single entry point for the application. It handles TLS termination, isolates internal container ports, serves frontend assets, and routes HTTP and WebSocket traffic to Next.js or NestJS. The Alpine image keeps the proxy lightweight and reproducible.

- **Next.js:** Next.js provides React-based routing, Server Components, Server-Side Rendering, TypeScript support, and automatic code splitting. It allows server-rendered page shells and layouts to load quickly while keeping real-time game, chat, and matchmaking views as optimized Client Components.

- **NestJS:** NestJS provides a modular backend architecture based on Controllers, Providers, Modules, Guards, and Interceptors. This enforces separation of concerns, native TypeScript decorators, dependency injection, testability, and clean integration with WebSockets and authentication.

- **PostgreSQL:** PostgreSQL is used as the primary relational database because players, profiles, matches, rankings, friendships, and transactions require strict relationships and referential integrity. Its ACID guarantees prevent corrupted or inconsistent state when concurrent operations modify shared records.

- **Redis:** Redis handles ephemeral, high-frequency state that does not belong in PostgreSQL, including cached data, sessions, refresh-token blacklists, rate limiting, presence tracking, and real-time synchronization. The ioredis client also supports Pub/Sub for distributed WebSocket events.

- **Adminer:** Adminer provides a lightweight browser-based interface for inspecting schemas, running SQL, and verifying migrations and live records. It is faster and less resource-intensive than alternatives such as phpMyAdmin and is useful during development and project evaluation.

- **Redis Commander:** Redis Commander provides visual access to Redis keys, values, expiration times, and real-time data structures. It complements the Redis backend by making session and game-state debugging easier during development and evaluation.

- **Node.js Alpine:** The shared `node:alpine3.24` base provides one consistent Node.js runtime for Next.js, NestJS, and Redis Commander. Alpine’s small image size reduces disk usage and build time while improving container reproducibility.

- **Package Management:** We use pnpm instead of npm because it uses a shared content-addressable store, strict dependency isolation, and faster installation. This avoids duplicated packages across services and provides better monorepo workspace support.


### Database Schema
<img src="./documentation/materials/Transcendence Poker Database.svg" alt="Schema Diagram">

## Modules
| Category | Module | Type | Pts |
| :--- | :--- | :--- | :--- |
| Web | Use a framework for both the frontend and backend | Major | 2 |
| Web | Implement real-time features using WebSockets | Major | 2 |
| Web | Allow users to interact with other users | Major | 2 |
| Web | Public API to interact with the database with secured API key | Major | 2 |
| Web | Use an ORM for the database | Minor | 1 |
| Accessibility | Custom-made design system with reusable components | Minor | 1 |
| Accessibility | Support multiple languages | Minor | 1 |
| Accessibility | Support multiple web browsers | Minor | 1 |
| Gaming | Implement a complete web-based game where users can play against each other | Major | 2 |
| Gaming | Enable two players on separate computers to play the same game in real-time | Major | 2 |
| Gaming | Multiplayer game mode for more than two players | Major | 2 |
| Gaming | Implement a tournament system | Minor | 1 |
| Gaming | Game customization options | Minor | 1 |
| Gaming | Gamification rewards system | Minor | 1 |
| Gaming | Implement spectator mode | Minor | 1 |
| User Management | Standard user management and authentication | Major | 2 |
| User Management | Advenced mission systems | Major | 2 |
| User Management | Implement remote authentication with OAuth 2.0 | Minor | 1 |
| User Management | Game statistics and match history | Minor | 1 |
| **Total** | | | **28** |

### Justification and Implementation

**Next.js and NestJS**

The project uses Next.js 16 and React 19 for the frontend and NestJS on Fastify for the backend. Next.js is appropriate because the application has many protected routes and interactive screens, including the lobby, chat, profile, matchmaking, game table, history, tournaments, and administration areas. Client components maintain socket state and UI state, while shared TypeScript DTOs describe API payloads.

NestJS organizes server functionality into modules for authentication, users, friends, chat, lobby, game, statistics, tournaments, achievements, trophies, titles, API keys, and public APIs. Controllers, services, guards, DTO validation, and dependency injection keep HTTP, WebSocket, database, and Redis concerns separate. Zod and OpenAPI/Swagger-generated types provide validation at the boundaries.

Nginx is the public entry point for the stack. It terminates HTTPS and routes frontend, REST, Swagger, and Socket.IO traffic to the appropriate containers. Docker Compose provides PostgreSQL, Redis, Next.js, NestJS, Nginx, Adminer, Redis Commander, and Dozzle, making the complete environment reproducible.

**Real-Time Features with WebSockets**

Socket.IO is used for lobby membership, chat, notifications, matchmaking, poker actions, private cards, match state, and reconnection recovery. This is a major module rather than an auxiliary enhancement because poker requires deterministic, low-latency updates that HTTP polling cannot safely provide.

The backend separates traffic into dedicated main, chat/lobby, matchmaking, and game gateways. It authenticates WebSockets with JWT middleware, joins sockets to private user rooms and shared lobby/table rooms, and emits only to the clients that need an event. This prevents other players from receiving private hole cards while keeping all participants synchronized on public table state.

The game gateway serializes table mutations with Redis locks and schedules action timers. A 30-second turn timeout treats an expired turn as a fold. After a round or match ends, the server performs hand ranking, pot and side-pot calculations, payouts, rank/stat updates, and persistent match recording.

The Next.js frontend uses React socket contexts to maintain connection state, refresh expired access tokens, reconnect, and remove listeners during cleanup. Nginx forwards WebSocket upgrades through the `/socket.io/` route.

Relevant implementation: `saves/src/api/websocket/`, `saves/src/infrastructure/redis/namespaces/game/`, `src/websocket-events/`, and `src/app/(protected)/_context/useGameSocket.tsx` and `useMainSocket.tsx`.

**Standard and Advanced User Interaction**

The project provides registration and login, local credentials, JWT access and refresh sessions, Google OAuth 2.0, 42 Intra OAuth 2.0, profile editing, avatars, friend requests, friendships, public profiles, and role-controlled endpoints.

Local passwords are stored as Argon2 hashes. Passport strategies handle local login and OAuth validation, while JWT guards protect internal routes and roles guard privileged operations. Profile information and relationships are persisted in PostgreSQL through Drizzle, while Redis caches frequently accessed user, friendship, presence, and lobby data.

Users interact with each other through:

- Public and private chat rooms and persistent chat messages.
- Friend requests, friend listing, friendship management, and block/invite surfaces.
- Lobby and poker-table membership.
- Notifications for achievements and other application events.
- Public profiles and user game statistics.

The chat and lobby gateways additionally send live membership and message updates instead of requiring page reloads. PostgreSQL stores users and relationships, while Redis caches frequently accessed presence and chat state.

Chat implementation details:

- Implemented a chat UI that loads the user’s friends through GET /api/friend and displays them in the chat panel.
- Implemented public chat and direct-message rooms. Direct-message rooms are created or retrieved through POST /api/chat/dm.
- Implemented chat history loading through GET /api/chat/message?chatRoomId=<roomId> when selecting a room or opening a conversation.
- Implemented real-time message delivery with WebSocket events for sending, receiving, joining rooms, and notifications.
- Integrated usernames and public profiles into the chat interface. Clicking a sender’s name opens that user’s profile.
- Implemented friend requests, friend acceptance or rejection, blocking, friend-list retrieval, and online/offline presence.
- Used Zod schemas to validate incoming and outgoing chat data, including room IDs, message content, message length, timestamps, and response structures.
- Message input and state are also validated on the server, preventing empty messages and unsupported or malformed payloads.

Relevant implementation: `saves/src/modules/auth/`, `saves/src/modules/user/`, `saves/src/modules/friend/`, `saves/src/modules/chat/`, and `saves/src/api/internal/users/`.

**Advanced Permissions System**

The project implements role-based authorization with four roles: `USER`, `EDITOR`, `DEVELOPER`, and `ADMIN`. `RolesGuard` checks route-level role requirements declared with the `@Roles(...)` decorator, while JWT authentication establishes the identity and role used by the guard.

Permissions are applied to concrete operations rather than only to frontend navigation. For example, editors, developers, and admins can manage achievement definitions, while awarding or revoking achievements requires developer or admin access. User-role changes are restricted to admins; an admin cannot change their own role or grant another account the admin role. User deletion has additional checks to prevent non-admins from deleting higher-privilege accounts.

Relevant implementation: `saves/src/modules/auth/enums/role.enum.ts`, `saves/src/modules/auth/decorators/roles.decorators.ts`, `saves/src/modules/auth/guards/roles/roles.guard.ts`, `saves/src/api/internal/achievements/internal-achievements-developer.controller.ts`, and `saves/src/api/internal/users/internal-users-developer.controller.ts`.

**Public API with Secured API Keys**

The `/public-api` routes expose public user and user-statistics data to external clients. This is a real public API integration, not merely Swagger documentation: requests require an `x-api-key` header, keys are owned by an authenticated account, and each key has a database record.

The server returns a plaintext key only when it is created. It stores a SHA-256 hash, key name, display prefix, owner, and revoked state in PostgreSQL. A public API guard verifies the supplied key, owner role, and key state. Redis caching reduces repeated database lookups, and guards apply IP-level and role-level rate limits.

User endpoints allow key creation, listing, lookup, revocation, and deletion. Swagger/OpenAPI exposes the key scheme and documents public endpoint parameters and responses. Developer and administrator roles receive separate management privileges.

Relevant implementation: `saves/src/modules/users-api/`, `saves/src/api/internal/users-api/`, `saves/src/api/public/`, `saves/src/infrastructure/drizzle/schema/user_api_keys/`, and `src/app/(protected)/api_management/page.tsx`.

**Database with an ORM**

PostgreSQL is the authoritative store for users, profiles, friendships, chat messages, rooms and memberships, matches, statistics, achievements, trophies, titles, tournaments, and API keys. Drizzle ORM provides typed table definitions, relations, migrations, and database services for these entities.

Drizzle is used throughout normal application operations rather than as a thin demo layer. Module-specific database services expose application operations, and controllers/services remain responsible for validation and authorization. Drizzle Kit and the migration configuration support schema evolution.

Redis is used for ephemeral and high-frequency state, including active lobby and poker state, player membership, cached profiles, friendships, chat, presence, and API-key results. PostgreSQL remains the source of truth for completed matches and durable account data.

Relevant implementation: `saves/src/infrastructure/drizzle/`, `saves/drizzle.config.ts`, `saves/src/modules/*/database/`, and `saves/src/infrastructure/redis/`.

**Custom Design System**

The frontend uses reusable React components, Tailwind CSS, CSS variables, and shared application styles. Repeated elements include profile cards and headers, game-board sections, action controls, lobby room rows, dialogs, tournament cards, form controls, and language switching.

The implementation is organized around feature components rather than one large monolithic page. Shared tokens and utility classes keep poker, lobby, profile, chat, tournament, and administration interfaces visually consistent. Card themes provide standard, Nasturzia, and fantasy-white visual assets.

Relevant implementation: `src/app/style.css`, `src/app/global.css`, `src/app/components/`, `src/app/(protected)/game/components/`, and `public/theme/`.

**Multiple Languages**

The interface supports English, Thai, and Simplified Chinese dictionaries. A React language provider loads the chosen dictionary, updates the document locale, and persists the user's selection in `localStorage`. Next-intl supplies translated UI strings and locale-aware formatting.

The three dictionary files use matching keys for navigation, lobby, game controls, profiles, history, settings, and spectator/player labels. This allows the interface to switch languages without duplicating page implementations.

Relevant implementation: `src/app/components/language/`, `src/dictionaries/en.json`, `src/dictionaries/th.json`, `src/dictionaries/cn.json`, and `documentation/paradari/i18n.md`.

**Multiple Web Browsers**

The frontend avoids a browser-specific runtime. It uses standard React, Next.js, CSS, HTTP, and WebSocket APIs. Socket.IO and Nginx provide the network upgrade and reconnection layer, and the UI uses responsive CSS and broadly supported form and layout controls.

The repository does not contain a dedicated automated browser matrix or Playwright/Selenium test suite. Chromium/Chrome, Firefox, and Safari should therefore be treated as compatibility targets to verify manually, rather than claims supported by an automated test in the repository.

**Complete Multiplayer Poker Game**

The primary game is a server-authorized implementation of Texas Hold'em. The backend deals private hole cards, deals the flop, turn, and river, posts blinds and antes, controls player turns, handles folds, checks, calls, raises, all-in states, pots, side pots, hand rankings, split payouts, and match completion.

The frontend displays table state, community and private cards, pots, stacks, betting controls, player turn state, match progress, game chat, and hand rankings. The server, rather than the browser, applies poker rules and decides the winning hand.

Redis stores active lobby and hand state and protects table mutations with locks. PostgreSQL stores completed match records and player results.

Relevant implementation: `saves/src/api/websocket/game-gateway/game-gameway.service.ts`, `saves/src/api/websocket/game-gateway/game-gateway.ts`, `saves/src/infrastructure/redis/namespaces/game/game.namespace.ts`, `src/app/(protected)/game/`, and `documentation/paradari/game-module.md`.

**Real-Time Gameplay for Separate Clients**

Each browser joins through an authenticated Socket.IO connection. Private cards are sent to the player's private user room, while public table state is emitted to the shared game room. Separate computers therefore receive synchronized public state and the correct private state for their own player.

The game and lobby gateways handle joins, leaves, disconnections, reconnection requests, table membership, timers, and state recovery. Redis retains active tables and match state while PostgreSQL retains completed match history.

**Multiplayer Mode for More Than Two Players**

Lobby settings support a configurable maximum player count and spectator count. Lobby joins validate the room's limits and role. Redis tracks player seats and active spectator membership, and the poker state machine supports table-wide betting rounds and showdown for multiple players.

The implementation is specifically designed for an eight-player poker table. The lobby can start only after the required ready-state checks pass, and the game server rotates the dealer and tracks everyone who remains active.

Relevant implementation: `saves/src/modules/lobby/`, `saves/src/modules/lobby/redis/dtos/lobby-gameSettings.dto.ts`, and `saves/src/api/websocket/game-gateway/dtos/poker-player.dto.ts`.

**Tournament System**

The backend implements tournament creation, registration deadlines, registration cancellation, player limits, tournament lifecycle state, automatic registration closure, randomized group seeding, rounds, group lobbies, match-result collection, advancement, and final round completion.

The frontend provides tournament browsing, tournament details, registration and cancellation controls, participant information, and active lobby navigation. Completed poker matches feed their placements back to the tournament service, which advances qualifying participants or creates the next round.

Tournament state is persisted in PostgreSQL, while active group-to-lobby mappings are stored in Redis. This is a complete tournament flow for the module, although the database schema and UI should also be tested end-to-end in the evaluation environment.

Relevant implementation: `saves/src/modules/tournament/`, `saves/src/api/internal/tournament/`, `src/app/components/play_room/TournamentMode.tsx`, and `saves/src/infrastructure/drizzle/schema/tournaments/tournaments.schema.ts`.

**Game Customization**

Lobby creators can configure the player and spectator limits, room visibility, optional password, poker format, starting chips, big blind, and ante. Beginner, Pro, Turbo, and Custom formats exist in the lobby schema.

The frontend provides separate lobby setup controls and validates the resulting settings before submission. Server-side join logic applies password, room-state, and capacity checks instead of relying solely on browser validation.

Relevant implementation: `src/app/components/play_room/`, `src/app/(protected)/lobby/room/page.tsx`, `saves/src/modules/lobby/redis/schemas/lobby-gameSettings.redis.schema.js`, and `saves/src/modules/lobby/dto/join-lobby.dto.ts`.

**Gamification Rewards**

The project implements achievements, trophies, titles, rank points, ranks, and persistent match statistics. Administrators can manage reward definitions through protected management pages. When a reward is awarded, the backend writes the user/reward relationship and can send a notification through the notification gateway.

Profiles display earned titles and rewards, while match history and rank pages expose player statistics and rank progression. PostgreSQL tables preserve awarded achievements, trophies, titles, user statistics, and matches.

This module should be described as achievements/trophies/titles and rank progression. There is no dedicated mission-objective engine with active quest definitions, objective counters, deadlines, and mission completion claiming in the repository.

Relevant implementation: `saves/src/modules/achievements/`, `saves/src/modules/trophies/`, `saves/src/modules/titles/`, `saves/src/modules/game-statistics/`, `src/app/components/profile/`, and `src/app/(protected)/admin/`.

**Spectator Mode**

Spectator mode is implemented at the lobby and game levels. A join request specifies `isSpectator`, lobby settings define `maxSpectator`, and lobby Redis state tracks active players and spectators separately.

Spectators receive public lobby and table updates, chat and match announcements, but they do not receive private hole cards or become eligible to perform poker actions. The frontend distinguishes spectator membership and player/spectator counts.

Relevant implementation: `saves/src/modules/lobby/dto/join-lobby.dto.ts`, `saves/src/modules/lobby/redis/dtos/lobby-gameSettings.dto.ts`, `saves/src/modules/lobby/lobby.service.ts`, and `src/app/(protected)/lobby/room/page.tsx`.

**OAuth 2.0 Authentication**

Google and 42 Intra authentication are implemented through Passport strategies and provider-specific guards. Each provider has login and callback routes and validates the returned external profile before creating or linking a local application account.

Successful OAuth login issues the same JWT access/refresh credential model used by local authentication. This keeps REST authorization and WebSocket authentication consistent across login methods.

Relevant implementation: `saves/src/modules/auth/strategies/google.strategy.ts`, `fortyTwo.strategy.ts`, `guards/`, and `config/`.

**Game Statistics and Match History**

Completed matches are persisted in PostgreSQL together with participating users, match metadata, placements, wins/losses/draws, and rank-point progression. Internal endpoints support paginated match history, individual match details, ranked statistics, and rank ordering.

The Next.js game and profile areas display rank totals and match history, while individual match pages show the saved match details. Seeded and manually updated achievements/trophies/titles provide additional progression surfaces.

Relevant implementation: `saves/src/modules/game-statistics/`, `saves/src/modules/game/database/`, `saves/src/api/internal/game/matches/`, `src/app/components/profile/MatchHistory.tsx`, and `src/app/(protected)/game/history/`.


## Team Information
| Member | Role | Responsibilities |
| :--- | :--- | :--- |
| paradari | Product Owner & Developer | Poker gameplay and mechanics |
| srussame | Technical Lead & Developer | Backend database, infrastructure, and microservice |
| gyeepach | Product Manager & Developer | Follow-up progress & Chat system |
| psenalia | Idealist & Developer | Webpage UI & layout design, Logo & trophy design |
| jjaroens | Developer | Frontend to backend API handling & Language localization |

### Individual Contributions
**🧑‍🍳 <u>Product Owner Paradari</u>**
- Purpose and design poker game
- Implement poker mechanics such as pot, big blind, play format (difficulty), and scoring
- Implement redis structure that tracks data from the play room
- Design UI layout within the play room
- Implement card assets
- Initialized landing page
- Implement tournament system
- Implement match history system

**🧑‍🔧 <u>Technical Lead Srussame</u>**
- Select the project tech stack, organize the entire codebase structure, and build automation workflows with Makefile and helper scripts
- Provision containerized infrastructure and core services using Docker, Nginx, PostgreSQL, Redis, Adminer, and Dozzle
- Architect and bootstrap the core backend foundation and real-time WebSocket communication system
- Design the ERD and implement the data layer, covering ORM setup, database tables, Redis integration, and schema validation
- Develop project API endpoints covering users, titles, trophies, achievements, friends, chat, game lobbies, match stats, and admin tools
- Implement the Next.js Backend-for-Frontend (BFF) layer and API route handlers for frontend-backend integration
- Build end-to-end backend security and authentication, including OAuth (Google & 42), JWT token management, and API rate limiting

**🧑‍⚖️ <u>Product Manager Gyeepach</u>**
- Organized meetings and secretary duties on Discord
- Track progress and notes through GitHub issues
- Implement chat system in lobby room & play room
- Project code revision and fixing pre-submission

**🧑‍🎨 <u>Developer Psenalia</u>**
- Design webpage, including landing page, profile page, and lobby room
- Initialize early systems, such as friends, trophies, room list, profile settings, custom rooms, tournament system
- Create base CSS file for further uses
- Art design via Adobe Illustrator
- Compose README file

**👨‍💻 <u>Developer Jjaroens</u>**
- Implement request function API from backend to frontend webpage
- Implement friend request system
- Localization for Thai & Chinese

## Resources
### Documentations Used
- [Next.js](https://nextjs.org/docs)
- [Nest.js](https://docs.nestjs.com/)
- [React](https://react.dev)
- [Node.js](https://nodejs.org/docs/latest/api/)
- [Tailwind CSS](https://tailwindcss.com/docs)