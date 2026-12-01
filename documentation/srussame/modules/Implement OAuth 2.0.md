*Note: the links and images in this document may point to external sources. Please review them before opening.*

# Minor Module: Remote Authentication with OAuth 2.0 (42 Intra & Google)

## 1. Module Justification

This project implements remote federated authentication using the **OAuth 2.0 Authorization Code Flow** with two external providers: **42 Intra** and **Google**.

Instead of handling raw third-party credentials, our architecture pairs a **Next.js Backend-for-Frontend (BFF)** API gateway with an internal **NestJS (Fastify)** authentication service:
- **Zero password exposure** for federated users (`password: null` in the database).
- **Confidential server-side token exchange**, keeping client secrets isolated inside the backend container.
- **XSS-resistant session management**, storing internal `accessToken` and `refreshToken` JWTs exclusively in `HttpOnly` cookies via the BFF rather than `localStorage`.
- **Hardened security controls**, including IP rate limiting (`IpThrottlerGuard`), strict route allowlisting, reverse-proxy-aware callback construction, and open-redirect validation.

---

## 2. OAuth vs. OAuth 2.0

### What is OAuth?
**OAuth (Open Authorization)** is an open-standard authorization protocol that allows a user (*Resource Owner*) to grant a third-party application (*Client*) scoped, revocable access to their protected data on an external service (*Resource Server*) via an *Authorization Server*—without ever sharing their username or password with the client application.

> **Evaluator Note — Authorization vs. Authentication:** Strictly speaking, OAuth 2.0 is an *authorization* framework rather than an authentication protocol. To achieve **remote authentication** (federated login), our backend exchanges a single-use authorization `code` for a provider `accessToken`, immediately queries the provider's authoritative identity endpoint (`https://api.intra.42.fr/v2/me` for 42; Google's UserInfo/OpenID profile for Google) over HTTPS, provisions or links the local user record, and issues our own internal session JWTs.

### OAuth 1.0 vs. OAuth 2.0: Key Differences

OAuth 2.0 (RFC 6749) is a complete architectural redesign that replaced OAuth 1.0/1.0a (RFC 5849) and is not backward-compatible with it.

| Dimension | OAuth 1.0 (RFC 5849) | OAuth 2.0 (RFC 6749) |
| :--- | :--- | :--- |
| **Transport & Signatures** | Required complex per-request cryptographic signatures (HMAC-SHA1 / RSA), timestamps, and nonces so tokens could traverse plain HTTP. | Drops per-request cryptographic signing and mandates **TLS/HTTPS** for transport security, drastically reducing client implementation bugs. |
| **Authorization Flows** | Single rigid three-legged web redirection flow; poor support for native, mobile, or headless clients. | Modular **Grant Types** tailored by client capability (*Authorization Code*, *PKCE*, *Client Credentials*, *Device Code*). |
| **Token Lifecycle** | Issued long-lived access tokens (often non-expiring unless manually revoked) with no native refresh mechanism. | Issues short-lived **Access Tokens** paired with **Refresh Tokens**, limiting blast radius if an access token leaks. |
| **Role Separation & Scopes** | Tightly coupled authorization and resource servers with coarse permissions. | Explicitly decouples the *Authorization Server* (issues tokens) from the *Resource Server* (serves API data) and standardizes fine-grained `scope` permissions. |

---

## 3. Provider API Registration (42 Intra & Google)

In OAuth 2.0, our application acts as a **Confidential Client** and must register with each provider beforehand to obtain a public **Client ID** and a confidential **Client Secret**, as well as whitelist an exact **Redirect (Callback) URI**.

Because all browser traffic enters through our public **Next.js BFF**, both providers register the BFF callback URL rather than the private NestJS container address:
- **Google Callback URL:** `https://<domain>/api/auth/google/callback` (or `http://localhost:3000/api/auth/google/callback` in local dev)
- **42 Intra Callback URL:** `https://<domain>/api/auth/42/callback` (or `http://localhost:3000/api/auth/42/callback` in local dev)

### A. 42 Intra API Registration
1. **Open Developer Portal:** Log in to 42 Intra and navigate to `Settings -> API -> Register a new app` (`https://profile.intra.42.fr/oauth/applications/new`).
2. **Configure Application:**
   - **Name:** Project application name.
   - **Redirect URI:** Enter the exact public BFF callback URL (`https://<domain>/api/auth/42/callback`). Any scheme, host, or path mismatch triggers a `redirect_uri_mismatch` rejection.
   - **Scopes:** Default `public` scope (sufficient to read `/v2/me`).
3. **Retrieve Credentials:**
   - **UID (`u-s4t2ud-...`):** Mapped to `OAUTH_42_CLIENT_ID`.
   - **Secret (`s-s4t2ud-...`):** Mapped to `OAUTH_42_CLIENT_SECRET` (kept strictly server-side; rotatable on Intra if compromised).
4. **42 OAuth 2.0 Endpoints:**
   - Authorization Endpoint: `https://api.intra.42.fr/oauth/authorize`
   - Token Endpoint: `https://api.intra.42.fr/oauth/token`
   - Profile Resource Endpoint: `https://api.intra.42.fr/v2/me`

