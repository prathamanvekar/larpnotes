# Networking basics

## What is a computer network?

A **computer network** links devices so they can exchange data and share resources over cable, fiber, or radio, governed by agreed rules called **protocols**. Simply plugging in a cable is not enough: sending a document to a printer requires identifying the target, carrying the bits across a link, and speaking a format both ends understand. (Remember that the **Internet** is a global network of independent networks, distinct from any single LAN or the World Wide Web.)

## Goals of computer networks

Networks aim for **resource sharing** (avoiding duplicate printers or servers), **communication** across distance, **reliability** (keeping services up via redundant paths), and **efficient access to information**, while letting new devices join over time. Those benefits come with real trade-offs: extra capacity and redundancy cost money, and connecting devices creates ongoing security and management work.

## Applications of computer networks

From email, web browsing, and shared databases to online payments and video calls, different apps demand very different network guarantees. A file download must deliver every byte intact, whereas a voice call cares far more about low, steady delay and can tolerate occasional lost audio. That tension is why networks cannot simply optimize for one number like peak speed.

## Data communication

Every data communication setup has five core parts: a **sender**, **receiver**, **message** (text, audio, video, or numbers), **medium**, and **protocol**. Encoding turns messages into physical signals for the wire or air. Beyond accurate delivery to the right host, real-time apps care about **jitter** (variation in arrival delay), because voice packets arriving too late are unusable even if every bit is intact.

## Transmission modes

A **transmission mode** describes which directions traffic can flow and whether both sides can send at once (unrelated to geographic size):

### Simplex transmission

**Simplex** is strictly one-way, like a broadcast display feed where the receiver has no return channel on that link.

### Half-duplex transmission

**Half duplex** allows traffic in both directions, *one at a time*, like walkie-talkies where speakers must take turns.

### Full-duplex transmission

**Full duplex** supports simultaneous two-way traffic, as on modern switched Ethernet (meaning the link allows both directions at once, even when an app sends only one way).

## Network criteria

Networks are judged primarily on **performance**, **reliability**, and **security**.

### Performance

**Bandwidth** is a link's advertised bit-rate capacity, while **throughput** is the actual transfer rate achieved. **Latency** measures delivery delay, and **RTT (round-trip time)** measures sending a packet and getting a reply back. High bandwidth never removes propagation delay or server processing time.

Delay can come from processing a packet, waiting in a queue, transmitting its bits and traveling through a medium:

$$
\begin{aligned}
d_{\mathrm{nodal}} &= d_{\mathrm{proc}} + d_{\mathrm{queue}} \\
&\quad + d_{\mathrm{trans}} + d_{\mathrm{prop}}
\end{aligned}
$$

Here **transmission (serialization) delay** is $d_{\mathrm{trans}} = L/R$ (packet length in bits divided by link rate in bits per second), and **propagation delay** is $d_{\mathrm{prop}} = d/s$ (distance divided by signal speed in the medium, roughly $2\times 10^8$ m/s in fiber or copper). A 1,500-byte packet takes 1.2 ms to transmit on a 10 Mb/s link. Increasing capacity shortens serialization time, but does not reduce physical distance. The **bandwidth-delay product** ($R \times \mathrm{RTT}$) estimates how many bits can be in flight at once to keep a link fully utilized.

**Transmission versus propagation:** For one 1,500-byte packet with 20 ms propagation, serialization is 1.2 ms at 10 Mb/s, 0.12 ms at 100 Mb/s and 0.012 ms at 1,000 Mb/s. Propagation stays 20 ms. Processing and queuing are excluded.

### Reliability

**Reliability** measures how consistently a network stays up despite faults, accounting for failure frequency, recovery time, and data loss (a backup link helps only if traffic actually fails over to it).

### Security

**Security** rests on five pillars: **confidentiality** (preventing unauthorized reading), **integrity** (detecting tampering), **availability** (keeping services usable), **authentication** (verifying identity), and **authorization** (controlling what an identity may do). Simply connecting devices achieves none of these automatically.

## Connection types

