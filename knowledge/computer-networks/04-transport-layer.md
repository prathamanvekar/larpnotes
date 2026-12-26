# Transport layer

## Transport layer basics

The **transport layer** delivers data between specific applications on different hosts: IP routes a packet to the right machine, and **port numbers** direct it to the right socket. **TCP** provides a reliable, ordered byte stream over a connection, whereas **UDP** sends independent datagrams with no handshake or delivery guarantee.

Because TCP is a byte stream, it has no message boundaries: writing 3 bytes then 5 bytes can arrive as a single 8-byte read, so apps add length prefixes or delimiters. Also remember that a TCP ACK confirms receipt by the peer's *OS stack*, not that the application processed it.

## Port numbers

A **port number** is a 16-bit value (`0`–`65,535`) identifying an application endpoint on a host: servers typically listen on fixed service ports while clients pick temporary (ephemeral) source ports. IANA divides ports into well-known/system (`0`–`1,023`), registered/user (`1,024`–`49,151`), and dynamic/private (`49,152`–`65,535`), though OSes may choose their own ephemeral range.

TCP and UDP keep separate port spaces, so TCP 53 and UDP 53 are independent endpoints. Common defaults include HTTP (`TCP 80`), HTTPS (`TCP 443`), DNS (`UDP/TCP 53`), and SMTP relay (`TCP 25`), though a port signals convention rather than guaranteeing which program is actually listening.

## Socket addressing

A **socket address** pairs an IP with a port (`192.0.2.10:443`, or `[2001:db8::10]:443` for IPv6), while a **socket** is the OS API handle behind that endpoint. Every TCP connection is uniquely identified by its **4-tuple** `(src IP, src port, dst IP, dst port)`, letting one server port juggle thousands of clients at once. For example, `192.0.2.20:51000` and `192.0.2.21:51000` can both talk to `192.0.2.10:443` on separate connected sockets spawned from the same listening socket.

## TCP header

The **TCP header** starts at 20 bytes and grows up to 60 bytes with options, carrying endpoint ports, sequencing, flow control, and flags:

```text
Source port | Destination port
Sequence number
Acknowledgement number
Data offset | Reserved | Flags | Window
Checksum | Urgent pointer
Options + padding, if present
```

- **Sequence & Acknowledgment Numbers (32 bits each):** TCP numbers *bytes*, not segments. A segment at sequence `101` carrying 100 bytes covers bytes `101`–`200`, so `ACK 201` cumulatively confirms receipt of everything up through `200` and asks for `201` next (enabling retransmission and duplicate detection).
- **Ports (16 bits each), Data Offset & Window:** source and destination ports identify the sockets, Data Offset counts header length in 32-bit words, and Window advertises available receiver buffer space for flow control.
- **Checksum (16 bits) & Urgent Pointer:** the checksum covers the TCP segment plus an IP pseudo-header to catch accidental corruption (not tampering or authentication), and the urgent pointer applies only when `URG` is set.
- **Options:** negotiate extras such as **MSS** (commonly 1,460 bytes over a 1,500-byte Ethernet MTU with 20-byte IPv4 and TCP headers), **Window Scaling** (expanding the 16-bit 64 KiB window), **SACK** (acknowledging out-of-order blocks), and **Timestamps**.
- **Control Flags:** **SYN** initializes sequence numbers, **ACK** marks the acknowledgment field valid, **FIN** closes a sending direction, **RST** aborts a connection, **PSH** asks for prompt delivery (without creating message boundaries), **URG** activates the urgent pointer, and ECN flags signal congestion.

`SYN` and `FIN` each consume one sequence number, whereas pure `ACK` segments do not. Because TCP delivers bytes strictly in order, a single lost segment causes **head-of-line (HoL) blocking** for later bytes waiting behind it.

## Flow control and congestion control

**Flow control** protects the *receiver* by advertising free buffer space (`rwnd`), whereas **congestion control** protects the *network* by adjusting the sender's congestion window (`cwnd`). In-flight data cannot exceed `min(rwnd, cwnd)`: if `rwnd = 16 KiB` and `cwnd = 10 KiB`, the cap is `10 KiB`, leaving `4 KiB` usable while `6 KiB` remains unacknowledged.

Classic TCP congestion control follows **AIMD** (additive increase, multiplicative decrease):

- **Slow start:** `cwnd` starts small (for example 10 MSS in modern Linux) and grows by 1 MSS per ACK, roughly doubling every RTT until reaching `ssthresh` or observing loss.
- **Congestion avoidance:** above `ssthresh`, `cwnd` grows linearly by roughly 1 MSS per RTT.
- **Fast retransmit and fast recovery:** three duplicate ACKs trigger immediate retransmission without waiting for a timeout; classic TCP Reno halves `ssthresh` and cuts `cwnd` instead of resetting to 1 MSS.
- **Timeout:** severe loss sets `ssthresh = cwnd/2`, drops `cwnd` to 1 MSS and restarts slow start.

