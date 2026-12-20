# Application layer

The **application layer** defines network services and the meaning of messages exchanged by applications. This chapter also groups the syllabus's historical networks and network devices for reference. Their placement here does not mean a hub or router operates at OSI layer 7.

## Email

**Electronic mail** is a store-and-forward messaging service: a sender submits a message to a mail system, servers transfer it, and the recipient later accesses a mailbox. Sender and recipient do not need to be online simultaneously.

An address such as `lee@example.com` identifies a mailbox within a domain. A message contains headers such as From, To and Subject plus a body. User-facing headers and the delivery envelope have different roles: the envelope controls transport destinations, so a visible To header is not the complete delivery instruction.

The main path is **mail user agent → sending mail server → receiving mail server → recipient's client**. SMTP handles submission/transfer, while POP3 or IMAP handles mailbox access. MIME describes richer message content rather than replacing these transfer protocols.

**Trace: Separate mail transfer from mailbox access.** Illustrative desktop mail path. Webmail instead uses HTTP/HTTPS between browser and provider. Message representation can include MIME parts.

1. **Submit with SMTP:** The sender gives its submission server the envelope and message content.
2. **Relay using SMTP:** DNS MX information helps locate the recipient domain's mail server. Acceptance can precede reading.
3. **Store in the mailbox:** Store-and-forward mail does not require the recipient client to be online.
4. **Access with IMAP or POP3:** The recipient reads/synchronizes or downloads messages. This is distinct from sending mail.

## SMTP: Simple Mail Transfer Protocol

**SMTP** transfers mail by a command-response exchange, normally over TCP. A client identifies itself with EHLO, supplies an envelope sender with MAIL FROM, supplies recipients with RCPT TO, then submits content using DATA. The server replies with status codes indicating acceptance or failure.

Servers use DNS MX records to locate a domain's mail exchangers. TCP 25 is the conventional relay port; authenticated submission commonly uses 587, with protection negotiated as appropriate, or 465 for implicit TLS submission. SMTP is a **push/transfer** protocol, not the normal protocol for reading a mailbox. Acceptance by one relay does not prove the recipient has read the message.

## POP3: Post Office Protocol version 3

**POP3** lets a client retrieve messages from a server mailbox. It typically authenticates, lists/retrieves messages and optionally marks messages for deletion, with changes finalized according to the session protocol. Conventional ports are TCP 110 or 995 with implicit TLS.

It suits simple download-oriented access. Clients can leave copies on the server, so POP3 does not inherently require deleting every downloaded message. It offers less rich server-side folder/flag synchronization than IMAP, making it less natural for keeping several devices' mailbox views aligned.

## IMAP4: Internet Message Access Protocol

**IMAP4** lets a client access and manage messages primarily stored on a server. It supports folders/mailboxes, message flags, selective retrieval and server-side searching. Multiple clients can synchronize views of the same mailbox rather than treating every message as a separate local download.

Conventional ports are TCP 143 or 993 with implicit TLS. A client may cache messages for offline work and synchronize later; “stored on the server” does not mean no local copies exist. IMAP retrieves/manages mail, while sending still normally uses a submission service such as SMTP.

## MIME: Multipurpose Internet Mail Extensions

**MIME** extends message representation so email can carry different character sets, non-text data and multiple body parts. It supplies metadata such as `Content-Type` and `Content-Transfer-Encoding` and defines multipart boundaries separating an attachment from other content.

For example, one message can contain a text part and a PDF attachment encoded for transport. Base64 is a representation used to carry binary data through text-oriented paths; it is **not encryption** and anyone receiving it can decode it. MIME describes what the content is and how it is represented, not who may read it.

## Web-based mail

**Web-based mail** provides a mailbox interface through a browser. The browser uses HTTP/HTTPS to talk to the provider's web application, which stores or accesses mail and carries out mail operations on the user's behalf.

