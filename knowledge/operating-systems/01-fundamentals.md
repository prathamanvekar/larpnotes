# Operating system fundamentals

An operating system manages hardware and gives programs usable abstractions: processes instead of raw CPUs, virtual addresses instead of physical RAM, files instead of storage blocks. It allocates resources, enforces isolation and permissions, handles failures and exposes services through system calls. The kernel is the privileged core; shells, desktop environments and utilities are usually user-space programs.

## Goals, components and OS services

An OS balances **convenience**, **efficient resource use** and **protection**. These goals can compete: filling the CPU with batch work is not the same as giving an interactive user a quick response.

Its main components manage processes, memory, files/storage and devices. Communication, protection, error handling and resource accounting support them. The services exposed to programs include loading/executing code, performing I/O, manipulating files and communicating with other processes. The user sees useful operations rather than having to schedule a device or allocate physical memory directly.

## User mode, kernel mode and system calls

**User space / kernel space** describe protected address-space regions and execution environments. **User mode / kernel mode** describe CPU privilege levels. A user program cannot directly execute privileged instructions or access arbitrary kernel memory. Hardware protection and kernel checks enforce this boundary. Entering kernel mode does not necessarily switch to another process.

| Event | Origin | What happens |
| --- | --- | --- |
| System call | A program intentionally requests a kernel service | A controlled entry (such as a trap or `syscall` instruction) saves state, validates arguments and dispatches a service such as `read` |
| Interrupt | An external hardware event, such as a timer or device completion | CPU transfers control to a handler; the scheduler may run afterward |
| Exception | The current instruction, such as division by zero or a missing page | Handler resolves the event, reports a signal or terminates execution |
| Trap | Terminology varies by architecture and textbook | Often an intentional synchronous exception; sometimes an umbrella term for kernel entry |

The timer prevents an ordinary user process from keeping the CPU forever. Returning from a handler restores execution state and privilege. CPUs track privilege with a **mode bit** (or privilege rings, such as ring 0 for kernel and ring 3 for user mode on x86); if user code attempts a privileged instruction, hardware raises an exception instead of executing it. System-call parameters pass from user space in one of three classic ways: in **CPU registers** (fastest, standard on x86-64 Linux), in a **memory block or table** whose address is passed in a register, or on the **stack**. Common Unix/Linux system calls span process control (`fork`, `execve`, `waitpid`, `_exit`), files (`openat`, `read`, `write`, `close`), memory (`mmap`, `brk`) and communication (`pipe`, `socket`, `epoll_wait`). A page fault is a synchronous exception; a keyboard interrupt is asynchronous relative to the interrupted instruction. A library call need not be a system call: `strlen` ordinarily stays in user space, while buffered `printf` may eventually invoke `write`.

A shell/CLI or graphical desktop is a **user interface**; an **API** is the interface used by program code. A library API can wrap a **system call**, the controlled entry into the kernel. They are related layers, not interchangeable terms.

## Kernel architectures

| Architecture | Placement and trade-off | Examples |
| --- | --- | --- |
| Monolithic | Many services and drivers execute in kernel space; direct calls are efficient, but a driver defect can corrupt the kernel | Linux is modular monolithic |
| Microkernel | A small privileged core handles essentials such as IPC and scheduling; more services are separate processes | MINIX 3, QNX; isolation improves, communication can cost more |
| Hybrid | Mixes design ideas while retaining substantial kernel-space services | Windows NT and XNU are commonly described this way |

Architecture labels are broad descriptions, not strict performance rankings. A loadable module is still privileged code; modularity alone does not make a microkernel.

## Booting a system

At power-on, the CPU executes firmware (**BIOS** or **UEFI**), which runs hardware checks (POST) and locates a bootable device. A **bootloader** (such as GRUB) loads the kernel image (and, on Linux, an initial RAM filesystem `initramfs`) into memory and transfers control to it. The kernel initializes core subsystems, mounts the root filesystem and starts the first user-space process (**PID 1**, such as `systemd` or `init`), which launches system services and login environments.

## Layered OS structure

In a **layered design**, higher-level services depend on lower-level interfaces: file operations might call block I/O, which calls drivers. Boundaries make the system easier to reason about and test, but can add call overhead and be hard to define cleanly. Layering organizes dependencies; it can exist inside a monolithic kernel without assigning each layer a separate privilege level.

## OS types and forms of concurrency

Batch systems execute queued jobs with little interaction. Time-sharing systems divide CPU time to keep interactive users responsive. Real-time systems prioritize timing guarantees: a **hard** deadline must be met for correctness; a **soft** deadline tolerates some misses with reduced utility. Embedded operating systems target constrained, purpose-specific devices. Distributed systems coordinate independent machines; a network OS exposes network services without necessarily presenting one unified system. These categories overlap.

**Interactive** means responding to ongoing user input; **time sharing** is a way to share short CPU turns among tasks/users. **Multiuser** means multiple user identities can share resources under permissions and accounting. It is different from multiprocessing, which concerns processors/cores rather than user identities.

| Term | Meaning |
| --- | --- |
| Multiprogramming | Keep multiple jobs available so another runs when one waits for I/O |
| Multitasking | Interleave tasks, usually through preemption, to support responsiveness |
| Multiprocessing | Use multiple processors or cores for execution |
| Multithreading | Have several execution streams inside one process |

**Concurrency** means tasks make overlapping progress; one core can interleave them. **Parallelism** means execution occurs at the same instant, requiring multiple execution resources. Neither guarantees speedup: synchronization, serial work and memory bandwidth can dominate. Amdahl's law bounds ideal speedup to $\frac{1}{(1-p)+p/n}$ when fraction `p` is parallelizable across `n` workers, ignoring overhead.

**Interview check:** Why can one core run a responsive browser and music player? Timer-driven scheduling interleaves runnable threads, and I/O waits let other threads run. There is concurrency without simultaneous instruction execution on that core.

Sources: [OSTEP introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/intro.pdf), [UIC OS structures](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/2_Structures.html).
