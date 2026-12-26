# Network layer

## Network layer basics

The **network layer** routes packets across separate networks using logical IP addresses. Each IP packet rides inside a local link frame, and every router strips off the incoming frame and builds a new one for the next hop. IP itself is **best effort** (it gives no guarantee of delivery, ordering, or uniqueness), leaving reliability to upper layers when needed. Keep the addressing pair clear: **MAC addresses** target the next local hop, while **IP addresses** target the remote network destination.

## IPv4 header

The **IPv4 header** is 20 bytes by default and grows up to 60 bytes when options are present. Its fields are laid out in 32-bit rows:

| Field | Size |
| --- | --- |
| Version / IHL | 4 bits (0.5 byte) each |
| DSCP / ECN | 6 bits (0.75 byte) / 2 bits (0.25 byte) |
| Total length / Identification | 16 bits (2 bytes) each |
| Flags / Fragment offset | 3 bits (0.375 byte) / 13 bits (1.625 bytes) |
| TTL / Protocol | 8 bits (1 byte) each |
| Header checksum | 16 bits (2 bytes) |
| Source / Destination address | 32 bits (4 bytes) each |
| Options and padding | 0-40 bytes |

- **Version (4 bits) & IHL (4 bits):** Version is `4`, while IHL counts header length in 32-bit words (so `IHL = 5` means 20 bytes).
- **DSCP/ECN & Total Length (16 bits):** DSCP and ECN carry QoS and congestion-notification hints, while Total Length counts the combined header and payload bytes.
- **Identification, Flags & Fragment Offset:** when a packet exceeds a link's MTU and fragmentation is allowed, routers split it and the destination reassembles it. **DF** forbids fragmentation, **MF** marks that more fragments follow, and Fragment Offset tracks position in **8-byte units**.
- **TTL (8 bits), Protocol (8 bits) & Header Checksum (16 bits):** each router decrements TTL to stop looping packets, and Protocol identifies the payload (TCP `6`, UDP `17`, ICMP `1`). The checksum covers only the IPv4 header, so routers update it whenever fields like TTL change.
- **Source & Destination Addresses (32 bits each):** logical IPv4 endpoints for the packet.

For example, a 1,500-byte packet with a 20-byte header leaves 1,480 bytes of payload. When a 4,000-byte packet (20-byte header, 3,980-byte payload) crosses a 1,500-byte MTU link, each non-final fragment's payload must be a multiple of 8 bytes. That yields fragment 1 with 1,480 bytes (offset `0`, `MF=1`), fragment 2 with 1,480 bytes (offset `185`, `MF=1`), and fragment 3 with 1,020 bytes (offset `370`, `MF=0`).

## IPv6 header

The **IPv6 base header** fixes its size at 40 bytes to support 128-bit source and destination addresses, moving optional features into chained **extension headers** instead of variable base-header options.

| Field | Size |
| --- | --- |
| Version | 4 bits (0.5 byte) |
| Traffic class | 8 bits (1 byte) |
| Flow label | 20 bits (2.5 bytes) |
| Payload length | 16 bits (2 bytes) |
| Next header / Hop limit | 8 bits (1 byte) each |
| Source / Destination address | 128 bits (16 bytes) each |

- **Version (4 bits), Traffic Class (8 bits) & Flow Label (20 bits):** Version is `6`, Traffic Class mirrors DSCP/ECN service markings, and Flow Label tags packets belonging to the same flow for consistent handling.
- **Payload Length (16 bits), Next Header (8 bits) & Hop Limit (8 bits):** Payload Length counts bytes after the 40-byte base header (including extension headers). Next Header points to the next extension header or upper-layer protocol, and Hop Limit replaces IPv4's TTL.

To keep forwarding fast, IPv6 drops the header checksum and forbids routers from fragmenting packets mid-path (senders must adjust packet size or fragment at the source). It also removes broadcast in favor of **Neighbor Discovery** and multicast rather than ARP, though the larger address space changes addressing scale rather than the need for routing or security.

## ARP: address resolution on the local link

**Address Resolution Protocol (ARP)** finds the local link (MAC) address corresponding to an IPv4 next hop. A sender broadcasts "who has this IPv4 address?", the target replies with its MAC address, and the sender caches the result to skip repeated lookups.

If the destination shares the sender's subnet, ARP resolves that host's MAC directly. If it lies on a remote network, ARP resolves the **default gateway's** MAC instead: the link frame goes to the local router while the IP packet inside still targets the remote host, so ARP requests never cross routers onto the Internet.

