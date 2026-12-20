# Network layer

## Network layer basics

The **network layer** moves packets between networks using logical addresses and routing information. It lets a sender reach a remote destination without knowing every link on the path. An IP packet is carried inside a local frame; the router replaces that frame when it forwards onto another link.

IP is **best effort**: it does not guarantee arrival, ordering or absence of duplicates. Routers normally choose next hops using destination addresses, while protocols above IP add delivery behavior when needed. Link addresses identify the local delivery target; an IP address identifies a network-layer destination.

## IPv4 header

The **IPv4 header** contains the information needed to handle an IPv4 packet. It is at least 20 bytes and can grow to 60 bytes with options. Its main fields, shown in 32-bit rows, are:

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

**Version** is 4. **IHL** counts header length in 32-bit words; IHL 5 means 20 bytes. **Total Length** includes header and payload. DSCP/ECN carry differentiated-service and congestion information; their detailed policies are beyond the basic header.

**Identification, flags and fragment offset** support fragmentation/reassembly. A link's MTU limits packet size; IPv4 may fragment when permitted, while the destination reassembles. **DF** means do not fragment, and **MF** indicates more fragments. The fragment offset uses eight-byte units.

**TTL** is decreased by forwarding routers and prevents indefinite looping. **Protocol** selects the payload, such as TCP (6), UDP (17) or ICMP (1). The **header checksum** covers the IPv4 header, not the application payload, and must account for changed fields such as TTL. Source/destination addresses are 32 bits each. Version and IHL are four bits each; TTL and Protocol are eight bits each. For a 1,500-byte packet with a 20-byte header, 1,480 bytes remain for payload. When a 4,000-byte packet (3,980-byte payload, 20-byte header) traverses a 1,500-byte MTU link, each non-final fragment's payload must be a multiple of 8 bytes: fragment 1 carries 1,480 bytes (offset 0, MF=1), fragment 2 carries 1,480 bytes (offset 185, MF=1), and fragment 3 carries 1,020 bytes (offset 370, MF=0).

## IPv6 header

The **IPv6 base header** is a fixed 40-byte header using 128-bit source and destination addresses. Optional information is placed in extension headers rather than a variable options area in the base header.

| Field | Size |
| --- | --- |
| Version | 4 bits (0.5 byte) |
| Traffic class | 8 bits (1 byte) |
| Flow label | 20 bits (2.5 bytes) |
| Payload length | 16 bits (2 bytes) |
| Next header / Hop limit | 8 bits (1 byte) each |
| Source / Destination address | 128 bits (16 bytes) each |

Version is four bits, Traffic Class eight, Flow Label twenty, Payload Length sixteen, and Next Header/Hop Limit eight each. **Version** is 6. **Traffic Class** carries service/congestion-related information. **Flow Label** can identify a flow for consistent handling. **Payload Length** normally counts bytes after the base header, including extension headers. **Next Header** identifies another extension header or an upper-layer protocol. **Hop Limit** plays the loop-limiting role of IPv4 TTL.

There is no IPv4-style header checksum. Routers do not fragment IPv6 packets; a source must adapt to the path's size constraints or use source fragmentation. IPv6 has no broadcast and uses Neighbor Discovery rather than ARP. A larger address space changes addressing capacity, not the need for routing or protection.

## ARP: address resolution on the local link

**Address Resolution Protocol** discovers the link address associated with an IPv4 next hop on a local network. A sender broadcasts “who has this IPv4 address?” and the target normally replies with its MAC address. The sender caches the mapping to avoid repeating every lookup.

For a destination on the same subnet, resolve the destination's MAC. For a remote destination, resolve the **gateway's** MAC: the frame targets that local router while the IP packet still targets the remote host. ARP requests are not forwarded across the Internet to find a remote server's MAC.

**Trace: A remote IP, a local next-hop MAC.** A is 192.168.10.77/26. Remote B is 198.51.100.9. The gateway is on A's LAN. The routed path is simplified to one router, without NAT.

1. **ARP: who has the gateway IP?:** The request is broadcast through the switch on the local VLAN, not forwarded to remote B.
2. **Gateway supplies its MAC:** A caches the next-hop mapping. It has not learned remote B's MAC.
3. **Frame: A MAC → gateway MAC:** Inside the frame, IP source is A and IP destination is B. The switch learns A from the source MAC.
4. **Switch forwards the frame:** A known gateway MAC selects its port. Otherwise the switch floods within this VLAN.
5. **New frame on the outgoing link:** The router removes the old frame, decrements TTL and forwards the IP packet. It resolves the outgoing next hop as needed. A longer path repeats this work at each router.