The provider still uses mail protocols for exchanging messages with other mail systems. A browser send button therefore does not mean ordinary web pages speak SMTP directly to every recipient's server. Webmail describes the user's access interface; SMTP, IMAP and POP describe different mail-system communication roles.

## FTP: File Transfer Protocol

**FTP** transfers files using a persistent control connection and separate data connections. The control connection normally uses TCP 21 for commands such as authentication, listing and transfer requests. A data connection carries a listing or file contents.

In **active FTP**, the server initiates the data connection to an address/port supplied by the client; server TCP 20 is the traditional default source for active data. In **passive FTP**, the server supplies a listening data port and the client connects to it. This matters when firewalls restrict inbound connections.

Classic FTP sends credentials and data without encryption. Protected variants and other file-transfer protocols must not be assumed to be the same protocol just because they move files. FTP is a file-transfer service, not a distributed filesystem that makes every remote operation identical to a local one.

## WWW: World Wide Web

The **World Wide Web** is a system of linked resources identified by URLs and accessed using web protocols, principally HTTP/HTTPS. A browser requests resources and renders documents; hyperlinks connect one resource to another.

The Internet is the underlying network of networks, while the Web is one application system using it. Email and FTP are not simply web pages. A URL identifies a scheme, host and resource path, with optional components such as a query and fragment. DNS resolves the hostname; it does not look up an entire URL path. A page can reference further resources, creating additional requests.

## Cookies

A **cookie** is a small item of state a server asks a browser to store and send with later matching requests. The server uses `Set-Cookie` in a response; the browser uses `Cookie` in eligible requests. Domain/path rules and expiration affect when it is sent.

Cookies let an application connect otherwise independent HTTP requests, for example by carrying an opaque session identifier referring to server-side login state. Cookies need not contain the user's password, and not every cookie is a login session. `Secure` restricts transmission to HTTPS contexts, `HttpOnly` blocks JavaScript access (reducing XSS theft), and `SameSite` (`Lax`/`Strict`) restricts cross-site sending (mitigating CSRF). These help protect a credential but do not replace server-side authorization checks.

## HTTP: Hypertext Transfer Protocol

**HTTP** is a request-response application protocol for interacting with resources. A request specifies an operation and target plus headers and sometimes a body; the response supplies a status, headers and sometimes content. HTTP is stateless in the sense that the protocol does not inherently remember a user's conversation between requests. Applications add state using mechanisms such as cookies and sessions.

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

Common statuses include **200** OK, **201** Created, **204** No Content, **301/302** redirects, **304** Not Modified, **400** Bad Request, **401** Unauthorized (missing/invalid authentication), **403** Forbidden (authenticated or known client lacks permission), **404** Not Found, **409** Conflict, **429** Too Many Requests, **500** Internal Server Error, **502** Bad Gateway, **503** Service Unavailable and **504** Gateway Timeout. The status and headers are protocol metadata, not part of the displayed HTML body. **CORS** (Cross-Origin Resource Sharing) headers allow servers to selectively relax the browser's same-origin policy for authorized web origins.

Connections can be reused rather than reopened for every exchange; persistence does not make HTTP's request semantics stateful. **HTTPS** protects HTTP with **TLS**: during the handshake the server proves its identity with a CA-signed certificate, both peers derive a fresh shared secret (typically via ECDHE), and HTTP traffic then flows under fast symmetric AEAD encryption (such as AES-GCM). Plain HTTP has no such protection. For server-pushed or bidirectional browser updates, **Server-Sent Events (SSE)** stream one way over HTTP, while **WebSockets** upgrade an HTTP connection to a full-duplex message channel.

| Version | Transport | Key behavior |
| --- | --- | --- |
| HTTP/1.1 | TCP | Text headers, persistent connections; request-level head-of-line blocking on one connection |
| HTTP/2 | TCP | Binary framing, multiplexed streams, HPACK header compression; TCP loss still stalls all streams |
| HTTP/3 | QUIC over UDP | Multiplexed encrypted streams without TCP head-of-line blocking; faster setup and connection migration |

