# Data link layer

## Data link layer responsibilities

The **data link layer** carries frames between neighbors on a link or within a bridged LAN. It identifies frame boundaries (**framing** with flag-byte/character stuffing, bit stuffing such as inserting a `0` after five consecutive `1`s, or a length field), supplies link addresses, checks for corruption and coordinates use of a shared medium. Reliable delivery is technology-dependent: detecting a damaged frame does not automatically mean the link retransmits it.

Two questions organize this chapter: **who may transmit now?** and **what happens if a frame is lost or damaged?** Medium-access protocols answer the first; error detection and ARQ help answer the second.

## Random access

**Random access** lets stations compete for a shared channel without a fixed turn schedule. Each decides when to attempt transmission using the protocol's rules. When transmissions interfere, participants can retry after randomized delays, reducing the chance that the same stations collide repeatedly.

Random does not mean there are no rules. ALOHA and CSMA are different rule sets. Contention is simple when traffic is light, but it cannot promise every sender a fixed maximum waiting time under all loads.

## ALOHA

**Pure ALOHA** lets a station transmit whenever it has a frame. It waits for acknowledgement or another indication of success. If no success is observed, it waits a random interval and retransmits.

Two frames collide when their transmissions overlap at the receiver. With equal frame duration `T`, a frame is vulnerable to another start within roughly `T` before or after its own start: a total vulnerable interval of `2T`. Under Poisson offered load $G$, throughput is $S = G e^{-2G}$, reaching a maximum of $\frac{1}{2e} \approx 18.4\%$ at $G = 0.5$. Pure ALOHA requires no slot clock, but permits many overlapping attempts. Random backoff reduces repeated collisions; it cannot guarantee none occur.

## Slotted ALOHA

**Slotted ALOHA** divides time into frame-length slots and permits starts only at slot boundaries. Stations therefore need synchronization. Transmissions in different slots do not partially overlap; stations choosing the same slot still collide.

For equal-length frames, the vulnerable interval becomes one slot rather than the `2T` interval of pure ALOHA. Its ideal throughput is $S = G e^{-G}$, peaking at $\frac{1}{e} \approx 36.8\%$ when $G = 1$, twice pure ALOHA. It does not assign a particular slot to each station; it is still random access, not scheduled time-division access.

```text
Slot:         1       2       3
Station A:   frame           retry
Station B:   frame   retry
Result:     collision  OK     OK
```

## CSMA: carrier sensing before sending

**Carrier Sense Multiple Access** asks a station to listen to the medium before transmitting. If the channel is busy, it defers according to its persistence/backoff rule. This avoids some collisions that ALOHA would allow.

Carrier sensing does not eliminate collisions: signals need time to propagate, so two stations can both sense idle before either hears the other's new transmission. In **1-persistent CSMA**, a waiting station transmits as soon as it senses idle; **nonpersistent CSMA** waits a random interval before sensing again. These illustrate how access policy trades delay against contention.

## CSMA/CD: collision detection

**CSMA/CD** adds collision detection to shared, half-duplex Ethernet. A station senses, transmits when allowed, and monitors for a collision. If one is detected it stops the attempt, sends the required collision indication and backs off before retrying. Binary exponential backoff expands the random waiting range after repeated collisions.

Stopping a damaged attempt early saves channel time. Detection depends on the shared-medium timing assumptions: a sender must remain transmitting until the worst-case collision signal returns, requiring $T_{\mathrm{trans}} \ge 2\,T_{\mathrm{prop}}$ (minimum frame size $L_{\min} \ge 2\,T_{\mathrm{prop}} \cdot R$; classic 10 Mb/s Ethernet uses a 64-byte minimum frame). It is not an end-to-end delivery guarantee. **Modern full-duplex switched Ethernet does not use CSMA/CD**, because its send and receive paths do not contend in this way.

## CSMA/CA: collision avoidance

**CSMA/CA** reduces collision probability before transmission and is associated with Wi-Fi. Stations sense the channel, observe required waiting intervals and use randomized backoff. Link acknowledgements help reveal missing transmissions; optional RTS/CTS exchanges can reserve an opportunity to send.

