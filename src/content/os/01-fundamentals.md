An **operating system (OS)** is software that manages hardware resources and provides services to programs. Programs work with processes, virtual addresses and files. The OS schedules CPUs, manages memory and storage, coordinates devices, enforces permissions and records resource use. The **kernel** is its privileged core. A shell or desktop environment normally runs in user space.

### OS goals, components and services

The main goals are **convenience** (usable abstractions), **efficiency** (effective resource use) and **protection** (controlled sharing and isolation). They can conflict: increasing throughput to its maximum does not necessarily give every user a quick response.

Process management creates processes and schedules their execution. Memory management allocates and protects address spaces. File and storage management organizes persistent data. The I/O subsystem and drivers coordinate devices. Protection, communication, error handling and resource accounting support these components. Applications use services such as program execution, file operations and IPC rather than managing hardware directly.

### User mode, kernel mode and system calls

**User space and kernel space** describe protected environments and memory regions. **User mode and kernel mode** describe CPU privilege levels. A user process cannot directly execute privileged instructions or read kernel memory without permission. Hardware protection and kernel validation enforce this separation.

| Event | Where it comes from | Why control changes |
| --- | --- | --- |
| System call | Intentional request by a program | Ask the kernel to perform a service, such as reading a file |
| Interrupt | External hardware event | A timer expires or a device reports completion |
| Exception | The executing instruction | Division by zero, a page fault or another synchronous condition |
| Trap | Architecture-dependent terminology | Often an intentional synchronous exception; sometimes a broad term for kernel entry |

A system call enters through a controlled interface, saves state, validates arguments and calls the requested service. A timer interrupt lets the OS regain control and preempt a task. Returning from a handler restores state and privileges. A kernel entry can return to the **same thread**: a mode switch does not imply a context switch.

A library call is not necessarily a system call. `strlen` normally stays in user space. Buffered `printf` may eventually invoke `write`. A page fault is synchronous with an instruction. A keyboard interrupt is asynchronous relative to it.

A **CLI or GUI** is a user interface. An **API** is a programming interface, such as a library's `open` function. A **system call** is the controlled kernel entry that may implement that request. These are different layers of interface, not synonyms.

### Kernel architectures

| Architecture | Structure | Trade-off |
| --- | --- | --- |
| Monolithic | Core services and drivers run in kernel space; Linux supports loadable modules | Efficient direct calls; a faulty privileged driver can corrupt the system |
| Microkernel | Small privileged core; more services run as separate processes, as in MINIX 3 or QNX | Stronger service isolation; communication adds coordination cost |
| Hybrid | Combines approaches while retaining substantial kernel services; Windows NT and XNU are common examples | A design description rather than a universal performance category |

A modular design is not necessarily a microkernel: a loadable Linux module still runs with kernel privileges.

### Layered OS structure

A **layered design** organizes services into levels, each using lower-level interfaces. For example, file operations can use block I/O, which uses device drivers. Defined boundaries make the design easier to understand and test. However, strict layers can add overhead. Choosing their boundaries can be difficult. Layers describe dependencies, not necessarily privilege boundaries. A monolithic kernel can also be layered.

### OS types and concurrency models

Batch systems process queued jobs with little interaction. Time-sharing systems give priority to interactive response. Real-time systems care about deadlines: a missed **hard** deadline violates correctness. A missed **soft** deadline makes the result less useful. Embedded systems perform specific tasks with limited resources. Distributed systems coordinate machines. Network operating systems expose network services without necessarily presenting a single unified machine. A system can belong to more than one category.

An **interactive** system responds to ongoing user input; **time sharing** uses short CPU turns to give tasks and users a quick response. A **multiuser** system lets several users share resources with separate identities and permissions. Multiuser describes who shares the system. Multiprocessing describes the execution hardware.

| Term | Precise meaning |
| --- | --- |
| Multiprogramming | Keep several jobs available so the CPU can run another when one waits |
| Multitasking | Interleave tasks, generally with preemption for responsiveness |
| Multiprocessing | Execute using multiple processors or cores |
| Multithreading | Maintain multiple execution streams inside a process |

**Concurrency** is overlapping progress. One core can switch between tasks. **Parallelism** is simultaneous execution on multiple resources. More workers do not guarantee a speedup: serial work, synchronization and memory bandwidth limit the speedup. With parallelizable fraction `p` and `n` workers, ideal Amdahl speedup is $\frac{1}{(1-p)+p/n}$, before overhead.

<details><summary>Check your understanding: how can a single core keep several applications responsive?</summary><p>Timer-driven scheduling interleaves runnable threads, and I/O waits leave opportunities for other work. The applications make concurrent progress without executing simultaneously on that core.</p></details>

Sources: [OSTEP introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/intro.pdf), [UIC OS structures](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/2_Structures.html).
