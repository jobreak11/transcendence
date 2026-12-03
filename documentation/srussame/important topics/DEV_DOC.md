# Developer Documentation (`DEV_DOC.md`) — Transcendence Poker

## 1. Overview & Architecture
**Transcendence Poker** (`transcendence_poker`) is a containerized full-stack web application orchestrated via Docker Compose and managed through a root `Makefile`. All services communicate over an isolated Docker bridge network (`transcendence-network`).

### Core Services
| Service | Directory (`src/dockers/`) | Role & Description |
| :--- | :--- | :--- |
| **Nginx** | `nginx` | Reverse proxy and SSL/TLS termination (`server.crt`, `server.key`). |
| **Next.js** | `nextjs` | Frontend web application (App Router, WebSockets client, UI). |
| **NestJS** | `nestjs` | Backend API (REST, WebSockets gateways, Drizzle ORM, OAuth2/JWT auth). |
| **PostgreSQL** | `postgresql` | Primary relational database (`postgresql_data` volume). |
| **Redis** | `redis` | In-memory data store, caching, and real-time state management. |
| **Adminer** | `adminer` | Web-based database management UI for PostgreSQL. |
| **Redis Commander** | `redis-insight` | Web-based management UI for Redis (routed under `/admin/redis-insight`). |
| **Dozzle** | `dozzle` | Real-time Docker container log viewer (routed under `/admin/dozzle`). |

---

## 2. Prerequisites & Automated Setup Checks
Before building or starting the containers, the `Makefile` automatically runs validation and initialization scripts located in `./src/tools/` (tracking execution via stamp files in `./temp/`):

1. **System Prerequisites (`check_prerequisite.sh`)**: Verifies that Docker, Docker Compose, and required host utilities are installed.
2. **Environment & Secrets (`check_environment_and_secrets.sh`)**:
   - Checks `./src/.env` against `./src/.env.example`.
   - Generates or validates Docker Secrets inside `./src/secrets/`:
     - `admin-password` (`TRANSCENDENCE_ADMIN_PASSWORD_SECRET_FILENAME`)
     - `db-password` (`POSTGRES_DB_PASSWORD_SECRET_FILENAME`)
     - `jwt-key` (`NESTJS_JWT_KEY_RANDOM_SECRET_FILENAME`)
     - `jwt-refresh-key` (`NESTJS_JWT_REFRESH_KEY_RANDOM_SECRET_FILENAME`)
   - Note: OAuth credentials (`OAUTH_GOOGLE_*`, `OAUTH_42_*`) and network ports must be configured in `./src/.env`.
3. **SSL Certificates (`check_nginx_ssl.sh`)**: Ensures `server.key` and `server.crt` exist in `./src/dockers/nginx/`.

To run the environment and secret checks manually:
```bash
make env
```

---

## 3. Development Workflow: `data` vs. `saves`

A critical convention in this repository is how live container files and version-controlled source code are separated for **Next.js** (`src/dockers/nextjs`) and **NestJS** (`src/dockers/nestjs`):

* **Working Directory (`src/dockers/<container_name>/data`)**:
  - Mounted directly as a bind volume into the running container (`/app/nextjs` and `/app/nestjs`).
  - **Edit your code here** during active development for live-reloading and testing.
  - ⚠️ **Warning**: The `data/` directories are runtime working directories and are **deleted** when running `make purge` or `make nuke`.

* **Persistent Source Directory (`src/dockers/<container_name>/saves`)**:
  - Holds the permanent, Git-tracked source code used to seed/populate the container workspace.
  - **Before committing to Git or running cleanup commands (`purge` / `nuke`)**, you **must** sync your changes from `data/` back to `saves/`:

```bash
# Save both Next.js and NestJS changes from data/ to saves/
make save

# Or save individually:
make save-nextjs   # Copies data/src and data/public -> saves/
make save-nestjs   # Copies data/src, nest-cli.json, and drizzle.config.ts -> saves/
```

---

## 4. Building & Running the Project

