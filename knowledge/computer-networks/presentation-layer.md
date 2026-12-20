# Presentation layer

## Presentation layer responsibilities

The **presentation layer** makes exchanged data understandable to both endpoints by handling its representation. The application decides what a message means; presentation functions determine how that message is encoded, transformed and reconstructed.

## Data formats and character encoding

Endpoints must agree on a **data format** and how values are represented. For text, a **character encoding** such as UTF-8 maps characters to bytes. Reading those bytes with the wrong encoding can produce incorrect characters even when the network delivered every byte correctly. Binary fields also require agreement on **endianness** (TCP/IP standardizes big-endian **network byte order**, converted via helpers such as `htons`/`ntohl`), structured **serialization** formats (such as JSON, XML or Protocol Buffers), and text-safe encodings like **Base64** (representation only, not encryption).

## Compression and encryption

**Compression** reduces the data needed to represent information; **encryption** protects its contents. The receiver applies the corresponding decompression or decryption before interpreting the result. Their algorithms are covered in the Transport chapter, so only their representation role matters here. Real systems do not necessarily package these functions into a separate OSI layer.

Sources: [OSI presentation-layer responsibilities](https://www.ibm.com/think/topics/osi-model).
