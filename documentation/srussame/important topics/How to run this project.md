# How to Run This Project (`transcendence_poker`)

This guide provides step-by-step instructions for setting up, deploying, and managing the project during evaluation.

---

## 1. Prerequisites

Before running the project, ensure the host machine has the following installed and available:

* **Docker & Docker Compose** (Daemon must be running)
* **GNU Make** (`make`)
* **OpenSSL** (`openssl`) — used for generating self-signed SSL certificates and random secret passwords
* **grep & sed**:
  * **Linux:** Standard `grep` (with `-P` Perl-compatible regex support) and `sed`
  * **macOS (Darwin):** `ggrep` and `gsed` are required (install via `brew install grep gnu-sed`)
* **Available Network Port:** The port configured for the Nginx container (default `4333`) must be free on the host machine.

---

## 2. OAuth Configuration (Google & 42 API)

To test OAuth authentication both on the host machine and across the local evaluation network (LAN), you need valid **Client IDs** and **Client Secrets** from both the **Google Cloud Console** and the **42 Intra API Portal**.

### Required Callback URLs for Local Network Testing
Because OAuth providers often reject raw private IP addresses, this project uses **`sslip.io`** to resolve your local IP dynamically over HTTPS.

1. Find your host machine's local IP address (e.g., `hostname -i | awk '{print $1}'`).
2. In your **Google** and **42** OAuth application settings, register the following **Authorized Redirect URIs / Callback URLs** (replace `<local-ip>` with your host's IP and `<port>` with your Nginx port, e.g., `4333`):
   * **Google OAuth Callback:**
     ```text
     https://<local-ip>.sslip.io:<port>/api/auth/google/callback
     ```
   * **42 OAuth Callback:**
     ```text
     https://<local-ip>.sslip.io:<port>/api/auth/42/callback
     ```
   *(Optional)* If you also plan to test directly via `localhost` on the host machine, keep `https://localhost:<port>/api/auth/google/callback` and `https://localhost:<port>/api/auth/42/callback` registered as well.

---

## 3. Environment Setup & Deployment

You do not need to manually copy `.env.example` or create secret files beforehand. Simply run:

```bash
make
```

### Interactive Setup Flow
Running `make` executes the prerequisite checks, generates Nginx SSL certificates (`src/dockers/nginx/server.key` and `server.crt`), and launches the interactive environment and secrets setup tool (`check_environment_and_secrets.sh`):

1. **Automatic vs. Manual Mode Prompt:**
   * You will be asked: `Would u like to automaticaly setup? yes(y) or no(n):`
   * **Automatic Mode (`y` - Recommended):**
     * Automatically populates standard environment variables in `src/.env` using default values from `src/.env.example`.
     * Automatically detects and sets `DOCKER_SOCKET_PATH` and `TRANSCENDENCE_LOCAL_IP` (your host's local IP).
     * Automatically generates cryptographically strong passwords via `openssl` and saves them in `src/secrets/` (12-byte base64 strings for standard secrets like `admin_password.txt` and `db_password.txt`, and 80-byte base64 strings for random token secrets).
   * **Manual Mode (`n`):**
     * Prompts you for each environment variable individually (pressing `Enter` accepts the default from `.env.example`) and lets you type custom passwords for each secret file (minimum 12 or 80 characters depending on the secret; leaving it blank auto-generates it with `openssl`).
2. **Mandatory Manual Input (OAuth Keys & IDs):**
   * Even in **Automatic Mode**, keys that do not have default values in `src/.env.example`—specifically your **Google and 42 OAuth Client IDs and Secrets**—will prompt you in the terminal. Enter these values manually when prompted.

### Build & Startup Time
Once `src/.env` and `src/secrets/` are configured, Docker Compose will build the images and start the containers in detached mode.
* **Estimated Deployment Time:** **1 to 10 minutes**, depending on your internet connection speed and Docker cache state.

---

## 4. Accessing the Application & Services

Once deployment finishes, all traffic is routed securely through the Nginx reverse proxy over HTTPS (accept the self-signed certificate warning in your browser).

### Web Application
* **From the Host Machine:**
  ```text
  https://localhost:4333/
  ```
* **From Another Machine on the Local Network (Evaluation Peer Testing):**
  ```text
  https://<host-local-ip>.sslip.io:4333/
  ```
* **Application Admin Credentials:**
  * The admin password is stored in: `src/secrets/admin_password.txt`

### Database Management (Adminer)
* **URL:** `https://localhost:4333/admin/adminer` (or `https://<host-local-ip>.sslip.io:4333/admin/adminer`)
* **Login Details:**
  * **System:** `PostgreSQL`
  * **Server:** `postgresql:5432`
  * **Username:** `postgresql` (or as configured in `POSTGRES_USER` in `src/.env`)
  * **Password:** Stored in `src/secrets/db_password.txt`
  * **Database:** As configured in `POSTGRES_DB` in `src/.env`

---

## 5. Makefile Commands Reference

The `Makefile` uses stamp files in `./temp` to track build, setup, and runtime states efficiently. Below is a summary of available targets for evaluation and maintenance:

### Core Lifecycle Commands
| Command | Description |
| :--- | :--- |
| `make` / `make all` | Checks prerequisites, sets up `src/.env` & `src/secrets/`, generates SSL certs, builds images, and starts all containers in detached mode. |
| `make env` | Runs the prerequisite and `.env`/secrets configuration script without starting containers. |
| `make start` | Starts the Docker Compose stack (builds first if not already built). |
| `make stop` | Stops running containers without removing them or their networks. |
| `make build` | Forces a fresh image build using `docker compose build --no-cache`. |
| `make down` | Stops and removes containers and networks (`docker compose down`). |
| `make re` | Rebuilds and restarts the stack (`make down` followed by `make all`). |

### Cleanup & Reset Commands
| Command | Description |
| :--- | :--- |
| `make purge` | Runs `make down`, removes all Docker volumes, prunes system volumes, and deletes container data directories (`nextjs`, `nestjs`, `postgresql`, `redis`) as well as `src/secrets/`. |
| `make nuke` | **Full Reset:** Runs `make purge`, removes all Docker images, and deletes `src/.env`, generated Nginx SSL certificates (`server.crt`/`server.key`), and `./temp` stamp files. |

### Container Shell Access (Debugging during Evaluation)
| Command | Description |
| :--- | :--- |
| `make go-postgres` | Opens an interactive `/bin/sh` shell inside the `postgresql` container. |
| `make go-nestjs` | Opens an interactive shell inside the `nestjs` backend container via `./entrypoint.sh`. |
| `make go-nextjs` | Opens an interactive shell inside the `nextjs` frontend container via `./entrypoint.sh`. |

### Backup, Restore & Local Code Saves
| Command | Description |
| :--- | :--- |
| `make db-backup` | Dumps the PostgreSQL database (`pg_dump`) to `./backup/postgresql/backup.dump`. |
| `make db-restore` | Stops `nestjs`, restores the PostgreSQL database from `./backup/postgresql/backup.dump`, and restarts `nestjs`. |
| `make storage-backup` | Backs up the shared Docker volume (`src_shared_storage`) into `./backup/storage`. |
| `make storage-restore` | Stops `nestjs` and `redis`, restores the shared storage volume from `./backup/storage`, and restarts the services. |
| `make all-backup` | Runs both `db-backup` and `storage-backup`. |
| `make all-restore` | Runs both `db-restore` and `storage-restore`. |
| `make save` | Copies active source/config files from `nextjs/data` and `nestjs/data` into their respective `saves/` directories (`save-nextjs` and `save-nestjs`). |