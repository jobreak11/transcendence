# Network Security, HTTPS Termination, and Reverse Proxy Architecture

## 1. Technical Requirement Justification

### Requirement Statement
> *"Any connection to the backend, from a browser, from a script, from an external API, etc., must use HTTPS. Connections inside the backend itself (e.g., web server and database, software inside your container(s)) can be without encryption."*

### Architectural Justification: Edge SSL/TLS Termination via Nginx Reverse Proxy
To satisfy this requirement securely and efficiently, our stack implements **SSL/TLS Termination at the network edge** using an **Nginx Reverse Proxy** as the single ingress point for all external traffic.

1. **Mandatory External HTTPS Enforcement:**
   - **Single Entry Point:** Nginx is the only container exposed to the external host network on port `443` (with HTTP/2 enabled). All application containers—including the Next.js frontend (`nextjs:3000`), the NestJS backend API and WebSocket server (`nestjs:3001`), and administrative utilities (`adminer:8080`, `dozzle:8888`, `redis-commander:5540`)—are isolated within a private internal container network and are never directly accessible from the outside.
   - **Unified Client Coverage:** Whether a request originates from a user's web browser (navigating to pages or establishing WebSocket connections), an automated CLI script, or an external third-party API consumer accessing `/public-api`, the traffic must pass through the Nginx reverse proxy over port `443` using `TLSv1.2` or `TLSv1.3`.
   - **Modern Cryptographic Standards:** The Nginx ingress layer enforces strong cipher suites (AEAD ciphers using ECDHE key exchange, AES-GCM, and ChaCha20-Poly1305) and modern elliptic curves (including hybrid post-quantum key exchange `X25519MLKEM768` alongside `X25519`, `prime256v1`, and `secp384r1`), guaranteeing confidentiality and integrity for all data in transit over untrusted public networks.

2. **Unencrypted Internal Container Communication:**
   - **Network Isolation:** Once Nginx validates the TLS handshake and decrypts the incoming HTTPS payload, it forwards the request over the isolated internal Docker bridge network using standard HTTP (`http://nextjs:3000`, `http://nestjs:3001`, etc.). Because this virtual network is inaccessible from outside the host environment, unencrypted internal transport does not expose traffic to external eavesdropping.
   - **Performance and Resource Optimization:** Offloading cryptographic handshakes and symmetric encryption/decryption exclusively to Nginx eliminates redundant TLS overhead between internal microservices (such as Next.js SSR calls to NestJS, or NestJS queries to the database and Redis). This reduces CPU utilization and minimizes internal request latency.
   - **Context Preservation via Proxy Headers:** Although internal traffic uses plain HTTP, downstream services remain fully aware of the client's original secure connection and identity through explicit forwarding headers (`X-Forwarded-Proto`, `X-Real-IP`, `X-Forwarded-For`, and `X-Forwarded-Host`).

---

## 2. Rate Limiting and DDoS Mitigation in Nginx

