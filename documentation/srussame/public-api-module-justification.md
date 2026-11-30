*Note: the links and images in this document may point to external sources. Please review them before opening.*

# Major Module: Public API

## 1. What is a Public API?

A **Public API** (or Open API) is a documented application programming interface exposed over the internet that allows external developers, scripts, or third-party systems to programmatically interact with an application's backend data and services. Unlike internal APIs restricted to the frontend client, a public API enforces a strict security boundary using authentication keys (`x-api-key`), role-based access control, and rate limiting to prevent abuse while providing self-serve documentation ([What Is Public API? Definition & Examples](https://nhimg.org/glossary/public-api/)).

---

## 2. Architecture & Workflow Overview

1. **Authentication & Key Request (`/api_management`):** Users log into the web application and navigate to `/api_management` to generate and manage their API keys.
2. **One-Time Plaintext Generation & Hashing:** When a user requests a new API key, the server returns the raw API key **once** for the user to copy and save. The server never stores the plaintext key in the database—only its SHA-256 hash generated via `node:crypto`.
3. **Interactive Documentation (`/public-api/api-docs`):** Generated automatically via **NestJS Swagger (OpenAPI 3.0)**, allowing users and evaluators to inspect schemas and test endpoints directly.
4. **Public API Consumption (`/public-api/<endpoint>`):** External clients pass their key inside the `x-api-key` HTTP header. Every endpoint enforces both **IP-based** and **Role-based** rate limiting.

---

## 3. Database Schema (`user_api_keys`)

Translated from the Drizzle ORM PostgreSQL schema (`user_api_keys`):

| Column Name | SQL Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | Primary Key, Default: `uuidv7()` | Unique identifier for the API key record. |
| `user_id` | `UUID` | Not Null, Foreign Key (`users.id` `ON DELETE CASCADE`) | Owner of the API key. Automatically deletes keys if the user is deleted. |
| `key_name` | `VARCHAR(100)` | Not Null | User-defined label for identifying the key. |
| `key_prefix` | `VARCHAR(200)` | Not Null | Truncated prefix (`<PREFIX><first_10_chars>...`) safe for UI display. |
| `key_hashed` | `VARCHAR(200)` | Not Null, Unique | SHA-256 hash of the full API key used for verification. |
| `is_revoked` | `BOOLEAN` | Not Null, Default: `false` | Whether the key has been deactivated. |
| `created_at` | `TIMESTAMPTZ` | Not Null, Default: `now()` | Creation timestamp (with timezone). |

* **Database Index:** `user_api_keys_created_at_idx` on `(created_at DESC, key_name)` for fast chronological listing and lookup.

---

## 4. API Key Generation & Security (`node:crypto`)

Because generated API keys already contain high entropy (`randomBytes`), **SHA-256** via `node:crypto` is used instead of Argon2 to allow fast, constant-time hash lookups on every incoming API request without storing plaintext secrets:

1. **Generate Entropy:** `crypto.randomBytes(API_KEY_RANDOM_BYTE_AMOUNT).toString("hex")`
2. **Prepend Prefix:** Combine prefix and random hex string (`${API_KEY_PREFIX}${rawKey}`).
3. **Hash Key:** Compute `crypto.createHash('sha256').update(rawKeyPrefix).digest('hex')`.
4. **Create Display Prefix:** Store `${API_KEY_PREFIX}${rawKey.slice(0, 10)}...` so users can recognize which key is which in the UI without exposing the secret.
5. **Persist:** Insert `keyName`, `userId`, `keyPrefix`, and `keyHashed` into `user_api_keys`.

---

## 5. Internal API Key Management Endpoints

### User Endpoints (Authenticated Users)

| Method & Path | Query / Body Parameters | Behavior & Role Restrictions |
| :--- | :--- | :--- |
| `GET /` | `limit` (optional, `0–1000`), `offset` (optional, `>= 0`) | Lists the authenticated user's own API keys with pagination. |
| `POST /request-new` | Body: `UsersApiCreateDto` (validated via `ZodValidationPipe`) | Generates a new API key. Enforces maximum key quotas per role (`USER`, `EDITOR`, `DEVELOPER`), whereas `ADMIN` has no limit. |
| `GET /totalUserApiCount` | `userId` (optional UUID) | Returns total API key count. `DEVELOPER` cannot query another user's `userId` (`403 Forbidden`). Defaults to `req.user.id`. |
| `PATCH /revoke` | `apiId` (required UUID) | Marks an API key as revoked (`isRevoked = true`). Throws `409 Conflict` if already revoked. Non-admins can only revoke their own keys. |
| `DELETE /remove` | `apiId` (required UUID) | Permanently deletes an API key from the database. `DEVELOPER` role can only remove their own keys. |
| `GET /find` | Exactly one of: `apiId` (UUID) OR `apiKey` (string) | Looks up metadata (excluding hash) for a specific key. Users can only inspect keys they own (`403 Forbidden` otherwise). |

### Admin Endpoints (`Role.ADMIN` Only)

