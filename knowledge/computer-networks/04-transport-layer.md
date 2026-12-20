# Transport layer

## Transport layer basics

The **transport layer** provides communication between application endpoints running on hosts. IP handles packet delivery toward a host; the transport protocol identifies the application endpoint and supplies its own communication service.

**TCP** provides a connection-oriented, reliable, ordered byte stream. **UDP** provides independent datagrams without a transport connection handshake or built-in delivery/order guarantees. TCP does not preserve application message boundaries; applications must delimit their own messages. Reliability means successful ordered delivery or eventual failure reporting, not delivery through every permanent network outage.

## Port numbers

A **port number** is a 16-bit value identifying a transport endpoint within a host. A server commonly listens on an agreed service port while a client uses an ephemeral source port. Ports range from 0 to 65,535; 0-1,023 are system/well-known assignments, 1,024-49,151 user/registered, and 49,152-65,535 dynamic/private in the IANA classification. Actual OS ephemeral allocation ranges can differ.

TCP and UDP have separate port namespaces: TCP 53 and UDP 53 are different endpoints. Common server defaults include HTTP TCP 80, HTTPS TCP 443, DNS UDP/TCP 53 and SMTP relay TCP 25. A port number suggests a service by convention; it does not prove which application is running.

## Socket addressing

A **socket address** combines a network address and port, such as `192.0.2.10:443`. For IPv6, brackets avoid ambiguity: `[2001:db8::10]:443`. A **socket** is the OS communication endpoint represented by an API handle, not just the numeric port.

A TCP connection is identified by source/destination IP addresses and source/destination ports within TCP. Thus one server port can serve many clients simultaneously. For example, clients `192.0.2.20:51000` and `192.0.2.21:51000` can both connect to `192.0.2.10:443` without being the same connection. A server accepts each connection from a listening socket and obtains a connected socket for that conversation.

## TCP header

The **TCP header** identifies the endpoints and carries sequencing, acknowledgement and control information. It is at least 20 bytes, with a maximum of 60 bytes when options are present.

```text
Source port | Destination port
Sequence number
Acknowledgement number
Data offset | Reserved | Flags | Window
Checksum | Urgent pointer
Options + padding, if present
```

**Sequence numbers count bytes**, not packet numbers. A segment at sequence 101 carrying 100 bytes covers 101-200; acknowledgement 201 means the next expected byte is 201. Cumulative ACKs confirm contiguous receipt, not that the application has completed its work. Missing bytes can be retransmitted and duplicate data identified by sequence range.

**Data offset** gives header length in 32-bit words. The advertised **window** supports receiver flow control. Ports are sixteen bits each; sequence and acknowledgement numbers are thirty-two bits each. The **checksum** covers the TCP segment plus an IP pseudo-header (selected IP fields, including the addresses); it is not cryptographic authentication. The urgent pointer is meaningful with URG; options carry negotiated capabilities such as **MSS** (maximum segment size, typically 1,460 bytes over a 1,500-byte Ethernet MTU with 20-byte IPv4 and TCP headers), **Window Scaling** (extending the 16-bit 64 KiB field), **SACK** (selective acknowledgement of out-of-order blocks) and **Timestamps**.

Important flags are **SYN** for synchronization, **ACK** to mark the acknowledgement field valid, **FIN** to close a sending direction and **RST** for reset/abort. **PSH** requests prompt handling, not an application record boundary; **URG** marks urgent-pointer use. ECN-related flags carry congestion signaling when used. SYN and FIN each consume a sequence number, while an ACK-only segment does not. Because TCP delivers bytes strictly in order, a single lost segment causes **head-of-line (HoL) blocking** for later bytes waiting behind it.

## Flow control and congestion control

**Flow control** protects the receiver by advertising how much buffer space remains (`rwnd`). **Congestion control** protects the network by adjusting the sender's congestion window (`cwnd`) in response to observed delivery and loss.

The smaller of the two limits data in flight: `min(rwnd, cwnd)`. If the receiver allows 16 KiB and the congestion window allows 10 KiB, the limit is 10 KiB; with 6 KiB unacknowledged, up to 4 KiB more may be sent.

Classic TCP congestion control follows **AIMD** (additive increase, multiplicative decrease):

- **Slow start:** `cwnd` begins small (for example 10 MSS in modern Linux) and grows by 1 MSS per ACK, roughly doubling every RTT until reaching `ssthresh` or hitting loss.
- **Congestion avoidance:** above `ssthresh`, `cwnd` rises linearly by roughly 1 MSS per RTT.
- **Fast retransmit and fast recovery:** three duplicate ACKs trigger immediate retransmission without waiting for a timeout; classic TCP Reno halves `ssthresh` and reduces `cwnd` instead of dropping back to 1 MSS.
- **Timeout:** severe loss sets `ssthresh = cwnd/2`, resets `cwnd` to 1 MSS and restarts slow start.

Modern Linux defaults to **CUBIC** (scaling with time since last loss for high-speed links), while **BBR** estimates bottleneck bandwidth and minimum RTT rather than relying strictly on loss. For tiny interactive writes, **Nagle's algorithm** coalesces small segments until an ACK arrives, which can interact badly with **delayed ACKs** and introduce latency (commonly disabled via `TCP_NODELAY`).