To protect the backend services from volumetric Denial-of-Service (DoS/DDoS) attacks, brute-force attempts, and resource exhaustion, Nginx enforces a **two-tiered traffic control strategy** before requests ever reach the Node.js processes. Both tiers identify clients using `$binary_remote_addr` (the binary representation of the client's IP address, which optimizes shared memory consumption).

### Tier 1: Concurrent Connection Limiting (`ngx_http_limit_conn_module`)
Connection limiting restricts how many simultaneous TCP connections a single IP address can hold open at any given moment. This prevents "slowloris"-style attacks or socket exhaustion where malicious clients open many persistent connections without closing them.

- **Shared Memory Zone (`conn_limit`):** Allocates a `10m` (10 megabyte) memory pool tracking active connections per client IP.
- **Global & Standard Route Cap (`50` concurrent connections):** Applied at the `server` block level and main `/` route, permitting up to 50 simultaneous connections per IP to accommodate modern browser asset loading over multiplexed streams.
- **Stricter WebSocket Cap (`20` concurrent connections):** On the `/socket.io/` endpoint, the limit is tightened to 20 concurrent connections per IP to prevent abuse of long-lived, stateful real-time connections against the NestJS gateway.

### Tier 2: Request Rate Limiting (`ngx_http_limit_req_module`)
Request rate limiting controls the frequency of incoming HTTP requests over time using the **leaky bucket algorithm**, preventing rapid bursts of automated requests from overwhelming the application server.

- **Shared Memory Zone (`mylimit`):** Allocates a `10m` memory pool with a sustained replenishment rate of **50 requests per second (`50r/s`)** per client IP.
- **Burst Queue (`burst=500`):** Because legitimate Single-Page Applications (Next.js) load numerous static chunks, images, and API calls simultaneously upon initial page load, a 500-slot burst queue is configured on `/` to absorb sudden spikes without dropping legitimate user traffic.
- **Immediate Processing (`nodelay`):** Pairing `burst=500` with `nodelay` instructs Nginx to forward queued burst requests immediately rather than artificially spacing them out every 20 milliseconds. If a single IP exceeds both the `50r/s` rate and fills the 500-request burst bucket, Nginx immediately rejects excess requests before they consume backend compute resources.

---

## 3. Concise Reference of Nginx Directives Used

Below is a categorized dictionary of the specific directives configured in the reverse proxy and their exact roles in our architecture.

### A. Core Server & Network Listening
| Directive | Short Definition & Role |
| :--- | :--- |
| `server { ... }` | Defines a virtual server block that encapsulates the listening ports, domain routing, and TLS configuration for the application. |
| `listen` | Binds the server to port `443` with the `ssl` module enabled for both IPv4 (`443 ssl`) and IPv6 (`[::]:443 ssl`). |
| `http2 on` | Enables HTTP/2 protocol support on the server, allowing header compression and multiplexed streams over a single TCP connection. |
| `server_name` | Specifies the public domain name (`suttawit.russmp.duckdns.org`) that this virtual server block responds to. |
| `absolute_redirect off` | Instructs Nginx to issue relative URLs in internal redirects rather than prepending the scheme and server name, preventing port/hostname mismatches behind proxies. |
| `client_max_body_size` | Sets the maximum allowed size of a client request payload (configured to `10M`), preventing oversized file uploads from exhausting memory. |
| `map` | Dynamically assigns the value of `$connection_upgrade` (`upgrade` or `close`) based on whether the incoming request contains an `Upgrade` header (`$http_upgrade`). |

### B. SSL/TLS Security & Session Management
| Directive | Short Definition & Role |
| :--- | :--- |
| `ssl_certificate` | Specifies the file path to the public X.509 SSL/TLS certificate chain presented to connecting clients. |
| `ssl_certificate_key` | Specifies the file path to the cryptographic private key used to sign handshake messages and decrypt session keys. |
| `ssl_protocols` | Restricts accepted encryption protocols strictly to modern `TLSv1.2` and `TLSv1.3`, rejecting legacy insecure protocols (SSLv3, TLSv1.0, TLSv1.1). |
| `ssl_ecdh_curve` | Defines the prioritized list of elliptic curves used for ECDHE key exchange, including post-quantum hybrid (`X25519MLKEM768`) and standard curves. |
| `ssl_ciphers` | Specifies the permitted cipher suites for TLSv1.2 negotiation, enforcing forward secrecy (ECDHE) and authenticated encryption (GCM/Poly1305). |
| `ssl_prefer_server_ciphers` | Set to `off` (per Mozilla Intermediate guidelines) so clients can select the most hardware-efficient cipher suite from the server's approved list. |
| `ssl_session_cache` | Creates a `10m` shared memory cache (`MozSSL`) across worker processes (~40,000 sessions) so returning clients can resume TLS sessions without full handshakes. |
| `ssl_session_timeout` | Sets the duration (`1d` / 24 hours) for which cached TLS session parameters remain valid for reuse. |

### C. Rate Limiting & DDoS Protection
| Directive | Short Definition & Role |
| :--- | :--- |
| `limit_conn_zone` | Allocates shared memory (`conn_limit:10m`) keyed by client IP (`$binary_remote_addr`) to track active concurrent connections. |
| `limit_conn` | Enforces the maximum number of simultaneous connections allowed per IP address within a given context (`50` globally, `20` on `/socket.io/`). |
| `limit_req_zone` | Allocates shared memory (`mylimit:10m`) keyed by client IP and sets the baseline average request rate (`rate=50r/s`). |
| `limit_req` | Applies the request rate limit zone to a location block, configuring the burst bucket capacity (`burst=500`) and instant forwarding (`nodelay`). |

### D. Reverse Proxy, Buffering & WebSocket Support
| Directive | Short Definition & Role |
| :--- | :--- |
| `location` | Matches incoming request URIs (via prefix, exact match `=`, regex `~`, or priority prefix `^~`) to route traffic to the appropriate internal service. |
| `proxy_pass` | Forwards the decrypted HTTP request to the designated internal upstream container (`nextjs:3000`, `nestjs:3001`, `adminer:8080`, `dozzle:8888`, or `redis-commander:5540`). |
| `proxy_set_header` | Appends or modifies HTTP headers sent to the upstream container (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`) to preserve client context, or strips headers (`Authorization ""`). |
| `proxy_http_version` | Sets the internal proxy protocol version to `1.1`, which is required to support persistent keep-alive connections and WebSocket protocol upgrades. |
| `proxy_cache_bypass` | Instructs Nginx not to serve cached responses when `$http_upgrade` is present, ensuring live WebSocket traffic bypasses any caching layer. |
| `proxy_read_timeout` | Defines how long Nginx waits (`86400s` / 24 hours) for the upstream server to transmit data before closing an idle connection (vital for long-lived WebSockets). |
| `proxy_send_timeout` | Defines the timeout (`86400s` / 24 hours) for transmitting a request to the upstream server between two successive write operations. |
| `proxy_buffer_size` | Sets the buffer size (`32k`) used for reading the first part of the response header from the upstream server (accommodating large OAuth/JWT cookies). |
| `proxy_buffers` | Configures the number and size of buffers (`4 64k`) allocated per connection for reading the upstream response payload. |
| `proxy_busy_buffers_size` | Limits the maximum amount of buffer memory (`64k`) that can be actively sending data to the client while the remaining response is still being read from upstream. |

### E. Internal Subrequest Authentication & Access Control
| Directive | Short Definition & Role |
| :--- | :--- |
| `auth_request` | Protects sensitive admin routes (`/admin/api-docs`, `/admin/adminer`, `/admin/dozzle`, `/admin/redis-insight`) by firing an internal subrequest to `/_auth/admin` before allowing access. |
| `internal` | Restricts the `/_auth/admin` location so it can only be invoked internally by Nginx subrequests and never accessed directly by external clients. |
| `proxy_pass_request_body` | Set to `off` on the `/_auth/admin` subrequest so Nginx only forwards headers/cookies to `nestjs:3001/auth/internal/admin/check` without wasting bandwidth sending the request body. |
| `error_page` | Intercepts `401` (Unauthenticated) and `403` (Forbidden) status codes from the auth subrequest and routes them to named internal handlers (`@error401` and `@error403`). |
| `return` | Stops processing and sends an immediate HTTP `302` redirect to the client (redirecting unauthenticated users to `/auth/bridge` or unauthorized users to `/?error=nginx_403`). |

### F. URL Rewriting & Static File Serving
| Directive | Short Definition & Role |
| :--- | :--- |
| `rewrite` | Modifies the incoming request URI using regular expressions (`^/admin/adminer/(.*) /$1 break`) so subpath-mounted containers receive the root-relative paths they expect. |
| `alias` | Maps the `/storage/` URL route directly to the container's local `/transcend_storage/` filesystem directory for high-performance static asset serving. |
| `limit_except` | Restricts allowed HTTP verbs inside `/storage/` strictly to `GET` (and implicitly `HEAD`), using `deny all` to block `POST`, `PUT`, or `DELETE` requests. |
| `try_files` | Checks for the existence of the requested static file (`$uri`) on disk and immediately returns a `404` status code if the file does not exist. |
| `autoindex` | Set to `off` to disable automatic directory listing, preventing users from browsing the contents of `/storage/` if no specific filename is requested. |