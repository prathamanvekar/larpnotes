# Virtual memory

Virtual memory separates a process's address space from current physical placement. It supports isolation, sparse allocation, sharing and address spaces larger than currently resident RAM. It is more than “using disk as extra RAM”: many pages never need disk backing, and virtual memory is useful without swap.

## Demand paging and page faults

A **page fault** is a CPU exception raised when a memory access cannot be completed using the current page-table entry or permissions. A valid page that is not resident is one common cause; an invalid address or prohibited write may fault too. A page fault is not automatically a program error or automatically a disk read.

**Demand paging** loads or supplies a valid page when it is first needed rather than eagerly loading all pages. For a valid nonresident page, the OS handles the fault in this order:

1. Check that the address and attempted access are allowed.
2. Obtain a frame, selecting a victim if necessary; write back dirty data if required.
3. Read the required page from its backing file/swap, or supply a zero-filled page.
4. Update the page table and relevant translation state, then retry the instruction.

The thread can block during storage I/O while another thread runs. A clean **file-backed** victim can often be discarded because it can be read again later. **Anonymous** memory (such as heap and stack pages) has no backing file, so evicting it requires writing it to **swap space**. **Prepaging** (or readahead) prefetches neighboring pages to soften a burst of initial faults.

```text
Access -> TLB miss -> page-table walk
  present and allowed -> fill TLB -> access succeeds
  valid but absent   -> page fault -> obtain/fill frame -> retry
  invalid/prohibited -> page fault -> report error, not ordinary page-in
```

A **minor fault** can be satisfied without fetching data from storage, such as mapping an already cached page or handling some copy-on-write faults. A **major fault** requires storage I/O. An invalid/prohibited access may instead deliver a signal such as SIGSEGV. Fault terminology and accounting are OS-specific.

| Event | Missing information | Usual resolution |
| --- | --- | --- |
| TLB miss | Cached translation | Page-table walk; no fault if mapping is present and permitted |
| Page fault | Translation cannot complete normally, or access violates protection | Kernel handler; may allocate, page in, copy, or reject access |
| Cache miss | Application data/instruction absent from a CPU cache | Fetch from another cache level or RAM; distinct from address translation |

For an illustrative memory service time 100 ns and full page-fault service time 10 ms, fault probability `p=10^-6` gives `(1−p)×100 ns+p×10,000,000 ns ≈110 ns` (a 10% slowdown). Keeping slowdown tolerable therefore demands a fault rate near or below $10^{-6}$, and when victims are dirty, $t_{\mathrm{fault}}$ must also absorb writeback I/O (which is why hardware **dirty bits** avoid rewriting clean pages). Even rare slow faults matter; this simplified formula ignores overlap and cache details.

A simplified average-access model is:

$$
\mathrm{EAT}=(1-p)t_{\mathrm{memory}}+p\,t_{\mathrm{fault}}
$$

Here $p$ is fault probability and $t_{\mathrm{fault}}$ is the full fault-service time. This model ignores overlapping work and cache effects.

## Page replacement: selecting a victim

**Page replacement** is the choice of which resident page to remove when a page is needed and no suitable free frame is available. The goal is to avoid evicting pages that will be used again soon. On a hit, the requested page is already resident; on a fault, it must be supplied, with replacement only if necessary. A dirty victim may need writeback before its frame can be reused.

## First In First Out (FIFO) replacement

FIFO evicts the page that has been in memory the longest since it was loaded. Keep the resident pages in arrival order; a new page joins the back and replacement removes the front. **A hit does not change that order.**

With three frames, references 1, 2, 3 fill memory. A later hit on 1 does not protect it. When 4 arrives, FIFO still evicts 1, even though it was just used. FIFO is simple but ignores usage patterns. It can exhibit Belady's anomaly, so adding frames does not always reduce its fault count.

## Optimal (MIN) replacement

Optimal evicts the page whose **next use is farthest in the future**. A page never referenced again is an ideal victim. If several pages have no future use, any of them is optimal for the remaining fault count.