## Name space

A **name space** is the set of valid names and the rules assigning them to objects. A flat scheme requires uniqueness across one scope; a hierarchical scheme divides responsibility into parts so different administrators can manage different subtrees.

Internet domain names form a hierarchy: the root, top-level names such as `com`, and lower labels such as `example` and `www`. In `www.example.com`, labels become more specific moving left. A domain is a subtree; a DNS **zone** is an administratively served portion that can delegate subtrees. A name is an identifier, not itself the machine's current physical location or IP address.

## DNS: Domain Name System

**DNS** is the distributed hierarchical system for storing and retrieving domain-name records. A client usually asks a recursive resolver; when necessary the resolver follows referrals from root to top-level-domain servers to an authoritative server.

A **recursive query** asks for a final answer/error on the requester's behalf. An **iterative query** accepts an answer or referral, allowing the requester to continue. The recursive resolver normally performs the upstream iterative work; the browser does not have to contact every server itself.

**Trace: Follow an uncached DNS lookup.** All relevant caches miss. Root and TLD are grouped visually but are separate server roles. The resolver, not the browser, follows referrals.

1. **Recursive query: www.example.com A:** The host asks its configured resolver to obtain an answer or error.
2. **Root query → .com referral:** The root refers the resolver to .com name servers. It does not return every site's IP.
3. **.com query → domain referral:** A TLD server refers the resolver to authoritative servers for example.com.
4. **Authoritative query → A record:** The authoritative answer supplies the requested address, or another record/error to process.
5. **Answer, cached with DNS TTL:** The resolver returns the result. Cached answers or referrals skip steps in later lookups; TTL is a lifetime in seconds, not an IP hop limit.

**A** records supply IPv4 addresses, **AAAA** IPv6 addresses, **CNAME** an alias to another name (not placed at a zone apex alongside `NS`/`MX`), **MX** a domain's mail exchanger names with preference values, **NS** authoritative name servers for a delegated zone, **PTR** reverse IP-to-name lookup, **TXT** arbitrary text (such as SPF/DKIM and domain verification), and **SOA** zone authority metadata. One name can have several addresses. Caches retain records for their **TTL**, measured in seconds; this cache lifetime is different from IP's hop-limiting TTL.

Ordinary DNS uses UDP 53 and also TCP 53, including fallback when a response is truncated. A root server need not know every website's address: it can return a referral. Name resolution locates records; it does not by itself authenticate a web server or fetch the page content.

## End-to-end flow: loading a URL in a browser

Entering `https://example.com/notes` ties together every layer covered in these notes:

