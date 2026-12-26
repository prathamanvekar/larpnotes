# Session layer

## Session layer responsibilities

The **session layer** manages ongoing multi-message conversations between applications: opening them, coordinating exchanges, and closing them cleanly. On TCP/IP networks, apps and libraries handle this directly rather than using a separate layer-5 protocol.

## Conversation and dialogue management

**Session management** tracks conversation lifetime, while **dialogue control** coordinates application-level turns (one-at-a-time vs simultaneous exchange), distinct from link-level medium access.

## Checkpoints and recovery

A **checkpoint** records progress in a long exchange so an interrupted transfer can resume from its last confirmed chunk instead of starting over (provided the software implements it). In real systems, session-style features show up as **TLS session resumption**, **RPC/SMB conversations**, and **application-level login/token sessions** rather than a standalone OSI layer.

Sources: [OSI session-layer responsibilities](https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/).
