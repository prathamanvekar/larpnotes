### Transport layer basics

The **transport layer** provides communication between application endpoints running on hosts. IP handles packet delivery toward a host. The transport protocol identifies the application endpoint and provides its own communication service.

**Transmission Control Protocol (TCP)** provides a reliable, ordered stream of bytes over a connection. **UDP** sends independent datagrams without a connection handshake. It does not guarantee delivery or order.

TCP does not preserve message boundaries. If a sender writes 3 bytes and then 5 bytes, one read can return all 8 bytes. Applications use a length field or a delimiter to separate messages. A TCP acknowledgement confirms receipt by the peer's TCP stack. It does not confirm that the application processed the message. A permanent outage can still cause the connection to fail.

### Port numbers

A **port number** is a 16-bit value identifying a transport endpoint within a host. A server commonly listens on an agreed service port while a client uses a temporary (ephemeral) source port. Ports range from 0 to 65,535; 0-1,023 are system/well-known assignments, 1,024-49,151 user/registered, and 49,152-65,535 dynamic/private in the IANA classification. The operating system can use a different range for temporary ports.

TCP and UDP have separate port namespaces: TCP 53 and UDP 53 are different endpoints. Common server defaults include HTTP TCP 80, HTTPS TCP 443, DNS UDP/TCP 53 and SMTP relay TCP 25. A port number indicates the expected service by convention. It does not prove which application is running.

### Socket addressing

A **socket address** combines a network address and port, such as `192.0.2.10:443`. For IPv6, brackets make the address and port boundaries clear: `[2001:db8::10]:443`. A **socket** is the OS communication endpoint represented by an API handle, not just the numeric port.

A TCP connection is identified by the source and destination IP addresses and the source and destination ports within TCP. Thus one server port can serve many clients at the same time. For example, clients `192.0.2.20:51000` and `192.0.2.21:51000` can both connect to `192.0.2.10:443` without being the same connection. A server accepts each connection from a listening socket and obtains a connected socket for that conversation.

### TCP header

The **TCP header** identifies the endpoints and carries sequencing, acknowledgement and control information. It is at least 20 bytes, with a maximum of 60 bytes when options are present.

<!-- diagram:tcp-header -->

**Sequence numbers count bytes**, not packet numbers. A segment at sequence 101 carrying 100 bytes covers 101-200. Acknowledgement 201 means the next expected byte is 201. Cumulative ACKs confirm receipt of all preceding bytes, not that the application has completed its work. Missing bytes can be retransmitted and duplicate data identified by sequence range.

**Data offset** gives header length in 32-bit words. The advertised **window** supports receiver flow control. Ports are sixteen bits each. Sequence and acknowledgement numbers are thirty-two bits each. The **checksum** covers the TCP segment plus an IP pseudo-header (selected IP fields, including the addresses). It is not a method of cryptographic authentication. The urgent pointer is meaningful with URG. Options carry negotiated capabilities such as maximum segment size.

Important flags are **SYN** for synchronization, **ACK** to mark the acknowledgement field valid, **FIN** to close a sending direction and **RST** for reset or abort. **PSH** requests prompt handling, not an application record boundary; **URG** marks urgent-pointer use. ECN-related flags carry congestion signaling when used. SYN and FIN each consume a sequence number, while an ACK-only segment does not.

### Flow control and congestion control

**Flow control** protects the receiver. It advertises how much buffer space it can accept. **Congestion control** protects the network. The sender adjusts its congestion window as it observes delivery and loss.

The smaller window limits the data in flight. If the receiver allows 16 KiB and the congestion window allows 10 KiB, the limit is 10 KiB. With 6 KiB still unacknowledged, the sender can send up to 4 KiB more.

### TCP three-way handshake

The **three-way handshake** establishes TCP connection state and synchronizes both endpoints' initial sequence numbers. The client sends SYN with its initial sequence number. The server responds with SYN+ACK. This acknowledges the client and gives the server's initial sequence number. The client then acknowledges the server.

For initial numbers 100 and 500, the server sends ACK 101 and the client sends ACK 501 because each SYN consumes one sequence number. The third message confirms that the client received the server's sequence space. Only two messages would leave that confirmation missing and make old duplicate initiations harder to distinguish.

<!-- diagram:tcp-handshake -->

This is transport synchronization, not encryption or user authentication. The final ACK can accompany application data. A lost handshake segment can be retried. A firewall, unavailable listener or unreachable path can prevent completion.

### UDP: User Datagram Protocol

**UDP** sends application messages as independent datagrams. Its header is eight bytes: source port, destination port, length and checksum, each sixteen bits. Length includes the UDP header and payload. It preserves datagram boundaries, unlike TCP's byte stream.

UDP has no built-in retransmission, ordering, receiver flow control or TCP-style congestion control. A checksum detects some corruption but does not recover missing messages. It is optional in ordinary IPv4 UDP but generally required in IPv6 UDP, with limited standardized exceptions. Applications using UDP must implement any additional behavior they need.

DNS queries and real-time audio are common uses. Avoiding a connection handshake and avoiding delayed retransmission of stale audio can be useful, but UDP is not automatically faster or suitable for every application. The service requirements determine the choice.

### Data compression

**Data compression** represents information using fewer bits to reduce storage or transmission cost. The sender compresses the data. The receiver reconstructs the agreed representation. Compression consumes processing time, so smaller data does not guarantee a shorter end-to-end delay.