A wireless sender cannot reliably detect every collision while transmitting. **Hidden stations** may be unable to hear one another even though they share a receiver, while an **exposed station** may needlessly defer to a neighbor whose signal would not interfere at its own destination. Inter-frame spacing (such as **SIFS** and **DIFS**) prioritizes ACKs over new attempts. Avoidance handles these limitations; it reduces collisions rather than making them impossible. CD means detect an ongoing collision, while CA emphasizes avoiding conflicting attempts.

## Sliding window protocol

A **sliding window protocol** allows several numbered frames to be outstanding before acknowledgements arrive. The sender's window bounds what it may send; ACKs move its lower edge forward and make room for more frames.

Suppose the allowed frames are 0-3. After frame 0 is acknowledged, the window can become 1-4. Compared with waiting after each frame, this keeps a high-delay link busier while bounding outstanding work. **Flow control** protects receiver capacity; **error control** recovers missing or damaged data. Windowing can support both, but they are different purposes.

## Stop-and-Wait ARQ

**Stop-and-Wait ARQ** sends one frame, then waits for its ACK before sending another. ARQ means **Automatic Repeat reQuest**: unsuccessful delivery is recovered through retransmission. If the timer expires, the sender resends the frame.

An ACK can be lost even when its frame arrived. Sequence numbers let the receiver recognize the duplicate and acknowledge it again without delivering its contents twice. With one outstanding frame and appropriate lifetime assumptions, alternating sequence numbers 0 and 1 are sufficient. The simplicity comes at a cost: a long RTT leaves the sender idle between frames. Neglecting ACK size and processing, ideal link utilization is $\eta = \frac{1}{1 + 2a}$ where $a = T_{\mathrm{prop}}/T_{\mathrm{trans}}$ (a sliding window of $W$ frames raises this to $\min\!\left(1, \frac{W}{1 + 2a}\right)$).

**Trace: Recover after a lost acknowledgement.** Stop-and-Wait ARQ: frame 0 arrives but its ACK is lost. A repeated frame is not a second application delivery.

1. **Frame 0 arrives:** The receiver accepts frame 0 and records its sequence number.
2. **ACK 0 is lost:** The sender cannot tell whether the frame or its acknowledgement disappeared.
3. **Timeout: resend frame 0:** The receiver recognizes the same sequence number, avoids duplicate delivery and sends the ACK again.
4. **ACK 0 arrives:** The sender advances to frame 1. Only one frame was outstanding.

## Go-Back-N ARQ

**Go-Back-N** permits multiple outstanding frames but normally accepts them in order at the receiver. ACKs are cumulative: they confirm a contiguous sequence of correctly received frames. A missing frame prevents later frames from completing that sequence.

If frame 2 is lost while 3 and 4 arrive, the basic receiver discards 3 and 4. When the sender detects the gap, it retransmits 2 and the later outstanding frames. The receiver stays simple, but one loss can cause several retransmissions. For `m` sequence bits, the standard sender window is at most `2^m - 1`, preventing ambiguity after numbers wrap.

**Trace: Go-Back-N: repeat the outstanding suffix.** Window permits frames 1-4. Frame 2 is lost. This basic Go-Back-N receiver discards out-of-order frames. ACK labels here mean last contiguous frame received.

1. **Frame 1 accepted:** The receiver acknowledges frame 1.
2. **Frame 2 is lost:** Frame 2 never reaches the receiver.
3. **Frames 3 and 4 discarded:** The receiver still expects frame 2 and can repeat cumulative ACK 1.
4. **Timeout: resend 2, 3 and 4:** The sender goes back to its oldest unacknowledged frame and repeats the later outstanding ones.
5. **Cumulative ACK 4:** All four frames have now arrived in order; the window can advance.

## Selective Repeat ARQ

**Selective Repeat** acknowledges and buffers correctly received frames even when earlier frames are missing. The sender retransmits missing frames selectively, using per-frame tracking/timers as needed. Once a gap is filled, buffered data can be delivered in order.

