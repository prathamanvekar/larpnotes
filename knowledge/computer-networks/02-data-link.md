# Data link layer

## Data link layer responsibilities

The **data link layer** carries frames between neighbors on a link or within a bridged LAN. It identifies frame boundaries (**framing** via byte/character stuffing with flag bytes, bit stuffing such as inserting a `0` after five consecutive `1`s, or a length field), supplies link addresses, checks for corruption and coordinates use of a shared medium. Reliable delivery is technology-dependent: detecting a damaged frame does not automatically mean the link retransmits it.

Two questions organize this chapter: *who gets to transmit now?* (medium access) and *what happens when a frame is lost or corrupted?* (error detection and ARQ).

## Random access

**Random access** lets stations contend for a shared channel without fixed schedules: when collisions occur, nodes back off for randomized delays so they do not keep colliding in lockstep. ("Random" does not mean lawless: ALOHA and CSMA enforce distinct rules, trading simplicity at low load for no hard worst-case wait bound under congestion.)

## ALOHA

In **Pure ALOHA**, a station transmits immediately whenever it has a frame, waits for an acknowledgment, and retries after a random backoff if none arrives. For equal frame length `T`, another frame starting within `T` before or after causes overlap, creating a vulnerable window of **`2T`**. Under Poisson load $G$, throughput is $S = G e^{-2G}$, peaking at $\frac{1}{2e} \approx 18.4\%$ when $G = 0.5$. No slot clock is needed, though heavy contention causes frequent collisions.

## Slotted ALOHA

**Slotted ALOHA** divides time into synchronized frame-length slots so transmissions begin only on slot boundaries, eliminating partial overlaps and cutting the vulnerable window from `2T` to **`T`**. That doubles peak ideal throughput to $S = G e^{-G}$ ($\frac{1}{e} \approx 36.8\%$ at $G = 1$). Remember it is still random access: stations compete for slots rather than owning fixed turns.

```text
Slot:         1       2       3
Station A:   frame           retry
Station B:   frame   retry
Result:     collision  OK     OK
```

## CSMA: carrier sensing before sending

**Carrier Sense Multiple Access (CSMA)** listens before transmitting and defers if the medium sounds busy. Collisions still happen because propagation delay lets two distant stations both hear "idle" before either signal arrives. In **1-persistent CSMA**, a waiting node sends the instant the channel clears; in **nonpersistent CSMA**, it waits a random interval before checking again, trading delay for fewer collisions.

## CSMA/CD: collision detection

**CSMA/CD** (used on legacy half-duplex Ethernet) listens *while* transmitting: on detecting a collision, the sender aborts early, sends a jam signal, and retries using **binary exponential backoff** (widening the random window after each collision). To detect a worst-case collision before finishing, a frame must stay on the wire for at least one round trip: $T_{\mathrm{trans}} \ge 2\,T_{\mathrm{prop}}$, giving $L_{\min} \ge 2\,T_{\mathrm{prop}} \cdot R$ (64 bytes in classic 10 Mb/s Ethernet). **Modern full-duplex switched Ethernet does not use CSMA/CD** because send and receive paths no longer share a wire.

## CSMA/CA: collision avoidance

**CSMA/CA** reduces collisions before sending and is the access method used by Wi-Fi. Stations listen to the channel, wait required intervals, and back off randomly before transmitting, while link-level acknowledgments reveal missing frames and optional RTS/CTS exchanges reserve airtime for larger transfers.

Wireless radios cannot reliably detect collisions while transmitting because their own outgoing signal drowns out weaker incoming ones. Two classic problems follow: **hidden stations** cannot hear each other even though both transmit to the same receiver, while an **exposed station** needlessly defers to a neighbor that would not interfere with its own destination. Inter-frame spacings such as **SIFS** and **DIFS** give ACKs higher priority than new transmissions. Together these rules lower collision rates without making them impossible; unlike CSMA/CD, which detects collisions already underway, CSMA/CA works to avoid them beforehand.

## Sliding window protocol

A **sliding window protocol** lets a sender keep several numbered frames in flight before waiting for acknowledgments. The window bounds how many unacknowledged frames may be outstanding, and each arriving ACK slides the lower edge forward to free room for new frames.

For example, if the sender's window covers frames `0`–`3`, acknowledging frame `0` shifts the window to `1`–`4`. Pipelining frames this way keeps high-delay links much busier than sending one frame at a time. Note that windowing can serve two distinct goals: **flow control** prevents overwhelming the receiver's buffer, while **error control** recovers missing or damaged frames.

## Stop-and-Wait ARQ

