Memory management gives processes isolated address spaces and maps their contents to RAM. The **Memory Management Unit (MMU)** translates addresses and checks permissions using OS-configured structures. Virtual/logical addresses belong to a process's view. Physical addresses identify actual memory locations. Paging discussions commonly use logical and virtual interchangeably.

### Memory hierarchy and locality

The usual hierarchy is **registers → CPU caches → RAM → SSD/HDD storage**. Moving right generally increases capacity and access latency. Caches keep useful copies near the CPU; RAM holds resident pages. Storage provides persistence/backing. A CPU cache stores data/instructions, while the TLB caches address translations. Temporal and spatial locality, explained with working sets in virtual memory, make caching effective.

### Allocation and fragmentation

**Contiguous allocation** gives a process one continuous region. **Fixed partitioning** divides memory into predetermined regions, each accommodating a process. Unused space inside its region is wasted. **Variable partitioning** creates a region sized for the process, but departures leave holes between live regions. Non-contiguous allocation places parts in separate regions.

**Memory allocation** is assigning usable memory to a process or request. **Internal fragmentation** is unused space inside an allocated unit: placing a 6 KiB object in an 8 KiB unit wastes 2 KiB inside that unit. **External fragmentation** is free memory split into separated holes: three holes of 100, 150 and 150 KiB contain 400 KiB in total, but cannot satisfy one contiguous 200 KiB request. More total free memory does not guarantee a enoughly large contiguous hole.

<!-- diagram:memory-placement -->

| Policy | Hole chosen for a request |
| --- | --- |
| First Fit | First sufficiently large hole in search order |
| Best Fit | Smallest sufficient hole; may leave many unusably small remainders |
| Worst Fit | Largest hole; can consume scarce large regions |

For holes `[100,500,200,300,600] KiB`, a 212 KiB request goes into 500, 300 or 600 respectively. No strategy is universally best. **Compaction** moves allocations together to merge holes, requiring relocatability and expensive movement. Classic **swapping** moves entire processes. Modern usage often refers to paging anonymous memory to swap storage.

### Memory protection: base-limit and page permissions

A simple contiguous scheme stores a **base** and **limit** in protected registers. An access at logical offset `x` is allowed only when `0 <= x < limit`. Its physical address is `base + x`. With base 10,000 and limit 4,000, offset 3,999 maps to 13,999, but offset 4,000 is rejected. Only privileged code may change these bounds.

Paging instead checks permissions per mapping, such as read/write, executable and user/kernel access. A mapped address can still be forbidden for a particular operation. Protection is checked on access. It is not supplied merely by choosing different address numbers.

### Paging

Paging splits a virtual space into fixed-size **pages** and RAM into equal-size **frames**. Page tables map virtual page numbers (VPNs) to physical frame numbers (PFNs). Frames need not be adjacent. Base-page placement avoids external fragmentation but can waste partially used pages and page-table space. Huge pages and contiguous allocations can still encounter physical fragmentation.

<!-- diagram:paging -->

### Segmentation

Segmentation divides a space into variable-size logical units, each with a base and limit. It matches logical protection/sharing but suffers external fragmentation. A diagram labeled “text segment” does not establish that hardware segmentation is being used. Modern general-purpose memory management mainly relies on paging.

<!-- diagram:segmentation -->

### Paged segmentation

In a textbook combined scheme, each logical segment is itself divided into pages. The segment entry supplies its page table and bounds/permissions. The page entry selects a physical frame, and the page offset stays unchanged:

<!-- diagram:paged-segmentation -->

This keeps segment-level organization/sharing while allowing non-contiguous frame placement, avoiding a large contiguous RAM allocation per segment. It adds translation/table overhead and can still waste part of a final page. This is a teaching model. Actual hardware combinations differ.

### Virtual-to-physical address translation

For page size $P=2^d$, the low d bits are the offset:

$$
\begin{aligned}
\mathrm{VPN}&=\left\lfloor\frac{\mathrm{VA}}{P}\right\rfloor \\
\mathrm{offset}&=\mathrm{VA}\bmod P \\
\mathrm{PA}&=\mathrm{PFN}\times P+\mathrm{offset}
\end{aligned}
$$

With 4 KiB pages, `VA=0x2ABC` gives VPN=2 and offset=`0xABC` (2748). If page 2 maps to frame 9, PA=`0x9ABC` (39612). Translation changes the page number, never the offset within the page.

<!-- diagram:translation -->

Entries commonly contain a frame number plus present, writable, user-accessible, accessed and dirty bits, with architecture-specific detail. Being part of a valid virtual region is not the same as currently having a resident physical page. Invalid addresses and permission failures cannot be resolved as ordinary page-ins.

### Multilevel tables and the TLB

A flat 32-bit virtual space with 4 KiB pages has $2^{20}$ possible pages. Four-byte entries require a 4 MiB table per address space. **Multilevel page tables** split the VPN into indices, allocating lower-level tables only for populated regions. Sparse spaces save memory at the cost of multiple walk steps. Huge pages increase TLB reach and reduce table overhead but can waste more internal space and be harder to allocate.

The **Translation Lookaside Buffer (TLB)** caches translations and permissions, not application bytes. A hit avoids walking page tables. A miss invokes a hardware/software walk. If the page is present and access permitted, there is **no page fault**. ASIDs/PCIDs tag entries to distinguish address spaces and reduce flushing across switches.

Let $t$ be the TLB lookup time, $m$ the RAM access time and $h$ the TLB hit rate. Assume a one-level page table, no page faults and no other caches. A hit needs one RAM access for the data. A miss needs another RAM access for the page table entry.

$$\mathrm{EAT}=h(t+m)+(1-h)(t+2m)$$

With $t=1$ ns and $m=100$ ns, a hit takes 101 ns and a miss takes 201 ns. At a 99% hit rate, the average is $0.99 \times 101 + 0.01 \times 201 = 102$ ns. Actual processors can overlap operations and cache page table entries.

<details><summary>Check your understanding: what problem does a multilevel page table solve?</summary><p>It avoids allocating a flat entry for every possible virtual page in a sparse address space. Only needed lower-level tables exist, at the cost of more translation steps on a walk.</p></details>

Sources: [UIC main memory](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/8_MainMemory.html), [OSTEP paging](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf), [TLBs](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf), [OSTEP segmentation](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-segmentation.pdf), [Princeton paged-segmentation diagrams](https://www.cs.princeton.edu/courses/archive/spring02/cs217/lectures/paging.pdf).
