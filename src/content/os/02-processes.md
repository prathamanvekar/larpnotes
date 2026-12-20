A **program** is stored code and data. A **process** is an executing instance of a program, with a virtual address space and resources. A **thread** is a sequence of execution within a process, with its own program counter, registers and stack. Two launches of one executable normally create two processes. One process may have many threads.

### Five-state process model

A new process is admitted to **ready**, dispatched to **running**, and eventually **terminated**. Running work may be preempted back to ready or become **blocked** waiting for I/O or an event. When that event completes, blocked work becomes ready. It still needs time on the CPU. Ready means waiting for CPU, while blocked means not yet able to proceed. Suspended states extend this teaching model when discussing swapping.

<!-- diagram:process -->

### Seven-state process model

The seven-state model adds **Ready/Suspended** and **Blocked/Suspended** to the five-state model. It separates two questions: is the process waiting for an event, and is it available in main memory for scheduling? In this classical swapping model, suspension moves a process out of the resident set to free memory. Activation brings it back. Neither suspended state can be dispatched directly to the CPU.

| State | Meaning |
| --- | --- |
| New | Created, but not yet admitted to the ready queues. |
| Ready | Resident and able to execute, waiting for CPU time. |
| Running | Currently executing on a CPU. |
| Blocked | Resident, but waiting for an event such as I/O completion. |
| Ready/Suspended | Not resident; no event is preventing execution, but activation is required before CPU scheduling. |
| Blocked/Suspended | Not resident and still waiting for an event. Activation alone does not make it ready. |
| Terminated | Execution has ended; remaining status and resources are cleaned up according to the OS lifecycle. |

<!-- diagram:process-seven -->

The original transitions remain. Admission moves New → Ready. Dispatch moves Ready → Running. Preemption moves Running → Ready. Waiting moves Running → Blocked. Event completion moves Blocked → Ready. Exit moves Running → Terminated. Suspension adds these paths:

- **Ready → Ready/Suspended** and **Blocked → Blocked/Suspended**: suspend the process and reclaim its resident memory in this model.
- **Ready/Suspended → Ready**: activate it. It still waits for dispatch.
- **Blocked/Suspended → Blocked**: activate it before its event occurs. It still waits for the event.
- **Blocked/Suspended → Ready/Suspended**: the event occurs while it is suspended. It stays outside main memory until activation.

For example, a process waiting for I/O can follow **Blocked → Blocked/Suspended → Ready/Suspended → Ready → Running**. I/O completion removes the event wait, not the suspension. Some versions also admit New directly to Ready/Suspended. Suspending a running process first stops its CPU execution. The diagram represents this through Ready and then Ready/Suspended.

This is a conceptual process-swapping model, not a list of Linux `ps` states. Modern demand-paged systems can evict individual pages without placing an entire process into either suspended state. An administrative stop, such as SIGSTOP, is also a separate mechanism and does not itself imply swapping.

### Process Control Block and context switching

The **Process Control Block (PCB)** stores identity, state, saved registers/program counter, scheduling and accounting fields, memory-management information, credentials and references to resources. Thread-aware kernels also maintain per-thread execution state.

Identity information includes a **PID** for the process and a **parent PID** identifying its current parent, which can change on reparenting. Credentials such as user/group IDs control access permissions. A thread has its own identifier and execution context. These identifiers are not memory addresses and can be reused after the processes or threads stop using them.

A **context switch** saves one context and restores another. A process switch can change page-table roots. Address-space tags can preserve useful TLB entries. Register saves and scheduler work are direct costs. Lost cache/TLB locality and branch-predictor effects are indirect costs. Switching threads in one process often avoids changing address spaces but still costs time. Entering the kernel and returning to the same thread is a mode switch without a context switch.

### Process address space and shared thread resources

| Region | Contents |
| --- | --- |
| Text / read-only data | Executable instructions and constants; often shareable and protected |
| Initialized data / BSS | Globals and statics; BSS is supplied as zero-initialized memory |
| Heap | Dynamic allocations managed by an allocator |
| Mappings | Shared libraries, files and anonymous memory |
| Stack | Call frames and automatic variables; one per thread |

<!-- diagram:address-space -->