**Stop-and-Wait ARQ** (Automatic Repeat reQuest) sends one frame and waits for its ACK before sending the next, retransmitting on timeout. Because an ACK itself can get lost after a frame arrives, alternating sequence numbers `0` and `1` let the receiver spot duplicates and re-ACK without delivering data twice. Its simplicity wastes bandwidth on high-RTT links: ignoring ACK size and processing, ideal utilization is $\eta = \frac{1}{1 + 2a}$ where $a = T_{\mathrm{prop}}/T_{\mathrm{trans}}$ (a window of $W$ frames improves this to $\min\!\left(1, \frac{W}{1 + 2a}\right)$).

**Trace: Recover after a lost acknowledgement.** Stop-and-Wait ARQ: frame 0 arrives but its ACK is lost. A repeated frame is not a second application delivery.

1. **Frame 0 arrives:** The receiver accepts frame 0 and records its sequence number.
2. **ACK 0 is lost:** The sender cannot tell whether the frame or its acknowledgement disappeared.
3. **Timeout: resend frame 0:** The receiver recognizes the same sequence number, avoids duplicate delivery and sends the ACK again.
4. **ACK 0 arrives:** The sender advances to frame 1. Only one frame was outstanding.

## Go-Back-N ARQ

**Go-Back-N** pipelines multiple frames in flight while keeping the receiver simple: it accepts frames strictly in order and replies with **cumulative ACKs**. If frame 2 drops, the receiver discards 3 and 4, forcing the sender to retransmit 2, 3, and 4 on timeout (saving receiver state at the cost of wasted bandwidth). With $m$ sequence bits, the sender window caps at $2^m - 1$ so wrapped sequence numbers stay unambiguous.

**Trace: Go-Back-N: repeat the outstanding suffix.** Window permits frames 1-4. Frame 2 is lost. This basic Go-Back-N receiver discards out-of-order frames. ACK labels here mean last contiguous frame received.

1. **Frame 1 accepted:** The receiver acknowledges frame 1.
2. **Frame 2 is lost:** Frame 2 never reaches the receiver.
3. **Frames 3 and 4 discarded:** The receiver still expects frame 2 and can repeat cumulative ACK 1.
4. **Timeout: resend 2, 3 and 4:** The sender goes back to its oldest unacknowledged frame and repeats the later outstanding ones.
5. **Cumulative ACK 4:** All four frames have now arrived in order; the window can advance.

## Selective Repeat ARQ

**Selective Repeat** buffers out-of-order frames at the receiver so the sender retransmits *only* the missing frame (saving bandwidth at the cost of per-frame timers and receiver buffer memory). Once frame 2 arrives, buffered frames 3 and 4 flush in order. With $m$ sequence bits, window sizes must obey $W_s + W_r \le 2^m$, capping equal windows at $2^{m-1}$ each so old and new sequence cycles never overlap.

**Trace: Selective Repeat: retain later frames.** The same frames 1-4, again losing frame 2. This receiver buffers valid out-of-order frames and acknowledges them individually.

1. **Frame 1 accepted:** Deliver frame 1 and acknowledge it.
2. **Frame 2 is lost:** Later frames can still arrive while the gap remains.
3. **Frames 3 and 4 buffered:** Acknowledge their arrival, but wait for frame 2 before delivering the sequence to the application.
4. **Retransmit only frame 2:** The sender tracks the missing frame rather than repeating every later frame.
5. **Frame 2 acknowledged:** The gap is filled; frames 2, 3 and 4 can now be delivered in order.

## Error handling

**Error handling** protects against corrupted, lost, or duplicated frames: **forward error correction (FEC)** adds enough redundancy to fix certain errors directly, while **ARQ** detects errors and requests retransmission. No check detects *every* possible corruption, CRCs are not encryption, and ACKs handle loss rather than repairing damaged bits.

## Parity check

A **parity bit** makes the total count of `1`s even (or odd): under even parity, `1011` gets bit `1`. It catches any odd number of bit flips, misses even counts, and cannot tell *which* bit flipped.

## Hamming codes

A **Hamming code** overlaps multiple parity checks so the pattern of failed checks pinpoints a single flipped bit. In **Hamming(7,4)** (positions numbered left to right, even parity), parity bits sit at positions `1`, `2`, and `4`, leaving `3, 5, 6, 7` for data: check 1 covers `1,3,5,7`, check 2 covers `2,3,6,7`, and check 4 covers `4,5,6,7`. If bit 6 flips, checks 2 and 4 fail while check 1 passes, producing syndrome `110` (= 6) so flipping bit 6 repairs the error.

```text
Position: 1 2 3 4 5 6 7
Role:     P P D P D D D
1011 ->   0 1 1 0 0 1 1
```

In general, a code with minimum **Hamming distance** $d_{\min}$ can **detect** up to $d_{\min} - 1$ bit errors and **correct** up to $\lfloor(d_{\min} - 1)/2\rfloor$ bit errors (adding one overall parity bit gives SECDED: single-error correction, double-error detection).

