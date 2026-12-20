### What is a computer network?

A **computer network** is a collection of connected devices that exchange data and share resources. The devices follow agreed communication rules called **protocols**. Devices can include computers, phones, printers and servers. Links carry their signals over cable, fiber or radio.

For example, sending a document to an office printer requires three actions. The sender identifies the printer. A link carries the document. The printer interprets the document. A cable alone is not enough: both ends must understand the message format and how to process it. The **Internet** connects many networks that operate independently. It is not the same thing as one LAN or the World Wide Web.

### Goals of computer networks

The main goals are **resource sharing**, **communication**, **reliability** and **efficient access to information**. Sharing a printer or server avoids duplicating it for every user. Communication lets people and applications work together across distance. Extra paths or copies of services can keep access available when a component fails.

Networking also supports growth: new users and services can join the existing network. These benefits require trade-offs. Extra capacity and redundancy cost money, and connecting devices creates security and management responsibilities.

### Applications of computer networks

Networks support email and messaging, web browsing, file transfer, shared databases, remote work, online transactions and voice and video calls. A hospital might share patient records between authorized departments. A business might coordinate inventory between branches.

Applications need different behavior. A file download must preserve every byte. A conversation needs delivery without excessive delay. It can sometimes tolerate a small amount of missing audio. This difference explains why network design cannot improve only one measure, such as maximum speed.

### Data communication

**Data communication** is the exchange of data between endpoints through a transmission medium. Its basic elements are a **sender**, **receiver**, **message**, **medium** and **protocol**. The message might be text, numbers, sound or video. Encoding turns it into signals suitable for the medium.

Useful communication requires delivery to the intended endpoint, acceptable accuracy and suitable timing. For real-time audio, variation in arrival delay, called **jitter**, matters as well as average delay. A receiver that gets correct voice samples too late cannot play them at the intended moment.

### Transmission modes

A **transmission mode** describes which directions can carry information and whether they can do so at the same time. The mode describes the communication arrangement. It does not describe the geographical size of the network.

#### Simplex transmission

**Simplex** permits information to travel in one direction only. A one-way broadcast display feed is an example. The receiving side does not use that same communication arrangement to send a reply.

#### Half-duplex transmission

**Half duplex** permits both directions, but only one at a time. Two-way radios show this arrangement: one person speaks while the other listens. The participants need a way to take turns.

#### Full-duplex transmission

**Full duplex** permits simultaneous communication in both directions. A modern switched Ethernet link can send and receive at once. Full duplex does not mean every application must always transmit both ways. It means the link supports it.

### Network criteria

**Network criteria** are the measures used to judge whether a network meets its users' needs. The main ones are performance, reliability and security.

#### Performance

**Bandwidth** is the stated link capacity in bits per second. **Throughput** is the actual rate of data transfer. **Latency** is delivery delay; **RTT**, round-trip time, measures a trip to a peer and a reply back. High bandwidth does not remove propagation delay or server processing.

Delay can come from processing a packet, waiting in a queue, transmitting its bits and traveling through a medium. Transmission time is `packet bits / link bits per second`. A 1,500-byte packet takes 1.2 ms on a 10 Mb/s link. Increasing capacity shortens that serialization time, but does not reduce the physical distance.

<!-- diagram:delay -->

#### Reliability

**Reliability** is the ability to provide service consistently despite faults. Consider failure frequency, recovery time and the impact of lost or corrupted data. An alternate link can help after a link failure, but only if the network can actually move traffic onto it. Reliability is more than having fast equipment.

#### Security

**Security** protects information and resources against unauthorized use. Confidentiality prevents unwanted reading, integrity detects unauthorized changes, and availability keeps services usable. Authentication verifies identity. Authorization controls what that identity may do. These goals support performance. Connecting devices does not automatically achieve these goals.

### Connection types

A **point-to-point connection** links two endpoints with a dedicated communication relationship, such as two routers joined by a link. A **multipoint connection** shares a medium among several endpoints, such as devices using one wireless channel.

Sharing can reduce infrastructure cost, but participants must coordinate access and share the available capacity. Point-to-point describes the link relationship. It does not mean the two applications have a dedicated physical path across the entire Internet.