If frame 2 is lost but 3 and 4 arrive, the receiver retains 3 and 4 and only 2 needs retransmission. This saves bandwidth at the cost of buffering and more state. With an $m$-bit sequence space, sender and receiver windows must satisfy $W_s + W_r \le 2^m$, so equal windows can each hold at most $2^{m-1}$ frames, ensuring old duplicates cannot be mistaken for new frames after wraparound.

**Trace: Selective Repeat: retain later frames.** The same frames 1-4, again losing frame 2. This receiver buffers valid out-of-order frames and acknowledges them individually.

1. **Frame 1 accepted:** Deliver frame 1 and acknowledge it.
2. **Frame 2 is lost:** Later frames can still arrive while the gap remains.
3. **Frames 3 and 4 buffered:** Acknowledge their arrival, but wait for frame 2 before delivering the sequence to the application.
4. **Retransmit only frame 2:** The sender tracks the missing frame rather than repeating every later frame.
5. **Frame 2 acknowledged:** The gap is filled; frames 2, 3 and 4 can now be delivered in order.

## Error handling

**Error handling** detects, corrects or recovers from corrupted, missing and duplicate data. Added redundant bits can reveal corruption. **Forward error correction** supplies enough redundancy to reconstruct certain errors; **ARQ** instead obtains another copy through retransmission.

Detection has limits: different data can produce the same check value. ACKs, sequence numbers and timers address loss and duplication in addition to corruption. A CRC is not encryption, and an ACK protocol does not itself correct the bits of a damaged frame.

## Parity check

A **parity check** adds a bit so the total number of 1s is even or odd. With even parity, data `1011` contains three 1s, so its parity bit is 1. A single flipped bit makes the total odd and reveals an error.

Simple parity detects any odd number of bit flips but can miss an even number. It does not identify which bit was wrong. More redundancy, such as the overlapping parity groups of a Hamming code, is needed to locate a single-bit error.

## Hamming codes

A **Hamming code** adds overlapping parity checks so the pattern of failed checks identifies a single erroneous bit. In Hamming(7,4), four data bits use parity positions 1, 2 and 4, leaving positions 3, 5, 6 and 7 for data. Number positions from left to right in this example and use even parity:

```text
Position: 1 2 3 4 5 6 7
Role:     P P D P D D D
1011 ->   0 1 1 0 0 1 1
```

Check 1 covers positions 1,3,5,7; check 2 covers 2,3,6,7; check 4 covers 4,5,6,7. If bit 6 flips, checks 2 and 4 fail while check 1 passes. The syndrome is binary `110`, identifying position 6. Flip it back to correct the single error.

The basic code corrects one-bit errors; it must not be assumed to safely correct arbitrary multiple errors. More generally, a code with minimum **Hamming distance** $d_{\min}$ between valid codewords can **detect** up to $d_{\min} - 1$ bit errors and **correct** up to $\lfloor(d_{\min} - 1)/2\rfloor$ bit errors. Adding an overall parity bit gives the familiar extended single-error-correction/double-error-detection form.

**Trace a flipped bit:** Start with 0110011. Flip position 6 to receive 0110001. Check 1 passes, checks 2 and 4 fail: syndrome 110 identifies position 6 under the single-error assumption. Flipping multiple bits can produce a misleading single-error syndrome.

## Checksum

A **checksum** is a compact arithmetic summary sent with data and recomputed by the receiver. The Internet checksum adds 16-bit words using one's-complement addition, including end-around carry, then complements the sum. If a carry goes beyond sixteen bits, add it back into the low sixteen bits before complementing.

For words `0x1234` and `0x0001`, the sum is `0x1235`; the checksum is `0xEDCA`. Adding all three yields `0xFFFF`, the expected all-ones result. This catches many errors, but some changes cancel out. It is an accidental-corruption check, not protection against an attacker who can alter both data and checksum.

## CRC: cyclic redundancy check

A **CRC** treats a bit string as a polynomial and appends the remainder from division by an agreed generator. Computation uses XOR rather than ordinary subtraction with carries. The receiver checks the received sequence using the same generator.

