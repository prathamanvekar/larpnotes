# Computer Networks - definitive syllabus audit

## Current scope

The module retains the requested syllabus and now has eight chapters, with concise individual Physical, Session and Presentation chapters in OSI order. Every supplied topic has a descriptive heading and explanation; OSI layer duties and address classes also have individual subheadings. docs/NETWORKS-SYLLABUS.json records 115 required topic/layer/class checkpoints, and tests verify headings and explanatory content in both editions.

1. **Basics:** network definition, goals, applications, communication, transmission modes, criteria, connection types, topologies, LAN/WAN/MAN, OSI and all seven layer duties, media, switching and ISDN.
2. **Physical:** raw bits/signals, encoding, bit rate versus symbol rate, synchronization, noise and attenuation.
3. **Data link:** random access, ALOHA/slotted ALOHA, CSMA/CD/CA, windows and Stop-and-Wait/Go-Back-N/Selective Repeat ARQ, error handling, parity, Hamming, checksum, CRC, Ethernet, Token Bus/Ring, FDDI and Manchester encoding.
4. **Network:** basics, complete IPv4/IPv6 header explanations, ARP/RARP/ICMP/IGMP, addressing/notations/classes A-E/casting, subnetting/CIDR, routing/flooding, administrative domains, distance vector, two-node instability, split horizon and link state.
5. **Transport:** basics, ports/socket addresses, TCP header/handshake, UDP, compression, cryptography, symmetric keys/DES, asymmetric keys/RSA and block transposition.
6. **Session:** logical conversations, dialogue control, checkpoints and recovery.
7. **Presentation:** representation, character encoding, data formats, compression/encryption roles.
8. **Application:** email/SMTP/POP3/IMAP4/MIME/webmail/FTP/WWW/cookies/HTTP/DNS/name space/Telnet, ARPANET/X.25/SNMP/VoIP/RPC, firewall and every listed network device.

This extends the definitive syllabus rewrite with three short layer chapters. The original topic coverage is preserved while actual layer responsibilities are clarified: compression/cryptography are not automatic TCP services, and the listed devices do not all operate at the application layer.

## Removed scope

Removed standalone modern TLS/certificate-handshake instruction, TCP congestion algorithms and window/congestion simulator, connection-termination/TIME_WAIT trace, HTTP caching/version optimization, QUIC discussion, proxies/CDNs/load balancers/VPNs, polling/SSE/WebSockets, diagnostics-command reference and full browser-request lifecycle. Short references that define a listed topic remain, such as HTTPS under HTTP and an interior/exterior routing protocol example. No removed topic is retained as a hidden or unused protocol trace.

Historical mandatory subjects remain clearly historical. DES is identified as withdrawn/insecure for new protection, raw RSA/transposition examples are explicitly instructional, and plaintext Telnet/FTP are distinguished from secure communication. The notes do not pretend these are current recommended designs.

## Editions and learning components

The website has eight Markdown files under src/content/cn/. The standalone edition has eight chapters plus its index under knowledge/computer-networks/. The rewrite initialized complete reading text in both stores; each is now maintained separately. The website never imports knowledge/, and no content synchronization script was added. Static equivalents replace interactive markers in the offline edition, so it contains all explanatory traces without needing the site.

Compact SVG scenes now auto-play on scroll for topologies, network scopes, seven-layer OSI paths, channel access, windows/ARQ, protocol messages, cryptography and RPC. DNS uses dedicated referral geometry. TCP/IPv4/IPv6 headers share proportional field layouts. Delay, subnet, Hamming and tiny-RSA exercises remain user-controlled. Players pause individually and stop advancing offscreen or when the document is hidden; reduced motion starts still with explicit Play. Initial diagrams and worked explanations remain available without scripts and in print. There are no new dependencies. See docs/VISUALS-REVIEW.md for scope, evidence and limits.

## Research and numerical checks

Primary protocol references linked in the notes include IPv4 RFC791, IPv6 RFC8200, ARP RFC826, RARP RFC903, ICMP RFC792, IGMP RFC3376, CIDR RFC4632, distance-vector RFC1058, OSPF RFC2328, TCP RFC9293, UDP RFC768, SMTP RFC5321, POP3 RFC1939, IMAP4 RFC9051, MIME RFC2045, FTP RFC959, HTTP RFC9110, cookies RFC6265, DNS RFC1034, Telnet RFC854, SNMP RFC3411, RTP RFC3550 and RPC RFC5531.

Teaching/history references include [Loyola links and encoding](https://intronetworks.cs.luc.edu/current2/html/links.html), [other LANs](https://intronetworks.cs.luc.edu/current2/html/otherLANs.html), [Cornell Hamming checks](https://www.cs.cornell.edu/courses/cs414/2007su/slides/hamming.html), [Calgary token networks](https://cspages.ucalgary.ca/~unger/441/lectures/4.2/index.htm), [ITU ISDN vocabulary](https://www.itu.int/rec/T-REC-I.112/en), [ITU X.25](https://www.itu.int/rec/T-REC-X.25-199610-I/) and [Internet Society history](https://www.internetsociety.org/internet/history-internet/brief-history-internet/). DES status is checked against [NIST withdrawal](https://www.nist.gov/news-events/news/2005/06/nist-withdraws-outdated-data-encryption-standard); RSA qualifications against [RFC8017](https://www.rfc-editor.org/rfc/rfc8017.html).

Numerical checks cover all seven single-bit Hamming error positions, the bit-6 syndrome 110, all 33 legal messages for the fixed tiny RSA round trip, address arithmetic through /0,/31,/32, transmission-delay units and the worked CRC remainder 001. Multiple-bit Hamming changes explicitly warn about misleading syndromes. Header examples state byte/bit units; ARQ examples distinguish cumulative and selective ACK behavior.

## Verification

Validation covers static builds, type diagnostics, the full existing OS/home suite, all topic headings in both editions, all trace controls/reset/bounds, numerical exercises and invalid inputs, search, local anchors/unique IDs, keyboard use, no-script reading, both themes, narrow layouts and automated accessibility. Full-page screenshots of very long articles are not reliable evidence on this host; viewport and individual figure captures are used instead. Screenshots are development evidence under .impeccable/review/cn-definitive/, not shipping assets.

The concurrent OS visual extension is documented in docs/VISUALS-REVIEW.md. The home design, global typography/theme tokens and subject availability remain intact; shared navigation adds a brief native document blend and render hints. No reading-duration promise replaces the user's requirement for sufficient explanation.

