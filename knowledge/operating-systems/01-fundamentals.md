# Operating system fundamentals

An **operating system (OS)** manages a computer's hardware and exposes usable abstractions (processes, virtual memory, and files) to applications. It schedules CPUs, allocates and protects memory, organizes storage, drives devices, enforces permissions, and tracks resource usage. Its privileged core is the **kernel**, whereas programs like a shell or desktop environment normally run in user space.

## OS goals, components and services

An OS balances three goals that sometimes pull against each other: **convenience** (clean abstractions), **efficiency** (making full use of hardware), and **protection** (safe sharing and isolation). Maximizing batch throughput, for example, can worsen interactive response time.

Core subsystems divide that work cleanly: process management creates and schedules tasks, memory management allocates and isolates address spaces, file and storage management handles persistent data, and the I/O subsystem coordinates devices through drivers. Protection, communication, error handling, and accounting tie those pieces together so applications call OS services rather than touching hardware directly.

## User mode, kernel mode and system calls

**User space** and **kernel space** refer to separate memory regions and runtime environments, while **user mode** and **kernel mode** refer to the CPU privilege levels enforcing them. User code cannot run privileged instructions or read kernel memory directly; hardware checks and kernel validation guard the boundary.

| Event | Where it comes from | Why control changes |
| --- | --- | --- |
| System call | Intentional request by a program | Ask the kernel to perform a service, such as reading a file |
| Interrupt | External hardware event | A timer expires or a device reports completion |
| Exception | The executing instruction | Division by zero, a page fault or another synchronous condition |
| Trap | Architecture-dependent terminology | Often an intentional synchronous exception; sometimes a broad term for kernel entry |

A system call crosses into the kernel through a controlled gate (such as a trap or `syscall` instruction), saves CPU state, validates its arguments, and runs the requested service. Timer interrupts let the OS reclaim the CPU and preempt a running task. Returning from a handler restores the saved state and drops back to user mode; because the kernel can return straight to the **same thread**, a mode switch does not imply a context switch.

CPUs track privilege with a **mode bit** (or rings, such as ring 0 for kernel and ring 3 for user mode on x86). If user code attempts a privileged instruction, the hardware traps with an exception instead of running it. Parameters pass from user space to the kernel in three classic ways: in **CPU registers** (fastest, used on x86-64 Linux), in a **memory block** whose address travels in a register, or on the **stack**. Common Linux system calls cover process control (`fork`, `execve`, `waitpid`, `_exit`), files (`openat`, `read`, `write`, `close`), memory (`mmap`, `brk`), and communication (`pipe`, `socket`, `epoll_wait`).

Do not confuse library functions with system calls: `strlen` stays entirely in user space, while buffered `printf` invokes `write` only when flushing. Similarly, a page fault happens *synchronously* because of the executing instruction, whereas a keyboard interrupt arrives *asynchronously* from hardware. And keep interface layers distinct: a **CLI/GUI** is a user interface, an **API** (such as libc's `open`) is a programming interface, and a **system call** is the kernel entry that implements it underneath.

## Kernel architectures

| Architecture | Structure | Trade-off |
| --- | --- | --- |
| Monolithic | Core services and drivers run in kernel space; Linux supports loadable modules | Efficient direct calls; a faulty privileged driver can corrupt the system |
| Microkernel | Small privileged core; more services run as separate processes, as in MINIX 3 or QNX | Stronger service isolation; communication adds coordination cost |
| Hybrid | Combines approaches while retaining substantial kernel services; Windows NT and XNU are common examples | A design description rather than a universal performance category |

A modular design is not necessarily a microkernel: a loadable Linux module still runs with kernel privileges.

## Booting a system

When power is applied, the CPU starts executing firmware (**BIOS** or **UEFI**), which runs hardware checks (POST) and locates a bootable device. A **bootloader** (such as GRUB) loads the kernel image (and, on Linux, an initial RAM filesystem `initramfs`) into memory and transfers control to it. The kernel initializes core subsystems, mounts the root filesystem, and launches the first user-space process (**PID 1**, such as `systemd` or `init`), which starts system services and login environments.

## Layered OS structure

A **layered design** stacks services into levels where each layer builds only on the one below it (for example, file operations calling block I/O, which calls device drivers). Clean boundaries aid understanding and testing, though strict layering can add overhead and boundaries are hard to draw. Layers express *dependency* rather than CPU privilege, so even a monolithic kernel can be layered.

## OS types and concurrency models

Operating systems are often grouped by their primary goal (and a real OS can span several categories):

- **Batch:** processes queued jobs with little user interaction.
- **Time-sharing / interactive:** gives tasks short CPU turns to respond promptly to ongoing input.
- **Real-time:** prioritizes deadlines, where missing a **hard** deadline breaks correctness while missing a **soft** deadline only degrades usefulness.
- **Embedded:** runs dedicated tasks under tight hardware constraints.
- **Distributed vs network OS:** a distributed OS coordinates machines to appear as one system, whereas a network OS exposes remote services while keeping machines distinct.

Keep **multiuser** (multiple accounts sharing a system with separate permissions) distinct from **multiprocessing** (hardware with multiple CPUs or cores).

| Term | Precise meaning |
| --- | --- |
| Multiprogramming | Keep several jobs available so the CPU can run another when one waits |
| Multitasking | Interleave tasks, generally with preemption for responsiveness |
| Multiprocessing | Execute using multiple processors or cores |
| Multithreading | Maintain multiple execution streams inside a process |

**Concurrency** means tasks make overlapping progress (even a single core interleaves them), whereas **parallelism** means tasks execute *simultaneously* on multiple cores. Adding workers never guarantees linear speedup because serial code, synchronization, and memory bandwidth get in the way: with parallelizable fraction `p` and `n` workers, Amdahl's ideal upper bound before overhead is $\frac{1}{(1-p)+p/n}$.

<details><summary>Check your understanding: how can a single core keep several applications responsive?</summary><p>Timer-driven preemption quickly interleaves runnable threads, and I/O waits free the core for other work. Applications make concurrent progress without literally running at the same instant.</p></details>

Sources: [OSTEP introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/intro.pdf), [UIC OS structures](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/2_Structures.html).
