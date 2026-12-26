# Memory management

Memory management gives each process an isolated virtual address space and maps it onto physical RAM. The **Memory Management Unit (MMU)** translates virtual (logical) addresses to physical addresses and enforces permissions using page tables managed by the OS. (In paging discussions, *logical* and *virtual* are usually used interchangeably.)

## Memory hierarchy and locality

Storage forms a speed-capacity ladder: **registers → CPU caches → RAM → SSD/HDD**. Moving right gains capacity and persistence while increasing latency. CPU caches hold hot data and instructions, whereas the TLB caches address translations; both rely on temporal and spatial locality (revisited under working sets). Because CPUs transfer memory in fixed **cache lines** (typically 64 bytes), unrelated variables sharing one line and modified by different cores cause **false sharing**, hurting multicore throughput.

## Allocation and fragmentation

**Contiguous allocation** assigns each process one unbroken slice of RAM: **fixed partitioning** splits memory into preset slots (wasting unused space inside each slot), while **variable partitioning** sizes slots to fit processes (leaving scattered holes as processes exit). Non-contiguous schemes scatter pieces across separate regions instead.

**Internal fragmentation** is wasted space *inside* an allocated unit (a 6 KiB object inside an 8 KiB slot wastes 2 KiB). **External fragmentation** is free space broken into unusable gaps (holes of 100, 150, and 150 KiB total 400 KiB, yet still cannot fit one contiguous 200 KiB request).

```text
Free holes: [100 KiB] ... [150 KiB] ... [150 KiB]
Contiguous 200 KiB request: fails (largest hole is 150 KiB)
Paging with 50 KiB pages: 4 pages fit across the 8 free frames
A 175 KiB allocation needs 4 frames, leaving 25 KiB inside its last page.
```

| Policy | Hole chosen for a request |
| --- | --- |
| First Fit | First sufficiently large hole in search order |
| Next Fit | First sufficiently large hole starting where the previous search stopped |
| Best Fit | Smallest sufficient hole; may leave many unusably small remainders |
| Worst Fit | Largest hole; can consume scarce large regions |

Given holes `[100, 500, 200, 300, 600] KiB`, a `212 KiB` request lands in `500`, `300`, or `600` under First, Best, or Worst Fit respectively. No single policy always wins. **Compaction** slides live allocations together to merge holes (at high copying and relocation cost). Classic **swapping** moved whole processes to disk, though today it usually means paging anonymous memory to swap space.

Inside the kernel, two specialized allocators complement paging: the **buddy allocator** splits power-of-two blocks and coalesces adjacent buddies fast (trading modest internal fragmentation for speed), while the **slab allocator** (such as Linux `slub`) caches pools of fixed-size kernel objects like task structs and inodes to eliminate both fragmentation and repeated initialization.

## Memory protection: base-limit and page permissions

Under contiguous allocation, privileged **base** and **limit** registers validate every access: offset `x` is legal only when `0 <= x < limit`, mapping to physical address `base + x`. With base `10,000` and limit `4,000`, offset `3,999` maps to `13,999`, while `4,000` traps.

Paging checks permissions per mapping instead (read, write, execute, user/kernel), so a valid virtual address can still fault on a forbidden operation. Protection always comes from hardware checks at access time, never from address numbering alone.

## Paging

Paging divides virtual memory into fixed-size **pages** and RAM into matching **frames**, mapping virtual page numbers (VPNs) to arbitrary physical frame numbers (PFNs) through a page table. Because frames need not be contiguous, base-page allocation eliminates external fragmentation, leaving only partial-page waste and page-table overhead (huge pages and contiguous DMA buffers can still hit physical fragmentation).

## Segmentation

Segmentation splits memory into variable-size logical units (code, stack, data), each with its own base and limit. It aligns naturally with logical protection and sharing, but suffers external fragmentation. Note that calling a region "text segment" does not prove hardware segmentation is active: modern OSes rely primarily on paging (on x86-64, most segment bases sit flat at zero, keeping `FS`/`GS` for thread-local storage).

## Paged segmentation

