# Operating Systems coverage audit

Both editions cover all ten requested syllabus groups. Website filenames differ slightly from offline filenames; chapter numbers are aligned. This is an editorial checklist, not a claim that keyword occurrence proves educational quality.

| Chapter | Required topics accounted for | Worked explanation or retrieval check |
| --- | --- | --- |
| 01 Fundamentals | OS purpose/functions/responsibilities; batch, time-sharing, real-time, embedded, distributed and network types; kernel; user/kernel space and modes; system calls; interrupts; traps; exceptions; monolithic/microkernel/hybrid; multiprogramming, multitasking, multiprocessing, multithreading | Distinguish mode/context switching, synchronous/external events, concurrency/parallelism; Amdahl bound |
| 02 Processes | Program/process/thread; five- and seven-state models, suspension/activation and transitions; PCB; stack/heap/data/text/BSS/mappings; context-switch costs; fork/exec/wait/exit; parents/children/zombies/orphans; user/kernel threads; many-to-one, one-to-one, many-to-many; pools; concurrency/parallelism connected to chapter 01 | Lifecycle figure; address-space figure; fork/exec code; stack-pointer race question |
| 03 CPU scheduling | Objectives/criteria/utilization/throughput/fairness; long/short/medium-term scheduling; preemptive/non-preemptive; FCFS/SJF/SRTF/RR/priority; multilevel queue/feedback; arrival/burst/completion/waiting/response/turnaround; starvation/aging/convoy; CPU/I/O-bound jobs | Three schedules for a shared workload; numerical metrics; boundary-order assumption; priority inversion/inheritance |
| 04 IPC | Shared memory/message passing; anonymous/named pipes; queues; signals; sockets; trade-offs | Pipe EOF and leaked descriptors; TCP framing; bounded queues/backpressure |
| 05 Synchronization | Race/critical section; mutual exclusion/progress/bounded waiting; atomics/thread safety; Peterson; mutex/binary/counting semaphore; spinlock/monitor/condition; producer-consumer; readers-writers; dining philosophers; busy wait/block | Lost-update interleaving vs mutex; predicate-loop pseudocode; semaphore ordering; modern memory-model caveat |
| 06 Deadlocks | Definition/four conditions; allocation/wait-for graphs; safe/unsafe; prevention/avoidance/detection/recovery; Banker; starvation/livelock distinction | Graph comparison; one-resource Banker safety sequence and rejected allocation |
| 07 Memory | Hierarchy/address spaces; logical/physical; MMU; contiguous/non-contiguous; fixed/dynamic partitions; First/Best/Worst Fit; internal/external fragmentation; compaction/swap; paging/segmentation; pages/frames/tables; multilevel tables; TLB; translation | Hole allocation; 0x2ABC → 0x9ABC; flat-table size; simplified TLB EAT |
| 08 VM | Purpose/mechanism; demand paging/faults; FIFO/Optimal/LRU/Clock; Belady; frame allocation/local/global replacement; locality/working set; thrashing; COW; mapped files; fault/TLB miss distinction | Replacement simulator, anomaly counts; minor/major/protection faults; fault-cost estimate; MAP_PRIVATE/SHARED |
| 09 Files/storage | Files/directories/metadata/operations; descriptors/inodes; sequential/direct/indexed access; contiguous/linked/indexed allocation; free space; hard/symbolic links; protection; cache/journal; HDD/SSD; FCFS/SSTF/SCAN/C-SCAN/LOOK/C-LOOK; RAID | Descriptor/open-description/inode chain; unlink lifetime; permissions; LOOK/SCAN movement; RAID capacities/tolerance and durability limits |
| 10 I/O/practice | Drivers/I/O management; polling/interrupts/DMA; blocking/non-blocking/sync/async; buffer/cache/spool; VMs/hypervisors/containers; isolation/namespaces/cgroups; Linux process/memory/resource commands | Readiness vs completion table; read-only inspection commands; bottleneck diagnosis; container/VM distinction |

## Sources and scope

Primary educational references were researched before writing. Wording and organization are original; diagrams and numerical workloads are locally authored teaching examples.