ARP's address cache differs from a switch's table: ARP maps IP to MAC, while a switch learns MAC to port. A **gratuitous ARP** broadcasts an unsolicited mapping to detect address conflicts or refresh neighbor caches after failover. Basic ARP does not authenticate replies, so incorrect or malicious mappings can disrupt local delivery.

## RARP: reverse address resolution

**Reverse ARP** was used by a host that knew its hardware address but needed to discover its own IPv4 address, commonly during diskless boot. A local server maintained hardware-to-IP mappings and replied to the request.

RARP reverses the mapping question; it is not reverse DNS. Its local-link operation and limited configuration information made it restrictive. BOOTP and later DHCP largely replaced this role. Learn the distinction **ARP: next-hop IP to MAC** versus **RARP: own MAC to assigned IP**, rather than treating RARP as current IPv6 neighbor discovery.

## ICMP: Internet Control Message Protocol

**ICMP** carries network-layer control, error and diagnostic messages associated with IP. Examples include Echo Request/Reply, Destination Unreachable and Time Exceeded. `ping` commonly uses echo messages; a router can send Time Exceeded when a hop budget reaches zero.

ICMP is carried by IP and has message types/codes, not TCP/UDP port numbers. It reports some delivery problems but does not make IP reliable or report every lost packet. `traceroute` sends probes starting at TTL 1 and increments TTL on each round so successive routers answer with Time Exceeded. **Path MTU Discovery** relies on DF=1 plus ICMP "Fragmentation Needed" (or IPv6 "Packet Too Big") so senders avoid packets too large for a path. Blocking all ICMP can therefore break useful network behavior as well as diagnostics.

## IGMP: Internet Group Management Protocol

**IGMP** manages IPv4 multicast group membership between hosts and neighboring multicast routers. Hosts report interest in a group, and routers query membership so they know whether to forward that group's traffic onto a link.

IGMP does not calculate the complete multicast distribution route between routers; multicast routing is a separate task. A host can join a group without broadcasting every application packet to every host. IPv6 uses Multicast Listener Discovery for the analogous membership function rather than IGMP.

## IPv4 addressing

An **IPv4 address** is a 32-bit logical address usually assigned to a network interface. A prefix identifies the network portion; the remaining bits locate addresses within that block. The same physical device can have several addresses and interfaces.

An address's assignment can be static or dynamic. **DHCP** automates host setup over UDP ports 67 and 68 through the four-message **DORA** exchange (**Discover, Offer, Request, Acknowledge**), leasing an IP address along with subnet mask, default gateway and DNS server addresses. Public addresses are globally scoped; private blocks `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16` are reused inside private networks rather than globally routed. Loopback commonly uses `127.0.0.1` within the reserved `127.0.0.0/8`, `169.254.0.0/16` is IPv4 link-local, and `0.0.0.0` denotes unspecified (in IPv6, `::1` is loopback and `fe80::/10` is link-local). An address being public does not guarantee that a firewall permits access to it.

Because public IPv4 addresses are scarce, **NAT (Network Address Translation)** rewrites packet addresses at a private network boundary. Most home and office routers perform **NAPT / PAT** (port-address translation), keeping a mapping table between `(private IP, private port)` and `(public IP, translated port)` so many internal hosts share one public IPv4 address. Unsolicited inbound connections normally cannot reach an internal host without explicit port forwarding or traversal techniques, and carrier-grade NAT (CGNAT) adds another shared translation layer at an ISP.

## Address notations

**Dotted-decimal notation** writes IPv4 as four eight-bit octets, each 0-255. `192.168.10.77` corresponds to binary `11000000.10101000.00001010.01001101`. Hexadecimal can represent the same bits as `C0 A8 0A 4D`; it is not the usual human-facing IPv4 notation.

**Prefix notation**, such as `192.168.10.77/26`, states how many leading bits form the network prefix. It is not a port number. IPv6 uses colon-separated hexadecimal groups; leading zeros within a group can be omitted and one consecutive run of zero groups can be replaced by `::`, so `2001:db8:0:0:0:0:0:1` becomes `2001:db8::1`.

## Classful addressing

**Classful addressing** is the historical scheme that inferred an address's default network boundary from its leading bits. Classes A, B and C provided different unicast network sizes; D and E served other purposes. Modern routing uses explicit classless prefixes, so classful defaults should not be assumed for a current subnet.

### Class A addresses

Class A begins with bit `0` and historically uses an **/8** network portion, leaving 24 host bits. Its first-octet range is 0-127, but 0 and 127 have special uses, so ordinary historical network numbers were 1-126. The large host space favored very large networks and also wasted addresses when demand was smaller.