### Network topologies

A **topology** describes how nodes and links are arranged. **Physical topology** describes actual connections; **logical topology** describes how communication proceeds. They can differ, as with a logical ring wired through a central unit.

#### Bus topology

A **bus** connects devices to a shared backbone. A transmitted signal reaches other devices on that medium, so access needs coordination. Older bus Ethernet used termination to avoid signal reflections. A backbone fault can disrupt the shared segment. Adding devices also increases contention.

<!-- diagram:topology-bus -->

#### Star topology

A **star** gives each endpoint a link to a central device, commonly a switch. An endpoint cable failure usually affects that endpoint, while failure of the central device affects everyone attached to it. Stars are easy to extend and diagnose, which makes them common in local networks.

<!-- diagram:topology-star -->

#### Ring topology

A **ring** connects nodes in a closed sequence. Data travels around the logical ring, and a token can control whose turn it is to send. A simple unprotected ring is vulnerable to a break. Bypass and redundancy mechanisms can improve resilience. A ring does not inherently mean every node transmits at the same time.

<!-- diagram:topology-ring -->

#### Mesh topology

A **mesh** provides multiple interconnections and possible paths. In a full mesh every pair has a direct link. A partial mesh connects selected pairs. More paths can improve resilience, but links and routing become more expensive to manage. Full-mesh link count grows rapidly as nodes are added.

<!-- diagram:topology-mesh -->

#### Tree and hybrid topologies

A **tree** organizes links hierarchically, often joining groups of stars. It scales naturally, but failures near the root can affect a large branch. A **hybrid** combines arrangements, such as star-connected LANs joined by a partial mesh. Describe the actual connections and failure points rather than assuming one topology is universally best.

<!-- diagram:topology-tree -->

<!-- diagram:topology-hybrid -->

### LAN: local area network

A **LAN** connects devices within a limited site, such as a home, office or campus building, usually under one administration. Ethernet and Wi-Fi are common LAN technologies. A LAN allows local communication and can connect to other networks through a router. Wireless is a medium choice, not a reason to call a network a WAN.

<!-- diagram:lan -->

### WAN: wide area network

A **WAN** connects devices or networks over large geographical areas, often using telecommunications providers. A company's links between distant offices form a WAN. Compared with a local link, wide-area communication commonly involves greater distance, more administrative boundaries and more variable delay. The Internet interconnects networks worldwide rather than being one organization's private WAN.

<!-- diagram:wan -->

### MAN: metropolitan area network

A **MAN** connects sites across a city or metropolitan region, between the usual scope of a LAN and a WAN. A city-wide network linking public buildings is an example. These categories have no universal distance cutoffs. Scope, ownership and interconnection matter more than memorizing one number of kilometers.

<!-- diagram:man -->

### OSI model

The **Open Systems Interconnection model** divides communication responsibilities into seven layers. Each layer serves the one above it using the services below. This helps isolate problems: a working physical link does not prove that routing or the application is correct.

At the sender, **encapsulation** adds the information each layer needs. At the receiver, **decapsulation** interprets and removes it. Application data becomes transport data, an IP packet, then a local-link frame transmitted as signals. TCP uses segments, UDP uses datagrams, the network layer uses packets, and the data link layer uses frames. These are layer-specific units, not different names for one fixed-size object.

<!-- diagram:osi -->

### Duties of each OSI layer

The layers below run from physical transmission up to application meaning. Their responsibilities work together. Success at a lower layer does not guarantee success at every layer above it.

#### Layer 1: physical layer

