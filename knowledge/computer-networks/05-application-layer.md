# Application layer

The **application layer** defines network services and the meaning of messages exchanged by applications. This chapter also groups the syllabus's historical networks and network devices for reference. Their placement here does not mean a hub or router operates at OSI layer 7.

## Email

**Email** is a store-and-forward messaging system: senders submit mail to servers, servers relay it across domains, and recipients read their mailbox whenever they come online. An address like `lee@example.com` identifies a mailbox within a domain. Each message pairs user-facing headers (`From`, `To`, `Subject`) and a body with a separate delivery **envelope** that actually drives transport routing.

Messages flow along **mail user agent → sending server → receiving server → recipient client**: **SMTP** handles submission and relay, **POP3** or **IMAP** handles reading a mailbox, and **MIME** describes attachments and non-text content.

**Trace: Separate mail transfer from mailbox access.** Illustrative desktop mail path. Webmail instead uses HTTP/HTTPS between browser and provider. Message representation can include MIME parts.

1. **Submit with SMTP:** The sender gives its submission server the envelope and message content.
2. **Relay using SMTP:** DNS MX information helps locate the recipient domain's mail server. Acceptance can precede reading.
3. **Store in the mailbox:** Store-and-forward mail does not require the recipient client to be online.
4. **Access with IMAP or POP3:** The recipient reads/synchronizes or downloads messages. This is distinct from sending mail.

## SMTP: Simple Mail Transfer Protocol

**SMTP** is the push protocol that submits and relays mail over TCP through a command-response dialogue. `EHLO` identifies the client, `MAIL FROM` sets the envelope sender, `RCPT TO` names recipients, and `DATA` sends the message body, with status codes confirming acceptance or failure. Servers query DNS **MX records** to find a domain's mail exchangers. Port **TCP 25** handles server-to-server relay, while authenticated client submission uses **587** (upgraded via STARTTLS) or **465** (implicit TLS). Remember that SMTP moves mail between servers rather than reading a mailbox, and relay acceptance never proves the recipient opened it.

## POP3: Post Office Protocol version 3

**POP3** (`TCP 110`, or `995` with implicit TLS) supports simple download-oriented mailbox access: a client authenticates, lists and fetches messages, and optionally marks copies for deletion at session end. Although clients can keep copies on the server, POP3 lacks rich folder and flag synchronization, making it less suited to juggling the same mailbox across several devices.

## IMAP4: Internet Message Access Protocol

**IMAP4** (`TCP 143`, or `993` with implicit TLS) keeps mailboxes on the server with folders, message flags, selective fetching, and server-side search, letting phones and laptops stay synchronized (clients can still cache copies offline). Like POP3, IMAP retrieves and organizes mail while outgoing messages still rely on SMTP submission.

## MIME: Multipurpose Internet Mail Extensions

**MIME** extends email beyond plain ASCII so one message can mix character sets, binary attachments, and multiple body parts using headers like `Content-Type`, `Content-Transfer-Encoding`, and multipart boundaries. Encodings such as **Base64** safely carry binary files through text-oriented relays, but Base64 is **not encryption**: anyone who intercepts the message can decode it directly.

## Web-based mail

**Web-based mail** wraps a mailbox in a browser UI: your browser speaks HTTP/HTTPS to the provider's web app, which then handles mail storage and speaks SMTP/IMAP with external mail systems behind the scenes.

## FTP: File Transfer Protocol

**FTP** transfers files over two separate TCP connections: a persistent **control connection** (`TCP 21`) for commands and authentication, plus short-lived **data connections** for listings and file contents. In **active FTP**, the server connects back to a client-supplied port (traditionally from source port `TCP 20`), which often collides with client firewalls; in **passive FTP**, the client initiates the data connection to a port the server opens. Classic FTP sends credentials and files in plaintext, so encrypted alternatives (such as SFTP or FTPS) replace it in production.

## WWW: World Wide Web

The **World Wide Web** is a hyperlinked system of resources identified by URLs and fetched over HTTP/HTTPS, running *on top of* the Internet (unlike email or FTP, which are separate applications). A URL specifies scheme, host, path, and optional query or fragment; DNS resolves only the hostname, and once the browser loads the HTML, additional requests fetch referenced stylesheets, scripts, and images.