### Class B addresses

Class B begins with `10`, giving first octets **128-191** and a default **/16** boundary. Sixteen host bits remain. It supplies a middle-sized classful network; it does not mean every current address in this range must use a /16 mask.

### Class C addresses

Class C begins with `110`, giving first octets **192-223** and a default **/24** boundary. Eight host bits give 256 addresses, ordinarily 254 hosts after excluding network and broadcast addresses. Subnetting can further divide such a block.

### Class D addresses

Class D begins with `1110`, covering **224.0.0.0-239.255.255.255** for IPv4 multicast. These identify groups rather than ordinary class-A/B/C host locations. Applying a default unicast host-mask calculation to a class D address is the wrong model.

### Class E addresses

Class E begins with `1111`, covering **240.0.0.0-255.255.255.255** in the historical classification and largely reserved rather than ordinary classful unicast allocation. Special-purpose addresses exist within this region, including `255.255.255.255` as limited broadcast. The class label alone is not permission to assign every address in its range to a host.

## Casting: unicast, broadcast and multicast

**Casting** describes the destination audience of a transmission. **Unicast** sends to one endpoint, as in a client contacting one server. **Broadcast** reaches all members of a broadcast domain; routers normally do not forward local broadcast traffic into unrelated networks.

**Multicast** addresses an interested group, allowing the network to distribute copies where needed. **Anycast** assigns the same IP address to multiple nodes so routing forwards each packet to the topologically nearest instance (widely used by CDNs and DNS root servers). It differs from broadcasting to everyone and from sending a separate unicast to each receiver. IGMP supplies IPv4 membership information, not application content. Ethernet and IP have their own addressing rules, so a link-layer broadcast and an IP broadcast should not be treated as identical fields.

## Subnetting

**Subnetting** divides an address block into smaller networks by assigning more bits to the prefix. A **subnet mask** has 1s for the network portion and 0s for host positions. Bitwise AND of address and mask identifies the network address.

For `192.168.10.77/26`, the mask is `255.255.255.192`. Six host bits give blocks of 64 addresses in the last octet. Address 77 belongs to the block **64-127**: network `.64`, broadcast `.127`, ordinary hosts `.65-.126`, totaling 62 hosts.

```text
192.168.10.77/26
Mask:       255.255.255.192
Network:    192.168.10.64
Broadcast:  192.168.10.127
Hosts:      .65 through .126
26 prefix bits + 6 host bits
```

The usual host formula `2^(32-prefix) - 2` applies to ordinary IPv4 broadcast subnets. A /31 point-to-point link can use both addresses, and /32 identifies one address/host route. Subnetting changes the boundary: matching the first three octets is not enough to prove two hosts share a subnet.

## Classless addressing and CIDR

**Classless addressing** specifies network length explicitly rather than inferring an A/B/C boundary. **CIDR**, Classless Inter-Domain Routing, writes a block with a prefix length, supports allocations fitted to demand and permits aggregation of suitably aligned contiguous blocks.

For example, `192.0.2.0/25` and `192.0.2.128/25` together cover `192.0.2.0/24`. Route aggregation (**supernetting**) requires contiguous, power-of-two blocks aligned on a matching prefix boundary, while **VLSM** (variable-length subnet masking) assigns different prefix lengths within a network to fit each subnet's size. A route to a specific /25 can still override a broader /24 match for destinations inside it. The prefix is part of the routing information, not an extra set of bits appended to the 32-bit address.

## Routing and forwarding

**Routing** determines paths and builds routing information. **Forwarding** applies that information to one packet, selecting an outgoing interface and next hop. Routes can be configured statically or learned dynamically.

IP forwarding normally uses **longest-prefix matching**. For a destination in `10.1.2.0/24`, that route is more specific than `10.0.0.0/8`. A default route, `0.0.0.0/0`, handles destinations without a more-specific match. Equal-cost multipath (**ECMP**) distributes flows across tied best next hops. A router updates hop-limiting fields and constructs a frame for the next link; it does not normally replace the end-to-end IP pair unless translation occurs.

## Flooding

**Flooding** forwards an incoming packet through all eligible outgoing links except the one it arrived on. It can distribute information without knowing a single best path, but uncontrolled copies can loop and grow rapidly.

A hop limit bounds lifetime. Source/sequence identifiers and a record of recently seen packets suppress duplicates; selective flooding restricts which links are used. Flooding is useful for disseminating link-state information. It is different from choosing one route for every data packet and different from merely addressing a packet as an IP broadcast.

## Intra-domain and inter-domain routing

