# Major Module: Real-Time Features using WebSockets

## 1. Overview & Justification

Our project implements full-duplex, low-latency real-time communication using **Socket.IO** over raw **WebSockets** (`transports: ['websocket']`) across a **Next.js** frontend, **NGINX** reverse proxy, and **NestJS** backend.

Real-time state synchronization is critical to two core pillars of the platform:
1. **Multiplayer Poker Game Rooms:** Poker requires immediate, deterministic state updates across all seated players (betting actions, turn timers, community card dealing, pot calculations, and player fold/disconnect states). HTTP polling would introduce unacceptable latency and race conditions.
2. **Live Chat & Notification System:** Users exchange instant messages and receive real-time system notifications without page reloads.

---

## 2. Evaluation Criteria Breakdown

### A. Real-Time Updates & Efficient Message Broadcasting

Instead of broadcasting every event globally to all connected sockets, the backend isolates traffic using **Socket.IO Rooms** and targeted emission:
- **Pure WebSocket Transport:** Both client and server explicitly enforce `transports: ['websocket']`, bypassing HTTP long-polling overhead and establishing a single persistent TCP connection per authenticated client.
- **Scoped User & Room Broadcasting:** Upon authentication, `ConnectionGatewayService` maps the socket ID (`client.id`) to the authenticated user ID (`client.data.user`) and joins the client to their dedicated private room as well as active Poker table or Chat rooms. Events are emitted strictly to relevant room participants rather than flooding the entire server namespace.

```typescript
// NestJS Gateway Configuration (Pure WebSocket + Strict CORS)
@UseFilters(WsAllExceptionsFilter)
@WebSocketGateway({
  transports: ['websocket'],
  namespace: '/',
  cors: {
    origin: [
      `https://${process.env.TRANSCENDENCE_DOMAIN_NAME ?? 'localhost'}`,
      `https://${process.env.TRANSCENDENCE_DOMAIN_NAME ?? 'localhost'}:${process.env.NGINX_BIND_PORT ?? '4333'}`,
    ],
  },
})
export class ConnectionGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  // ...
}
```

---

### B. Graceful Connection & Disconnection Handling

Connection lifecycle management is enforced at three layers: the reverse proxy, the backend gateway, and the frontend React context.

#### 1. NGINX Reverse Proxy Layer
A dedicated `/socket.io/` location block handles the HTTP/1.1 `Upgrade` handshake to WebSocket, enforces per-client connection limits (`limit_conn conn_limit 20`) to mitigate connection flooding, and sets `86400s` read/send timeouts to keep idle connections alive safely.

```nginx
location /socket.io/ {
    limit_conn conn_limit 20;

    proxy_pass http://nestjs:3001;
    proxy_http_version 1.1;

    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    proxy_read_timeout 86400s;
    proxy_send_timeout 86400s;
}
```

#### 2. NestJS Backend Handshake & Lifecycle Hooks
Before a connection is accepted, a Socket.IO middleware in `afterInit` verifies the client's JWT (`accessToken` from `handshake.auth` or `Authorization` header). Unauthorized connections are rejected immediately before hitting application logic.

```typescript
// Handshake Authentication Middleware
server.use(async (client: Socket, next) => {
  try {
    const authHeader = client.handshake.headers?.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
    const accessToken = client.handshake.auth?.accessToken || bearerToken;

    if (!accessToken) return next(new Error('accessToken is required'));

    const payload = await this.jwtService.verifyAsync(accessToken);
    client.data.user = payload.sub;
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
});
```

Once connected, `handleConnection` and `handleDisconnect` track active socket sessions per user, ensuring multi-tab support and immediate cleanup when a player closes their tab or loses network connectivity:

```typescript
async handleConnection(client: Socket) {
  await this.connectionGatewayService.addClientId(client.id, client.data.user);
}

async handleDisconnect(client: Socket) {
  await this.connectionGatewayService.removeClientId(client.id, client.data.user);
}
```

#### 3. Next.js Frontend Recovery & Token Rotation (`MainSocketProvider`)
On the client side, a centralized React Context manages the socket instance, tracks connection states (`isConnected`, `connectionError`), and handles expired JWTs seamlessly:
- **Bounded Reconnection:** Configured with `reconnectionAttempts: 5` to prevent infinite retry loops during server downtime.
- **Silent Token Refresh on `connect_error`:** If a handshake fails due to an expired access token, the client pauses reconnection, refreshes the token via `refreshViaAuthBridge`, and re-establishes the socket connection automatically.
- **Clean Unmount Teardown:** Removes all event listeners and disconnects the socket on component unmount to prevent memory leaks and zombie connections.

```typescript
const socketInstance: Socket = io('/', {
  path: '/socket.io',
  transports: ['websocket'],
  auth: { accessToken },
  autoConnect: true,
  reconnectionAttempts: 5,
});

socketInstance.on('connect_error', async (error: Error) => {
  setIsConnected(false);

  if (!hasTriedRefreshRef.current) {
    hasTriedRefreshRef.current = true;
    socketInstance.disconnect(); // Stop retrying with stale token

    const ok = await refreshViaAuthBridge(() => router.refresh());
    if (ok && isMounted) {
      fallbackReconnectTimer = setTimeout(() => {
        if (isMounted && !socketInstance.connected) socketInstance.connect();
      }, 1500);
      return;
    }
  }
  setConnectionError(error.message);
});
```