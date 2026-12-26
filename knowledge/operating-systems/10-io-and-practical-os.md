# I/O and practical operating systems

The I/O subsystem exposes uniform interfaces, queues requests, buffers data, and enforces permissions, while each **device driver** speaks its hardware's specific registers, queues, completion events, and error recovery so CPU and device work can overlap.

## Polling, interrupts and DMA

**Polling** loops over device status (trading CPU cycles for lower notification latency), whereas **interrupt-driven I/O** lets hardware tap the CPU only when work finishes. To keep interrupt handlers short, kernels split them into an urgent **top half** (acknowledge hardware, schedule follow-up) and a deferred **bottom half** (softirqs, tasklets, or workqueues). Devices expose registers via either **port-mapped I/O** (special CPU instructions) or **memory-mapped I/O (MMIO)** (uncacheable physical addresses); high-rate stacks often blend interrupts, batching, and polling.

**Direct Memory Access (DMA)** lets hardware transfer buffers straight to or from RAM while the CPU only sets up descriptors and handles completion interrupts. **Zero-copy** paths push that further: serving a file to a socket with `read`/`write` incurs four context switches and four copies (round-tripping through user space), whereas `sendfile()` streams directly from the kernel page cache to the socket/NIC (skipping user-space copies altogether with scatter-gather DMA).

## Blocking, non-blocking and asynchronous I/O

Two separate axes describe I/O APIs: **blocking vs non-blocking** asks whether the call waits when data is not ready, while **synchronous vs asynchronous** asks how completion gets reported. Because API names vary, describe the actual behavior explicitly:

| Model | Caller behavior |
| --- | --- |
| Blocking read | May wait for data, EOF or error; may still return a partial result |
| Non-blocking read | Returns what is available, or would-block such as EAGAIN |
| Readiness notification | select/poll/epoll tells when attempting I/O is useful; caller still performs the operation |
| Async submission | Submit now; receive completion later through event, callback or completion queue |

Non-blocking sockets do not make an entire algorithm asynchronous. Readiness is not completion, and partial results/errors must be handled. Regular-file reads can wait for storage. On Linux O_NONBLOCK does not provide a meaningful non-blocking storage-I/O guarantee for ordinary files.

| Linux I/O API | Mechanism and scaling | Triggering / role |
| --- | --- | --- |
| `select` | Fixed-size FD bitmask (`FD_SETSIZE`, often 1024); scans all bits each call ($O(n)$) | Level-triggered readiness |
| `poll` | Dynamic `pollfd` array; removes fixed FD limit, still scans array each call ($O(n)$) | Level-triggered readiness |
| `epoll` | Kernel red-black tree + ready list; returns only ready descriptors ($O(1)$ per ready event) | Level- or edge-triggered readiness |
| `io_uring` | Shared user/kernel submission and completion ring buffers | True async I/O, including regular files, with fewer syscalls |

**Buffering** absorbs speed or chunk-size mismatches between producer and consumer, **caching** keeps reusable copies nearby to skip repeated reads, and **spooling** queues jobs for an exclusive serial device such as a printer. One memory region can serve more than one role, yet the goals stay distinct.

## Virtual machines, containers and isolation

A **virtual machine (VM)** runs its own guest OS and kernel atop virtualized hardware managed by a **hypervisor** (Type 1 on bare metal, Type 2 hosted on an OS, though real stacks blur the line). Hardware virtualization extensions let most guest instructions run directly on the CPU while trapping privileged ops.

A **container** isolates ordinary processes that share one host kernel (which is why Linux containers on macOS/Windows run inside a lightweight Linux VM). Containers start faster with less memory overhead than VMs, trading away a separate kernel boundary (and neither VMs nor containers guarantee security automatically). Container images layer immutable directories via copy-on-write filesystems like **OverlayFS**.

On Linux, **namespaces** (PID, mount, network, IPC, UTS, user, cgroup, time) isolate *what a process can see*, while **cgroups** meter and cap *how much CPU, memory, I/O, or PIDs it can consume*. (A cgroup namespace only changes the visible hierarchy; it sets no resource limits on its own.) Permissions, capabilities, and `seccomp` layer additional controls.

## Linux process and resource inspection commands

Replace PID/PATH with actual values. Tools and permissions vary by distribution. These inspection commands are read-only, although tracing can affect timing.

| Question | Command | Read the result carefully |
| --- | --- | --- |
| Which processes exist? | `ps -eo pid,ppid,stat,ni,%cpu,%mem,comm` | Snapshot, parent, state, nice value and estimates |
| What is busy now? | `top` | Sample changes over time |
| Is RAM under pressure? | `free -h` | Available memory matters more than free alone |
| Is paging occurring? | `vmstat 1` | First line is a summary; later lines show intervals, including si/so |
| What is mapped? | `cat /proc/PID/maps` | Virtual regions and permissions |
| How large is the resident set? | `cat /proc/PID/status` | VmSize is virtual; VmRSS is resident, not uniquely owned |
| Which resources are open? | `lsof -p PID` | Files, mappings and descriptors |
| Where is execution waiting? | `strace -p PID` | Calls and signals; tracing requires permission and perturbs behavior |
| Which sockets listen? | `ss -tuln` | TCP/UDP listeners, numeric output |
| Where is storage used? | `df -h` and `du -sh PATH` | Filesystem usage versus reachable files |

`kill -TERM PID` requests termination; `kill -KILL PID` prevents user-space cleanup and is a last resort. Use these only for work you intend to stop. `nice`/`renice` adjust niceness: smaller values are more favorable, not a CPU reservation. Some changes require privileges. In `ps` output, common Linux states are `R` (running/runnable), `S` (interruptible sleep), `D` (uninterruptible sleep, typically storage I/O; even `SIGKILL` waits until the kernel call returns), `T`/`t` (stopped or traced) and `Z` (zombie). Linux load average includes runnable and uninterruptible tasks, so it is not CPU utilization and must be compared with CPU count.

## Diagnosing CPU, memory and I/O bottlenecks

High CPU paired with a long run queue points to CPU contention, while major page faults and swap activity point to memory pressure. Low CPU paired with high latency usually means tasks are stuck waiting on I/O, locks, or downstream services (and a huge virtual size alone rarely proves a leak; watch resident growth instead). Adding workers can actually *lower* throughput once context switches, lock contention, and memory pressure dominate, so bound concurrency, form a hypothesis, and measure the bottleneck directly.

<details><summary>Check your understanding: why can a service be slow while CPU usage is low?</summary><p>Because its threads spend their time blocked on disk/network I/O, contended locks, queues, or downstream services. Low CPU only shows the processor is idle, not that the service is healthy.</p></details>

Sources: [UIC I/O systems](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/13_IOSystems.html), [Linux namespaces](https://man7.org/linux/man-pages/man7/namespaces.7.html), [kernel cgroup v2 guide](https://docs.kernel.org/admin-guide/cgroup-v2.html), [Linux open flags](https://man7.org/linux/man-pages/man2/open.2.html).