The **physical layer** carries bits as signals. See the [Physical layer chapter](#physical-layer) for encoding, transmission rates and synchronization.

#### Layer 2: data link layer

The **data link layer** organizes bits into frames for local-link delivery. Its duties include framing, link addressing, medium access and error detection. Some technologies also provide retries or flow control. Ethernet uses MAC addresses. An ordinary switch forwards frames within a LAN rather than choosing Internet-wide routes.

#### Layer 3: network layer

The **network layer** provides logical addressing and packet forwarding between networks. IP addresses identify network locations. Routers select next hops using forwarding information. Best-effort IP can lose or reorder packets, so delivery guarantees must come from another mechanism when needed.

#### Layer 4: transport layer

The **transport layer** provides application-endpoint communication. Ports distinguish endpoints on a host. TCP supplies an ordered reliable byte stream; UDP supplies datagrams without built-in reliable delivery. Reliability and connection establishment are protocol choices, not duties every transport must implement identically.

#### Layer 5: session layer

The **session layer** manages application conversations. See the [Session layer chapter](#session-layer) for dialogue control, checkpoints and recovery.

#### Layer 6: presentation layer

The **presentation layer** handles data representation. See the [Presentation layer chapter](#presentation-layer) for formats, encoding and transformation roles.

#### Layer 7: application layer

The **application layer** defines network services and message meaning for applications, such as HTTP requests, DNS queries and email transfer. It is not the entire user interface of a browser. Lower layers deliver data. The application protocol determines what an incoming request means.

### Transmission media

A **transmission medium** is the physical path that carries signals. **Guided media** constrain signals to a cable; **unguided media** propagate through space. Choose based on distance, capacity, interference, installation cost and mobility.

#### Twisted pair, coaxial cable and optical fiber

**Twisted pair** uses paired copper wires twisted to reduce interference and is common in Ethernet cabling. **Coaxial cable** surrounds a central conductor with insulation and a shield. It is used in cable distribution and historically in bus LANs. **Optical fiber** carries light, supports high capacity over long distances and resists electromagnetic interference, but installation and termination require suitable equipment.

#### Radio, microwave and infrared

**Radio** supports wireless communication and mobility, but devices share spectrum and encounter interference. **Microwave** links commonly need a suitable line of sight, as in directional point-to-point links. **Infrared** is useful over short ranges and generally does not pass through walls. Wireless avoids cables. It does not eliminate attenuation, obstruction or access coordination.

### Switching

**Switching** is how intermediate systems move communication toward a destination. The major approaches differ in whether they reserve resources and in the unit forwarded.

#### Circuit switching

**Circuit switching** establishes a communication path and reserves resources for a session before transferring data. Capacity is predictable once established, but idle periods can waste the reservation and setup adds delay. Traditional telephone systems illustrate this approach.

#### Message switching

**Message switching** stores and forwards an entire message at each intermediate node without reserving a dedicated circuit. It needs storage for whole messages, and a large message can wait a long time before the next transfer. It is useful conceptually for understanding store-and-forward communication, but is not the same as forwarding smaller Internet packets.

#### Packet switching

**Packet switching** divides messages into smaller units that share links with other traffic. A datagram network forwards packets independently. A virtual-circuit network first establishes a logical path used by its packets. Queuing, loss and reordering can occur. A virtual circuit remains packet switching: it does not necessarily reserve a dedicated physical circuit.

### ISDN: Integrated Services Digital Network

**ISDN** is a historical telecommunications system for carrying voice and data digitally over telephone-network access. It separates **B channels**, commonly 64 kb/s bearer channels carrying user information, from a **D channel** used mainly for signaling/control.

Basic Rate Interface provides **2B + D**, with a 16 kb/s D channel. Primary Rate Interface offers more B channels, commonly 23B + D on T1-based systems or 30B + D on E1-based systems. Channel payload rates are not the same as a line's total framed bit rate. ISDN matters here as an example of integrated digital services and signaling, not as the normal access technology for a modern LAN.

<details><summary>Check yourself: why can a fast link still feel slow?</summary><p>Capacity limits serialization, while propagation, queues, processing and required round trips create other delays. Reliability and security are separate criteria as well. A network must fit the application's requirements, not merely advertise a large bandwidth number.</p></details>

Sources: [OSI reference model](https://www.ibm.com/think/topics/osi-model), [OSI responsibilities](https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/), [Internet layers](https://www.rfc-editor.org/rfc/rfc1122.html), [link encoding and media](https://intronetworks.cs.luc.edu/current2/html/links.html), [ISDN terminology](https://www.itu.int/rec/T-REC-I.112/en).