For resident pages 1, 2, 3, an incoming 4 and remaining references 2, 3, 2, Optimal evicts 1 because it is never needed again. This minimizes faults for a known reference string and frame count. A real OS generally cannot know the future, so MIN is an offline benchmark used to judge practical policies, not an implementable general prediction rule.

## Least Recently Used (LRU) replacement

LRU evicts the page that has gone the longest **without being accessed**. It uses past behavior as a prediction: a recently used page is likely to be used again. Update recency on every access, including hits.

With resident pages loaded as 1, 2, 3, a hit on 1 makes 2 least recent. On an incoming 4, LRU evicts 2, while FIFO would evict 1. LRU often benefits from temporal locality, but maintaining exact per-access order can be expensive in an OS. LRU does not exhibit Belady's anomaly; practical kernels often approximate recency instead of implementing exact LRU.

## Clock (second-chance) replacement

Clock arranges frames in a circle with a scanning **hand** and a reference bit per frame. An access sets the page's bit to 1. When a victim is needed, inspect the frame at the hand: if its bit is 1, clear it and move on; if it is 0, evict it. Insert the new page and continue the next scan after that frame.

The bit gives a recently referenced page a second chance without maintaining a complete access ordering. If all bits are 1, the hand can clear a full circle before finding a victim. An **Enhanced Second-Chance** variant inspects `(reference, modified)` bits so it prefers evicting clean unreferenced pages `(0, 0)` over dirty pages `(0, 1)` that need writeback. In practice, Linux approximates LRU with **active and inactive lists**, so pages must see repeated access before earning protection from reclaim. Clock approximates recency but is not identical to LRU, and the hand and bit history matter. The simulator displays both when Clock is selected.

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

## Locality, allocation and thrashing

**Temporal locality:** recently used data tends to be used again. **Spatial locality:** nearby addresses tend to be used soon. A working set is the pages referenced within a chosen recent window. If active working sets collectively exceed available frames, repeated eviction/page-in can dominate execution: **thrashing**. A classic feedback loop worsens it: CPU utilization drops during paging waits, a naive scheduler admits more processes, per-process frames shrink further and faulting climbs. High paging activity and poor useful throughput are more diagnostic than “RAM is full”; caches intentionally use spare RAM.

Frame allocation can be equal, proportional to process size, or priority-aware, subject to minimum requirements. **Local replacement** restricts victims to a process's frames; **global replacement** can take frames from other processes. Global policies adapt to changing demand but allow interference. Working-set or page-fault-frequency approaches adjust allocations; reducing multiprogramming can relieve pressure when adding frames is impossible.

## Copy-on-write and memory-mapped files

**Copy-on-write (COW)** maps shared physical pages read-only and defers copying. A write faults; if sharing requires it, the kernel copies the page and changes the writer's mapping. Parent/child private memory stays logically independent after fork, while read-only pages need no copy. Not every write fault is an error.

`mmap` maps a file or anonymous region into virtual memory. File pages can be brought in on demand and accessed with loads/stores. `MAP_SHARED` changes can be visible to other mappings and propagated to the file; `MAP_PRIVATE` uses private copy-on-write changes that do not update the underlying file. Synchronization and durability remain separate obligations. Mapping a file does not load its entire contents immediately, guarantee no copying anywhere, or make disk access as fast as RAM. Touching beyond a truncated file's valid mapped content can cause SIGBUS on Linux.

Linux commonly permits **memory overcommit**, allowing virtual allocations beyond physical RAM on the assumption that not every mapped page is touched at once. If physical RAM and swap are truly exhausted when a fault tries to back a page, the kernel's **OOM (out-of-memory) killer** ranks processes by memory footprint and heuristics (`oom_score`) and terminates a victim to restore headroom.

**Interview check:** Is a TLB miss followed by a page fault inevitable? No. It usually just needs a page-table walk. A nonresident page or prohibited access is a separate reason for a fault.

Sources: [OSTEP VM mechanisms](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf), [replacement policies](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys-policy.pdf), [UIC virtual memory](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/9_VirtualMemory.html), [mmap](https://man7.org/linux/man-pages/man2/mmap.2.html).