| Reference | Topics checked | Qualification |
| --- | --- | --- |
| [OSTEP, University of Wisconsin-Madison](https://pages.cs.wisc.edu/~remzi/OSTEP/) | Introduction, processes, scheduling, MLFQ, locks, condition variables, semaphores, concurrency bugs, paging, TLB, VM mechanisms/policies, filesystem implementation, journaling, disks and RAID | Free textbook by Remzi and Andrea Arpaci-Dusseau; individual chapters linked beside content |
| [UIC Operating Systems course notes](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/) | Structures, processes, CPU scheduling, deadlocks/Banker, main memory, virtual memory and I/O | University notes referencing Operating System Concepts; historic examples are not treated as current Linux internals |
| [Linux man-pages](https://man7.org/linux/man-pages/) | fork, execve, pthreads, pipe, IPC, socket, signal safety, mmap, inode, open, fsync and namespaces | Used for concrete Linux/POSIX behavior; portability caveats are stated |
| [Linux cgroup v2 documentation](https://docs.kernel.org/admin-guide/cgroup-v2.html) | Resource accounting/limits, distinction from namespace visibility | Kernel documentation; v1/v2 controller details intentionally omitted |
| [Astro documentation](https://docs.astro.build/en/basics/astro-components/) | Static component rendering, vanilla client scripts and static output | Website implementation only; not an OS technical source |

## Important qualifications retained in both editions

- A mode switch need not switch the scheduled context.
- Thread stacks are not protected from other threads in the same address space.
- exec replaces an image; it does not create a process.
- A TLB miss can finish with a page walk and no fault; a fault need not read storage.
- Unsafe is not synonymous with deadlocked; graph-cycle sufficiency depends on resource instances.
- Condition-variable notification is not a stored semaphore permit.
- Peterson requires its stated memory-model assumptions; volatile is not synchronization.
- Base paging does not remove all forms of memory fragmentation.
- A descriptor, an open file description, an inode and a filename are different things.
- Successful write/close, journaling, RAID and backups provide different guarantees.
- Readiness notification and asynchronous completion are different models.
- Namespaces change views; cgroups constrain/account resource use.

## Core-topic depth and practice

Core scheduling, page-replacement and disk-scheduling algorithms each have a named subsection with definitions, operation, examples and limitations. Mutexes, binary/counting semaphores and classical synchronization problems have their own explanations. Advanced memory-model, filesystem and synchronization details remain available without displacing the core explanations.

The scheduling practice disclosure contains four independent questions (FCFS, SRTF, RR and preemptive Priority), each with a separately collapsed worked solution. Revision-time estimates are removed. The website has twenty teaching figures: seven static figures/timelines and thirteen interactive figures.

New references: [UIC mass storage and disk scheduling](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/12_MassStorage.html), [Astro syntax highlighting](https://docs.astro.build/en/guides/syntax-highlighting/), and [KaTeX documentation](https://katex.org/docs/api).

## Targeted syllabus review - 15 December 2026

The supplied twelve-chapter syllabus was compared with both existing editions as a gap checklist. The established ten-chapter organization remains; related material was expanded in place, without adding chapters or changing application code/design.

| Existing location | Missing or thin coverage addressed |
| --- | --- |
| 01 Fundamentals | Explicit goals/components/services; CLI versus API versus system call; layered structure and its relation to monolithic design; interactive/time-sharing/multiuser distinctions |
| 02 Processes | PID/current parent PID and credentials; thread creation, joining, detaching, cooperative shutdown and cancellation caveat |
| 03 Scheduling | Named scheduler-role subsection; utilization/throughput definitions; separate CPU-bound/I/O-bound explanation, removing the repeated definition under FCFS |
| 05 Synchronization | Atomic test-and-set with outcome trace; sleeping barber's bounded queue, remembered notification and per-customer completion; concise optional Dekker explanation with memory-model assumptions |
| 06 Deadlocks | Request-use-release and resource instances; meanings of the four conditions; prevention mechanisms; current-request detection versus maximum-demand avoidance; safe recovery and victim selection |
| 07 Memory | A named hierarchy subsection linked to existing locality coverage; explicit fixed/variable partition models; base-limit protection example and mapping permissions; paged-segmentation translation diagram |
| 09 Files/storage | File organization/access distinction; directory structures/path lookup; free-space tracking methods; shared access versus permissions; on-disk/in-memory implementation path; disk geometry and full access/I/O timing with worked units |

Process-state diagrams, existing scheduling/replacement/disk algorithms and practice, Peterson, producer-consumer/readers-writers/philosophers, Banker's example, TLB translation, demand-paging effective access time, working sets/thrashing, journaling and RAID already have substantive explanations. They were retained. IPC, virtual-memory and practical-I/O chapter files are unchanged. Computer Networks and all site components, scripts and styles are unchanged.

The additions use the existing Markdown hierarchy, disclosures, code-diagram treatment and math renderer. No extra interactive simulation or dependency was needed. Sources were checked against university notes/OSTEP, POSIX thread documentation and Dijkstra's original discussion; relevant links appear with the chapters. Paged segmentation is explicitly a textbook scheme, not a claim about all current hardware. Dekker remains optional rather than expanding historical algorithm detail.

The main website reading text is approximately 11,100 words when optional disclosures, exercises, citations, existing figure text, TOC and duplicate math accessibility markup are excluded. At a familiar-reader pace, core reading plus selected examples/retrieval remains compatible with a 60-90 minute revision session; this is an editorial assessment, not timed reader testing. Optional material need not be completed in that pass. No revision-time badge was added to the site.

Validation after the additions: build successful; type checking reports no errors/warnings; all 44 existing tests pass; website-only isolated build passes. Browser checks found no duplicate IDs, missing TOC targets, em dashes or runtime errors, and the new sections do not cause document overflow at 320/390/1440 pixels in either theme. Narrow-screen diagrams and the disk equation were reformatted within Markdown, without CSS changes. The worked disk total was independently recalculated as 9.67 ms.
