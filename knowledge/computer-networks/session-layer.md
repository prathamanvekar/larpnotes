# Session layer

## Session layer responsibilities

The **session layer** manages a logical conversation between applications: starting it, coordinating the exchange and closing it. A conversation may involve several messages rather than a single request. In TCP/IP systems, applications or libraries usually provide these functions instead of a separate session-layer protocol.

## Conversation and dialogue management

**Session management** keeps track of an ongoing exchange and when it ends. **Dialogue control** coordinates whose turn it is to communicate, or allows both sides to exchange data at once. This is application conversation control, not scheduling access to a shared network cable.

## Checkpoints and recovery

A **checkpoint** records progress in a long exchange so work can resume from an agreed point after an interruption. For example, a transfer might resume after its last confirmed chunk instead of starting over. In practice, systems implement session-style semantics through **TLS session resumption**, **RPC/SMB conversations**, and **application-level login/token sessions** rather than a standalone OSI layer 5 protocol. Recovery requires support from the communicating software; the OSI model does not make every application resumable.

Sources: [OSI session-layer responsibilities](https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/).
