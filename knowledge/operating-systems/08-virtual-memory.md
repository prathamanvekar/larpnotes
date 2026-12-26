# Virtual memory

**Virtual memory** gives every process its own private address space, mapping virtual pages to physical RAM on demand. That enables isolation, sharing, sparse allocation, and address spaces larger than RAM (even when swap is turned off).

## Demand paging and page faults

A **page fault** is a CPU exception raised whenever a memory access cannot finish with the current page-table entry or permissions. It might be a valid page not yet in RAM, a copy-on-write write, or an illegal access, so a page fault is neither automatically a bug nor automatically a disk read.

**Demand paging** loads a valid page only on first touch instead of eagerly reading everything at launch:

1. Verify that the address and access type are legal.
2. Acquire a free frame (evicting a victim and writing it back if dirty).
3. Load bytes from the backing file or swap, or hand back a zero-filled page.
4. Update the page table and translation state, then retry the faulting instruction.

While storage I/O runs, the faulting thread sleeps and another runs. Clean **file-backed** victims can simply be dropped because they can be re-read from disk, whereas **anonymous** memory (heap, stack) has no backing file and must go to **swap space**. **Prepaging** (readahead) prefetches nearby pages to soften bursts of cold faults.

```text
Access -> TLB miss -> page-table walk
  present and allowed -> fill TLB -> access succeeds
  valid but absent   -> page fault -> obtain/fill frame -> retry
  invalid/prohibited -> page fault -> report error, not ordinary page-in
```

A **minor fault** resolves purely in memory (cached pages or copy-on-write), a **major fault** hits storage I/O, and an invalid or forbidden access delivers a signal like `SIGSEGV`. (Exact accounting differs across OSes.)

| Event | What is missing or wrong? | Resolution |
| --- | --- | --- |
| TLB miss | Cached translation absent | Walk tables; resident valid mapping needs no fault |
| Page fault | Translation/protection cannot complete normally | Handler allocates, copies, pages in or rejects access |
| CPU cache miss | Application data/instruction absent at a cache level | Fetch from another level or RAM |

For illustrative 100 ns memory service, full fault service 10 ms and fault probability $10^{-6}$, expected time is about 110 ns (10% slowdown). Keeping slowdown tolerable therefore demands a fault rate near or below $10^{-6}$, and when victims are dirty, $t_{\mathrm{fault}}$ must also absorb writeback I/O (which is why hardware **dirty bits** avoid rewriting clean pages). This is a simplified no-overlap model.

A simplified average-access model is:

$$
\mathrm{EAT}=(1-p)t_{\mathrm{memory}}+p\,t_{\mathrm{fault}}
$$

Here $p$ is fault probability and $t_{\mathrm{fault}}$ is the full fault-service time. This model ignores overlapping work and cache effects.

## Page replacement: selecting a victim

When a fault arrives with no free frame, **page replacement** chooses a resident victim unlikely to be needed again soon (writing dirty victims back to storage before reusing their frame).

## First In First Out (FIFO) replacement

FIFO tracks pages strictly in arrival order, evicting whichever arrived earliest. **A cache hit never refreshes a page's position**, so with three frames holding `1, 2, 3`, hitting `1` does not save it when `4` arrives. FIFO is simple but blind to locality, and it suffers from Belady's anomaly.

## Optimal (MIN) replacement

Optimal evicts whichever page will not be needed for the **longest time in the future** (preferring pages never used again). For resident `1, 2, 3`, incoming `4`, and remaining trace `2, 3, 2`, MIN drops `1`. Because real OSes cannot see future accesses, MIN serves purely as an offline lower-bound benchmark.

## Least Recently Used (LRU) replacement

LRU evicts the page that sat unused the **longest**, refreshing recency on every access including hits. For resident `1, 2, 3`, hitting `1` makes `2` the oldest, so incoming `4` evicts `2` instead of FIFO's `1`. LRU exploits temporal locality well and never exhibits Belady's anomaly, though tracking exact recency on every memory reference is too expensive in hardware, so real kernels approximate it.

## Clock (second-chance) replacement