A **point-to-point** link connects exactly two nodes (such as two routers), whereas a **multipoint** link shares one medium among several nodes (such as devices on a Wi-Fi channel). Sharing lowers wiring cost at the price of coordinating access and splitting capacity. (Note that point-to-point describes a single link, not a dedicated physical path across the whole Internet.)

## Network topologies

A **topology** describes how nodes and links are arranged. **Physical topology** shows actual wiring, while **logical topology** shows how traffic actually flows (for example, a logical ring wired physically as a star through a central hub).

### Bus topology

A **bus** attaches every node to one shared cable backbone (older bus Ethernet used end terminators to stop reflections). Signals reach every attached device, so access needs coordination, contention grows with device count, and a single backbone break can knock out the segment.

### Star topology

A **star** wires each device to a central switch or hub. One cable fault isolates only that device, while losing the central node takes down everyone; easy expansion and diagnosis make stars the norm in modern LANs.

### Ring topology

A **ring** chains nodes in a closed logical loop where a token often regulates whose turn it is to send. A bare ring breaks on a single link fault unless bypass or dual-ring redundancy is added (and a ring never implies every node sends simultaneously).

### Mesh topology

A **mesh** adds extra paths between nodes: a **full mesh** links every pair directly, while a **partial mesh** connects selected pairs. Redundancy improves resilience at steep wiring and routing cost: $n$ nodes in a full bidirectional mesh need $\frac{n(n-1)}{2}$ links and $n-1$ ports per node.

### Tree and hybrid topologies

A **tree** links stars into a hierarchy that scales cleanly, though a failure near the root can cut off an entire branch. A **hybrid** blends topologies (such as star LANs joined by a partial mesh), so describe real connections and failure points rather than crowning one layout "best."

## LAN: local area network

A **LAN** links devices inside a single site (home, office, or campus) under one administration using technologies like Ethernet or Wi-Fi, reaching external networks through a router. (Being wireless does not make a network a WAN.)

## WAN: wide area network

A **WAN** connects networks across wide geographic distances, typically over telecom providers, introducing longer delays and multiple administrative boundaries. The Internet interconnects networks globally rather than acting as one organization's private WAN.

## MAN: metropolitan area network

A **MAN** spans a city or metro region, sitting between LAN and WAN scale (for example, linking municipal buildings). Treat scope and ownership as the real distinction rather than rigid kilometer cutoffs.

## OSI model

The **OSI model** splits networking into seven layers where each layer serves the one above using the one below, making troubleshooting cleaner (a live cable never proves routing or HTTP works). As data descends on the sender, **encapsulation** wraps it in each layer's header, turning application data into TCP segments or UDP datagrams, IP packets, link frames, and finally physical signals. On the receiver, **decapsulation** strips and reads each header in reverse.

| OSI layer | TCP/IP layer | PDU | Typical protocols / devices |
| --- | --- | --- | --- |
| 7 Application, 6 Presentation, 5 Session | Application | Data / message | HTTP, DNS, SMTP, TLS (in practice) |
| 4 Transport | Transport | Segment (TCP) / datagram (UDP) | TCP, UDP, QUIC |
| 3 Network | Internet | Packet | IPv4, IPv6, ICMP; routers |
| 2 Data link | Link (network access) | Frame | Ethernet, Wi-Fi; switches, bridges |
| 1 Physical | Link (network access) | Bits | Cables, fiber, radio; hubs, repeaters |

**Trace: Wrap a request, then unwrap it.** Illustrative HTTP/1.1 over TCP/IPv4/Ethernet. Each arrow adds or removes a layer; it is not a separate network hop.

1. **HTTP bytes → TCP payload:** TCP adds ports and sequence information. Application write boundaries are not preserved.
2. **TCP segment → IP payload:** IP adds source and destination addresses for routing across networks.
3. **IP packet → frame payload:** Ethernet adds local MAC addresses and an error-detection trailer. Bits travel as signals.
4. **Receiver checks the frame:** EtherType identifies the payload. The link header and trailer are removed.
5. **IP selects TCP:** The IP protocol field identifies TCP; addressing and validation precede transport processing.
6. **TCP delivers ordered bytes:** Ports/connection information select the socket. The application parses its own messages.

## Duties of each OSI layer