In a small teaching example, data `1101` and generator `1011` require three appended zeros. XOR division of `1101000` gives remainder `001`, so transmit `1101001`. Dividing that codeword by `1011` gives zero remainder. A nonzero remainder indicates corruption; zero is not a guarantee against every possible error. CRCs are especially useful for detecting bursts and are used in Ethernet's frame check sequence.

## Ethernet

**Ethernet** is a family of LAN technologies defining link framing and physical communication. A frame carries destination/source MAC addresses, a type/length field, payload and a frame check sequence. A common MAC address is 48 bits; it supports local delivery rather than Internet routing.

An Ethernet switch learns **source MAC → ingress port** and forwards according to the **destination MAC**. Known unicasts use the learned port; unknown unicasts and broadcasts are flooded within the VLAN. A switch does not normally replace the frame's MAC pair. Modern switched full-duplex links avoid the collisions of old shared Ethernet. Broadcast domains remain a separate concern from collision domains: **VLANs** (IEEE 802.1Q tags) split a switch into separate broadcast domains, and the **Spanning Tree Protocol (STP)** disables redundant links to prevent layer-2 forwarding loops and broadcast storms.

## Token Bus

**Token Bus** is a historical controlled-access LAN design, standardized as IEEE 802.4, with a physical bus and a **logical ring** of stations. A special control frame, the token, passes to the next logical participant; its holder may transmit for a bounded opportunity.

The token determines whose turn it is, rather than stations competing randomly. The logical successor need not be the next device along the cable. Token maintenance and station membership add complexity. It is important to distinguish token-based access from CSMA, even though both can use shared media.

## Token Ring

**Token Ring**, associated with IEEE 802.5, gives transmission permission through a token circulating around a logical ring. A sender uses its turn to inject a frame; the destination copies it and the sender removes the returning frame according to the protocol.

Token passing avoids ordinary data-frame collisions among compliant stations, but token loss and failures require recovery mechanisms. The physical wiring can be a star through a central access unit while the logical path is still a ring. This is a historical alternative to Ethernet, not the mechanism used by ordinary modern Ethernet switches.

## FDDI: Fiber Distributed Data Interface

**FDDI** is a historical 100 Mb/s token-passing network commonly using optical fiber and dual counter-rotating rings. It was used for campus/backbone connections where distance and resilience mattered.

The secondary ring provides redundancy: suitable nodes can wrap connections around a failure to keep a usable path. Redundancy does not mean every possible combination of faults is survivable. FDDI shares token-controlled access with Token Ring, but differs in standards, media and dual-ring architecture.

## Manchester encoding

**Manchester encoding** represents each data bit using a transition in the middle of its bit interval. This regular transition helps the receiver recover timing even during a long run of identical data bits.

Using the convention **0 = high-to-low** and **1 = low-to-high**, data `101` becomes `LH | HL | LH` in successive half-bit levels. The mid-bit transition carries the bit value; boundary transitions may also occur. Some sources use the opposite bit convention, so state yours before drawing a waveform. **Differential Manchester** preserves the mid-bit clocking transition while encoding `0` or `1` by whether a transition occurs at the start of the bit interval, protecting against swapped wire polarity. Manchester uses more signaling bandwidth than a simple one-level-per-bit encoding; it is line coding, not encryption.

<details><summary>Check yourself: why does Selective Repeat need more receiver memory?</summary><p>It keeps later frames while waiting for a missing earlier frame. Go-Back-N's basic receiver discards those later frames, saving buffer/state at the cost of repeating their transmission.</p></details>

Sources: [links and encoding](https://intronetworks.cs.luc.edu/current2/html/links.html), [token networks and other LANs](https://intronetworks.cs.luc.edu/current2/html/otherLANs.html), [Internet checksum](https://www.rfc-editor.org/rfc/rfc1071.html), [Hamming checks](https://www.cs.cornell.edu/courses/cs414/2007su/slides/hamming.html), [token-access mechanisms](https://cspages.ucalgary.ca/~unger/441/lectures/4.2/index.htm), [Ethernet switching](https://www.cloudflare.com/learning/network-layer/what-is-a-network-switch/).