## TCP three-way handshake

The **three-way handshake** establishes TCP connection state and synchronizes both endpoints' initial sequence numbers. The client sends SYN with its initial number; the server responds with SYN+ACK, acknowledging the client and announcing its own number; the client acknowledges the server.

For initial numbers 100 and 500, the server sends ACK 101 and the client sends ACK 501 because each SYN consumes one sequence number. The third message confirms that the client received the server's sequence space; only two messages would leave that confirmation missing and make old duplicate initiations harder to distinguish.

**Trace: Synchronize both TCP sequence spaces.** A fresh connection with illustrative initial sequence numbers 100 and 500. SYN consumes one byte of sequence space.

1. **SYN  seq=100:** The client proposes its initial sequence number. It enters SYN-SENT.
2. **SYN+ACK  seq=500  ack=101:** The server acknowledges the client and proposes its own initial sequence number. It is in SYN-RECEIVED.
3. **ACK  seq=101  ack=501:** The final ACK confirms the server sequence space. Once received, the server can enter ESTABLISHED. This is transport synchronization, not TLS authentication.

This is transport synchronization, not encryption or user authentication. The final ACK can accompany application data. A lost handshake segment can be retried; a firewall, unavailable listener or unreachable path can prevent completion. To defend against **SYN floods** (forged SYNs exhausting the server's half-open backlog), servers commonly enable **SYN cookies**, encoding state into the initial sequence number instead of allocating memory before the final ACK arrives.

## TCP connection teardown and TIME_WAIT

Because TCP is full-duplex, each direction closes independently, yielding a **four-way handshake** in the general case: the active closer sends `FIN`, the peer replies `ACK` (leaving the connection **half-closed** so the peer can finish sending), the peer later sends its own `FIN`, and the initiator sends the final `ACK`.

After sending that final `ACK`, the active closer enters **`TIME_WAIT`** for **2 × MSL** (twice the maximum segment lifetime, often 60 seconds on Linux). `TIME_WAIT` serves two purposes: allowing retransmission of the final `ACK` if the peer resends its `FIN`, and letting delayed duplicate segments from the old connection expire before reusing the same IP/port 4-tuple.

## UDP: User Datagram Protocol

**UDP** sends application messages as independent datagrams. Its header is eight bytes: source port, destination port, length and checksum, each sixteen bits. Length includes the UDP header and payload. It preserves datagram boundaries, unlike TCP's byte stream.

UDP has no built-in retransmission, ordering, receiver flow control or TCP-style congestion control. A checksum detects some corruption but does not recover missing messages. It is optional in ordinary IPv4 UDP but generally required in IPv6 UDP, with limited standardized exceptions. Applications using UDP must implement any additional behavior they need.

DNS queries and real-time audio are common uses. Avoiding a connection handshake and avoiding delayed retransmission of stale audio can be useful, but UDP is not automatically faster or suitable for every application. The service requirements determine the choice. Modern protocols like **QUIC** (the transport behind HTTP/3) build multiplexed, reliable, encrypted streams atop UDP to evolve faster and eliminate TCP head-of-line blocking.

| Aspect | TCP | UDP |
| --- | --- | --- |
| Connection setup | 3-way handshake required | Connectionless |
| Delivery and ordering | Reliable, in-order byte stream | Best-effort, unordered datagrams |
| Message boundaries | Not preserved (stream) | Preserved per datagram |
| Base header size | 20 bytes (up to 60 with options) | 8 bytes |
| Flow and congestion control | Built in (`rwnd`, `cwnd`) | None built in |
| Typical uses | HTTP/1.1-2, SSH, SMTP, databases | DNS, VoIP/RTP, QUIC/HTTP/3, gaming |

## Data compression

**Data compression** represents information using fewer bits to reduce storage or transmission cost. A sender compresses and the receiver reconstructs the agreed representation. Compression consumes processing time, so smaller data does not guarantee lower end-to-end latency.

**Lossless compression** reconstructs the exact original data and suits text, programs and documents. Run-length encoding illustrates the idea: `AAAAABBB` can be represented as counts `5A3B`, provided both ends agree on the format. Real schemes handle more complex patterns. **Lossy compression** discards selected information for a smaller representation, as in many image/audio codecs, and cannot reproduce every original bit.

Already compressed or encrypted data may compress poorly. Compression changes representation; encryption hides content. These functions are grouped here for study but are not services TCP or UDP automatically apply.

## Cryptography

**Cryptography** uses mathematical constructions and keys to protect information. **Plaintext** is the original message; **ciphertext** is its encrypted representation. Encryption converts plaintext to ciphertext, and authorized decryption reconstructs the message.

The goals include confidentiality, integrity and authentication. Encryption alone does not necessarily provide all three. A cryptographic hash produces a one-way digest rather than reversible ciphertext; a plain hash sent with data can be replaced by an attacker who changes both. Keys and algorithms have different roles: a sound design does not rely on keeping its algorithm secret.

## Symmetric key cryptography

**Symmetric cryptography** uses a shared secret key for encryption/decryption. Both sides must obtain and protect that secret. It is efficient for bulk data, but distributing keys safely becomes a central problem as more participants communicate.

For example, two endpoints that already share a key can protect a large file using an **AEAD** (authenticated encryption with associated data) scheme such as **AES-GCM** or **ChaCha20-Poly1305**, supplying both confidentiality and integrity. (**HMAC** combines a cryptographic hash with a shared key for integrity/authentication alone.) Anyone obtaining that key may be able to read or forge traffic within the scheme's scope. Modern algorithms such as **AES** (128-bit blocks with 128-, 192- or 256-bit keys) are practical examples, replacing DES and deprecated 3DES; the next section explains DES for historical understanding, not as a recommended choice.

## DES: Data Encryption Standard

**DES** is a historical symmetric block cipher that processes **64-bit blocks** with an effective **56-bit key**. Its 64-bit key representation includes eight parity bits rather than 64 secret key bits. After an initial permutation, DES uses **16 Feistel rounds** and a final permutation.

Each round splits a block into halves. One half is combined with a round-key transformation involving expansion, XOR, substitution boxes and permutation, then the halves exchange roles. Decryption uses the same Feistel structure with round keys reversed. This combines substitution and rearrangement; it is not merely swapping characters.

DES's small key space permits practical exhaustive search. NIST withdrew DES in 2005, so it is unsuitable for protecting new systems. Knowing its block size, effective key length, round structure and limitation is sufficient here; memorizing substitution tables is not.

## Asymmetric key cryptography

**Asymmetric cryptography** uses a related public/private key pair. The public key can be distributed; the private key must stay secret. Appropriate schemes support public-key encryption, digital signatures or key establishment, but not every asymmetric algorithm supports every operation.

For encryption, a sender uses the recipient's public key and the recipient decrypts with the corresponding private key. A signature is created with a private key and verified with a public key to authenticate signed data. It should not be described simply as “encrypting with the private key.” Authenticating whose public key you obtained remains essential, typically via **digital certificates** issued by a trusted **Certificate Authority (CA)** inside a public key infrastructure (PKI). Asymmetric mechanisms often establish or protect symmetric keys rather than encrypting a large stream directly: **Diffie-Hellman (ECDHE)** lets two peers derive a fresh shared secret across an untrusted network, granting **perfect forward secrecy** so later compromise of a long-term key does not expose past sessions.

## RSA algorithm

**RSA** is a public-key construction based on arithmetic modulo a number formed from two large secret primes. In the textbook construction, choose primes `p,q`, compute `n=pq` and `phi=(p-1)(q-1)`. Choose `e` relatively prime to `phi`, then choose `d` so `ed = 1 mod phi`. The public key is `(n,e)`; the private exponent is `d`. Here `mod n` means the remainder after division by `n`.

For an integer message `0 <= m < n`, textbook encryption is `c = m^e mod n`; decryption is `m = c^d mod n`. A deliberately tiny example uses `p=3`, `q=11`, `n=33`, `phi=20`, `e=3`, `d=7`: message 4 encrypts to **31** because `4^3=64` and `64 mod 33=31`; 31 decrypts to **4**.

```text
p=3, q=11 -> n=33, phi=20
e=3, d=7 -> e*d mod phi = 1
m=4 -> 4^3 mod 33 = 31
c=31 -> 31^7 mod 33 = 4
```
These are deliberately insecure teaching values, not a usable encryption system.

These small numbers and raw deterministic operations are for learning only. Practical RSA needs large keys and a standardized secure encoding/padding scheme such as OAEP for encryption; signatures use their own encodings. “Factoring a small example is easy” does not describe the work factor of a properly chosen large modulus.

## Block transposition cipher

A **block transposition cipher** divides plaintext into fixed-size groups and rearranges the positions inside each group according to a key. It changes order rather than replacing each character with a different one.

For four-character blocks, let the key specify output positions **3,1,4,2**. Plaintext `TEAM` becomes `ATME`: take A, then T, then M, then E. Decryption applies the inverse rearrangement to recover `TEAM`. Incomplete final blocks need an agreed padding rule.

A pure transposition preserves character counts and exposes substantial structure, so it is a historical teaching cipher rather than secure modern encryption. It is also not the same as a modern block cipher such as DES, whose rounds combine several transformations.

<details><summary>Check yourself: what does ACK 201 establish?</summary><p>It cumulatively confirms transport receipt of bytes before 201 and identifies the next expected byte. It does not mean packet 201 exists, a database transaction was committed, or the communication is encrypted.</p></details>

Sources: [TCP header and handshake](https://www.rfc-editor.org/rfc/rfc9293.html), [UDP](https://www.rfc-editor.org/rfc/rfc768.html), [port registry](https://www.iana.org/assignments/service-names-port-numbers/), [DES specification](https://csrc.nist.gov/pubs/fips/46-3/final), [DES withdrawal](https://www.nist.gov/news-events/news/2005/06/nist-withdraws-outdated-data-encryption-standard), [RSA encodings and primitives](https://www.rfc-editor.org/rfc/rfc8017.html).
