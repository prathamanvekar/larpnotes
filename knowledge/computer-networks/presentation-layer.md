# Presentation layer

## Presentation layer responsibilities

The **presentation layer** bridges differences in data representation between endpoints: the application defines *what* a message means, while presentation rules determine *how* it is encoded, transformed, and reconstructed on the wire.

## Data formats and character encoding

Both sides must agree on how raw bytes represent values:

- **Character encodings** such as UTF-8 (decoding with the wrong encoding scrambles intact bytes).
- **Endianness** (TCP/IP standardizes big-endian **network byte order** via `htons`/`ntohl`).
- **Serialization formats** such as JSON, XML, and Protocol Buffers.
- **Text-safe encodings** such as **Base64** (representation only, never encryption).

## Compression and encryption

**Compression** shrinks payloads and **encryption** protects their contents, both reversed at the receiver before interpretation (their algorithms live in the Transport chapter). Modern stacks handle these inside libraries or protocols like TLS rather than a separate OSI layer.

Sources: [OSI presentation-layer responsibilities](https://www.ibm.com/think/topics/osi-model).
