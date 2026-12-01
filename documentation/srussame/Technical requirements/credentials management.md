# Technical Requirement: Environment Variables & Credential Management

> **Requirement:** Store credentials (API keys, environment variables, etc.) in a local `.env` file that is ignored by Git, and provide an `.env.example` file.

---

## 1. Overview & Architecture

To strictly prevent sensitive data from being leaked into the Git repository while maintaining a seamless setup experience for evaluators, the project separates **non-sensitive configuration templates** from **runtime credentials and cryptographic secrets**:

1. **Configuration Template (`./src/.env.example`)**: Tracked by Git. Defines the required environment structure, service ports, container data paths, and secret filenames without storing any actual passwords or API keys.
2. **Local Environment File (`./src/.env`)**: Ignored by Git. Generated and validated locally at build time (`make`) from `.env.example`.
3. **Docker Secrets Directory (`./src/secrets/`)**: Ignored by Git. Sensitive passwords and cryptographic signing keys (Database password, Admin password, JWT keys) are stored in individual secret files rather than plain text inside `.env`, and are mounted into containers via Docker Secrets.
4. **TLS/SSL Keys & Certificates (`./src/dockers/nginx/`)**: Ignored by Git. Generated dynamically at build time if not already present.

---

## 2. Configuration Template (`./src/.env.example`)

The repository provides `./src/.env.example` as the blueprint for all microservices (Nginx, Next.js, NestJS, PostgreSQL, Redis, Dozzle, and Redis Insight). 

* **Zero Hardcoded Secrets**: Passwords and JWT keys are referenced only by their target secret filenames (e.g., `POSTGRES_DB_PASSWORD_SECRET_FILENAME=db_password.txt`, `NESTJS_JWT_KEY_RANDOM_SECRET_FILENAME=jwt_key.txt`).
* **External OAuth Keys**: Fields such as `OAUTH_GOOGLE_CLIENT_ID`, `OAUTH_GOOGLE_CLIENT_SECRET`, `OAUTH_42_CLIENT_ID`, and `OAUTH_42_CLIENT_SECRET` are left blank by default so evaluators or developers can supply their own credentials during setup.

```dotenv
# ./src/.env.example (Excerpt)
TRANSCENDENCE_PRODUCTION_MODE="FALSE"
TRANSCENDENCE_DOMAIN_NAME="localhost"
TRANSCENDENCE_LOCAL_IP_ADDRESS=
TRANSCENDENCE_ADMIN_USER_EMAIL="admin@transcendence.com"
TRANSCENDENCE_ADMIN_PASSWORD_SECRET_FILENAME=admin_password.txt

# Nginx Configuration
NGINX_DATA_DIR="./dockers/nginx"
NGINX_EXPOSE_PORT=443
NGINX_BIND_PORT_REAL=4333
NGINX_BIND_PORT=${NGINX_PASSTHROUGH_ACTUAL_PORT:-${NGINX_BIND_PORT_REAL}}

# Next.js & NestJS Configuration
NEXTJS_DATA_DIR="./dockers/nextjs/data"
NEXTJS_EXPOSE_PORT=3000
NESTJS_DATA_DIR="./dockers/nestjs/data"
NESTJS_EXPOSE_PORT=3001
NESTJS_JWT_KEY_RANDOM_SECRET_FILENAME=jwt_key.txt
NESTJS_JWT_EXPIRE_TIME=5m
NESTJS_JWT_REFRESH_KEY_RANDOM_SECRET_FILENAME=jwt_refresh_key.txt
NESTJS_JWT_REFRESH_EXPIRE_TIME=7d

# PostgreSQL & Redis Configuration
POSTGRES_USER=transcend
POSTGRES_DB=transcend
POSTGRES_DB_PASSWORD_SECRET_FILENAME=db_password.txt
POSTGRES_DATA_PATH=/var/lib/postgresql/data
POSTGRES_EXPOSE_PORT=5432
POSTGRES_DATA_DIR="./dockers/postgresql/data"
POSTGRES_SYNCHRONIZE=true
REDIS_DATA_DIR="./dockers/redis/data"
REDIS_EXPOSE_PORT=2345

# Monitoring & Host Environment
DOZZLE_EXPOSE_PORT=8888
REDIS_INSIGHT_PORT=5540
DOCKER_SOCKET_PATH=/run/user/id/docker.sock

# OAuth Credentials (Populated during setup)
OAUTH_GOOGLE_CLIENT_ID=
OAUTH_GOOGLE_CLIENT_SECRET=
OAUTH_42_CLIENT_ID=
OAUTH_42_CLIENT_SECRET=
```

