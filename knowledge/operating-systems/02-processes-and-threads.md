# Processes and threads

A **program** is code and data stored as an executable. A **process** is an executing instance with a virtual address space and owned resources. A **thread** is a schedulable execution stream within a process. A process can have many threads; launching the same program twice normally creates separate processes.

## Lifecycle and saved state

The five-state model separates readiness from waiting:

```text
New --admit--> Ready --dispatch--> Running --exit--> Terminated
                ^                    |
                |<----preempt--------|
                |                    | wait for I/O/event
                |                    v
                +---event complete-- Blocked
```

Ready means waiting for CPU; blocked means unable to proceed until an event occurs. I/O completion moves a blocked process to ready, not necessarily straight to running. Suspended-ready and suspended-blocked states extend this model when discussing swapping. Actual OS state names differ.

## Seven-state process model

The seven-state model keeps New, Ready, Running, Blocked and Terminated, and adds **Ready/Suspended** and **Blocked/Suspended**. It distinguishes event waiting from memory residency. In this classical swapping model, suspension moves a process out of main memory to free space; activation brings it back. A suspended process cannot be dispatched directly.

| State | Meaning |
| --- | --- |
| New | Created, but not yet admitted to the ready queues. |
| Ready | Resident and runnable, waiting for CPU time. |
| Running | Executing on a CPU. |
| Blocked | Resident but waiting for an event, such as I/O completion. |
| Ready/Suspended | Nonresident, with no pending event preventing execution; needs activation before scheduling. |
| Blocked/Suspended | Nonresident and still waiting for an event; activation alone does not make it ready. |
| Terminated | Execution has ended; remaining status and resources await the applicable cleanup. |

```text
New --admit--> Ready --dispatch--> Running --exit--> Terminated
                ^                    |
                +------preempt-------+
                ^                    |
                | event occurs       | wait for event
                |                    v
                +----------------- Blocked

Ready   --suspend--> Ready/Suspended
Ready   <--activate-- Ready/Suspended
Blocked --suspend--> Blocked/Suspended
Blocked <--activate-- Blocked/Suspended

Blocked/Suspended --event occurs--> Ready/Suspended
New --admit while nonresident--> Ready/Suspended (model variant)
```

**Event completion and activation are independent.** If the event occurs first, Blocked/Suspended → Ready/Suspended, then activation leads to Ready. If activation happens first, Blocked/Suspended → Blocked, then event completion leads to Ready. Only a subsequent dispatch leads to Running. Suspending a running process stops its CPU execution; this can be represented as preemption to Ready followed by suspension.

A typical sequence is **Blocked → Blocked/Suspended → Ready/Suspended → Ready → Running**: wait for I/O, suspend, complete I/O, activate, dispatch. An event completing while suspended does not automatically bring the process back into memory.

This is a conceptual whole-process swapping model, not the exact Linux `ps` state list. Demand paging can evict individual pages without moving an entire process into a suspended state. An administrative stop such as SIGSTOP does not itself imply swapping.

