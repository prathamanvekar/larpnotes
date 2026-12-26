# Processes and threads

A **program** is passive code and data on disk, whereas a **process** is a running instance with its own virtual address space and resources. A **thread** is an execution stream inside a process, carrying its own program counter, registers, and stack. Launching one executable twice normally creates two processes, and each process can run many threads.

## Five-state process model

A new process is admitted to **ready**, dispatched to **running**, and eventually **terminated**. While running, it can be preempted back to ready or become **blocked** waiting on I/O or an event. Once that event finishes, it moves back to *ready* (not straight to running), since it still needs to wait for CPU time. Think of **ready** as "waiting for a CPU" and **blocked** as "waiting for an event." Swapping models extend these five states with suspended states below.

```text
New --admit--> Ready --dispatch--> Running --exit--> Terminated
                ^                    |
                |<----preempt--------|
                |                    | wait for I/O/event
                |                    v
                +---event complete-- Blocked
```

## Seven-state process model

The seven-state model adds **Ready/Suspended** and **Blocked/Suspended** to separate two distinct questions: *is the process waiting on an event?* and *is it resident in RAM?* In classical swapping, suspending a process moves it out of main memory to free space, and activating it brings it back. Neither suspended state can be dispatched directly onto a CPU.

| State | Meaning |
| --- | --- |
| New | Created, but not yet admitted to the ready queues. |
| Ready | Resident and able to execute, waiting for CPU time. |
| Running | Currently executing on a CPU. |
| Blocked | Resident, but waiting for an event such as I/O completion. |
| Ready/Suspended | Not resident; no event is preventing execution, but activation is required before CPU scheduling. |
| Blocked/Suspended | Not resident and still waiting for an event. Activation alone does not make it ready. |
| Terminated | Execution has ended; remaining status and resources are cleaned up according to the OS lifecycle. |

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

All five-state transitions remain (New → Ready, Ready → Running, Running → Ready, Running → Blocked, Blocked → Ready, and Running → Terminated), joined by these swapping paths:

- **Ready → Ready/Suspended** and **Blocked → Blocked/Suspended:** evict the process to reclaim its RAM in this model.
- **Ready/Suspended → Ready:** swap it back in, where it still waits for CPU dispatch.
- **Blocked/Suspended → Blocked:** swap it back in before its event arrives, so it continues waiting in memory.
- **Blocked/Suspended → Ready/Suspended:** its event finishes while swapped out, leaving it ready once activated.

For instance, a process waiting on I/O can follow **Blocked → Blocked/Suspended → Ready/Suspended → Ready → Running**, because I/O completion clears the event wait without swapping it back in. Some textbooks also admit New straight to Ready/Suspended, and suspending a running task first stops it via Ready.

Treat this as a conceptual swapping model rather than Linux `ps` output. Modern demand-paged kernels evict individual pages instead of swapping whole processes, and administrative pauses like `SIGSTOP` are unrelated to swapping.

