# Interview notes

Subjects: [Operating Systems](#chapter-order) and [Computer Networks](computer-networks/README.md).

Start with [fundamentals](operating-systems/01-fundamentals.md), then follow the sequence below. These are standard Markdown files: open them directly, or open knowledge/ as an Obsidian vault. No plugins, website or internet connection are required to read the explanations. Source links are optional further reading, not required material.

## Chapter order

1. [OS fundamentals](operating-systems/01-fundamentals.md)
2. [Processes and threads](operating-systems/02-processes-and-threads.md)
3. [CPU scheduling](operating-systems/03-cpu-scheduling.md)
4. [IPC](operating-systems/04-ipc.md)
5. [Synchronization](operating-systems/05-synchronization.md)
6. [Deadlocks](operating-systems/06-deadlocks.md)
7. [Memory management](operating-systems/07-memory-management.md)
8. [Virtual memory](operating-systems/08-virtual-memory.md)
9. [Files and storage](operating-systems/09-files-and-storage.md)
10. [I/O and practical OS](operating-systems/10-io-and-practical-os.md)

Read a concept, trace its example, then answer its retrieval question. The core explanations target SDE intern and fresher interviews; optional technical details add context without displacing the fundamentals.

## Last-pass retrieval questions

1. Why is a mode switch different from a context switch?
2. What is shared by threads, and what survives exec?
3. Calculate response, waiting and turnaround with preemption.
4. Why can a pipe reader wait forever after its producer exits?
5. Why must a condition-variable predicate be checked in a loop?
6. Why is an unsafe state not necessarily deadlocked?
7. Translate a virtual address without changing the offset.
8. Explain a TLB miss that causes no page fault, and a fault with no disk I/O.
9. What survives unlink while a descriptor remains open?
10. How do namespaces, cgroups and a VM differ?

Answers appear in the corresponding chapters. Examples are deliberately small teaching models; their assumptions are stated explicitly. Generic models are distinguished from Linux-specific behavior.

## Editorial independence

The offline notes and website are separate editions. The website builds only its own src/content/ material; it never reads this directory. Corrections must be reviewed and applied to both editions intentionally.