An **autonomous system**, or routing domain, is a collection of networks under a common routing administration. **Intra-domain routing** selects paths inside it, commonly emphasizing reachability and internal cost. RIP and OSPF are examples of interior protocols.

**Inter-domain routing** exchanges reachability between autonomous systems. Policy matters: a network may prefer a commercial relationship over the physically shortest path. BGP is the standard example.

| Protocol | Scope and class | Metric / basis | Transport |
| --- | --- | --- | --- |
| RIP | Intra-domain, distance vector | Hop count (max 15; 16 = unreachable) | UDP 520 |
| OSPF | Intra-domain, link state | Link cost (typically bandwidth-based) | IP protocol 89 |
| BGP | Inter-domain, path vector | AS-PATH and routing policy | TCP 179 |

## Distance vector routing

**Distance vector routing** lets a router learn destinations, distances and next hops from neighbors via the **Bellman-Ford** relation $D_x(y) = \min_v\{c(x,v) + D_v(y)\}$, comparing **cost to neighbor + neighbor's advertised distance**. The router keeps a best known result and shares updates.

If A's link to B costs 1 and B reports distance 2 to D, A has a candidate cost 3 via B. Routers need not store a complete topology, but stale advertisements can create loops after failures. RIP is a classic example using hop counts.

## Two-node instability and count to infinity

**Two-node instability** occurs when two distance-vector neighbors mistake each other's stale route for an independent path to a failed destination. Suppose A reaches D directly at cost 1, and B reaches D through A at cost 2. After A's direct link fails, an old report from B can make A choose B at cost 3.

B then hears A's 3 and changes its own cost to 4, still via A. A changes to 5, and so on, while packets can bounce A-B. This is **count to infinity**: bad news propagates slowly until a defined unreachable metric is reached. RIP uses 16 as unreachable, limiting useful routes to 15 hops.

**Trace: Watch two routers count to infinity.** Distance-vector teaching model without split horizon. A initially reaches destination D directly at cost 1; B reaches D through A at cost 2. Link A-D then fails.

1. **Stale report: D costs 2:** B still believes its old route through A exists. It is not an independent path.
2. **A chooses B: cost 3:** A loses its direct link but accepts the stale neighbor report: one hop to B plus advertised 2.
3. **A reports distance 3:** B hears A advertise a route and fails to see the circular dependency.
4. **B reports distance 4:** B adds its link cost to A, then A can increase to 5. Packets can loop A-B.
5. **Counts rise toward unreachable:** A bounded infinity eventually stops the count. Split horizon prevents returning this dependent route to its source.

## Split horizon

**Split horizon** prevents a router from advertising a route back through the interface from which that route was learned. If B learned D via A, B should not tell A that it offers an independent route to D.

**Poisoned reverse** explicitly advertises that reverse route with an unreachable metric instead of merely omitting it. This breaks the simple two-router feedback pattern described above. It does not solve every possible loop involving more routers; failure detection and timely updates still matter. The key idea is to avoid returning dependent information as if it were independent evidence.

## Link state routing

**Link state routing** distributes descriptions of local links so routers can build a topology map and compute paths from it. Each router discovers neighbors/costs, creates a link-state advertisement, floods it and maintains a link-state database.

Sequence numbers and aging distinguish fresh information from old copies. A shortest-path calculation, commonly Dijkstra's algorithm, then derives next hops. For links A-B=1, B-C=2 and A-C=5, A prefers C via B at cost 3. Link state uses more topology information than distance vector; it does not mean routers never have stale or inconsistent information during change.

<details><summary>Practice: identify 192.168.10.130/26 and its route to .77</summary><p>The address lies in .128-.191: network .128, broadcast .191, ordinary hosts .129-.190. Destination .77 is in another /26, so normal delivery uses an appropriate router rather than resolving .77 directly as an on-link neighbor.</p></details>

Sources: [IPv4 header](https://www.rfc-editor.org/rfc/rfc791.html), [IPv6](https://www.rfc-editor.org/rfc/rfc8200.html), [ARP](https://www.rfc-editor.org/rfc/rfc826.html), [RARP](https://www.rfc-editor.org/rfc/rfc903.html), [ICMP](https://www.rfc-editor.org/rfc/rfc792.html), [IGMP](https://www.rfc-editor.org/rfc/rfc3376.html), [private addressing](https://www.rfc-editor.org/rfc/rfc1918.html), [CIDR](https://www.rfc-editor.org/rfc/rfc4632.html), [distance-vector instability and split horizon](https://www.rfc-editor.org/rfc/rfc1058.html), [link state](https://www.rfc-editor.org/rfc/rfc2328.html).
