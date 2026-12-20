Virtual memory separates a process's address space from physical residency. It enables isolation, sparse allocation, sharing and spaces larger than currently resident RAM. It is useful without swap: describing it only as “disk used as extra RAM” misses most of its purpose.

### Demand paging and page faults

A **page fault** is a CPU exception raised when a memory access cannot be completed using the current page-table entry or permissions. A valid page that is not resident is one common cause. An invalid address or prohibited write may fault too. A page fault is not automatically a program error or automatically a disk read.

**Demand paging** loads or supplies a valid page when it is first needed rather than eagerly loading all pages. For a valid nonresident page, the OS handles the fault in this order:

1. Check that the address and attempted access are allowed.
2. Obtain a frame, selecting a victim if necessary. Write back dirty data if required.
3. Read the required page from its backing file/swap, or supply a zero-filled page.
4. Update the page table and relevant translation state, then retry the instruction.

The thread can block during storage I/O while another thread runs. A clean file-backed victim can often be discarded because it can be read again later.

<!-- diagram:page-fault -->

A **minor fault** needs no storage read, for example mapping an already cached page or handling some COW faults. A **major fault** needs storage I/O. An invalid/prohibited access can instead deliver a signal such as SIGSEGV. Exact accounting is OS-specific.

| Event | What is missing or wrong? | Resolution |
| --- | --- | --- |
| TLB miss | Cached translation absent | Walk tables; resident valid mapping needs no fault |
| Page fault | Translation/protection cannot complete normally | Handler allocates, copies, pages in or rejects access |
| CPU cache miss | Application data/instruction absent at a cache level | Fetch from another level or RAM |

For illustrative 100 ns memory service, full fault service 10 ms and fault probability $10^{-6}$, expected time is about 110 ns. A small probability of a very expensive event still matters. This is a simplified no-overlap model.

A simplified average-access model is:

$$
\mathrm{EAT}=(1-p)t_{\mathrm{memory}}+p\,t_{\mathrm{fault}}
$$

Here $p$ is fault probability and $t_{\mathrm{fault}}$ is the full fault-service time. This model ignores overlapping work and cache effects.

### Page replacement: selecting a victim

**Page replacement** is the choice of which resident page to remove when a page is needed and no suitable free frame is available. The goal is to avoid evicting pages that will be used again soon. On a hit, the requested page is already resident. On a fault, it must be supplied, with replacement only if necessary. A dirty victim may need writeback before its frame can be reused.

### First In First Out (FIFO) replacement

FIFO evicts the page that has been in memory the longest since it was loaded. Keep the resident pages in arrival order. A new page joins the back and replacement removes the front. **A hit does not change that order.**

With three frames, references 1, 2, 3 fill memory. A later hit on 1 does not protect it. When 4 arrives, FIFO still evicts 1, even though it was just used. FIFO is simple but ignores usage patterns. It can exhibit Belady's anomaly, so adding frames does not always reduce its fault count.

### Optimal (MIN) replacement

Optimal evicts the page whose **next use is farthest in the future**. A page never referenced again is an ideal victim. If several pages have no future use, any of them is optimal for the remaining fault count.

For resident pages 1, 2, 3, an incoming 4 and remaining references 2, 3, 2, Optimal evicts 1 because it is never needed again. This minimizes faults for a known reference string and frame count. A real OS generally cannot know the future, so MIN is an offline benchmark used to judge practical policies, not an implementable general prediction rule.

### Least Recently Used (LRU) replacement

LRU evicts the page that has gone the longest **without being accessed**. It uses past behavior as a prediction: a recently used page is likely to be used again. Update recency on every access, including hits.

With resident pages loaded as 1, 2, 3, a hit on 1 makes 2 least recent. On an incoming 4, LRU evicts 2, while FIFO would evict 1. LRU often benefits from temporal locality, but maintaining exact per-access order can be expensive in an OS. LRU does not exhibit Belady's anomaly. Practical kernels often approximate recency instead of implementing exact LRU.

### Clock (second-chance) replacement

Clock arranges frames in a circle with a scanning **hand** and a reference bit per frame. An access sets the page's bit to 1. When a victim is needed, inspect the frame at the hand: if its bit is 1, clear it and move on. If it is 0, evict it. Insert the new page and continue the next scan after that frame.

The bit gives a recently referenced page a second chance without maintaining a complete access ordering. If all bits are 1, the hand can clear a full circle before finding a victim. Clock approximates recency but is not identical to LRU, and the hand and bit history matter. The simulator displays both when Clock is selected.

### Page replacement comparison and simulation

| Policy | Uses | Effect of a hit | Main trade-off |
| --- | --- | --- | --- |
| FIFO | Load order | Does not reorder pages | Simple, but ignores recent use |
| MIN | Future references | Future distance changes with the trace | Optimal benchmark, future unavailable |
| LRU | Most recent access | Refreshes recency | Good locality heuristic, costly exact tracking |
| Clock | Reference bits and hand | Sets reference bit to 1 | Cheaper approximation of recency |

**Belady's anomaly** is the possibility that a policy produces more page faults when given more frames for the same reference string. Starting empty, FIFO on `1 2 3 4 1 2 5 1 2 3 4 5` has 9 faults at three frames and 10 at four. LRU and MIN do not exhibit this anomaly.

<!-- diagram:replacement -->

For the shorter trace `1 2 3 1 4 2` with three empty frames, **FIFO has four faults**: 1, 2, 3 and 4 fault, while the repeated 1 and final 2 hit. **LRU has five faults**: inserting 4 evicts 2, so the final 2 faults too. This distinguishes arrival order from recency rather than merely memorizing policy names.

### Working sets and thrashing

**Temporal locality** uses recently accessed data again; **spatial locality** accesses nearby addresses. A working set is the pages used within a chosen recent window. If active working sets exceed available frames, repeated evictions and page-ins can take more time than useful work: **thrashing**. High paging and poor progress are more informative than full RAM. Useful caches deliberately occupy spare memory.

Frame allocation may be equal, proportional or priority-aware, subject to minimums. **Local replacement** chooses victims within a process's allocation; **global replacement** can take frames from other processes, which allows flexible allocation but can increase interference. Working-set and page-fault-frequency methods adjust allocation. Reducing concurrent active work can relieve pressure when no additional RAM is available.

### Copy-on-write and mapped files

**Copy-on-write** initially shares read-only physical pages. On a write fault, the kernel supplies a private copy if sharing requires one, then permits the write. This makes fork economical while retaining logically separate private memory. A write fault can be expected behavior, not an error.

`mmap` creates a virtual mapping backed by a file or anonymous memory. Pages can arrive on demand. `MAP_SHARED` permits visible shared changes and file propagation; `MAP_PRIVATE` keeps private COW modifications out of the backing file. Visibility, synchronization and crash durability are distinct obligations. Mapping does not load the entire file immediately or make storage as fast as RAM. On Linux, touching mapped content beyond a truncated file's valid extent can produce SIGBUS.

<details><summary>Check your understanding: can a page fault happen without disk access?</summary><p>Yes. Mapping cached content, allocating a zero-filled page or resolving copy-on-write can require a fault without fetching bytes from storage. Faults and storage reads are not synonymous.</p></details>

Sources: [OSTEP VM mechanisms](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf), [replacement](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys-policy.pdf), [UIC VM](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/9_VirtualMemory.html), [mmap](https://man7.org/linux/man-pages/man2/mmap.2.html).