**Trace: A remote IP, a local next-hop MAC.** A is 192.168.10.77/26. Remote B is 198.51.100.9. The gateway is on A's LAN. The routed path is simplified to one router, without NAT.

1. **ARP: who has the gateway IP?:** The request is broadcast through the switch on the local VLAN, not forwarded to remote B.
2. **Gateway supplies its MAC:** A caches the next-hop mapping. It has not learned remote B's MAC.
3. **Frame: A MAC → gateway MAC:** Inside the frame, IP source is A and IP destination is B. The switch learns A from the source MAC.
4. **Switch forwards the frame:** A known gateway MAC selects its port. Otherwise the switch floods within this VLAN.
5. **New frame on the outgoing link:** The router removes the old frame, decrements TTL and forwards the IP packet. It resolves the outgoing next hop as needed. A longer path repeats this work at each router.

Do not confuse ARP caches with switch tables: ARP maps **IP → MAC**, whereas a switch learns **MAC → port**. A **gratuitous ARP** sends an unsolicited announcement to detect duplicate IPs or update stale caches after failover. Because basic ARP lacks authentication, spoofed replies can poison local caches and hijack traffic.

## RARP: reverse address resolution

**Reverse ARP (RARP)** solved the reverse problem in legacy diskless boots: a host knew its MAC address and asked a local server for its IPv4 address. (It is unrelated to reverse DNS or IPv6 Neighbor Discovery.) Because it worked only on one link and supplied minimal config, BOOTP and later **DHCP** replaced it. Keep the pair straight: **ARP** maps next-hop IP → MAC; **RARP** mapped own MAC → IP.

## ICMP: Internet Control Message Protocol