Modern Linux defaults to **CUBIC** (scaling with time since last loss for high-speed links), while **BBR** estimates bottleneck bandwidth and minimum RTT instead of relying purely on loss. For tiny interactive writes, **Nagle's algorithm** coalesces small segments until an ACK arrives, which can interact badly with **delayed ACKs** and add latency (commonly disabled via `TCP_NODELAY`).

## TCP three-way handshake

The **three-way handshake** initializes connection state and both endpoints' initial sequence numbers: client sends `SYN`, server replies `SYN+ACK` (acknowledging the client and sending its own ISN), and client replies `ACK`.

With ISNs `100` and `500`, the server sends `ACK 101` and the client sends `ACK 501` because each `SYN` consumes one sequence number. That third message confirms the client actually heard the server's sequence space; a two-way handshake could not rule out stale duplicate `SYN` packets cleanly.

**Trace: Synchronize both TCP sequence spaces.** A fresh connection with illustrative initial sequence numbers 100 and 500. SYN consumes one byte of sequence space.

1. **SYN  seq=100:** The client proposes its initial sequence number. It enters SYN-SENT.
2. **SYN+ACK  seq=500  ack=101:** The server acknowledges the client and proposes its own initial sequence number. It is in SYN-RECEIVED.
3. **ACK  seq=101  ack=501:** The final ACK confirms the server sequence space. Once received, the server can enter ESTABLISHED. This is transport synchronization, not TLS authentication.

Note that the handshake establishes transport synchronization, not encryption or user identity. Its final `ACK` may already carry application data, lost handshake packets are retried, and firewalls or closed ports prevent completion. To stop **SYN floods** from filling the half-open backlog with forged `SYN`s, servers commonly use **SYN cookies**, encoding connection state inside the initial sequence number until the final `ACK` arrives.

## TCP connection teardown and TIME_WAIT

Because TCP is full-duplex, each direction closes independently, taking a **four-way handshake** in the general case. The initiator sends `FIN` and the peer replies `ACK` (leaving the connection **half-closed** so the peer can finish sending); the peer later sends its own `FIN`, and the initiator returns the final `ACK`.

After sending that final `ACK`, the active closer enters **`TIME_WAIT`** for **2 × MSL** (twice the maximum segment lifetime, often 60 seconds on Linux). `TIME_WAIT` serves two purposes: it lets the endpoint retransmit the final `ACK` if the peer resends its `FIN`, and it lets delayed duplicate segments from the old connection expire before the same IP/port 4-tuple is reused.

## UDP: User Datagram Protocol

**UDP** sends independent datagrams with an 8-byte header made of four 16-bit fields: source port, destination port, length (header plus payload), and checksum. Unlike TCP's byte stream, UDP preserves message boundaries, and its checksum is optional on IPv4 but generally required on IPv6.

UDP skips connection setup, retransmissions, ordering, flow control, and congestion control, leaving any needed guarantees to the application. That lightweight model suits DNS queries and live audio, where waiting to retransmit stale packets hurts more than occasional loss, though UDP is not automatically faster for every workload. Modern protocols like **QUIC** (powering HTTP/3) build reliable, multiplexed, encrypted streams on top of UDP to eliminate TCP head-of-line blocking and evolve faster.

| Aspect | TCP | UDP |
| --- | --- | --- |
| Connection setup | 3-way handshake required | Connectionless |
| Delivery and ordering | Reliable, in-order byte stream | Best-effort, unordered datagrams |
| Message boundaries | Not preserved (stream) | Preserved per datagram |
| Base header size | 20 bytes (up to 60 with options) | 8 bytes |
| Flow and congestion control | Built in (`rwnd`, `cwnd`) | None built in |
| Typical uses | HTTP/1.1–2, SSH, SMTP, databases | DNS, VoIP/RTP, QUIC/HTTP/3, gaming |

## Data compression

**Data compression** encodes data in fewer bits to save storage or bandwidth (though CPU overhead means smaller payloads do not always cut end-to-end delay). **Lossless compression** restores the exact original bits for text and code (like run-length encoding `AAAAABBB` → `5A3B`), while **lossy compression** drops less noticeable detail in audio and images to shrink files further. Already-compressed or encrypted data rarely compresses well, and neither compression nor encryption happens automatically inside TCP or UDP.

## Cryptography

**Cryptography** protects data with math and secret keys: encryption turns **plaintext** into **ciphertext**, while authorized decryption reverses it (a secure system protects its *keys*, never relying on hiding the algorithm). Its goals (confidentiality, integrity, authentication) are distinct: a plain hash sent beside data detects nothing against an attacker who alters both.