**Trace a flipped bit:** Start with 0110011. Flip position 6 to receive 0110001. Check 1 passes, checks 2 and 4 fail: syndrome 110 identifies position 6 under the single-error assumption. Flipping multiple bits can produce a misleading single-error syndrome.

## Checksum

The **Internet checksum** sums 16-bit words using one's-complement addition (wrapping carries beyond 16 bits back into the low end) and flips all bits. For `0x1234` and `0x0001`, the sum is `0x1235` and the checksum is `0xEDCA`; adding all three at the receiver yields `0xFFFF`. It catches accidental errors cheaply, yet certain edits cancel out and it offers zero defense against an attacker.

## CRC: cyclic redundancy check

A **CRC** treats bits as polynomials and appends the remainder from XOR division (no carries) by an agreed generator, which the receiver divides again looking for remainder zero. For data `1101` and generator `1011`, appending three zeros (`1101000`) gives remainder `001`, so the sender transmits `1101001`. CRCs excel at catching burst errors (such as Ethernet's FCS), though a zero remainder can never guarantee zero errors mathematically.

## Ethernet

**Ethernet** is a family of LAN technologies defining link framing and physical signaling for local delivery rather than Internet routing. Each frame carries 48-bit destination and source MAC addresses, a type/length field, payload, and a frame check sequence (FCS).

An Ethernet switch learns each sender's **source MAC → ingress port** mapping and forwards frames based on the **destination MAC**, leaving the MAC addresses unchanged. Known unicast destinations go out only their learned port, whereas unknown unicasts and broadcasts are flooded within the VLAN. Full-duplex switched links eliminate the shared-medium collisions of legacy Ethernet. Collision domains and broadcast domains are still separate: **VLANs** (IEEE 802.1Q tags) split a switch into distinct broadcast domains, and the **Spanning Tree Protocol (STP)** blocks redundant links to prevent layer-2 loops and broadcast storms.

## Token Bus

**Token Bus** (IEEE 802.4) is a historical controlled-access LAN wired as a physical bus whose stations form a **logical ring**. A control frame called the **token** circulates to each station's logical successor (which need not be its physical neighbor on the cable), granting a bounded turn to transmit. Unlike CSMA, where nodes contend randomly on shared media, token passing coordinates access explicitly at the cost of extra overhead to maintain the token and handle stations joining or leaving.

## Token Ring

**Token Ring** (IEEE 802.5) likewise passes a token around a logical ring to grant permission to send. A station transmits its frame during its turn, the destination copies it, and the sender removes the frame once it returns around the loop. Although physical wiring often forms a star through a central access unit, traffic still follows a logical ring. Token passing prevents ordinary data-frame collisions among compliant nodes, though it needs recovery procedures for lost tokens and failed stations, and it remains a historical alternative rather than how modern Ethernet switches operate.

## FDDI: Fiber Distributed Data Interface

**FDDI** is a historical 100 Mb/s token-passing network built primarily on optical fiber for campus and backbone links where range and resilience mattered. Unlike Token Ring's single loop, FDDI uses **dual counter-rotating rings**: if one link fails, neighboring nodes can wrap traffic onto the secondary ring to maintain a working path (though multiple simultaneous faults can still partition it).

## Manchester encoding

**Manchester encoding** places a voltage transition in the middle of every bit interval so the receiver can stay synchronized even through long runs of identical bits. Under the convention **0 = high-to-low** and **1 = low-to-high**, the bits `101` encode as `LH | HL | LH` across successive half-bit intervals, with extra boundary transitions inserted whenever needed. Because textbooks sometimes flip this polarity, always state which convention you are using before drawing a waveform.

**Differential Manchester** keeps the mid-bit clock transition but encodes `0` or `1` by whether a transition occurs at the start of the bit interval, making it immune to swapped wire polarity. Manchester is purely line coding (not encryption) and uses more signaling bandwidth than simple one-level-per-bit schemes.

<details><summary>Check yourself: why does Selective Repeat need more receiver memory?</summary><p>Because it buffers out-of-order frames waiting behind a missing one so the sender retransmits only the gap. Basic Go-Back-N discards those later frames instead, saving buffer space at the cost of extra retransmissions.</p></details>

Sources: [links and encoding](https://intronetworks.cs.luc.edu/current2/html/links.html), [token networks and other LANs](https://intronetworks.cs.luc.edu/current2/html/otherLANs.html), [Internet checksum](https://www.rfc-editor.org/rfc/rfc1071.html), [Hamming checks](https://www.cs.cornell.edu/courses/cs414/2007su/slides/hamming.html), [token-access mechanisms](https://cspages.ucalgary.ca/~unger/441/lectures/4.2/index.htm), [Ethernet switching](https://www.cloudflare.com/learning/network-layer/what-is-a-network-switch/).