| Method & Path | Query Parameters | Description |
| :--- | :--- | :--- |
| `GET /all` | `limit`, `offset` (validated via `ZodQueryValidationPipe`) | Retrieves paginated metadata for all API keys across all users. |
| `GET /allApiCount` | None | Returns the total number of API keys in the system. |
| `DELETE /delete` | `apiId` (required UUID) | Permanently deletes any user's API key by ID. |
| `GET /find` | Exactly one of: `apiId` (UUID) OR `apiKey` (string) | Finds any user's API key record by its UUID or raw API key string. |

---

## 6. Public API Reference (`/public-api`)

* **Interactive Swagger UI:** `/public-api/api-docs`
* **Authentication:** All requests require the `x-api-key` header:
  ```http
  x-api-key: <YOUR_API_KEY>
  ```

### Summary of Public Endpoints & Rate Limits

| Method | Endpoint | Summary | IP Rate Limit | Role Rate Limits (req / min) |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/public-api/users` | Get paginated list of all users | `100 / min` | `ADMIN`: 50, `DEV`: 30, `EDITOR`: 15, `USER`: 8 |
| `GET` | `/public-api/users/find` | Find a user by ID, email, or tag ID | `200 / min` | `ADMIN`: 100, `DEV`: 70, `EDITOR`: 50, `USER`: 30 |
| `GET` | `/public-api/users/totalCount` | Get total registered user count | `400 / min` | `ADMIN`: 400, `DEV`: 300, `EDITOR`: 200, `USER`: 100 |
| `GET` | `/public-api/user-statistics` | Get paginated list of user statistics | `100 / min` | `ADMIN`: 50, `DEV`: 30, `EDITOR`: 15, `USER`: 8 |
| `GET` | `/public-api/user-statistics/find` | Find user statistics by ID, email, or tag ID | `200 / min` | `ADMIN`: 200, `DEV`: 100, `EDITOR`: 50, `USER`: 20 |

---

### Detailed Endpoint Specifications

#### 1. `GET /public-api/users`
Retrieves a paginated list of users.
* **Query Parameters:**
  * `limit` *(number, required)*: Number of records to retrieve (`0` to `1000`).
  * `offset` *(number, required)*: Number of records to skip (`>= 0`).
* **Responses:**
  * `200 OK`: Successfully retrieved list of users.
  * `400 Bad Request`: Invalid `limit` or `offset` value.
  * `401 Unauthorized`: Invalid or missing `x-api-key`.
  * `429 Too Many Requests`: Rate limit exceeded.

#### 2. `GET /public-api/users/find`
Finds a single user. **Exactly one** of the three query parameters must be provided.
* **Query Parameters:**
  * `userId` *(UUID, optional)*: Target user's UUID.
  * `tagId` *(string, optional)*: Target user's Tag ID.
  * `email` *(string, optional)*: Target user's email address.
* **Responses:**
  * `200 OK`: Successfully found user information.
  * `400 Bad Request`: More/fewer than 1 query parameter provided, or invalid UUID format for `userId`.
  * `401 Unauthorized`: Invalid or missing `x-api-key`.
  * `429 Too Many Requests`: Rate limit exceeded.
  * `500 Internal Server Error`: Unexpected lookup failure.

#### 3. `GET /public-api/users/totalCount`
Returns the total count of users in the database.
* **Query Parameters:** None.
* **Responses:**
  * `200 OK`: Successfully retrieved total user count.
  * `401 Unauthorized`: Invalid or missing `x-api-key`.
  * `429 Too Many Requests`: Rate limit exceeded.

#### 4. `GET /public-api/user-statistics`
Retrieves statistics for all users with optional pagination and rank ordering.
* **Query Parameters:**
  * `limit` *(number, optional, example: `20`)*: Number of records to return (`0` to `1000`).
  * `offset` *(number, optional, example: `0`)*: Number of records to skip (`>= 0`).
  * `orderByRank` *(boolean, optional, example: `true`)*: Sort results by user rank.
* **Responses:**
  * `200 OK`: Successfully retrieved list of user statistics.
  * `400 Bad Request`: Invalid `limit`, `offset`, or `orderByRank` boolean value.
  * `401 Unauthorized`: Invalid or missing `x-api-key`.
  * `429 Too Many Requests`: Rate limit exceeded.

#### 5. `GET /public-api/user-statistics/find`
Retrieves statistics for a specific user. **Exactly one** query parameter must be provided.
* **Query Parameters:**
  * `userId` *(UUID string, optional)*: UUID of the user.
  * `email` *(string, optional)*: Email address of the user.
  * `tagId` *(string, optional)*: Tag ID of the user.
* **Responses:**
  * `200 OK`: Successfully retrieved user statistics.
  * `400 Bad Request`: Must provide 1 query param only, or invalid UUID format for `userId`.
  * `401 Unauthorized`: Invalid or missing `x-api-key`.
  * `429 Too Many Requests`: Rate limit exceeded.
  * `500 Internal Server Error`: Internal server error.