All lifecycle operations are controlled from the root directory using `make`:

| Command | Description |
| :--- | :--- |
| `make` or `make all` | Runs prerequisite checks, builds images (if needed), and starts all services in detached mode (`up -d`). |
| `make start` | Starts the containers using the existing build. |
| `make stop` | Stops running containers without removing them. |
| `make build` | Forces a fresh image build (`docker compose build --no-cache`). |
| `make down` | Stops and removes containers and networks. |
| `make re` | Rebuilds and restarts the stack (`make down` followed by `make all`). |

### Destructive Cleanup Commands
> **Important:** Always run `make save` before executing `purge` or `nuke` so you do not lose unsaved work in `data/`.

* **`make purge`**: Runs `make down`, removes all Docker volumes, prunes system volumes, and deletes `nextjs/data`, `nestjs/data`, `postgresql/data`, `redis/data`, and `./src/secrets`.
* **`make nuke`**: Runs `make purge`, removes **all** Docker images, and deletes `./src/.env`, Nginx SSL certificates (`server.crt`, `server.key`), and `./temp`.

---

## 5. Container Shell Access & Debugging

To open an interactive shell (`/bin/sh`) inside key running services:

```bash
# Enter NestJS container (via entrypoint.sh)
make go-nestjs

# Enter Next.js container (via entrypoint.sh)
make go-nextjs

# Enter PostgreSQL container
make go-postgres
```

For real-time container logs and state inspection:
* **Dozzle (Logs)**: Accessible via Nginx at `/admin/dozzle`
* **Redis Commander**: Accessible via Nginx at `/admin/redis-insight`
* **Adminer (PostgreSQL UI)**: Accessible via the configured Adminer route/port.

---

## 6. Backups & Restoration

Backups are stored in `./backup/postgresql` (`backup.dump`) and `./backup/storage` (for the `shared_storage` volume mounted at `/transcend_storage`).

| Command | Description |
| :--- | :--- |
| `make all-backup` | Runs both `db-backup` and `storage-backup`. |
| `make all-restore` | Runs both `db-restore` and `storage-restore`. |
| `make db-backup` | Dumps the PostgreSQL database (`pg_dump -Fc`) to `./backup/postgresql/backup.dump`. |
| `make db-restore` | Temporarily stops `nestjs`, restores PostgreSQL from `backup.dump` (`pg_restore`), and restarts `nestjs`. |
| `make storage-backup` | Archives the `shared_storage` Docker volume into `./backup/storage`. |
| `make storage-restore` | Stops `nestjs` and `redis`, restores the `shared_storage` volume, and restarts the services. |

---

## 7. Codebase Overview (Inside `saves/` & `data/`)

### Backend (`src/dockers/nestjs/saves/src`)
* `api/internal/` & `api/public/`: REST controllers and DTOs (Auth, Users, Friends, Lobby, Game Matches/Statistics, Tournaments, Achievements, Titles, Trophies, Public API keys).
* `api/websocket/`: Socket.IO gateways (`main-gateway` for chat/lobby/notifications, `game-gateway` for poker rooms/events, `matchmaking-gateway`).
* `infrastructure/drizzle/`: Drizzle ORM schemas, migrations, and database seeding helpers.
* `infrastructure/redis/`: Redis namespaces (`caching`, `game`, `global`, `lobby`, `user`) and schemas.
* `modules/`: Domain business logic split into `database`, `redis`, and `caching` layers per feature.

### Frontend (`src/dockers/nextjs/saves/src`)
* `app/`: Next.js App Router pages, layouts, and API proxy routes (`app/api/[...path]`).
* `app/(protected)/`: Authenticated routes (`dashboard`, `lobby`, `play_room`, `game/history`, `profile/[tagId]`, `api_management`, and `admin/*` management panels).
* `websocket-events/`: Client-side WebSocket event handlers for `main` (chat, lobby, notifications) and `game` (poker, in-game chat).
* `dictionaries/`: Internationalization (i18n) language dictionaries.