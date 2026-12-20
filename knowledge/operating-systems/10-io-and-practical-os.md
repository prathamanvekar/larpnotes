# I/O and practical operating systems

The I/O subsystem exposes consistent interfaces, queues requests, buffers transfers, enforces access and coordinates devices. A **device driver** implements the device-specific protocol: configure registers/queues, submit work, handle completion and recover from errors. Devices and drivers can work concurrently with CPU execution.

## Polling, interrupts and DMA

**Polling** repeatedly checks device status; it avoids interrupt overhead but consumes CPU while waiting. **Interrupt-driven I/O** lets a device notify the CPU when attention is needed, reducing idle checking but adding handling overhead. To keep interrupt service routines brief, kernels commonly split handling into an urgent **top half** (acknowledge hardware, schedule work) and a deferred **bottom half** (softirqs, tasklets or workqueues). Devices expose registers via **port-mapped I/O** (special CPU instructions) or **memory-mapped I/O (MMIO)** (uncacheable physical addresses). High-rate systems can combine interrupts with polling/batching. **DMA** lets a device/controller transfer data to/from memory without the CPU copying each unit; the CPU still sets up descriptors, manages ownership and handles completion/errors. DMA and interrupts are complementary, not alternatives at the same layer. **Zero-copy** paths trim redundant copies on top of DMA: sending a file over a socket with `read`/`write` incurs four context switches and four copies (including user-space round trips), whereas `sendfile()` streams directly from the kernel page cache to the socket/NIC (avoiding user-space copies entirely when paired with scatter-gather DMA).

## Blocking, non-blocking and asynchronous I/O

Blocking/non-blocking describes whether an operation waits when it cannot progress. Synchronous/asynchronous describes the completion model; APIs use these terms differently, so explain the actual behavior.

| Pattern | Caller observes |
| --- | --- |
| Blocking read | Call may wait until data, EOF or an error; partial reads are still possible |
| Non-blocking read | Returns available data immediately or reports would-block, e.g. EAGAIN |
| Readiness notification | `select`/`poll`/`epoll` tells when attempting I/O is likely useful; the application still performs I/O |
| Asynchronous submission | Submit operation; completion is reported later via event, callback or completion queue |

A non-blocking socket does not make the caller's whole algorithm asynchronous. A regular filesystem read may block on storage even though bytes are ultimately copied from the page cache. Readiness and completion are different events; code must handle partial results, errors and races. On Linux, O_NONBLOCK has no effective non-blocking guarantee for ordinary regular-file storage I/O.

| Linux I/O API | Mechanism and scaling | Triggering / role |
| --- | --- | --- |
| `select` | Fixed-size FD bitmask (`FD_SETSIZE`, often 1024); scans all bits each call ($O(n)$) | Level-triggered readiness |
| `poll` | Dynamic `pollfd` array; removes fixed FD limit, still scans array each call ($O(n)$) | Level-triggered readiness |
| `epoll` | Kernel red-black tree + ready list; returns only ready descriptors ($O(1)$ per ready event) | Level- or edge-triggered readiness |
| `io_uring` | Shared user/kernel submission and completion ring buffers | True async I/O, including regular files, with fewer syscalls |

**Buffering** holds data temporarily to smooth speed/size mismatches. **Caching** retains reusable data to avoid retrieving it again. **Spooling** queues complete jobs for a serially shared device, such as a printer. One memory area can serve more than one purpose, but the goals differ.

## Virtual machines and containers

A virtual machine exposes virtual hardware to a guest OS, normally with a separate guest kernel. A **hypervisor** manages VMs: type 1 runs as the virtualization layer on hardware; type 2 is hosted on an OS. Real implementations blur this classification. Hardware assistance allows many guest instructions to execute directly while privileged effects are controlled.

A container isolates processes while sharing the host kernel. On a non-Linux host, Linux containers commonly run inside a Linux VM. Containers tend to start faster and use less per-instance memory than full guest OSs, but the shared kernel creates a different isolation boundary. Neither technology automatically guarantees security. Container images typically layer immutable directories using copy-on-write filesystems such as **OverlayFS**.

Linux **namespaces** change a process's view of resources: PID, mount, network, IPC, UTS hostname, user and cgroup namespaces are common examples; time namespaces also exist. **cgroups** account for and constrain groups' CPU, memory, I/O and process counts. Namespaces answer “what can this process see?”; cgroups answer “how much can it consume?” Neither replaces permissions, capabilities, seccomp or careful configuration. A cgroup namespace hides hierarchy views; it does not itself impose resource limits.

## Linux inspection commands

These examples are read-only except for explicitly labeled signaling/priority commands. Run them on a Linux machine; availability depends on distribution and installed tools.

| Question | Command | Interpretation |
| --- | --- | --- |
| What is running? | `ps -eo pid,ppid,stat,ni,%cpu,%mem,comm` | Snapshot, parent, state, nice value and resource estimates |
| What changes over time? | `top` | Interactive process/system sampling |
| How much memory is available? | `free -h` | Inspect available memory; low free alone is not pressure |
| Is the system paging? | `vmstat 1` | After the initial summary, inspect interval si/so, run queue and CPU fields |
| What does this process map? | `cat /proc/PID/maps` | Virtual regions and permissions; replace PID with the actual process ID |
| What is its memory footprint? | `cat /proc/PID/status` | VmSize is virtual size; VmRSS is resident memory, not necessarily uniquely owned |
| Which files are open? | `lsof -p PID` | Open descriptors/mappings; permissions may restrict visibility |
| Which calls does it make? | `strace -p PID` | Trace system calls/signals; can perturb timing and requires permission |
| Which sockets exist? | `ss -tuln` | Listening TCP/UDP sockets without hostname lookup |
| Storage usage? | `df -h` / `du -sh PATH` | Filesystem capacity versus files reachable under a path |

`kill -TERM PID` requests termination; `kill -KILL PID` forcibly terminates without user-space cleanup and is a last resort. Use only on processes you intend to stop. `nice`/`renice` influence scheduling niceness; a lower numeric nice value means more favorable scheduling, but is not a CPU reservation. Elevated privileges may be needed for some changes. In `ps` output, common Linux states are `R` (running/runnable), `S` (interruptible sleep), `D` (uninterruptible sleep, typically storage I/O; even `SIGKILL` waits until the kernel call returns), `T`/`t` (stopped or traced) and `Z` (zombie). Load average is not CPU utilization: on Linux it includes runnable and uninterruptible tasks, and must be interpreted relative to CPU count.

## Diagnosing CPU, memory and I/O bottlenecks

Start with a hypothesis and evidence. High CPU plus a long run queue suggests CPU contention. Major faults and swap traffic suggest memory pressure. Low CPU with high latency can indicate blocking I/O, locks or downstream services. A huge virtual size alone does not establish a leak; growing resident memory and allocation behavior are better clues. Tracing can distinguish repeated file reads, sleeps and waits, but alters the system being measured.

**Interview check:** Why does adding workers sometimes reduce throughput? More workers can increase context switches, contention and memory footprint until useful work per unit time falls. Bound concurrency and measure the limiting resource.

Sources: [UIC I/O systems](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/13_IOSystems.html), [Linux namespaces](https://man7.org/linux/man-pages/man7/namespaces.7.html), [kernel cgroup v2 guide](https://docs.kernel.org/admin-guide/cgroup-v2.html), [Linux open flags](https://man7.org/linux/man-pages/man2/open.2.html).