### B. Google Cloud Console Registration
1. **Configure OAuth Consent Screen:**
   - Open Google Cloud Console (`Google Auth Platform -> Branding` / `OAuth consent screen`).
   - Select **External** user type, set the app name, support email, and authorized domains.
   - Under **Data Access / Scopes**, add minimal non-sensitive scopes: `email` and `profile`.
2. **Create OAuth 2.0 Client Credentials:**
   - Navigate to `Google Auth Platform -> Clients` (or `APIs & Services -> Credentials -> Create Credentials -> OAuth client ID`).
   - Select Application Type: **Web application**.
   - Under **Authorized redirect URIs**, add `https://<domain>/api/auth/google/callback` (plus `http://localhost:3000/api/auth/google/callback` for local development).
3. **Retrieve Credentials:**
   - **Client ID (`*.apps.googleusercontent.com`):** Mapped to `OAUTH_GOOGLE_CLIENT_ID`.
   - **Client Secret:** Copied immediately on creation (Google masks secrets afterward) and mapped to `OAUTH_GOOGLE_CLIENT_SECRET`.

---

## 4. Architecture & Code Implementation

### End-to-End Authorization Code Flow

```text
Browser               Next.js BFF (/api/...)         NestJS Backend (Fastify)       OAuth Provider (42/Google)
  |                            |                                |                              |
  |-- 1. GET /api/auth/*/login |                                |                              |
  |                            |-- 2. GET /auth/*/login ------->|                              |
  |                            |   (x-forwarded-host/proto)     |-- 3. Build 302 Auth URL      |
  |                            |<-- 4. 302 Location: Provider --|   (dynamic callback + state) |
  |<-- 5. 302 Redirect --------|                                |                              |
  |                                                                                            |
  |-- 6. User authenticates & consents on Google / 42 Intra ---------------------------------->|
  |<-- 7. 302 Redirect to https://<host>/api/auth/*/callback?code=...&state=... ---------------|
  |                            |                                |                              |
  |-- 8. GET callback?code=... |                                |                              |
  |                            |-- 9. GET /auth/*/callback ---->|                              |
  |                            |   (?code=...&state=...)        |-- 10. POST code + secret --->|
  |                            |                                |<-- 11. Provider accessToken -|
  |                            |                                |-- 12. Fetch user profile --->|
  |                            |                                |<-- 13. Email/Name/Avatar ----|
  |                            |                                |-- 14. Upsert user & sign JWT |
  |                            |<-- 15. {accessToken, refresh} -|                              |
  |<-- 16. Set HttpOnly Cookies|                                |                              |
  |    & 302 Redirect /profile |                                |                              |
```

### 4.1 Environment & Namespaced Configuration (`@nestjs/config`)
Secrets are injected into the NestJS container via `.env` and exposed through strongly typed configuration namespaces so credentials are never hardcoded:

```env
OAUTH_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
OAUTH_GOOGLE_CLIENT_SECRET=your-google-client-secret
OAUTH_GOOGLE_CALLBACK_PATH=/api/auth/google/callback

OAUTH_42_CLIENT_ID=u-s4t2ud-your-42-uid
OAUTH_42_CLIENT_SECRET=s-s4t2ud-your-42-secret
OAUTH_42_CALLBACK_PATH=/api/auth/42/callback
```

```ts
// fortyTwo-oauth.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('fortyTwoOAuth', () => ({
  authorizationURL: process.env.OAUTH_42_AUTH_URL || 'https://api.intra.42.fr/oauth/authorize',
  tokenURL: process.env.OAUTH_42_TOKEN_URL || 'https://api.intra.42.fr/oauth/token',
  clientID: process.env.OAUTH_42_CLIENT_ID,
  clientSecret: process.env.OAUTH_42_CLIENT_SECRET,
  callbackURL: process.env.OAUTH_42_CALLBACK_URL || '/api/auth/42/callback',
}));

// google-oauth.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('googleOAuth', () => ({
  clientID: process.env.OAUTH_GOOGLE_CLIENT_ID,
  clientSecret: process.env.OAUTH_GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.OAUTH_GOOGLE_CALLBACK_URL || '/api/auth/google/callback',
}));
```

### 4.2 Fastify-Compatible Guards & Dynamic Callback Resolution
`FortytwoAuthGuard` and `GoogleAuthGuard` extend `@nestjs/passport`'s `AuthGuard` to solve three critical infrastructure concerns:
1. **Fastify Compatibility (`getResponse`):** Passport middlewares expect Node's raw `http.ServerResponse` (`res.setHeader`), whereas NestJS on Fastify wraps responses in `FastifyReply`. Returning `res.raw ?? res` bridges Passport seamlessly onto Fastify.
2. **Reverse-Proxy Dynamic Callback (`getAuthenticateOptions`):** Because NestJS runs on an internal container network behind the Next.js BFF, the guard reads `x-forwarded-proto` and `x-forwarded-host` to construct `dynamicCallbackURL` (`${proto}://${host}/api/auth/{provider}/callback`). During step 2 (`?code=...` present), it supplies the exact same `callbackURL` for the token-exchange verification required by RFC 6749.
3. **Open-Redirect Protection via `state`:** Any requested `callbackUrl` query parameter is validated to ensure it is strictly a single-slash relative path (`startsWith('/') && !startsWith('//')`) before being URL-encoded into the OAuth `state` parameter, preventing attackers from bouncing logins to `//evil.com`.