This textbook hybrid splits each logical segment into fixed-size pages: the segment entry points to that segment's page table with bounds and permissions, and the page entry maps to a physical frame (keeping the page offset intact).

```text
(segment, page, offset)
          |
    Segment entry
  bounds / permissions
  page-table location
          |
      Page entry
    physical frame
          |
frame base + original offset
```

This preserves segment-level sharing while placing frames non-contiguously, at the cost of extra table overhead and possible last-page waste. Treat it as a conceptual model; real hardware designs vary.

## Virtual-to-physical address translation

For page size $P=2^d$, the low d bits are the offset:

$$
\begin{aligned}
\mathrm{VPN}&=\left\lfloor\frac{\mathrm{VA}}{P}\right\rfloor \\
\mathrm{offset}&=\mathrm{VA}\bmod P \\
\mathrm{PA}&=\mathrm{PFN}\times P+\mathrm{offset}
\end{aligned}
$$

With 4 KiB pages, `VA=0x2ABC` gives VPN=2 and offset=`0xABC` (2748). If page 2 maps to frame 9, PA=`0x9ABC` (39612). Translation changes the page number, never the offset within the page.

```text
Virtual address [ VPN 2 | offset ABC ]
                      |
              page table: 2 → 9
                      |
Physical address [ PFN 9 | offset ABC ]
```

Page-table entries typically hold a frame number plus present, writable, user/kernel, accessed, and dirty bits (details vary by architecture). Living inside a valid virtual region does not guarantee a page is currently resident in RAM, and invalid or forbidden accesses are never handled as ordinary page-ins.

## Multilevel tables and the TLB

A flat 32-bit address space with 4 KiB pages has $2^{20}$ pages, requiring a 4 MiB table per process at 4 bytes per entry. **Multilevel page tables** split the VPN into nested indices so lower-level tables are allocated only for populated regions, saving huge memory in sparse spaces at the cost of multiple walk steps. On 48-bit x86-64, four 9-bit indices (512 eight-byte entries = one 4 KiB page per table) plus a 12-bit offset handle sparse 64-bit spaces cleanly. An **inverted page table** flips the idea, keeping one entry per *physical frame* (tagged with PID and VPN) so table size scales with RAM instead of virtual space, typically hashed for lookup though complicating shared memory. **Huge pages** stretch TLB reach (`TLB entries × page size`) and shrink table overhead, trading off internal waste and allocation flexibility.

The **Translation Lookaside Buffer (TLB)** caches recent address translations and permissions (not application bytes). A hit skips walking the page table; a miss triggers a walk, and **causes no page fault** if the page is present and permitted. ASID/PCID tags let entries from different processes coexist across context switches without flushing the TLB. Paging also enables **dynamic linking**: read-only library code (like `libc`) shares physical frames across processes while writable data stays private via copy-on-write, unlike **static linking**, which embeds copies in every binary.

With sequential TLB lookup time $t$, RAM access time $m$, hit rate $h$, a one-level table, and no page faults or extra caches, a hit costs one RAM read while a miss costs two (PTE + data):

$$\mathrm{EAT}=h(t+m)+(1-h)(t+2m)$$

For a $k$-level table without paging-structure caches, a miss needs $k+1$ memory reads instead: $\mathrm{EAT}=h(t+m)+(1-h)(t+(k+1)m)$. With $t=1$ ns and $m=100$ ns on one level, a hit takes 101 ns and a miss takes 201 ns, averaging $0.99 \times 101 + 0.01 \times 201 = 102$ ns at a 99% hit rate. (Real CPUs overlap lookups and cache intermediate table entries.)

<details><summary>Check your understanding: what problem does a multilevel page table solve?</summary><p>It avoids allocating a huge flat table for every possible virtual page in a mostly empty address space. Lower-level tables exist only for regions actually in use, trading memory savings for extra walk steps on a TLB miss.</p></details>

Sources: [UIC main memory](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/8_MainMemory.html), [OSTEP paging](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf), [OSTEP TLBs](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf), [OSTEP segmentation](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-segmentation.pdf), [Princeton paged-segmentation diagrams](https://www.cs.princeton.edu/courses/archive/spring02/cs217/lectures/paging.pdf).
