/** Website-only metadata and explicitly illustrative protocol traces. */
export const networkChapters = [
  {
    "file": "01-basics",
    "id": "network-fundamentals",
    "title": "Networking basics",
    "short": "Basics"
  },
  {
    "file": "physical-layer",
    "id": "physical-layer",
    "title": "Physical layer",
    "short": "Physical layer"
  },
  {
    "file": "02-data-link",
    "id": "data-link",
    "title": "Data link layer",
    "short": "Data link layer"
  },
  {
    "file": "03-network-layer",
    "id": "ip-routing",
    "title": "Network layer",
    "short": "Network layer"
  },
  {
    "file": "04-transport-layer",
    "id": "transport",
    "title": "Transport layer",
    "short": "Transport layer"
  },
  {
    "file": "session-layer",
    "id": "session-layer",
    "title": "Session layer",
    "short": "Session layer"
  },
  {
    "file": "presentation-layer",
    "id": "presentation-layer",
    "title": "Presentation layer",
    "short": "Presentation layer"
  },
  {
    "file": "05-application-layer",
    "id": "application",
    "title": "Application layer",
    "short": "Application layer"
  }
];

export interface NetworkStep { from: number; to: number; label: string; detail: string }
export interface NetworkTrace { title: string; actors: string[]; intro: string; steps: NetworkStep[] }
const step = (from: number, to: number, label: string, detail: string): NetworkStep => ({ from, to, label, detail });
export const networkTraces: Record<string, NetworkTrace> = {
  encapsulation: {
    title: 'Wrap a request, then unwrap it', actors: ['Application', 'Transport', 'Internet', 'Link'],
    intro: 'Illustrative HTTP/1.1 over TCP/IPv4/Ethernet. Each arrow adds or removes a layer; it is not a separate network hop.',
    steps: [
      step(0,1,'HTTP bytes -> TCP payload','TCP adds ports and sequence information. Application write boundaries are not preserved.'),
      step(1,2,'TCP segment -> IP payload','IP adds source and destination addresses for routing across networks.'),
      step(2,3,'IP packet -> frame payload','Ethernet adds local MAC addresses and an error-detection trailer. Bits travel as signals.'),
      step(3,2,'Receiver checks the frame','EtherType identifies the payload. The link header and trailer are removed.'),
      step(2,1,'IP selects TCP','The IP protocol field identifies TCP; addressing and validation precede transport processing.'),
      step(1,0,'TCP delivers ordered bytes','Ports/connection information select the socket. The application parses its own messages.'),
    ],
  },
  'packet-path': {
    title: 'A remote IP, a local next-hop MAC', actors: ['Host A', 'LAN switch', 'Gateway', 'Host B'],
    intro: 'A is 192.168.10.77/26. Remote B is 198.51.100.9. The gateway is on A\'s LAN. The routed path is simplified to one router, without NAT.',
    steps: [
      step(0,2,'ARP: who has the gateway IP?','The request is broadcast through the switch on the local VLAN, not forwarded to remote B.'),
      step(2,0,'Gateway supplies its MAC','A caches the next-hop mapping. It has not learned remote B\'s MAC.'),
      step(0,1,'Frame: A MAC -> gateway MAC','Inside the frame, IP source is A and IP destination is B. The switch learns A from the source MAC.'),
      step(1,2,'Switch forwards the frame','A known gateway MAC selects its port. Otherwise the switch floods within this VLAN.'),
      step(2,3,'New frame on the outgoing link','The router removes the old frame, decrements TTL and forwards the IP packet. It resolves the outgoing next hop as needed. A longer path repeats this work at each router.'),
    ],
  },
  'tcp-handshake': {
    title: 'Synchronize both TCP sequence spaces', actors: ['Client', 'Server'],
    intro: 'A fresh connection with illustrative initial sequence numbers 100 and 500. SYN consumes one byte of sequence space.',
    steps: [
      step(0,1,'SYN  seq=100','The client proposes its initial sequence number. It enters SYN-SENT.'),
      step(1,0,'SYN+ACK  seq=500  ack=101','The server acknowledges the client and proposes its own initial sequence number. It is in SYN-RECEIVED.'),
      step(0,1,'ACK  seq=101  ack=501','The final ACK confirms the server sequence space. Once received, the server can enter ESTABLISHED. This is transport synchronization, not TLS authentication.'),
    ],
  },
  dns: {
    title: 'Follow an uncached DNS lookup', actors: ['Stub client', 'Resolver', 'Root / TLD', 'Authoritative'],
    intro: 'All relevant caches miss. Root and TLD are grouped visually but are separate server roles. The resolver, not the browser, follows referrals.',
    steps: [
      step(0,1,'Recursive query: www.example.com A','The host asks its configured resolver to obtain an answer or error.'),
      step(1,2,'Root query -> .com referral','The root refers the resolver to .com name servers. It does not return every site\'s IP.'),
      step(1,2,'.com query -> domain referral','A TLD server refers the resolver to authoritative servers for example.com.'),
      step(1,3,'Authoritative query -> A record','The authoritative answer supplies the requested address, or another record/error to process.'),
      step(1,0,'Answer, cached with DNS TTL','The resolver returns the result. Cached answers or referrals skip steps in later lookups; TTL is a lifetime in seconds, not an IP hop limit.'),
    ],
  },
  "stop-wait": {
  "title": "Recover after a lost acknowledgement",
  "actors": [
    "Sender",
    "Receiver"
  ],
  "intro": "Stop-and-Wait ARQ: frame 0 arrives but its ACK is lost. A repeated frame is not a second application delivery.",
  "steps": [
    {
      "from": 0,
      "to": 1,
      "label": "Frame 0 arrives",
      "detail": "The receiver accepts frame 0 and records its sequence number."
    },
    {
      "from": 1,
      "to": 0,
      "label": "ACK 0 is lost",
      "detail": "The sender cannot tell whether the frame or its acknowledgement disappeared."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Timeout: resend frame 0",
      "detail": "The receiver recognizes the same sequence number, avoids duplicate delivery and sends the ACK again."
    },
    {
      "from": 1,
      "to": 0,
      "label": "ACK 0 arrives",
      "detail": "The sender advances to frame 1. Only one frame was outstanding."
    }
  ]
},
  "go-back-n": {
  "title": "Go-Back-N: repeat the outstanding suffix",
  "actors": [
    "Sender",
    "Receiver"
  ],
  "intro": "Window permits frames 1-4. Frame 2 is lost. This basic Go-Back-N receiver discards out-of-order frames. ACK labels here mean last contiguous frame received.",
  "steps": [
    {
      "from": 0,
      "to": 1,
      "label": "Frame 1 accepted",
      "detail": "The receiver acknowledges frame 1."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Frame 2 is lost",
      "detail": "Frame 2 never reaches the receiver."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Frames 3 and 4 discarded",
      "detail": "The receiver still expects frame 2 and can repeat cumulative ACK 1."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Timeout: resend 2, 3 and 4",
      "detail": "The sender goes back to its oldest unacknowledged frame and repeats the later outstanding ones."
    },
    {
      "from": 1,
      "to": 0,
      "label": "Cumulative ACK 4",
      "detail": "All four frames have now arrived in order; the window can advance."
    }
  ]
},
  "selective-repeat": {
  "title": "Selective Repeat: retain later frames",
  "actors": [
    "Sender",
    "Receiver"
  ],
  "intro": "The same frames 1-4, again losing frame 2. This receiver buffers valid out-of-order frames and acknowledges them individually.",
  "steps": [
    {
      "from": 0,
      "to": 1,
      "label": "Frame 1 accepted",
      "detail": "Deliver frame 1 and acknowledge it."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Frame 2 is lost",
      "detail": "Later frames can still arrive while the gap remains."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Frames 3 and 4 buffered",
      "detail": "Acknowledge their arrival, but wait for frame 2 before delivering the sequence to the application."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Retransmit only frame 2",
      "detail": "The sender tracks the missing frame rather than repeating every later frame."
    },
    {
      "from": 1,
      "to": 0,
      "label": "Frame 2 acknowledged",
      "detail": "The gap is filled; frames 2, 3 and 4 can now be delivered in order."
    }
  ]
},
  "distance-vector": {
  "title": "Watch two routers count to infinity",
  "actors": [
    "Router A",
    "Router B"
  ],
  "intro": "Distance-vector teaching model without split horizon. A initially reaches destination D directly at cost 1; B reaches D through A at cost 2. Link A-D then fails.",
  "steps": [
    {
      "from": 1,
      "to": 0,
      "label": "Stale report: D costs 2",
      "detail": "B still believes its old route through A exists. It is not an independent path."
    },
    {
      "from": 0,
      "to": 0,
      "label": "A chooses B: cost 3",
      "detail": "A loses its direct link but accepts the stale neighbor report: one hop to B plus advertised 2."
    },
    {
      "from": 0,
      "to": 1,
      "label": "A reports distance 3",
      "detail": "B hears A advertise a route and fails to see the circular dependency."
    },
    {
      "from": 1,
      "to": 0,
      "label": "B reports distance 4",
      "detail": "B adds its link cost to A, then A can increase to 5. Packets can loop A-B."
    },
    {
      "from": 0,
      "to": 1,
      "label": "Counts rise toward unreachable",
      "detail": "A bounded infinity eventually stops the count. Split horizon prevents returning this dependent route to its source."
    }
  ]
},
  "email": {
  "title": "Separate mail transfer from mailbox access",
  "actors": [
    "Sender client",
    "Sending server",
    "Receiving server",
    "Recipient client"
  ],
  "intro": "Illustrative desktop mail path. Webmail instead uses HTTP/HTTPS between browser and provider. Message representation can include MIME parts.",
  "steps": [
    {
      "from": 0,
      "to": 1,
      "label": "Submit with SMTP",
      "detail": "The sender gives its submission server the envelope and message content."
    },
    {
      "from": 1,
      "to": 2,
      "label": "Relay using SMTP",
      "detail": "DNS MX information helps locate the recipient domain's mail server. Acceptance can precede reading."
    },
    {
      "from": 2,
      "to": 2,
      "label": "Store in the mailbox",
      "detail": "Store-and-forward mail does not require the recipient client to be online."
    },
    {
      "from": 2,
      "to": 3,
      "label": "Access with IMAP or POP3",
      "detail": "The recipient reads/synchronizes or downloads messages. This is distinct from sending mail."
    }
  ]
},
};