References for this extension: [Frankfurt University of Applied Sciences, process-state models](https://www.christianbaun.de/BTS2425/Skript/bts_WS2425_slideset_07_en.pdf#page=16), [Brooklyn College, suspend-state transitions](https://www.sci.brooklyn.cuny.edu/~jniu/teaching/csc33200/files/0924-ProcessConceptAndState.pdf#page=8).

## Process Control Block and context switching

The **Process Control Block (PCB)** holds everything the kernel needs to resume a process: identity, state, saved registers and program counter, scheduling and accounting fields, memory mappings, credentials, and open-resource references. Thread-aware kernels also track per-thread execution state separately.

Identity includes a **PID** and a **parent PID** (which changes if a process is reparented), along with user/group credentials that govern permissions. Threads carry their own identifiers and contexts; none of these IDs are memory addresses, and the OS can reuse them after exit.

A **context switch** hands the CPU from one task to another: save the current registers and program counter into its PCB, update its state and queue, pick the next runnable task, swap the page-table root register when switching processes, and restore the next task's state. Register saves and scheduler work are the *direct* cost, while lost CPU cache warmth, TLB locality (unless preserved by address-space tags), and branch-predictor state are the *indirect* cost. Switching threads inside one process skips changing page tables but still carries overhead, and entering the kernel only to return to the same thread is a mode switch without a context switch.

## Process address space and shared thread resources

| Region | Contents |
| --- | --- |
| Text / read-only data | Executable instructions and constants; often shareable and protected |
| Initialized data / BSS | Globals and statics; BSS is supplied as zero-initialized memory |
| Heap | Dynamic allocations managed by an allocator |
| Mappings | Shared libraries, files and anonymous memory |
| Stack | Call frames and automatic variables; one per thread |

The textbook heap-up/stack-down picture is conceptual rather than universal: ASLR, runtimes, and architectures vary, and virtual regions need not sit contiguously in RAM. Within one process, threads share code, heap, globals, and file descriptors, while each keeps its own registers, stack, and thread-local storage (though another thread holding a valid pointer can still reach into a stack). Processes trade higher creation cost and explicit IPC for much stronger fault isolation.

| Aspect | Process | Thread |
| --- | --- | --- |
| Address space | Separate virtual address space | Shared within the same process |
| Private state | Entire address space, FD table, credentials | Registers, PC, stack, thread-local storage |
| Creation and switch cost | Higher (address-space setup, TLB effects) | Lower (same page table) |
| Communication | Requires explicit IPC | Direct shared memory (needs synchronization) |
| Fault isolation | A crash generally stays contained | An invalid write or unhandled fault can bring down the whole process |

## Process creation and termination: fork, exec, wait and exit

`fork()` duplicates the calling process, returning the child's PID to the parent, `0` to the child, and `−1` on failure. Linux uses **copy-on-write** instead of eagerly copying RAM, giving parent and child separate virtual spaces over shared physical pages until either writes (note that inherited file descriptors still share open file descriptions and offsets).

`exec` replaces the calling process's program image in place: it keeps the same PID and never returns on success. `wait`/`waitpid` collects a child's exit status and reaps it. When exiting, libc's `exit()` runs `atexit` handlers and flushes `stdio` buffers, whereas `_exit()` terminates immediately in the kernel without user-space cleanup.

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

Watch two classic `fork()` interview traps. First, $k$ unconditional consecutive `fork()` calls create $2^k$ total processes ($2^k - 1$ children), because each child continues running the remaining calls. Second, unflushed `stdio` buffers (like `printf` without `\n` or `fflush`) get copied into the child, so both processes can flush the same text twice. Underneath on Linux, both processes and threads are built on `clone()` with flags like `CLONE_VM` and `CLONE_FILES` selecting what gets shared.

Keep three lifecycle terms distinct: a **zombie** has finished executing and uses no CPU or address space, keeping only a tiny exit-status entry until its parent reaps it; an **orphan** is a live process whose parent exited, so Linux reparents it to a subreaper or `init`; and a **daemon** runs detached from any controlling terminal to serve ongoing background work. Also avoid doing non-trivial work after forking a multithreaded process: only the calling thread survives in the child, leaving any locks held by vanished threads permanently stuck, so call `exec` promptly using async-signal-safe calls.

## Thread models and worker pools

| Model | Mapping | Implication |
| --- | --- | --- |
| Many-to-one | User threads share one kernel thread | Cheap runtime switching; no multicore execution among them; a blocking kernel call can stall all |
| One-to-one | Each user thread has a kernel thread | Parallelism and independent kernel scheduling; higher resource costs |
| Many-to-many | Runtime multiplexes onto several kernel threads | Flexible scheduling with more coordination; blocking integration depends on runtime |

User-level threads are scheduled by a runtime, whereas kernel-level threads are visible directly to the OS. Modern Linux pthreads map one-to-one onto kernel threads, while runtimes such as Go goroutines and Java virtual threads multiplex many lightweight user-space tasks (typically yielding cooperatively at I/O points) onto fewer OS threads. A **thread pool** reuses workers to bound concurrency, though you should bound its task queue too: fixed workers behind an unbounded queue can still exhaust memory. Size CPU-bound pools near core count, and factor wait time and downstream limits into I/O-bound pools.

## Thread creation, joining and cancellation

Creating a thread gives it an entry function and its own stack and execution state. **Joining** waits for a thread to finish and collects its result, whereas **detaching** lets the OS reclaim its resources automatically on exit (without stopping the thread or removing synchronization needs).

Prefer **cooperative shutdown**: signal a stop flag, let the worker clean up safely, and then join it. POSIX cancellation is only a request rather than an instant kill (deferred cancellation waits for cancellation points), because abruptly aborting a thread mid-operation can leave locks held or shared invariants broken.

<details><summary>Check your understanding: can two threads race on a local variable?</summary><p>Yes. If one thread passes a pointer to its stack variable to another thread, both can access it concurrently. Being local controls storage lifetime, not thread safety.</p></details>

Sources: [OSTEP processes](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf), [UIC processes](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/3_Processes.html), [fork](https://man7.org/linux/man-pages/man2/fork.2.html), [execve](https://man7.org/linux/man-pages/man2/execve.2.html), [pthreads](https://man7.org/linux/man-pages/man7/pthreads.7.html), [joining threads](https://man7.org/linux/man-pages/man3/pthread_join.3.html), [cancellation](https://man7.org/linux/man-pages/man3/pthread_cancel.3.html).
