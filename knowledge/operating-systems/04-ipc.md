# Interprocess communication

Separate address spaces isolate processes, so cooperation needs explicit communication. **Shared memory** maps common storage into multiple processes; after setup, data can be exchanged without a kernel-mediated copy per message. The applications must synchronize access, define layout and manage lifetime. **Message passing** exchanges data through send/receive interfaces; it provides clearer ownership boundaries but may add copying, serialization and kernel work. Implementations can optimize either model, so “shared memory is always faster” is too broad.

## IPC mechanisms and their trade-offs

| Mechanism | Semantics and uses | Watch for |
| --- | --- | --- |
| Anonymous pipe | Usually a one-way byte stream, often between related processes; shell pipelines | No message boundaries; close unused ends or EOF may never arrive |
| Named pipe / FIFO | Filesystem name lets unrelated local processes rendezvous | Stream semantics still apply; opening may block until a peer appears |
| Message queue | Preserves message boundaries; some APIs support priorities | Capacity limits, message sizes and lifecycle; POSIX and System V APIs differ |
| Shared memory | Bulk data, shared buffers and high-throughput local exchange | Locks/atomics, memory ordering, ownership and recovery after a peer crashes |
| Signal | Small asynchronous event notification, such as termination or child status | Standard signals may coalesce; handlers have strict safe-operation limits |
| Socket | Local Unix-domain or network communication; stream or datagram | Framing for streams, partial I/O, disconnects and backpressure |

An anonymous pipe returns read and write descriptors. On Linux, writes of at most `PIPE_BUF` bytes have atomicity guarantees against interleaving with other writers, subject to API mode details; this is not the pipe's total buffer capacity. Readers can receive fewer bytes than requested. Reading returns EOF only after buffered data is consumed and **all** write ends have closed. Writing with no readers normally raises SIGPIPE or fails with EPIPE if the signal is handled/ignored.

TCP is a reliable ordered **byte stream**, not a sequence of application messages; one `send` need not match one `recv`. Use length-prefixing, delimiters or a defined protocol. UDP preserves datagrams but does not guarantee delivery or order. Unix-domain sockets stay on the same host and can transfer file descriptors on supporting systems.

## Synchronization and backpressure

Communication does not remove concurrency hazards. A shared ring buffer needs a protocol governing who owns each slot. A full pipe or queue can block a producer; non-blocking APIs instead report that progress is unavailable. Bound queues so slow consumers cannot turn a temporary load spike into unbounded memory growth.

“Blocking send” may mean waiting for buffer space, not waiting for the receiver to process the message. State the API guarantee before deriving behavior. Threads can use these IPC mechanisms too, although an in-process queue with appropriate synchronization is often simpler.

**Interview check:** Choose between a pipe and shared memory for a local video-processing pipeline. A pipe offers simple streaming and kernel backpressure. Shared memory can avoid repeatedly copying large frames, but needs explicit ownership, synchronization and crash handling. Measure the actual workload.

Sources: [Linux pipes](https://man7.org/linux/man-pages/man7/pipe.7.html), [Linux IPC overview](https://man7.org/linux/man-pages/man7/sysvipc.7.html), [Linux sockets](https://man7.org/linux/man-pages/man7/socket.7.html).
