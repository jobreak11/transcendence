# Major Module: Standard User Management and Authentication

## 1. Module Overview & Justification

This module fulfills the **42 ft_transcendence** requirements for **Standard User Management and Authentication**:

* **Profile Display:** Users have dedicated profile pages displaying their core identity, custom details, and real-time online status.
* **Profile Updates:** Authenticated users can modify their profile details via the settings page.
* **Avatar Management:** Every user is initialized with a standard default avatar and can upload a custom avatar subject to strict file validation.
* **Friendship & Online Status System:** Users can send, accept, decline, and block friend connections using either internal UUIDs or public Tag IDs, and view real-time online presence.

---

## 2. Frontend Routes & User Flows

| Route / Page | Description |
| :--- | :--- |
| `/profile` | Displays the currently authenticated user's own profile page. |
| `/profile/<tagId>` | Displays another user's public profile page, looked up via their unique `tagId` (format: `YYMMDD_0000`). |
| **Settings Page** | Accessible after visiting `/profile`; allows the user to update editable profile information and upload a custom avatar. |

---

## 3. Profile Response DTO (`GetUserProfileOnlineDto`)

Sensitive fields (`id`, `password`, and `hashedRefreshToken` from the base user model, as well as the redundant `userId` inside the profile object) are stripped using NestJS `OmitType`. The resulting unified `GetUserProfileOnlineDto` returned by the profile endpoints has the following structure:

* **`tagId`** (`string`): Public unique identifier (e.g., `"YYMMDD_0000"`) used for profile routing and friend lookups.
* **`email`** (`string`): User email address (e.g., `"user@example.com"`).
* **`role`** (`Role` enum): Access control role (e.g., `Role.USER`).
* **`createdAt`** (`Date`): Timestamp of when the user account was created.
* **`titleName`** (`string | null`): The active title name currently displayed by the user (e.g., `"Sheriff"`).
* **`is_online`** (`boolean`): Indicates whether the user is currently online.
* **`user_profile`** (`UserProfileBase`): Nested object containing customizable profile details:
  * **`displayName`** (`string | null`): Custom display name (e.g., `"InwZa007"`).
  * **`avatarUrl`** (`string | null`): URL to the user's profile image (uses the shared default avatar when `null` or not uploaded).
  * **`pronoun`** (`PronounType | null`): User's selected pronouns (e.g., `PronounType.THEY_THEM`).
  * **`signature`** (`string | null`): Short profile message/bio (e.g., `"I'm popeye popsiam USA."`).
  * **`activeTitleId`** (`string | null`): Identifier of the title selected to display on the profile (e.g., `"God-Like win streaks"`).
  * **`cardTheme`** (`PokerCardTheme`): The card theme the user uses in-game (e.g., `"STANDARD"`).

### Example JSON Payload (`GetUserProfileOnlineDto`)

```json
{
  "tagId": "YYMMDD_0000",
  "email": "user@example.com",
  "role": "USER",
  "createdAt": "2026-03-30T12:00:00.000Z",
  "titleName": "Sheriff",
  "is_online": true,
  "user_profile": {
    "displayName": "InwZa007",
    "avatarUrl": "https://example.com/avatars/custom.png",
    "pronoun": "THEY_THEM",
    "signature": "I'm popeye popsiam USA.",
    "activeTitleId": "God-Like win streaks",
    "cardTheme": "STANDARD"
  }
}
```

---

## 4. Avatar Upload Specifications

* **Default Behavior:** All newly registered users share the same default avatar until a custom file is uploaded.
* **Allowed Formats:** `.jpg`, `.jpeg`, `.png`, `.svg`
* **Maximum File Size:** `< 5 MB`

---

## 5. Backend API Endpoints

### Profile & Online Status Endpoints

* **`GET /profile`**
  * Validates query parameters via `ZodQueryValidationPipe(zodQueryAnySchema)`.
  * Returns `GetUserProfileOnlineDto`.
* **`GET /api/user/find?userId=<targetUserId>`**
  * Queries a specific target user's profile and current online status (`is_online`).

### Friendship Management (`InternalFriendsController` — `/friend`)

Protected by `JwtAuthGuard`, `IpThrottlerGuard`, `UserThrottlerGuard`, and `HttpAllExceptionsFilter`. All mutation routes validate query parameters with `ZodQueryValidationPipe(zodFriendQuerySchema)` and support targeting users via **either** `targetUserId` (UUID) or `targetTagId` (resolved via `userService.findByTagId`).

| Method | Endpoint | Query Parameters | Action / Resulting Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/friend` | None (uses `req.user.id`) | Retrieves all friendships for the authenticated user (`findAllFriendships`). |
| `POST` | `/friend/request` | `targetUserId` or `targetTagId` | Creates a new pending friend request (`makeFriendRequest`). |
| `PATCH` | `/friend/accept` | `targetUserId` or `targetTagId` | Sets friendship status to `FriendshipStatus.ACCEPTED`. |
| `PATCH` | `/friend/reject` | `targetUserId` or `targetTagId` | Sets friendship status to `FriendshipStatus.DECLINED`. |
| `POST` | `/friend/block` | `targetUserId` or `targetTagId` | Returns `200 OK` and sets status to `FriendshipStatus.BLOCKED`. |