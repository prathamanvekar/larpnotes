The I/O subsystem exposes interfaces, queues work, buffers transfers and enforces access. A **device driver** implements the device-specific protocol: configure registers/queues, submit work, handle completion and recover from errors. CPU and device activity can overlap.

### Polling, interrupts and DMA

**Polling** checks device status repeatedly, spending CPU to avoid notification overhead. **Interrupt-driven I/O** lets the device request CPU attention, reducing idle polling but adding handler costs. High-rate systems often combine interrupts, batching and polling.

**Direct Memory Access (DMA)** lets a device/controller transfer data to or from memory without the CPU copying every unit. The CPU still configures descriptors, coordinates ownership and handles completion/errors. DMA can use an interrupt to report completion: these mechanisms solve different parts of I/O.

### Blocking, non-blocking and asynchronous I/O

Blocking/non-blocking concerns whether a call waits when progress is unavailable. Synchronous/asynchronous concerns how completion is reported. Terminology varies by API, so describe behavior explicitly.

| Model | Caller behavior |
| --- | --- |
| Blocking read | May wait for data, EOF or error; may still return a partial result |
| Non-blocking read | Returns what is available, or would-block such as EAGAIN |
| Readiness notification | select/poll/epoll tells when attempting I/O is useful; caller still performs the operation |
| Async submission | Submit now; receive completion later through event, callback or completion queue |

Non-blocking sockets do not make an entire algorithm asynchronous. Readiness is not completion, and partial results/errors must be handled. Regular-file reads can wait for storage. On Linux O_NONBLOCK does not provide a meaningful non-blocking storage-I/O guarantee for ordinary files.

**Buffering** smooths producer/consumer speed or size mismatches. **Caching** retains reusable content to avoid fetching it again. **Spooling** queues jobs for a serial shared device, such as a printer. These roles can overlap in one memory area, but the purposes differ.

### Virtual machines, containers and isolation

A **virtual machine** exposes virtual hardware to a guest OS, normally with a separate kernel. A **hypervisor** manages this boundary. Type 1 runs as the virtualization layer on hardware. Type 2 is hosted on an OS, with real implementations sometimes blurring the classification. Hardware assistance allows much guest execution directly on the CPU while controlling privileged effects.

A **container** isolates processes sharing a host kernel. Linux containers on another host OS commonly run inside a Linux VM. Containers tend to start faster with less per-instance OS memory, but have a shared-kernel boundary. Neither VMs nor containers automatically guarantee security.

Linux **namespaces** control views of resources: PID, mount, network, IPC, UTS, user, cgroup and time namespaces isolate different aspects. **cgroups** account for and limit CPU use, memory use, I/O and process counts. Think “what can it see?” versus “how much can it consume?” A cgroup namespace changes the visible hierarchy. It does not limit the speedup by itself. Permissions, capabilities and seccomp add separate controls.

### Linux process and resource inspection commands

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

`kill -TERM PID` requests termination; `kill -KILL PID` prevents user-space cleanup and is a last resort. Use these only for work you intend to stop. `nice`/`renice` adjust niceness: smaller values are more favorable, not a CPU reservation. Some changes require privileges. Linux load average includes runnable and uninterruptible tasks, so it is not CPU utilization and must be compared with CPU count.

### Diagnosing CPU, memory and I/O bottlenecks

High CPU and a long run queue suggest CPU contention. Major faults and swap traffic suggest memory pressure. Low CPU with high latency can indicate I/O, locks or downstream waits. A large virtual size alone does not prove a leak: examine resident growth and allocations. More workers can reduce throughput through context switches, contention and memory pressure. Bound concurrency, form a hypothesis, and measure the limiting resource.

<details><summary>Check your understanding: why can a service be slow while CPU usage is low?</summary><p>It may spend time blocked on storage, a lock, a remote service or a queue. Low CPU means the processor is not the bottleneck at that moment. It does not mean the system has no bottleneck.</p></details>

Sources: [UIC I/O](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/13_IOSystems.html), [namespaces](https://man7.org/linux/man-pages/man7/namespaces.7.html), [cgroup v2](https://docs.kernel.org/admin-guide/cgroup-v2.html), [open](https://man7.org/linux/man-pages/man2/open.2.html).