**ICMP** carries network-layer control, error, and diagnostic messages inside IP (identified by message types and codes rather than TCP/UDP ports). Common examples include **Echo Request/Reply** (used by `ping`), **Destination Unreachable**, and **Time Exceeded** (returned when a packet's TTL reaches zero). Although ICMP reports certain failures, it does not make IP reliable or report every dropped packet.

Two key mechanisms depend on ICMP. **`traceroute`** sends probes starting at `TTL = 1` and increments TTL on each round so successive routers reveal themselves via Time Exceeded replies. **Path MTU Discovery** combines `DF=1` with ICMP "Fragmentation Needed" (or IPv6 "Packet Too Big") so senders stop exceeding a link's MTU. Blocking all ICMP indiscriminately can therefore break real connectivity, not just `ping`.

## IGMP: Internet Group Management Protocol

**IGMP** manages IPv4 multicast group membership between hosts and their neighboring multicast routers: hosts report groups they want to receive, and routers send queries to learn whether to forward that traffic onto a link. It does not compute multicast routes across the wider network (that belongs to multicast routing protocols), and IPv6 replaces it with **Multicast Listener Discovery (MLD)**.

## IPv4 addressing

An **IPv4 address** is a 32-bit logical identifier assigned to a network interface (one machine with multiple interfaces can hold several addresses). Its leading bits form the **network prefix**, while the remaining bits identify individual hosts within that block.

Addresses can be assigned statically or leased automatically via **DHCP** (UDP ports 67 and 68) using the four-step **DORA** exchange (**Discover, Offer, Request, Acknowledge**), which provides an IP address, subnet mask, default gateway, and DNS servers. Unlike globally routable public addresses, private blocks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are reused inside internal networks without global routing; `127.0.0.1` (from `127.0.0.0/8`) is loopback, `169.254.0.0/16` is link-local, and `0.0.0.0` denotes unspecified (in IPv6, `::1` is loopback and `fe80::/10` is link-local). Remember that a public address only ensures routability, not that a firewall allows inbound connections.

Because public IPv4 addresses are scarce, **NAT (Network Address Translation)** rewrites packet addresses at a private network boundary. Most home and office routers use **NAPT / PAT** (port-address translation), maintaining a mapping table between `(private IP, private port)` and `(public IP, translated port)` so many internal hosts can share one public IPv4 address. Inbound unsolicited connections cannot normally reach a private host without explicit port forwarding or traversal mechanisms, and carrier-grade NAT (CGNAT) adds another shared layer at an ISP.

## Address notations

**Dotted-decimal notation** splits a 32-bit IPv4 address into four 0-255 octets (`192.168.10.77` = `11000000.10101000.00001010.01001101`, or `C0 A8 0A 4D` in hex). **Prefix notation** (`192.168.10.77/26`) specifies how many leading bits belong to the network prefix (unrelated to ports). IPv6 writes colon-separated hex groups, omitting leading zeros inside each group and collapsing *one* consecutive run of zero groups with `::` (turning `2001:db8:0:0:0:0:0:1` into `2001:db8::1`).

## Classful addressing

**Classful addressing** is the legacy scheme that inferred a network's default boundary from its leading bits, splitting unicast networks into Classes A, B, and C while reserving D and E for other uses. Modern routing uses explicit classless prefixes, so never assume a classful mask for a real subnet today.

### Class A addresses

Class A starts with bit `0` and historically used a **/8** prefix (24 host bits). Although its first-octet range is `0`–`127`, special uses for `0` and `127` left `1`–`126` for ordinary networks, creating huge blocks that often wasted addresses.

### Class B addresses

Class B starts with `10`, spanning first octets **`128`–`191`** with a default **/16** prefix (16 host bits) for medium-to-large networks. Modern networks in this range can use any valid prefix length.

### Class C addresses

Class C starts with `110`, spanning first octets **`192`–`223`** with a default **/24** prefix (8 host bits). That yields 256 addresses (ordinarily 254 usable hosts after reserving network and broadcast addresses), which subnetting can divide further.

### Class D addresses

Class D starts with `1110`, covering **`224.0.0.0`–`239.255.255.255`** for IPv4 multicast groups rather than unicast hosts, so default host-mask math does not apply here.

### Class E addresses

Class E starts with `1111`, covering **`240.0.0.0`–`255.255.255.255`**, which was largely reserved rather than allocated for ordinary unicast hosts (it includes limited broadcast `255.255.255.255`).

## Casting: unicast, broadcast and multicast

**Casting** describes who receives a packet:

- **Unicast** targets a single endpoint.
- **Broadcast** reaches every host inside a broadcast domain (routers normally do not forward local broadcasts across networks).
- **Multicast** delivers copies only to subscribed group members.
- **Anycast** assigns one IP to multiple servers so routing delivers each packet to the topologically nearest instance (widely used by CDNs and DNS root servers).

Keep layers distinct: IPv4 multicast membership uses IGMP, and a link-layer broadcast frame is separate from an IP broadcast address.

## Subnetting

**Subnetting** splits an address block into smaller networks by borrowing host bits for the prefix. A **subnet mask** places `1`s over the network prefix and `0`s over the host portion, so bitwise-ANDing an IP address with its mask yields the network address.

For `192.168.10.77/26`, the mask is `255.255.255.192`. Six host bits create blocks of 64 addresses in the last octet, putting `.77` inside **64–127**: network `.64`, broadcast `.127`, and usable hosts `.65`–`.126` (62 hosts).

```text
192.168.10.77/26
Mask:       255.255.255.192
Network:    192.168.10.64
Broadcast:  192.168.10.127
Hosts:      .65 through .126
26 prefix bits + 6 host bits
```

In an ordinary IPv4 subnet with prefix length $p$, usable host count is $2^{32-p}-2$ (excluding network and broadcast). Two exceptions matter: a `/31` point-to-point link uses both addresses, and a `/32` identifies a single host. Always compare prefix bits (not just the first three octets) to check whether two IPs share a subnet.

## Classless addressing and CIDR

**Classless addressing** states network length explicitly instead of assuming A/B/C boundaries. **CIDR (Classless Inter-Domain Routing)** attaches a `/prefix` to each block, letting networks allocate right-sized ranges and aggregate contiguous, aligned power-of-two blocks (**supernetting**).

For example, `192.0.2.0/25` and `192.0.2.128/25` collapse cleanly into `192.0.2.0/24`, while **VLSM (variable-length subnet masking)** uses different prefix lengths within the same organization to fit each subnet's size. During lookup, a more specific `/25` route overrides a broader `/24` covering it; remember that the prefix is routing metadata rather than extra bits appended to the 32-bit address.

## Routing and forwarding

**Routing** computes paths and populates routing tables, whereas **forwarding** uses that table per packet to pick an outgoing interface and next hop.

Forwarding relies on **longest-prefix matching**: a packet destined for `10.1.2.5` prefers `10.1.2.0/24` over `10.0.0.0/8`, falling back to the default route `0.0.0.0/0` only when nothing more specific matches. **Equal-cost multipath (ECMP)** spreads flows across tied best next hops. At each hop, a router decrements TTL and builds a fresh link frame while leaving the end-to-end IP pair untouched (unless NAT translates it).

## Flooding

**Flooding** forwards every incoming packet out all eligible links except the one it arrived on. It spreads updates (such as link-state advertisements) without needing a precomputed route, though without safeguards copies quickly loop and saturate the network. Protocols curb this with hop limits, source/sequence numbers with seen-packet caches to drop duplicates, and selective forwarding rules. Unlike normal unicast forwarding, flooding sends many copies; unlike IP broadcast, it is a forwarding behavior rather than a destination address type.

## Intra-domain and inter-domain routing

An **autonomous system (AS)** is a group of networks under one routing administration. **Intra-domain routing** (interior protocols such as RIP and OSPF) picks paths inside an AS based on reachability and internal cost, whereas **inter-domain routing** (exterior protocols such as BGP) exchanges routes between ASes where business policy often outweighs the shortest physical path.

| Protocol | Scope and class | Metric / basis | Transport |
| --- | --- | --- | --- |
| RIP | Intra-domain, distance vector | Hop count (max 15; 16 = unreachable) | UDP 520 |
| OSPF | Intra-domain, link state | Link cost (typically bandwidth-based) | IP protocol 89 |
| BGP | Inter-domain, path vector | AS-PATH and routing policy | TCP 179 |

## Distance vector routing

In **distance vector routing** (such as RIP using hop counts), routers learn distances and next hops from neighbors via the **Bellman-Ford** relation: $D_x(y) = \min_v\{c(x,v) + D_v(y)\}$, taking the minimum of **cost to neighbor + neighbor's advertised distance**. For instance, if `A` reaches `B` at cost `1` and `B` advertises cost `2` to `D`, `A` gets a candidate cost of `3` via `B`. Routers avoid storing the full network map, though stale neighbor updates can trigger routing loops after a failure.

## Two-node instability and count to infinity

**Two-node instability** happens when two neighbors mistake each other's stale route for an independent backup path. Suppose `A` reaches `D` directly at cost `1` and `B` reaches `D` via `A` at cost `2`. If `A`'s link fails, `B`'s old advertisement tricks `A` into routing via `B` at cost `3`; `B` then bumps its cost to `4`, `A` to `5`, and packets bounce between them until hitting the protocol's unreachable ceiling. That slow rise is **count to infinity** (RIP caps unreachable at `16`, limiting routes to 15 hops).

**Trace: Watch two routers count to infinity.** Distance-vector teaching model without split horizon. A initially reaches destination D directly at cost 1; B reaches D through A at cost 2. Link A-D then fails.

1. **Stale report: D costs 2:** B still believes its old route through A exists. It is not an independent path.
2. **A chooses B: cost 3:** A loses its direct link but accepts the stale neighbor report: one hop to B plus advertised 2.
3. **A reports distance 3:** B hears A advertise a route and fails to see the circular dependency.
4. **B reports distance 4:** B adds its link cost to A, then A can increase to 5. Packets can loop A-B.
5. **Counts rise toward unreachable:** A bounded infinity eventually stops the count. Split horizon prevents returning this dependent route to its source.

## Split horizon

**Split horizon** prevents a router from advertising a route right back out the interface where it learned it (if `B` learned `D` via `A`, `B` stays silent about `D` to `A`). **Poisoned reverse** goes one step further, advertising that reverse path back as unreachable. Together they stop two-router feedback loops, though larger multi-router loops can still form while changes propagate.

## Link state routing

In **link state routing**, every router discovers its direct neighbors and link costs, floods link-state advertisements into a shared **link-state database** (using sequence numbers and aging to discard stale copies), and runs shortest-path computation (typically **Dijkstra's algorithm**) locally. On `A-B=1`, `B-C=2`, `A-C=5`, `A` picks `C` via `B` at cost `3`. Unlike distance vector, routers hold a full topology view, though brief inconsistencies can still appear during convergence.

<details><summary>Practice: identify 192.168.10.130/26 and its route to .77</summary><p>The address lies in .128-.191: network .128, broadcast .191, ordinary hosts .129-.190. Destination .77 is in another /26, so normal delivery uses an appropriate router rather than resolving .77 directly as an on-link neighbor.</p></details>

Sources: [IPv4 header](https://www.rfc-editor.org/rfc/rfc791.html), [IPv6](https://www.rfc-editor.org/rfc/rfc8200.html), [ARP](https://www.rfc-editor.org/rfc/rfc826.html), [RARP](https://www.rfc-editor.org/rfc/rfc903.html), [ICMP](https://www.rfc-editor.org/rfc/rfc792.html), [IGMP](https://www.rfc-editor.org/rfc/rfc3376.html), [private addressing](https://www.rfc-editor.org/rfc/rfc1918.html), [CIDR](https://www.rfc-editor.org/rfc/rfc4632.html), [distance-vector instability and split horizon](https://www.rfc-editor.org/rfc/rfc1058.html), [link state](https://www.rfc-editor.org/rfc/rfc2328.html).