The classic heap-up/stack-down drawing is conceptual, not a universal layout. ASLR, runtimes and architectures vary, and virtual regions need not be contiguous in RAM. Threads share code, heap, globals and file descriptors. Each has its own registers, stack and thread-local storage. A stack is private by convention, but another thread with a valid pointer can access it. Process isolation provides stronger isolation of failures, with more explicit communication.

### Process creation and termination: fork, exec, wait and exit

`fork()` creates a child. Return values: child's PID in the parent, `0` in the child, `−1` for failure. Linux usually uses **copy-on-write** rather than eagerly copying every page. The processes have separate virtual spaces, even while physical pages are shared. Inherited descriptors can share open file descriptions and their offsets.

`exec` replaces the calling process's program image. It does not create a process and normally keeps the same PID. Successful exec never returns. `wait`/`waitpid` collects a child's status and reaps it. `exit` terminates execution. The C library's `exit()` performs user-space cleanup while `_exit()` does not.

```c
pid_t pid = fork();
if (pid < 0) { /* handle failure */ }
else if (pid == 0) {
    execlp("echo", "echo", "hello", (char *)NULL);
    _exit(127); // exec returned: it failed
} else {
    waitpid(pid, NULL, 0); // also handle errors/EINTR in real code
}
```

A **zombie** has exited but retains a small kernel status record until reaped. It uses no CPU and no longer has its full address space. An **orphan** has lost its parent and may still be running; Linux reparents it to an appropriate subreaper or init. These terms describe different conditions. Forking a multithreaded process leaves only the calling thread in the child, which can make inherited locks unsafe. Promptly exec using permitted operations.

### Thread models and worker pools

| Model | Mapping | Implication |
| --- | --- | --- |
| Many-to-one | User threads share one kernel thread | Cheap runtime switching; no multicore execution among them; a blocking kernel call can stall all |
| One-to-one | Each user thread has a kernel thread | Parallelism and independent kernel scheduling; higher resource costs |
| Many-to-many | Runtime multiplexes onto several kernel threads | Flexible scheduling with more coordination; blocking integration depends on runtime |

User-level threads are scheduled by a runtime. Kernel-level threads are visible to the OS. Modern Linux pthreads use one-to-one mapping. A **thread pool** reuses workers and limits concurrency. Also bound the task queue or apply admission control: fixed workers with an unlimited queue can still use all available memory. CPU-heavy sizing depends on the available cores; I/O-heavy sizing also depends on wait time and downstream limits.

### Thread creation, joining and cancellation

Creating a thread supplies an entry function and allocates the state needed for execution such as a stack. **Joining** waits for a joinable thread to finish and collects its result; **detaching** allows its resources to be reclaimed on termination without a later join. Detaching does not stop execution or remove the need to synchronize shared data.

Use cooperative shutdown. Request a stop. Let the worker finish safely. Then join the worker. POSIX cancellation is a request, not a guaranteed immediate kill. Deferred cancellation acts at cancellation points and needs cleanup for held resources. Stopping a worker at an arbitrary point can leave a lock held or a shared-state rule violated.

<details><summary>Check your understanding: can two threads race on a local variable?</summary><p>Yes. A pointer to a stack variable can escape to another thread. Local storage duration does not supply synchronization or prevent concurrent access through that pointer.</p></details>

Sources: [OSTEP processes](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf), [UIC processes](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/3_Processes.html), [Frankfurt University of Applied Sciences process-state models](https://www.christianbaun.de/BTS2425/Skript/bts_WS2425_slideset_07_en.pdf#page=16), [Brooklyn College process transitions with suspend states](https://www.sci.brooklyn.cuny.edu/~jniu/teaching/csc33200/files/0924-ProcessConceptAndState.pdf#page=8), [fork](https://man7.org/linux/man-pages/man2/fork.2.html), [execve](https://man7.org/linux/man-pages/man2/execve.2.html), [pthreads](https://man7.org/linux/man-pages/man7/pthreads.7.html), [joining threads](https://man7.org/linux/man-pages/man3/pthread_join.3.html), [cancellation](https://man7.org/linux/man-pages/man3/pthread_cancel.3.html).
