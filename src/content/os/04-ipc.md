Because processes have isolated address spaces, cooperation requires explicit **inter-process communication (IPC)**. **Shared memory** maps a common region into multiple processes so exchanges skip per-message kernel copying after setup, leaving applications to handle layout, ownership, synchronization, and cleanup. **Message passing** exchanges data via kernel `send`/`receive` calls, giving cleaner isolation at the cost of extra copying or serialization. Neither approach is universally faster; choose based on message size, frequency, and safety needs.

### IPC mechanisms and their trade-offs

| Mechanism | Useful for | Contract and pitfalls |
| --- | --- | --- |
| Anonymous pipe | Shell pipelines, related local processes | Usually one-way byte stream, no message boundaries; close unused ends |
| Named pipe / FIFO | Unrelated local processes locating a shared endpoint | Filesystem name, stream semantics; opening may wait for a peer |
| Message queue | Discrete records, sometimes with priorities | Preserved boundaries; capacity and message-size limits; POSIX/System V differ |
| Shared memory | Large local buffers and bulk exchange | Explicit synchronization and crash/lifetime management |
| Signal | Small asynchronous notifications | Standard signals may coalesce; handlers must use async-signal-safe operations |
| Socket | Local Unix-domain or network communication | Stream/datagram variants, partial operations, framing and disconnects |

`pipe(fd)` creates a unidirectional (half-duplex) byte stream between related processes; two-way communication needs two pipes or `socketpair()`. After `fork()`, each side must close its unused end (writer closes read, reader closes write). On Linux, writes up to **`PIPE_BUF`** bytes are atomic against interleaving from concurrent writers, though `PIPE_BUF` is not the pipe's full buffer size. Reads can return fewer bytes than requested, and `EOF` arrives only after buffered bytes drain and *every* write descriptor closes (a single leaked writer stalls the reader indefinitely). Writing with no readers triggers `SIGPIPE`, or `EPIPE` if handled or ignored.

For **named pipes**, `mkfifo()` creates a filesystem entry so unrelated processes can meet by path. For **shared memory**, POSIX uses `shm_open()`, `ftruncate()` to size the object, and `mmap()` to map it into each process; legacy System V uses `shmget()`/`shmat()`, where segments persist in the kernel until explicitly removed.

**Signals** deliver asynchronous notifications such as `SIGINT` (interrupt), `SIGTERM` (polite termination request), `SIGKILL` (forced termination), `SIGSTOP` (pause) and `SIGCHLD` (child state change). **`SIGKILL` and `SIGSTOP` cannot be caught, blocked or ignored**, which is why `SIGTERM` is tried before `SIGKILL`. Standard signals are tracked as a pending bitmask and can coalesce when delivered repeatedly, whereas real-time signals are queued in order. Signal handlers can interrupt normal code mid-lock, so they must call only **async-signal-safe** functions (not `printf` or `malloc`).

### Streams, messages and backpressure

TCP gives an ordered, reliable **byte stream** with no message boundaries, so a single `send` never guarantees a matching `recv`; frame messages with a length prefix or delimiter. UDP preserves datagram boundaries while dropping delivery and ordering guarantees. Unix-domain sockets stay local and can even pass open file descriptors between processes.

When a bounded pipe or queue fills up, blocking calls wait for space (while non-blocking calls return immediately with would-block). That **backpressure** prevents slow consumers from causing unbounded memory growth, though a blocking send only guarantees buffer space, not that the peer finished processing. With shared memory, producer and consumer must still agree on slot ownership and readiness signals.

Threads can use IPC too, though a synchronized in-process queue is usually simpler. Higher-level **RPC** frameworks (such as gRPC) wrap sockets with typed stubs, serialization, and timeouts so remote calls resemble local ones. In a local video pipeline, pipes give simple streaming and backpressure, while shared memory avoids copying huge frames at the price of stricter lifetime and crash handling.

<details><summary>Check your understanding: why can a pipe reader wait after the producer exits?</summary><p>Because another process (often the parent or a sibling that inherited the descriptor through <code>fork</code>) may still hold a write end open. <code>EOF</code> arrives only once *every* write descriptor is closed.</p></details>

Sources: [Linux pipes](https://man7.org/linux/man-pages/man7/pipe.7.html), [IPC](https://man7.org/linux/man-pages/man7/sysvipc.7.html), [sockets](https://man7.org/linux/man-pages/man7/socket.7.html), [signal safety](https://man7.org/linux/man-pages/man7/signal-safety.7.html).