## Symmetric key cryptography

**Symmetric cryptography** encrypts and decrypts using one shared secret key. It is fast enough for bulk traffic, though safely distributing unique keys becomes harder as the number of participants grows.

Once two peers share a key, they typically protect traffic with an **AEAD** cipher such as **AES-GCM** or **ChaCha20-Poly1305** for combined confidentiality and integrity (while **HMAC** pairs a hash with a shared key for integrity and authentication alone). Anyone holding that key can read or forge messages, so key secrecy is everything. Modern systems use **AES** (128-bit blocks with 128-, 192-, or 256-bit keys), replacing DES and deprecated 3DES.

## DES: Data Encryption Standard

**DES** is a historical symmetric block cipher operating on **64-bit blocks** with an effective **56-bit key** (its 64-bit representation reserves 8 bits for parity). After an initial permutation, it runs **16 Feistel rounds** and a final permutation. Each round transforms one half with expansion, XOR with a round key, substitution boxes, and permutation before swapping halves, so decryption reuses the exact same structure with round keys reversed.

Because a 56-bit key space can be brute-forced easily on modern hardware, NIST withdrew DES in 2005. For interviews, know its block size, effective key length, Feistel round structure, and why it was retired rather than memorizing its S-boxes.

## Asymmetric key cryptography

**Asymmetric cryptography** uses a mathematically linked **public/private key pair**: the public key can be shared openly, while the private key stays strictly secret. Different algorithms support encryption, digital signatures, or key agreement (not every scheme supports all three).

For encryption, a sender locks data with the recipient's **public key** so only the recipient's **private key** can decrypt it. For signatures, the signer signs with their **private key** and anyone verifies with their **public key** (avoid describing signing simply as "encrypting with the private key"). Because attackers could substitute a fake public key, **digital certificates** from a trusted **Certificate Authority (CA)** bind keys to identities in a PKI. In practice, protocols pair asymmetric setup with fast symmetric bulk encryption: **ECDHE (ephemeral Diffie-Hellman)** negotiates a fresh shared secret per session, providing **perfect forward secrecy** so a leaked long-term key cannot decrypt past recordings.

## RSA algorithm

**RSA** builds public-key math on modular arithmetic with two large secret primes. In the textbook construction, choose primes `p` and `q`, compute `n = pq` and `phi = (p - 1)(q - 1)`, pick `e` coprime to `phi`, and find `d` such that `ed = 1 mod phi`. The public key is `(n, e)` and the private exponent is `d`, where `mod n` takes the remainder after dividing by `n`.

For an integer message `0 <= m < n`, textbook encryption computes `c = m^e mod n` and decryption computes `m = c^d mod n`. In a tiny learning example with `p=3`, `q=11`, `n=33`, `phi=20`, `e=3`, and `d=7`, message `4` encrypts to **31** (`4^3 = 64`, `64 mod 33 = 31`), and `31` decrypts back to **`4`**.

```text
p=3, q=11 -> n=33, phi=20
e=3, d=7 -> e*d mod phi = 1
m=4 -> 4^3 mod 33 = 31
c=31 -> 31^7 mod 33 = 4
```
These are deliberately insecure teaching values, not a usable encryption system.

Real deployments never use small numbers or raw unpadded RSA: production RSA requires large moduli plus standardized padding (such as OAEP for encryption and separate encodings for signatures), where factoring `n` is computationally infeasible.

## Block transposition cipher

A **block transposition cipher** splits plaintext into fixed-size blocks and rearranges character positions inside each block according to a key, changing order without substituting characters. Using 4-character blocks and output positions **`3,1,4,2`**, plaintext `TEAM` becomes `ATME` (reversing the permutation recovers `TEAM`, and short final blocks require padding). Because pure transposition preserves letter frequencies and much of the original structure, it serves only as a historical teaching cipher, unlike modern ciphers such as DES that combine substitution and permutation across multiple rounds.

<details><summary>Check yourself: what does ACK 201 establish?</summary><p>It confirms cumulatively that the peer's TCP stack received every byte up to 200 and expects byte 201 next. It does not guarantee packet 201 exists, that the application processed the data, or that the connection is encrypted.</p></details>

Sources: [TCP header and handshake](https://www.rfc-editor.org/rfc/rfc9293.html), [UDP](https://www.rfc-editor.org/rfc/rfc768.html), [port registry](https://www.iana.org/assignments/service-names-port-numbers/), [DES specification](https://csrc.nist.gov/pubs/fips/46-3/final), [DES withdrawal](https://www.nist.gov/news-events/news/2005/06/nist-withdraws-outdated-data-encryption-standard), [RSA encodings and primitives](https://www.rfc-editor.org/rfc/rfc8017.html).