## Cookies

A **cookie** is a small piece of state a server asks a browser to save (`Set-Cookie`) and send back on matching requests (`Cookie`), controlled by domain, path, and expiry. Cookies tie stateless HTTP requests into sessions (usually carrying an opaque session token rather than a password). Three attributes harden them: `Secure` (HTTPS only), `HttpOnly` (blocks JavaScript to limit XSS theft), and `SameSite` (`Lax`/`Strict`, mitigating CSRF); none replace server-side authorization checks.

## HTTP: Hypertext Transfer Protocol

**HTTP** is a stateless request-response protocol: each request carries an operation, target, headers, and optional body, and each response carries a status code, headers, and optional body. Because HTTP remembers nothing between requests on its own, apps layer sessions using cookies or tokens.

For HTTP/1.1, a start line and header lines are followed by a blank line and an optional body:

```http
GET /notes HTTP/1.1
Host: example.com
Accept: text/plain

```

```http
HTTP/1.1 200 OK
Content-Type: text/plain
Content-Length: 5

hello
```

`Content-Type` explains the representation format; `Content-Length` gives its byte length where applicable. **GET** retrieves, **HEAD** requests metadata without response content, **POST** submits for resource-specific processing, **PUT** creates/replaces target state, **PATCH** applies a partial update and **DELETE** removes a target association. **Safe** methods (`GET`, `HEAD`) are read-only; **idempotent** methods (`GET`, `HEAD`, `PUT`, `DELETE`) produce the same intended server state when repeated (crucial for retries), whereas `POST` is neither safe nor guaranteed idempotent, and `PATCH` is not guaranteed idempotent. Conditional caching headers such as `Cache-Control` and `ETag` avoid resending unchanged resources (`304`).

Common statuses cover success and redirects (**200** OK, **201** Created, **204** No Content, **301/302** redirects, **304** Not Modified) alongside client errors (**400** Bad Request, **401** Unauthorized for missing or invalid auth, **403** Forbidden for lacking permission, **404** Not Found, **409** Conflict, **429** Too Many Requests). Server failures include **500** Internal Server Error, **502** Bad Gateway, **503** Service Unavailable, and **504** Gateway Timeout. The status and headers are protocol metadata, not part of the displayed HTML body. **CORS** (Cross-Origin Resource Sharing) headers let servers explicitly relax the browser's same-origin policy for authorized web origins.

Connections can be reused rather than reopened for every exchange. Persistence does not make HTTP's request semantics stateful. **HTTPS** protects HTTP with **TLS**: during the handshake the server proves its identity via a CA-signed certificate, both peers derive a fresh shared secret (typically via ECDHE), and HTTP traffic then flows under fast symmetric AEAD encryption (such as AES-GCM). Plain HTTP has no such protection. For server-pushed or bidirectional browser updates, **Server-Sent Events (SSE)** stream one way over HTTP, while **WebSockets** upgrade an HTTP connection to a full-duplex message channel.

| Version | Transport | Key behavior |
| --- | --- | --- |
| HTTP/1.1 | TCP | Text headers, persistent connections; request-level head-of-line blocking on one connection |
| HTTP/2 | TCP | Binary framing, multiplexed streams, HPACK header compression; TCP loss still stalls all streams |
| HTTP/3 | QUIC over UDP | Multiplexed encrypted streams without TCP head-of-line blocking; faster setup and connection migration |

## Name space

A **name space** defines valid names and how they map to resources. While a flat space requires global uniqueness inside one pool, a **hierarchical** space delegates subtrees to separate administrators. Domain names read more specific from right to left (root → `com` → `example` → `www` in `www.example.com`), and a DNS **zone** is the slice managed by one administrative authority. Keep the role clear: a name identifies a resource rather than replacing its IP address or physical location.

## DNS: Domain Name System

**DNS** is the distributed hierarchical directory that maps domain names to records. Usually your client asks a **recursive resolver**, which does the heavy lifting via upstream **iterative queries** (following referrals from root → TLD → authoritative servers until getting a final answer). That keeps the browser from chasing every server itself.