Clock arranges frames in a ring with a sweeping **hand** and one reference bit per frame (set to `1` on every access). When evicting, the hand checks the current frame: if its bit is `1`, it clears the bit and moves on; if `0`, it evicts that page, inserts the newcomer, and leaves the hand at the next slot.

That gives recently used pages a cheap second chance without maintaining a sorted list (if every bit is `1`, the hand clears the ring once before evicting). An **Enhanced Second-Chance** variant checks `(reference, modified)` bits to prefer clean unreferenced victims `(0, 0)` over dirty ones `(0, 1)` needing writeback. Real Linux approximates LRU using **active and inactive lists** so pages must see repeated touches before escaping reclaim. Clock approximates recency without matching exact LRU; watch both the hand and the reference bits in the simulator.

## Page replacement comparison and simulation

| Policy | Uses | Effect of a hit | Main trade-off |
| --- | --- | --- | --- |
| FIFO | Load order | Does not reorder pages | Simple, but ignores recent use |
| MIN | Future references | Future distance changes with the trace | Optimal benchmark, future unavailable |
| LRU | Most recent access | Refreshes recency | Good locality heuristic, costly exact tracking |
| Clock | Reference bits and hand | Sets reference bit to 1 | Cheaper approximation of recency |

**Belady's anomaly** is the possibility that a policy produces more page faults when given more frames for the same reference string. Starting empty, FIFO on `1 2 3 4 1 2 5 1 2 3 4 5` has 9 faults at three frames and 10 at four. LRU and MIN do not exhibit this anomaly because they are **stack algorithms**: after any prefix of references, the set of pages resident with $n$ frames is always a subset of those resident with $n+1$ frames (the inclusion property). FIFO violates inclusion.

Trace the canonical FIFO example with a queue: at three frames the final fault count is 9; at four it is 10. On a hit leave FIFO order unchanged. For LRU, move the referenced page to the most-recent end on every hit.

For the shorter trace `1 2 3 1 4 2` with three empty frames, **FIFO has four faults**: 1, 2, 3 and 4 fault, while the repeated 1 and final 2 hit. **LRU has five faults**: inserting 4 evicts 2, so the final 2 faults too. This distinguishes arrival order from recency rather than merely memorizing policy names.

## Working sets and thrashing

**Temporal locality** uses recently accessed data again; **spatial locality** accesses nearby addresses. A working set is the pages used within a chosen recent window. If active working sets exceed available frames, repeated evictions and page-ins can take more time than useful work: **thrashing**. A classic feedback loop worsens it: CPU utilization drops during paging waits, a naive scheduler admits more processes, per-process frames shrink further, and faulting climbs. High paging and poor progress are more informative than full RAM. Useful caches deliberately occupy spare memory.

Frame allocation may be equal, proportional or priority-aware, subject to minimums. **Local replacement** chooses victims within a process's allocation; **global replacement** can take frames from other processes, which allows flexible allocation but can increase interference. Working-set and page-fault-frequency methods adjust allocation. Reducing concurrent active work can relieve pressure when no additional RAM is available.

## Copy-on-write and mapped files

**Copy-on-write** lets processes share read-only physical frames until someone writes; the resulting write fault triggers a private copy and resumes the write, making `fork()` cheap without breaking isolation.

`mmap` maps a file or anonymous region straight into virtual memory, faulting pages in on demand. `MAP_SHARED` propagates writes back to peers and the file, whereas `MAP_PRIVATE` keeps copy-on-write edits private. (Visibility, synchronization, and durability remain separate jobs; touching past a truncated file's end triggers `SIGBUS` on Linux.)

Linux also permits **memory overcommit**, handing out virtual mappings larger than physical RAM in the expectation that not every page gets touched. If RAM and swap truly run dry during a fault, the **OOM killer** scores running processes (`oom_score`) and terminates a victim to keep the system alive.

<details><summary>Check your understanding: can a page fault happen without disk access?</summary><p>Yes. Attaching an already-cached page, handing back a zero-filled frame, or resolving copy-on-write all trigger minor page faults without reading storage.</p></details>

Sources: [OSTEP VM mechanisms](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf), [replacement policies](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys-policy.pdf), [UIC virtual memory](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/9_VirtualMemory.html), [mmap](https://man7.org/linux/man-pages/man2/mmap.2.html).