### 4.3 Passport Strategies (`FortyTwoStrategy` & `GoogleStrategy`)
- **`FortyTwoStrategy` (`passport-oauth2`):** Uses the generic OAuth 2.0 strategy configured with `fortyTwoOAuth` credentials and endpoints:
  ```ts
  super({
    authorizationURL: fortyTwoConfiguration.authorizationURL,
    tokenURL: fortyTwoConfiguration.tokenURL,
    clientID: fortyTwoConfiguration.clientID,
    clientSecret: fortyTwoConfiguration.clientSecret,
    callbackURL: fortyTwoConfiguration.callbackURL,
  });
  ```
  Once Passport exchanges the `code` for an `accessToken`, `validate(accessToken)` calls `https://api.intra.42.fr/v2/me` with `Authorization: Bearer ${accessToken}`, verifies `res.ok`, and passes `{ email, password: null, displayName: profile.displayname, avatarUrl: profile.image?.link ?? null }` to `authService.validate42User()`.
- **`GoogleStrategy` (`passport-google-oauth20`):** Uses the dedicated Google OAuth 2.0 strategy with `scope: ['email', 'profile']`:
  ```ts
  super({
    clientID: googleConfiguration.clientID,
    clientSecret: googleConfiguration.clientSecret,
    callbackURL: googleConfiguration.callbackURL,
    scope: ['email', 'profile'],
  });
  ```
  Passport automatically exchanges the `code` and fetches the Google profile, passing `{ email: profile.emails[0].value, password: null, displayName: profile.displayName, avatarUrl: profile.photos[0].value }` into `authService.validateGoogleUser()`.

### 4.4 Controller Routes & Rate Limiting
All four OAuth endpoints (`GET /auth/google/login`, `GET /auth/google/callback`, `GET /auth/42/login`, `GET /auth/42/callback`) are protected by `@UseGuards(IpThrottlerGuard, ...)`:
- **Login routes** trigger the Passport guard redirect to the external consent page.
- **Callback routes** receive the validated `req.user` from Passport, decode the `state` parameter, invoke `this.authService.login(req.user.id)` to mint internal `{ accessToken, refreshToken }` JWTs, and return JSON `{ accessToken, refreshToken, callbackUrl }` to the Next.js BFF.

### 4.5 Next.js BFF Route Handler (`/api/[...path]`)
The Next.js catch-all route acts as a zero-trust API gateway in front of NestJS:
- **Strict Route Allowlisting:** Requests not matching `allowedPaths` (or `tournamentPathPattern`) immediately return `404 Not found`.
- **`handleOAuthLogin`:** Calls NestJS with `redirect: 'manual'` and forwarded host/protocol headers, extracts the provider consent URL from the `Location` header, and issues `NextResponse.redirect(targetUrl)` to the browser.
- **`handleOAuthCallback`:** Forwards `?code=...&state=...` server-to-server to NestJS, receives `{ accessToken, refreshToken }`, writes both tokens into **`HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies**, and redirects the user to `/profile` (or `/auth/signin?error=oauth_failed` if token exchange fails).
- **Authenticated API Proxying:** On all subsequent frontend API calls, the BFF reads the `HttpOnly` `accessToken` cookie and attaches `Authorization: Bearer ${accessToken}` before forwarding to NestJS—keeping JWTs completely invisible to client-side JavaScript.

---

## 5. Evaluator Defense Quick-Reference

- **Why Authorization Code Flow instead of Implicit Flow?** The Implicit Flow (`response_type=token`) exposes provider access tokens directly in browser URL fragments and history and is deprecated under OAuth security best practices. Authorization Code Flow exchanges a single-use `code` over a confidential back-channel using `clientSecret`.
- **Where are client secrets and session tokens stored?** `OAUTH_*_CLIENT_SECRET` values exist only in the backend container environment. Session JWTs live in `HttpOnly` cookies managed by the Next.js BFF, mitigating XSS token theft.
- **What happens if a user denies consent or tampers with `code`?** NestJS token exchange returns a non-OK status, caught by `handleOAuthCallback` in the BFF, which cleanly redirects the browser to `/auth/signin?error=oauth_failed` without crashing the server.
- **How are Open Redirects prevented?** Both the NestJS guards and the BFF validate redirect targets with `startsWith('/') && !startsWith('//')` before redirecting.

---

## Sources
- [OAuth 2.0](https://oauth.net/2/)
- [Setup | Web guides - Google for Developers](https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid)
- [Manage OAuth Clients - Google Cloud Platform Console Help](https://support.google.com/cloud/answer/15549257?hl=en)
- [42 School | NextAuth.js](https://next-auth.js.org/providers/42-school)