**Trace: Follow an uncached DNS lookup.** All relevant caches miss. Root and TLD are grouped visually but are separate server roles. The resolver, not the browser, follows referrals.

1. **Recursive query: www.example.com A:** The host asks its configured resolver to obtain an answer or error.
2. **Root query → .com referral:** The root refers the resolver to .com name servers. It does not return every site's IP.
3. **.com query → domain referral:** A TLD server refers the resolver to authoritative servers for example.com.
4. **Authoritative query → A record:** The authoritative answer supplies the requested address, or another record/error to process.
5. **Answer, cached with DNS TTL:** The resolver returns the result. Cached answers or referrals skip steps in later lookups; TTL is a lifetime in seconds, not an IP hop limit.

Common record types include **A** (IPv4 address), **AAAA** (IPv6 address), **CNAME** (alias to another name, disallowed at a zone apex alongside `NS`/`MX`), and **MX** (mail exchangers with preference values). Others are **NS** (authoritative name servers for a delegated zone), **PTR** (reverse IP-to-name lookup), **TXT** (arbitrary text such as SPF/DKIM and domain verification), and **SOA** (zone authority metadata).

One name can return multiple addresses, and resolvers cache results for the record's **TTL** in seconds (distinct from IP's hop-limiting TTL). Ordinary DNS uses **UDP 53**, falling back to **TCP 53** for truncated replies or zone transfers. Root servers hand out referrals rather than storing every website's IP, and lookup alone neither authenticates the web server nor fetches the page.

## End-to-end flow: loading a URL in a browser

When you enter `https://example.com/notes`, the stack ties together every layer covered in these notes:

1. **Parse and cache check:** the browser extracts scheme, host and path, checks its HTTP cache, and resolves `example.com` through browser, OS, router and recursive-resolver DNS caches (falling back to root → TLD → authoritative servers if uncached).
2. **Transport and TLS:** the client opens a TCP connection to the resolved IP on port 443 via the 3-way handshake (local ARP resolves the default gateway's MAC on the LAN), then runs the TLS handshake to verify the certificate and establish symmetric session keys (HTTP/3 combines setup over QUIC/UDP).
3. **HTTP exchange:** the browser sends `GET /notes` over the encrypted channel, optionally through CDNs or load balancers, and receives the status code, headers and body.
4. **Render and follow-up:** the browser parses HTML/CSS/JS, triggers subresource requests over reused or pooled connections, executes scripts and paints the page.

## Telnet

**Telnet** (`TCP 23`) is a legacy remote-terminal protocol built on the Network Virtual Terminal model so different terminals share a common representation. Because it sends commands and credentials in plaintext, modern remote administration uses **SSH** (`TCP 22`) instead for encrypted authentication and sessions.

## ARPANET

**ARPANET** (first connected as a four-node packet-switching network in 1969) proved links could be shared dynamically via packets instead of dedicated phone circuits. Its switch from NCP to TCP/IP on **1 January 1983** launched modern internetworking (distinct from the later World Wide Web).

## X.25

**X.25** is a historical virtual-circuit packet-switching standard between user equipment (**DTE**) and network access equipment (**DCE**), running physical, LAPB, and packet layers. Its per-hop error recovery fit noisy legacy lines at high overhead, contrasting with IP's stateless datagrams.

## SNMP: Simple Network Management Protocol

**SNMP** lets a **manager** inspect or update metrics (described in a **MIB**) exposed by an **agent** on routers, switches, or hosts using `GET`/`SET` (UDP 161) and async trap alerts (UDP 162). Use **SNMPv3** for real authentication and encryption rather than older weak community strings.

## Voice over IP

**VoIP** digitizes voice into short packets carried over IP, typically via **RTP over UDP** so live audio never stalls waiting for retransmitted stale samples (with **SIP** handling call setup separately). Jitter buffers smooth uneven arrivals at the cost of added latency, and packets missing their playback deadline are dropped.

## RPC: Remote Procedure Call

**RPC** wraps remote network calls to look like local function calls: client stubs serialize arguments, the server invokes the procedure, and the reply travels back.

```text
Client call -> serialize -> network
Server      -> decode -> execute
Result      -> network -> caller
```

Unlike local calls, networks lose packets and fail partially: if a server commits an update and the reply vanishes, blind retries can execute twice, so request IDs, deduplication, and idempotent operations are essential.

## Firewall

A **firewall** enforces access policy across a network boundary, from simple **packet filters** checking IPs, protocols, and ports to **stateful firewalls** tracking active connections (for instance, allowing return traffic while blocking unsolicited database connections) and application-aware gateways inspecting payloads. Because firewalls span layers 3–7, grouping them here is purely for syllabus convenience; allowing a connection also neither encrypts it nor proves the payload is safe.

## Repeater

A **repeater** regenerates weakened signals at **layer 1** to extend physical cable reach. It has no awareness of MAC addresses, IP routes, or broadcast domains.

## Hub

A **hub** is a multiport layer-1 repeater that broadcasts incoming signals out every other port. In classic half-duplex Ethernet, all attached devices share one collision domain and bandwidth pool, making hubs mainly a historical contrast with switches.

## Bridge

A **bridge** operates at **layer 2**, connecting LAN segments and forwarding frames selectively by learning source MAC addresses. It splits collision domains per segment while keeping all segments inside the same broadcast domain.

## Switch

An **Ethernet switch** is a multiport layer-2 bridge that learns source MACs per port, forwards known unicasts directly, and floods unknown unicasts and broadcasts within the VLAN. Full-duplex ports eliminate hub-style collisions, though separating broadcast domains requires **VLANs** (and some layer-3 switches also perform IP routing).

## Router

A **router** operates at **layer 3**, consulting its routing table to forward IP packets across distinct networks while decrementing TTL and wrapping each packet in a new link frame. That changes the local MAC pair at every hop while leaving end-to-end IPs intact (absent NAT), and routers naturally split broadcast domains.

## Gateway

**Gateway** describes an entry/exit point between networks whose layer depends on its role. In host IP config, the **default gateway** is simply the local layer-3 router for remote traffic, whereas an **application gateway** translates between higher-level protocols or message formats (state which meaning you intend in an interview).

| Device | OSI layer | Forwarding unit | Splits collision? | Splits broadcast? |
| --- | --- | --- | --- | --- |
| Repeater | Layer 1 (physical) | Signals / bits | No | No |
| Hub | Layer 1 (physical) | Signals / bits | No | No |
| Bridge | Layer 2 (data link) | Frames (MAC) | Yes (per segment) | No |
| Switch (L2) | Layer 2 (data link) | Frames (MAC) | Yes (per port) | No (VLANs do) |
| Router | Layer 3 (network) | Packets (IP) | Yes | Yes |
| Gateway | Layer 3–7 (role-dependent) | Packets or app messages | Yes | Yes |

<details><summary>Check yourself: how do SMTP, IMAP and webmail fit together?</summary><p>SMTP pushes and relays mail between servers, IMAP syncs and manages a server-hosted mailbox, MIME describes non-text attachments and encodings, and webmail is simply a browser UI speaking HTTP/HTTPS to a provider that runs those mail protocols behind the scenes.</p></details>

Sources: [SMTP](https://www.rfc-editor.org/rfc/rfc5321.html), [POP3](https://www.rfc-editor.org/rfc/rfc1939.html), [IMAP4](https://www.rfc-editor.org/rfc/rfc9051.html), [MIME](https://www.rfc-editor.org/rfc/rfc2045.html), [FTP](https://www.rfc-editor.org/rfc/rfc959.html), [HTTP](https://www.rfc-editor.org/rfc/rfc9110.html), [cookies](https://www.rfc-editor.org/rfc/rfc6265.html), [DNS](https://www.rfc-editor.org/rfc/rfc1034.html), [Telnet](https://www.rfc-editor.org/rfc/rfc854.html), [ARPANET history](https://www.internetsociety.org/internet/history-internet/brief-history-internet/), [X.25](https://www.itu.int/rec/T-REC-X.25-199610-I/), [SNMP architecture](https://www.rfc-editor.org/rfc/rfc3411.html), [RTP for media](https://www.rfc-editor.org/rfc/rfc3550.html), [RPC](https://www.rfc-editor.org/rfc/rfc5531.html), [switches and routers](https://www.cloudflare.com/learning/network-layer/what-is-a-network-switch/).
