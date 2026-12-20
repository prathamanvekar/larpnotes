Processes have isolated address spaces, so cooperation requires explicit communication. **Shared memory** maps common storage into several processes. After setup, data need not pass through a kernel copy on every exchange. Applications must agree on layout, ownership, synchronization and lifetime. **Message passing** exchanges data through send/receive operations, providing clearer boundaries at a possible cost in copying, serialization and kernel work. Optimizations vary. Neither is universally faster.

### IPC mechanisms and their trade-offs

| Mechanism | Useful for | Contract and pitfalls |
| --- | --- | --- |
| Anonymous pipe | Shell pipelines, related local processes | Usually one-way byte stream, no message boundaries; close unused ends |
| Named pipe / FIFO | Unrelated local processes locating a shared endpoint | Filesystem name, stream semantics; opening may wait for a peer |
| Message queue | Discrete records, sometimes with priorities | Preserved boundaries; capacity and message-size limits; POSIX/System V differ |
| Shared memory | Large local buffers and bulk exchange | Explicit synchronization and crash/lifetime management |
| Signal | Small asynchronous notifications | Standard signals may coalesce; handlers must use async-signal-safe operations |
| Socket | Local Unix-domain or network communication | Stream/datagram variants, partial operations, framing and disconnects |

A pipe returns read and write descriptors. On Linux, writes no larger than **PIPE_BUF** have specified atomicity against interleaving by other writers. This is not the pipe's total capacity. Reads can return fewer bytes than requested. EOF arrives after buffered bytes are consumed and **all write ends are closed**. A leaked writer descriptor can therefore leave a reader waiting forever. Writing without readers normally produces SIGPIPE, or EPIPE if the signal is handled or ignored.

### Streams, messages and backpressure

TCP supplies an ordered reliable byte stream, not application message boundaries: one send is not guaranteed to correspond to one receive. Use a length prefix, delimiters or a defined framing protocol. UDP retains datagram boundaries but does not guarantee delivery or ordering. Unix-domain sockets communicate locally and can support passing file descriptors.

A full queue or pipe can block the producer. A non-blocking interface reports that progress is unavailable. Bounded queues provide **backpressure** so slow consumers do not cause limitless memory growth. A blocking send may wait only for buffer space, not for the receiver to finish processing. Shared memory still needs a protocol: producer and consumer must know who owns each slot and when data is ready.

Threads can use these mechanisms too, though a synchronized in-process queue may be simpler. For a local video pipeline, pipes offer easy streaming and backpressure. Shared memory can reduce repeated frame copying at the cost of ownership and failure-handling complexity.

<details><summary>Check your understanding: why can a pipe reader wait after the producer exits?</summary><p>Another process may still hold a write descriptor, perhaps inherited through fork. EOF requires all write ends to close, not just the intended producer's descriptor.</p></details>

Sources: [Linux pipes](https://man7.org/linux/man-pages/man7/pipe.7.html), [IPC](https://man7.org/linux/man-pages/man7/sysvipc.7.html), [sockets](https://man7.org/linux/man-pages/man7/socket.7.html), [signal safety](https://man7.org/linux/man-pages/man7/signal-safety.7.html).