1. **Parse and cache check:** the browser extracts scheme, host and path, checks its HTTP cache, and resolves `example.com` via browser, OS, router and recursive-resolver DNS caches (falling back to root → TLD → authoritative servers on cache misses).
2. **Transport and TLS:** the client opens a TCP connection to the resolved IP on port 443 using the 3-way handshake (local ARP resolves the default gateway's MAC on the LAN), then runs the TLS handshake to verify the certificate and derive symmetric session keys (HTTP/3 combines setup over QUIC/UDP).
3. **HTTP exchange:** the browser issues `GET /notes` over the encrypted channel, optionally traversing CDNs or load balancers, and receives the status code, headers and body.
4. **Render and follow-up:** the browser parses HTML/CSS/JS, requests subresources across reused or pooled connections, executes scripts and paints the page.

## Telnet

**Telnet** is a remote-terminal protocol, conventionally using TCP 23. It carries terminal data and negotiates options so a client can interact with a command environment on another host. Its Network Virtual Terminal model provides a common representation across different terminals.

Classic Telnet does not encrypt credentials or session contents. It is therefore a historical reference rather than a suitable default for remote administration over untrusted networks; modern systems rely on **SSH** (TCP 22) for encrypted remote shells. The important distinction is between providing remote-terminal interaction and securing that interaction; a protocol can do the former without the latter.

## ARPANET

**ARPANET** was a research packet-switching network funded by ARPA and a major predecessor of the Internet. Its initial four-node network was connected in 1969. It demonstrated sharing communication links through packets instead of requiring a dedicated circuit per conversation.

Early host communication used NCP. ARPANET's transition to TCP/IP on **1 January 1983** was an important step toward internetworking different networks. ARPANET was neither the World Wide Web nor the entire present-day Internet. The historical lesson is the shift from connecting hosts on one network to interconnecting networks using a common protocol architecture.

## X.25

**X.25** is a historical packet-switched networking standard defining communication between user equipment (**DTE**) and a packet network's access equipment (**DCE**). It provides virtual-circuit service, with logical channel identifiers connecting packets to an established logical conversation.

Its traditional stack includes a physical interface, LAPB link procedures and a packet layer. Link-level error recovery and flow control suited the less reliable lines of its era but added overhead. A virtual circuit can be switched or provisioned persistently; it is not a dedicated physical wire. X.25 illustrates connection-oriented packet switching, unlike IP's basic independent-datagram service.

## SNMP: Simple Network Management Protocol

**SNMP** lets management software inspect and, where permitted, change information exposed by managed devices. A **manager** communicates with an **agent** on a router, switch or host. A **Management Information Base (MIB)** describes managed objects identified by object identifiers, such as an interface counter.

GET reads values; SET changes writable values; related operations retrieve groups or successive objects. Devices can send notifications such as traps instead of waiting to be polled. Conventional SNMP requests use UDP 161 and notifications use UDP 162. Older versions' community strings provide weak protection; SNMPv3 adds authentication/privacy capabilities. Monitoring an interface counter is not the same as forwarding application traffic.

## Voice over IP

**VoIP** carries voice as packetized data over IP networks. The sender samples sound, encodes/compresses it with a codec, puts short intervals into packets and sends them. The receiver buffers, reorders as appropriate and plays audio at a steady pace.

Delay and **jitter** affect conversation quality. A jitter buffer smooths uneven arrivals but adds waiting; a packet arriving after its playback deadline may be useless. Media commonly uses RTP over UDP so fresh samples need not wait behind retransmission of stale ones. RTP sequence numbers and timestamps aid playback; they do not guarantee delivery. Signaling, often SIP, sets up the call separately from the media stream.

## RPC: Remote Procedure Call

**RPC** lets a program request execution of an operation in another process, often on another machine, using an interface resembling a function call. Client-side code serializes arguments into a message; server-side code decodes them, invokes the operation and returns a result or error.

```text
Client call -> serialize -> network
Server      -> decode -> execute
Result      -> network -> caller
```

The resemblance to a local call has limits. Network delay, partial failure and lost replies matter. If a server completes an update but its reply disappears, blindly retrying can repeat the operation. Request identifiers, deduplication and idempotent operations help manage this ambiguity; “remote” does not automatically imply exactly-once execution.

## Firewall

A **firewall** enforces policy on traffic entering, leaving or crossing a boundary. A packet filter can examine addresses, protocols and ports; a stateful firewall tracks conversations; application-aware systems can apply higher-level rules where they can inspect the content.

For example, a rule might allow established reply traffic but deny unsolicited inbound connections to a database. A firewall is not encryption, and allowing a connection does not prove its data is trustworthy. Firewalls can operate across several layers; their inclusion in this chapter does not make them exclusively application-layer devices.

## Repeater

A **repeater** regenerates a signal to extend a link's usable reach. It works primarily at the physical layer and does not learn MAC addresses, inspect IP routes or isolate broadcast domains. Regenerating digital symbols is different from deciding which logical destination should receive a frame.

## Hub

A **hub** is essentially a multiport repeater. Signals arriving on one port are repeated to the other ports, so attached devices share the medium and its collision domain in classic half-duplex Ethernet. A hub neither learns destinations nor creates a separate bandwidth allocation for every communicating pair. It is mainly a historical contrast with a switch.

## Bridge

A **bridge** joins LAN segments and filters/forwards frames using MAC addresses. It learns source locations and can avoid forwarding a frame onto a segment that already contains its destination. It operates mainly at the data link layer, not by selecting remote IP networks. Bridging can separate shared collision segments while leaving them in one broadcast domain.

## Switch

An ordinary **Ethernet switch** is a multiport bridge. It learns source MAC addresses on ports and forwards known destination unicasts selectively. Unknown unicasts and broadcasts are flooded to other forwarding ports in the relevant VLAN.

Full-duplex switched ports avoid the shared-medium collisions of a hub. A switch does not divide broadcast domains by default; separate VLANs can do that. Some products also route at layer 3, so describe the function in use rather than assuming every device labeled switch has identical capabilities.

## Router

A **router** forwards network-layer packets between networks using a routing/forwarding table. It selects a next hop, reduces the hop budget and places the packet into a frame for the outgoing link. The next-link MAC pair normally changes while the end-to-end IP pair remains, absent translation.

A host's default gateway is commonly its local router. Routers normally separate local broadcast domains. Unlike a bridge, a router uses logical network addressing to connect networks rather than merely extending one bridged LAN.

## Gateway

A **gateway** is an entry/exit point between systems or networks, and the term can also describe a protocol-translating intermediary. A **default gateway** in host IP configuration normally means the next-hop router for destinations without a more-specific route.

An application gateway might translate between message formats or protocols, a broader job than ordinary IP forwarding. “Gateway” is therefore a role-dependent term rather than a device permanently assigned to one OSI layer. State whether you mean a default router or a translator when answering an interview question.

| Device | OSI layer | Forwarding unit | Splits collision? | Splits broadcast? |
| --- | --- | --- | --- | --- |
| Repeater | Layer 1 (physical) | Signals / bits | No | No |
| Hub | Layer 1 (physical) | Signals / bits | No | No |
| Bridge | Layer 2 (data link) | Frames (MAC) | Yes (per segment) | No |
| Switch (L2) | Layer 2 (data link) | Frames (MAC) | Yes (per port) | No (VLANs do) |
| Router | Layer 3 (network) | Packets (IP) | Yes | Yes |
| Gateway | Layer 3-7 (role-dependent) | Packets or app messages | Yes | Yes |

<details><summary>Check yourself: how do SMTP, IMAP and webmail fit together?</summary><p>SMTP submits/transfers mail. IMAP accesses and synchronizes a server mailbox. Webmail is a browser interface using HTTP/HTTPS to a provider that performs mail-system operations behind that interface. MIME describes message content rather than transporting it.</p></details>

Sources: [SMTP](https://www.rfc-editor.org/rfc/rfc5321.html), [POP3](https://www.rfc-editor.org/rfc/rfc1939.html), [IMAP4](https://www.rfc-editor.org/rfc/rfc9051.html), [MIME](https://www.rfc-editor.org/rfc/rfc2045.html), [FTP](https://www.rfc-editor.org/rfc/rfc959.html), [HTTP](https://www.rfc-editor.org/rfc/rfc9110.html), [cookies](https://www.rfc-editor.org/rfc/rfc6265.html), [DNS](https://www.rfc-editor.org/rfc/rfc1034.html), [Telnet](https://www.rfc-editor.org/rfc/rfc854.html), [ARPANET history](https://www.internetsociety.org/internet/history-internet/brief-history-internet/), [X.25](https://www.itu.int/rec/T-REC-X.25-199610-I/), [SNMP architecture](https://www.rfc-editor.org/rfc/rfc3411.html), [RTP for media](https://www.rfc-editor.org/rfc/rfc3550.html), [RPC](https://www.rfc-editor.org/rfc/rfc5531.html), [switches and routers](https://www.cloudflare.com/learning/network-layer/what-is-a-network-switch/).