---

## 3. Automated Provisioning & Validation (`make`)

When running `make`, an interactive initialization script parses `./src/.env.example` to construct and validate `./src/.env` and `./src/secrets/` before launching Docker Compose. It supports two modes:

* **Automatic Mode (`y`)**: Applies default values from `.env.example` for standard configurations, prompts only for empty required keys (such as OAuth credentials), and automatically generates strong cryptographic secrets using `openssl rand -base64`.
* **Manual Mode (`n`)**: Walks the user through every environment variable and secret interactively, masking password input (`stty -echo`) and allowing custom values or fallback defaults.

### Key Automated Capabilities
* **Secret Generation & Minimum Length Enforcement**:
  * Standard secret files (`*_SECRET_FILENAME`, such as `admin_password.txt` and `db_password.txt`) enforce a minimum length of **12 characters** (or auto-generate via `openssl rand -base64 12`).
  * High-entropy cryptographic keys (`*_RANDOM_SECRET_FILENAME`, such as `jwt_key.txt` and `jwt_refresh_key.txt`) enforce a minimum length of **80 characters** (or auto-generate via `openssl rand -base64 80`).
* **Host Environment Auto-Detection**:
  * `TRANSCENDENCE_LOCAL_IP_ADDRESS`: Automatically resolves and injects the host machine's local network IP (`hostname -i`) for LAN deployment during evaluation.
  * `DOCKER_SOCKET_PATH`: Automatically detects the OS and active Docker context (`docker context inspect` on Linux or `/var/run/docker.sock` on macOS) so container monitoring works out of the box.
* **Idempotency & Validation**: Existing valid entries in `.env` and `./src/secrets/` are preserved across runs, while missing, duplicate, or malformed keys are flagged and repaired.

---

## 4. Dynamic TLS/SSL Certificate Generation

To ensure HTTPS works immediately without committing private keys to Git, a certificate provisioning script runs during the build process:

* **Idempotent Check**: Skips generation if `server.key` and `server.crt` already exist in `./src/dockers/nginx/`.
* **Cryptographic Capability Detection**: Queries the host's OpenSSL version and selects the strongest supported algorithm (defaulting to **ECDSA P-384** or **P-256**, with fallback to **RSA-4096**, and optional support for Post-Quantum **ML-DSA-87**). File permissions are locked down via `umask 077`.
* **X.509 Certificate & SANs**: Generates a self-signed SHA-384 certificate valid for 365 days with proper `subjectAltName` (`DNS:localhost`, `IP:127.0.0.1`, `IP:::1`), `keyUsage=critical,digitalSignature`, and `extendedKeyUsage=serverAuth`.

---

## 5. Git Exclusion & Verification (`.gitignore`)

All generated environment files, secret directories, and TLS certificates are strictly ignored via directory-specific `.gitignore` files:

* **`./src/.gitignore`**:
  ```gitignore
  .env
  secrets/
  ```
* **`./src/dockers/nginx/.gitignore`**:
  ```gitignore
  server.crt
  server.key
  ```

### Evaluator Verification Commands
During evaluation, you can verify that no secrets or environment files are tracked by Git using:

```bash
# Verify .env, secrets/, and SSL keys are ignored and untracked
git status --ignored

# Confirm no secret files exist in Git history/index
git ls-files src/.env src/secrets/ src/dockers/nginx/server.key src/dockers/nginx/server.crt
```