References for this extension: [Frankfurt University of Applied Sciences, process-state models](https://www.christianbaun.de/BTS2425/Skript/bts_WS2425_slideset_07_en.pdf#page=16), [Brooklyn College, suspend-state transitions](https://www.sci.brooklyn.cuny.edu/~jniu/teaching/csc33200/files/0924-ProcessConceptAndState.pdf#page=8).

## Process Control Block and context switching

A **Process Control Block (PCB)** records PID, state, program counter, saved registers, scheduling/accounting information, address-space metadata, credentials and references to open resources. Kernels with thread scheduling keep corresponding per-thread state too.

The **PID** identifies the process; its **parent PID** identifies its current parent and can change on reparenting. User/group credentials describe authorization, not execution position. Threads have their own identifiers and saved contexts. IDs are not memory addresses and may be reused after their lifetimes end.

A **context switch** saves one execution context and restores another: store the current CPU registers and program counter in its PCB, update its state and move it to the appropriate queue, pick the next runnable task, swap memory-management context (such as the page-table root register) when switching processes, and restore the next task's saved registers. Tagged TLB entries can reduce invalidation across address-space switches. Direct costs include saving registers and scheduler work. Indirect costs include disturbed instruction/data caches, TLB locality and branch prediction. A thread switch within a process often avoids changing address spaces but is not free. A mode switch into the kernel can return to the same thread without a context switch.

## Address space and ownership

| Region | Typical contents |
| --- | --- |
| Text | Executable instructions, commonly read-only and shareable |
| Read-only data | Constants and literal data |
| Initialized data | Globals/statics with explicit nonzero initial values |
| BSS | Zero-initialized globals/statics; the loader supplies zeroed memory |
| Heap | Dynamically allocated objects, managed by an allocator |
| Mappings | Shared libraries, anonymous mappings and mapped files |
| Stack | Call frames, return information and automatic variables; one per thread |

This is a conceptual layout. ASLR, architecture and runtime alter placement; the traditional heap-up/stack-down drawing is not a universal physical arrangement. Virtual regions need not be adjacent in RAM. A thread's stack is private by convention, but other threads in the same address space can access it if given a valid pointer.

Threads share code, heap, globals, process credentials and file descriptors. Each has its own registers, program counter, stack and thread-local storage. Processes isolate accidental memory writes more strongly, but IPC and process creation can cost more than shared-memory thread communication.

| Aspect | Process | Thread |
| --- | --- | --- |
| Address space | Separate virtual address space | Shared within the same process |
| Private state | Entire address space, FD table, credentials | Registers, PC, stack, thread-local storage |
| Creation and switch cost | Higher (address-space setup, TLB effects) | Lower (same page table) |
| Communication | Requires explicit IPC | Direct shared memory (needs synchronization) |
| Fault isolation | A crash generally stays contained | An invalid write or unhandled fault can bring down the whole process |

## fork, exec, wait and exit

`fork()` creates a child. It returns the child's PID in the parent, zero in the child, and `-1` on failure. Linux normally uses copy-on-write: parent and child initially share physical pages until a write needs a private copy. They have separate virtual address spaces. Inherited descriptors refer to the same open file descriptions, so file offsets can be shared.

`exec` replaces the current program image; it does **not** create another process and normally preserves PID. On success it never returns. `wait`/`waitpid` obtain a child's termination status and reap it. `exit` ends execution; the C library `exit()` performs user-space cleanup (running `atexit` handlers and flushing `stdio` buffers), whereas `_exit()` returns directly to the kernel without doing so.

```c
pid_t pid = fork();
if (pid < 0) { /* handle creation failure */ }
else if (pid == 0) {
    execlp("echo", "echo", "hello", (char *)NULL);
    _exit(127); /* reached only if exec failed */
} else {
    waitpid(pid, NULL, 0); /* production code also handles EINTR */
}
```

Two `fork()` subtleties come up frequently in interviews. First, $k$ unconditional consecutive `fork()` calls create $2^k$ total processes ($2^k - 1$ children), because each child also executes the remaining `fork()` calls. Second, buffered user-space output (such as `printf` without a trailing newline or `fflush`) is duplicated into the child's address space, so parent and child can both flush the same pending buffer and emit duplicate lines. On Linux, both processes and threads are implemented underneath via `clone()` with flags (such as `CLONE_VM` and `CLONE_FILES`) controlling which resources are shared.

A **zombie** has exited but retains a small kernel record until its parent reaps it; it consumes no CPU and does not retain its full address space. An **orphan** is a child whose parent exited; Linux reparents it to an appropriate subreaper or init. Orphans can still be running. A **daemon** is a background process detached from any controlling terminal that provides ongoing services. Zombie and orphan describe different relationships. After `fork` in a multithreaded process, only the calling thread exists in the child; inherited lock state makes this subtle, so promptly exec using permitted operations.

## Thread creation, joining and cancellation

A new thread starts at an entry function with its own execution context and stack. **Join** waits for a joinable thread's termination and obtains its result. **Detach** lets its thread resources be reclaimed after termination without a later join; it neither stops the thread nor makes shared-memory accesses safe.

Prefer a cooperative stop request followed by orderly cleanup and joining. POSIX cancellation is a request: with deferred cancellation it takes effect at cancellation points, and resource cleanup still matters. Abruptly stopping a thread during an update can leave inconsistent state or a held lock.

## Thread implementations and pools

| Model | Mapping | Implication |
| --- | --- | --- |
| Many-to-one | Many user threads on one kernel thread | Cheap user scheduling; no multicore parallelism for those threads; a blocking kernel call may stall all |
| One-to-one | Each user thread has a kernel thread | Kernel scheduling and parallelism; creation, stacks and switching consume resources |
| Many-to-many | User threads multiplexed across kernel threads | Runtime flexibility, more complex coordination; blocking behavior depends on runtime integration |

User-level threads are scheduled by a runtime; kernel-level threads are visible to the OS scheduler. Modern Linux pthreads are one-to-one, while language runtimes such as Go goroutines and Java virtual threads multiplex many lightweight user-space tasks (often yielding cooperatively at I/O points) onto fewer OS threads. A **thread pool** reuses workers, bounds concurrency and avoids creating a thread per request. Use a bounded task queue or admission control: a pool with an unbounded queue can still exhaust memory. CPU-heavy work often benefits from a pool near available CPU capacity; I/O-heavy sizing depends on wait time and service limits.

**Interview check:** Can two threads race on a local variable? Yes, if a pointer to that stack variable escapes and both threads access it without sufficient synchronization.

Sources: [OSTEP processes](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf), [UIC processes](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/3_Processes.html), [fork](https://man7.org/linux/man-pages/man2/fork.2.html), [execve](https://man7.org/linux/man-pages/man2/execve.2.html), [pthreads](https://man7.org/linux/man-pages/man7/pthreads.7.html), [joining threads](https://man7.org/linux/man-pages/man3/pthread_join.3.html), [cancellation](https://man7.org/linux/man-pages/man3/pthread_cancel.3.html).