From bottom to top, each layer builds on the one beneath it (so a working lower layer never guarantees correctness higher up):

### Layer 1: physical layer

The **physical layer** transmits raw bits as signals; see the [Physical layer chapter](physical-layer.md) for encoding, baud rate, capacity limits, and synchronization.

### Layer 2: data link layer

The **data link layer** frames bits for local-link delivery, handling framing, MAC addressing, medium access, error detection, and (on some links) retries or flow control. Ordinary Ethernet switches forward frames inside a LAN rather than routing across the Internet.

### Layer 3: network layer

The **network layer** handles logical IP addressing and routing across networks, picking next hops from forwarding tables. Because IP is best effort and can drop or reorder packets, higher layers add reliability when needed.

### Layer 4: transport layer

The **transport layer** connects specific application endpoints on hosts using port numbers. TCP provides a reliable, ordered byte stream while UDP sends independent datagrams, showing that reliability is a protocol choice rather than a universal layer-4 guarantee.

### Layer 5: session layer

The **session layer** manages application conversations; see the [Session layer chapter](session-layer.md) for dialogue control, checkpoints, and recovery.

### Layer 6: presentation layer

The **presentation layer** handles data representation; see the [Presentation layer chapter](presentation-layer.md) for formats, encodings, and transformations.

### Layer 7: application layer

The **application layer** defines network protocols and message meanings (HTTP, DNS, SMTP), distinct from an app's UI. Lower layers carry the bytes; application protocols give them meaning.

## Transmission media

**Guided media** keep signals inside a physical cable, while **unguided media** broadcast through open space. Choice hinges on distance, throughput, interference, cost, and mobility.

### Twisted pair, coaxial cable and optical fiber

**Twisted pair** (UTP/STP) twists copper pairs to cancel interference and dominates Ethernet cabling. **Coaxial cable** shields a central conductor (used in cable broadband and legacy bus LANs). **Optical fiber** carries light (single-mode for long-haul runs, multi-mode for shorter distances), resisting electromagnetic interference at higher capacity while requiring specialized termination tools.

### Radio, microwave and infrared

**Radio** enables mobility at the cost of shared spectrum and interference. **Microwave** carries directional point-to-point links needing line of sight, and **infrared** works short-range without passing through walls. Going wireless removes cables, not attenuation, obstacles, or contention.

## Switching

**Switching** determines how intermediate nodes move data toward its destination, trading off resource reservation against statistical sharing.

### Circuit switching

**Circuit switching** reserves a dedicated path and capacity up front for the whole session (as in classic phone networks), giving predictable performance while adding setup delay and wasting capacity during silences.

### Message switching

**Message switching** stores and forwards an entire message hop by hop without reserving a circuit, requiring large buffers and delaying smaller traffic behind huge messages.

### Packet switching

**Packet switching** splits messages into smaller packets that share links dynamically. Across $N$ identical store-and-forward links of rate $R$, one packet of length $L$ pays $N \cdot L/R$ serialization delay (plus propagation and queuing), while streams pipeline across hops. Datagram networks route each packet independently; virtual-circuit networks establish a logical path first, still sharing physical links rather than reserving a dedicated wire. Queuing, loss, and reordering can occur in either.

## ISDN: Integrated Services Digital Network

**ISDN** is a historical digital telephone-access standard separating user-data **B channels** (64 kb/s) from a signaling **D channel**. Basic Rate Interface provides **2B + D** (16 kb/s D channel), while Primary Rate Interface provides **23B + D** (T1) or **30B + D** (E1), distinct from total framed line rate. Keep it in mind as an example of integrated voice/data signaling rather than modern LAN access.

<details><summary>Check yourself: why can a fast link still feel slow?</summary><p>High bandwidth speeds up only serialization delay ($L/R$). Long physical propagation, router queues, server processing, and extra round trips can still dominate total latency, while reliability and security remain separate goals.</p></details>

Sources: [OSI responsibilities](https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/), [Internet layers](https://www.rfc-editor.org/rfc/rfc1122.html), [link encoding and media](https://intronetworks.cs.luc.edu/current2/html/links.html), [ISDN terminology](https://www.itu.int/rec/T-REC-I.112/en).
