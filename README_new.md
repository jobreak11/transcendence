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
<img src="Transcendence Poker Database.svg" alt="Schema Diagram">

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
- [Nestjs Passport library](https://docs.nestjs.com/recipes/passport) - for authentication
- [Nestjs Http Adapters](https://docs.nestjs.com/http/performance) - for configuring fastify in nestjs
- [sslip.io](https://nip.io/) - for oauth on local network setup
- [NextJS Route Handler](https://nextjs.org/docs/app/guides/backend-for-frontend) - for nextjs to connect with backend api
- [Nestjs Rate Limiting](https://docs.nestjs.com/security/rate-limiting) - for nestjs rate limiting for each endpoints
- [Nestjs Drizzle Orm](https://docs.nestjs.com/data/drizzle)
- [Nestjs logging](https://docs.nestjs.com/application/logger)
- [Resolve Circular dependencies](https://docs.nestjs.com/fundamentals/circular-dependency)
- [Zod validations](https://zod.dev/basics) - using in both fronend and backend
- [Nestjs Redis with ioredis](https://docs.nestjs.com/microservices/redis)
- [NestJs OpenApi Documentation](https://docs.nestjs.com/openapi/introduction) - for api documentaion
- [Nginx directive documentation](https://nginx.org/en/docs/dirindex.html)