**Lossless compression** reconstructs the exact original data and suits text, programs and documents. Run-length encoding illustrates the idea: `AAAAABBB` can be represented as counts `5A3B`, provided both ends agree on the format. Real schemes handle more complex patterns. **Lossy compression** removes selected information to reduce the data size, as in many image and audio codecs, and cannot reproduce every original bit.

Already compressed or encrypted data may compress poorly. Compression changes representation. Encryption hides content. These functions are grouped here for study but are not services TCP or UDP automatically apply.

### Cryptography

**Cryptography** uses mathematical constructions and keys to protect information. **Plaintext** is the original message; **ciphertext** is its encrypted representation. Encryption converts plaintext to ciphertext. Authorized decryption reconstructs the message.

The goals include confidentiality, integrity and authentication. Encryption alone does not necessarily provide all three. A cryptographic hash produces a one-way digest rather than reversible ciphertext. A plain hash sent with data can be replaced by an attacker who changes both. Keys and algorithms have different roles: a secure design does not depend on keeping its algorithm secret.

### Symmetric key cryptography

**Symmetric cryptography** uses a shared secret key for encryption and decryption. Both sides must obtain and protect that secret. It is efficient for bulk data, but safe key distribution becomes a major problem as more participants communicate.

For example, two endpoints that already share a key can protect a large file using a suitable authenticated-encryption scheme. Anyone who obtains that key can potentially read or forge traffic within the scheme's scope. Modern algorithms such as AES are practical examples. The next section explains DES for historical understanding, not as a recommended choice.

<!-- diagram:symmetric -->

### DES: Data Encryption Standard

**DES** is a historical symmetric block cipher that processes **64-bit blocks** with an effective **56-bit key**. Its 64-bit key representation includes eight parity bits rather than 64 secret key bits. After an initial permutation, DES uses **16 Feistel rounds** and a final permutation.

Each round splits a block into halves. One half is combined with a round-key transformation involving expansion, XOR, substitution boxes and permutation, then the halves exchange roles. Decryption uses the same Feistel structure with round keys reversed. This combines substitution and rearrangement. It is not merely swapping characters.

DES has a small key space. An attacker can try every possible key with practical computing resources. NIST withdrew DES in 2005, so it is unsuitable for protecting new systems. Knowing its block size, effective key length, round structure and limitation is enough here. Memorizing substitution tables is not.

<!-- diagram:des -->

### Asymmetric key cryptography

**Asymmetric cryptography** uses a related public/private key pair. The public key can be distributed. The private key must stay secret. Appropriate schemes support public-key encryption, digital signatures or key establishment, but not every asymmetric algorithm supports every operation.

For encryption, a sender uses the recipient's public key and the recipient decrypts with the corresponding private key. A signature is created with a private key and verified with a public key to authenticate signed data. It should not be described simply as “encrypting with the private key.” You must still verify whose public key you received. Asymmetric mechanisms often establish or protect symmetric keys rather than encrypting a large stream directly.

<!-- diagram:asymmetric -->

### RSA algorithm

**RSA** is a public-key construction based on arithmetic modulo a number formed from two large secret primes. In the textbook construction, choose primes `p,q`, compute `n=pq` and `phi=(p-1)(q-1)`. Choose `e` relatively prime to `phi`, then choose `d` so `ed = 1 mod phi`. The public key is `(n,e)`. The private exponent is `d`. Here `mod n` means the remainder after division by `n`.

For an integer message `0 <= m < n`, textbook encryption is `c = m^e mod n`. Decryption is `m = c^d mod n`. A deliberately tiny example uses `p=3`, `q=11`, `n=33`, `phi=20`, `e=3`, `d=7`: message 4 encrypts to **31** because `4^3=64` and `64 mod 33=31`; 31 decrypts to **4**.

<!-- diagram:rsa -->

These small numbers and raw deterministic operations are for learning only. Practical RSA needs large keys and a standardized secure encoding and padding scheme such as OAEP for encryption. Signatures use their own encodings. “Factoring a small example is easy” does not describe the work factor of a properly chosen large modulus.

### Block transposition cipher

A **block transposition cipher** divides plaintext into fixed-size groups and rearranges the positions inside each group according to a key. It changes order rather than replacing each character with a different one.

For four-character blocks, let the key specify output positions **3,1,4,2**. Plaintext `TEAM` becomes `ATME`: take A, then T, then M, then E. Decryption applies the inverse rearrangement to recover `TEAM`. Incomplete final blocks need an agreed padding rule.

A pure transposition preserves character counts and reveals much of the original structure. It is a historical teaching cipher. It does not provide secure modern encryption. It is also not the same as a modern block cipher such as DES, whose rounds combine several transformations.

<!-- diagram:transposition -->

<details><summary>Check yourself: what does ACK 201 establish?</summary><p>It cumulatively confirms transport receipt of bytes before 201 and identifies the next expected byte. It does not mean packet 201 exists, a database transaction was committed, or the communication is encrypted.</p></details>

Sources: [AES specification](https://csrc.nist.gov/pubs/fips/197/final), [TCP header and handshake](https://www.rfc-editor.org/rfc/rfc9293.html), [UDP](https://www.rfc-editor.org/rfc/rfc768.html), [port registry](https://www.iana.org/assignments/service-names-port-numbers/), [DES specification](https://csrc.nist.gov/pubs/fips/46-3/final), [DES withdrawal](https://www.nist.gov/news-events/news/2005/06/nist-withdraws-outdated-data-encryption-standard), [RSA encodings and primitives](https://www.rfc-editor.org/rfc/rfc8017.html).

