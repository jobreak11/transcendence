# User Management & Authentication

## Requirement Justification
> **Requirement:** Basic user management system allowing users to sign up and log in securely (at minimum: email and password authentication with proper security such as salted and hashed passwords).

Our application implements a secure user management and authentication flow accessible via dedicated endpoints and routes (`/auth/signup` and `/auth/signin`), backed by strict schema validation, transactional database persistence, and industry-standard password hashing.

---

## 1. Authentication Flow & Endpoints

* **Sign Up (`/auth/signup`):** Users register by providing an `email`, `password`, and `displayName` (along with an optional `avatarUrl`).
* **Sign In (`/auth/signin`):** Returning users authenticate using their registered email and password credentials, or via OAuth providers.

---

## 2. Password Validation & Security

Password security is enforced at two levels: strict input validation (via Zod) before processing, followed by cryptographic hashing (via Argon2) before persistence.

### Password Policy (Zod Validation)
Before a password is accepted for registration or update, it must pass `passwordSchema` validation to prevent weak credentials and denial-of-service via excessively long payloads:

| Rule | Constraint | Validation Message / Purpose |
| :--- | :--- | :--- |
| **Minimum Length** | `>= 8` characters | Prevents short, easily brute-forced passwords. |
| **Maximum Length** | `<= 200` characters | Protects backend hashing resources from oversized payload attacks. |
| **Uppercase Letter** | Regex `/[A-Z]/` | Requires at least one uppercase letter (`A-Z`). |
| **Lowercase Letter** | Regex `/[a-z]/` | Requires at least one lowercase letter (`a-z`). |
| **Numeric Digit** | Regex `/[0-9]/` | Requires at least one number (`0-9`). |

### Password Hashing (Argon2)
Plaintext passwords are never stored in the database. Once validated, passwords are hashed using **Argon2** (`argon2.hash`), the winner of the Password Hashing Competition. 

* **Automatic Salting:** Argon2 automatically generates and embeds a unique cryptographic salt within the resulting hash string, protecting against rainbow table attacks.
* **Memory-Hard Algorithm:** Defends against brute-force and GPU/ASIC-based cracking attempts.

### Registration Transaction Flow
When a new user registers, the backend executes an atomic database transaction (`db.transaction`) to ensure data integrity across authentication and profile tables:
1. Validates the incoming payload (including `passwordSchema` rules) and hashes the password using `argon2.hash()` (if a password is provided).
2. Inserts the core authentication credentials (`email`, hashed `password`) into the `users` table.
3. Uses the newly generated `user.id` to create a corresponding record in the `user_profiles` table containing `displayName` and `avatarUrl`.
4. If either insertion fails, the entire transaction rolls back, preventing orphaned records.

---

## 3. Database Schema Overview

User data is split logically between core authentication (`users`) and public profile details (`user_profiles`).

### `users` Table Structure

| Column | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, Default: `uuidv7()` | Time-ordered unique identifier for the user. |
| `tag_id` | `VARCHAR(11)` | `UNIQUE`, `NOT NULL` | Auto-generated human-readable tag in `YYMMDD_XXXX` format (date + 4-digit random integer). |
| `email` | `VARCHAR(90)` | `UNIQUE`, `NOT NULL`, Indexed (`ASC`) | User's unique login email address. |
| `password` | `TEXT` | `NULLABLE` | Argon2 password hash. Nullable to support OAuth-only accounts. |
| `role` | `ENUM (user_role)` | `NOT NULL`, Default: `'USER'` | Access control role (`ADMIN`, `DEVELOPER`, `EDITOR`, `USER`). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, Default: `now()`, Indexed (`DESC`) | Account creation timestamp with timezone. |

### `user_profiles` Table Structure (Referenced during Signup)

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | `FOREIGN KEY` (`users.id`) | Links the profile to the core `users` record. |
| `display_name` | `VARCHAR` / `TEXT` | `NOT NULL` | Public-facing name chosen during registration. |
| `avatar_url` | `VARCHAR` / `TEXT` | `NULLABLE` | URL pointing to the user's profile picture. |

---

## 4. Design Decisions for Evaluators

* **Why `password` is Nullable (OAuth Compatibility):** When a user registers or logs in exclusively via an OAuth provider, no password is provided, and the database stores `NULL` for the `password` field. Because `NULL` cannot match any Argon2 hash, standard password login attempts against an OAuth-only email are inherently blocked. If an OAuth user wishes to use email/password login later, they must first authenticate via OAuth and explicitly set a password.
* **Atomic Profile Creation:** Wrapping the `users` and `user_profiles` inserts inside a single database transaction guarantees that every registered user always has a valid profile and `displayName` immediately upon account creation.
* **Indexing & Performance:** Explicit indexes are placed on `email` (ascending, for fast login lookups) and `created_at` (descending, for efficient sorting of newest users), alongside `uuidv7` primary keys for optimal B-tree index locality.