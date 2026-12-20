# Memory management

Memory management gives each process a controlled address space while mapping its data to actual RAM. The **MMU** performs address translation and permission checking using structures configured by the OS. A logical/virtual address is issued in a process's address space; a physical address identifies memory hardware. Textbook discussions sometimes distinguish logical from virtual, but paging discussions commonly use them interchangeably.

## Memory hierarchy and locality

**Registers → CPU caches → RAM → secondary storage** trades increasing access latency for greater capacity. Caches hold nearby copies of data/instructions; RAM holds resident pages; storage supplies persistent data and backing. This hierarchy benefits from temporal/spatial locality, already explained with working sets in the virtual-memory chapter. Do not confuse a CPU data cache with the TLB, which stores translations. CPUs move data in fixed-size **cache lines** (typically 64 bytes), so unrelated variables sharing one line and modified by different cores trigger **false sharing**, hurting multicore performance.

## Allocation and fragmentation

**Contiguous allocation** gives each process one continuous region. **Fixed partitioning** predetermines the regions, each holding a process; an oversized region leaves space unused inside it. **Variable partitioning** allocates regions according to process size, but freed regions leave holes between live allocations. Non-contiguous allocation lets parts reside in different physical locations.

**Memory allocation** is assigning usable memory to a process or request. **Internal fragmentation** is unused space inside an allocated unit: placing a 6 KiB object in an 8 KiB unit wastes 2 KiB inside that unit. **External fragmentation** is free memory split into separated holes: three holes of 100, 150 and 150 KiB contain 400 KiB in total, but cannot satisfy one contiguous 200 KiB request. More total free memory does not guarantee a sufficiently large contiguous hole.

```text
Free holes: [100 KiB] ... [150 KiB] ... [150 KiB]
Contiguous 200 KiB request: fails (largest hole is 150 KiB)
Paging with 50 KiB pages: 4 pages fit across the 8 free frames
A 175 KiB allocation needs 4 frames, leaving 25 KiB inside its last page.
```

| Hole-selection policy | Choice | Trade-off |
| --- | --- | --- |
| First Fit | First sufficiently large hole in search order | Usually quick, leaves holes near the beginning |
| Next Fit | First sufficiently large hole starting where the previous search stopped | Avoids rescanning the front, can spread allocations more evenly |
| Best Fit | Smallest hole that fits | Minimizes immediate leftover, may create many tiny holes |
| Worst Fit | Largest available hole | Leaves a large remainder, can consume scarce large holes |

For holes `[100,500,200,300,600] KiB`, a 212 KiB request selects 500 by First Fit, 300 by Best Fit and 600 by Worst Fit. No policy is universally best. **Compaction** moves allocated regions together to merge holes; it costs movement and requires relocatability. Classic **swapping** moves whole processes out/in; modern usage often refers to paging anonymous memory to swap storage.

Inside a kernel, two specialized allocators complement paging. The **buddy allocator** splits power-of-two regions and merges adjacent free buddies quickly, trading modest internal fragmentation for fast coalescing. The **slab allocator** (such as Linux `slub`) caches pools of fixed-size kernel objects (like task structs and inodes) on top of page frames, minimizing both internal fragmentation and repeated initialization cost.

## Memory protection: base-limit and page permissions

In a simple contiguous design, protected **base** and **limit** registers bound a process's accesses. A logical offset `x` is legal only for `0 <= x < limit`; translation gives `base + x`. For base 10,000 and limit 4,000, offset 3,999 reaches 13,999 while 4,000 fails the bounds check. User code cannot change those bounds arbitrarily.

With paging, each mapping supplies permissions such as writable, executable and user/kernel access. An address may be mapped yet forbidden for a write. Hardware checks and privileged configuration enforce protection; different-looking addresses alone do not.

## Paging

Paging divides virtual memory into fixed-size **pages** and RAM into same-sized **frames**. A page table maps virtual page numbers (VPNs) to physical frame numbers (PFNs). Frames can be scattered, eliminating external fragmentation for base-page placement, but partially used pages and page tables consume space. Large contiguous allocations and huge pages can still face physical fragmentation.

## Segmentation

Segmentation uses variable-size logical regions such as code and stack, each with base and limit. It supports logical protection/sharing but suffers external fragmentation. Modern general-purpose systems primarily rely on paged virtual memory (on x86-64, most segment bases are flattened to zero, leaving `FS`/`GS` for thread-local storage); an address-space diagram's logical “segments” does not imply hardware segmentation is in use.

## Paged segmentation

A textbook combined design divides each segment into fixed-size pages. The segment-table entry identifies the segment's page table and access bounds; that page table maps a page to a frame:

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

Logical segments retain their protection/sharing roles without needing one contiguous RAM region each. Table lookups and metadata add cost, and a partly used final page can still waste space. Hardware can combine the mechanisms differently; this is a conceptual scheme, not a claim about every current CPU.

## Virtual-to-physical address translation example

For page size $P=2^d$, the low `d` bits are an unchanged offset. Split address `VA` as $\mathrm{VPN}=\lfloor\mathrm{VA}/P\rfloor$ and $\mathrm{offset}=\mathrm{VA}\bmod P$. Then $\mathrm{PA}=\mathrm{PFN}\times P+\mathrm{offset}$, provided the mapping is present and permissions allow access.

Example: 4 KiB pages (`4096=2^12`), VA `0x2ABC`: VPN=2, offset=`0xABC` (2748). If page 2 maps to frame 9, PA=`0x9ABC` (39612). Virtual neighbors need not map to neighboring frames.

```text
Virtual address [ VPN 2 | offset ABC ]
                      |
              page table: 2 → 9
                      |
Physical address [ PFN 9 | offset ABC ]
```

A page-table entry commonly contains frame information and present, writable, user-accessible, accessed and dirty bits; details are architecture-specific. A valid address-space region and a currently resident mapping are different concepts. Protection failures and unmapped addresses must not be treated as ordinary disk page-ins.

## Page tables and the TLB

A 32-bit virtual space with 4 KiB pages has $2^{20}$ possible pages. At 4 bytes per entry, a flat table needs 4 MiB per address space, even when much of it is unused. **Multilevel page tables** divide the VPN into indices and allocate lower-level tables only for populated regions. On 48-bit x86-64, four 9-bit indices (512 eight-byte entries = one 4 KiB page per table) plus a 12-bit offset translate sparse 64-bit spaces without gigantic flat tables. They save space for sparse spaces at the cost of more lookups on a walk. An **inverted page table** instead keeps one entry per physical frame (tagged with PID and VPN), bounding table size by RAM rather than virtual space; it is usually paired with a hash table for lookup, though it complicates shared-memory mappings. Huge pages improve TLB reach (`TLB entries × page size`) and reduce table overhead but can increase internal waste and allocation difficulty.

The **Translation Lookaside Buffer (TLB)** caches translations and permission information, not application bytes. A TLB hit avoids a page-table walk. On a miss, hardware or software consults the page tables; a resident, permitted page can be translated without a page fault. Address-space tags (ASIDs/PCIDs) help keep translations from different processes distinct. **Dynamic linking** relies on paging as well: read-only shared-library code pages (like `libc`) map into multiple processes simultaneously while writable data pages stay private via copy-on-write, unlike **static linking**, which embeds a separate copy in each binary.

Simplified effective access time with sequential TLB lookup `t`, RAM access `m`, hit rate `h`, a single-level table and no page faults/caches: $$\mathrm{EAT}=h(t+m)+(1-h)(t+2m)$$. For a $k$-level page table without paging-structure caches, a TLB miss needs $k+1$ memory accesses instead, giving $\mathrm{EAT}=h(t+m)+(1-h)(t+(k+1)m)$. With `t=1 ns`, `m=100 ns`, `h=.99` on a one-level table, EAT=102 ns. Real processors overlap work and cache page walks, so this is an exercise model, not a hardware timing prediction.

**Interview check:** Does paging remove all fragmentation? No. Base pages avoid external fragmentation for their own frame allocation, but internal waste remains; huge-page allocation and other contiguous requirements can still encounter external fragmentation.

Sources: [UIC main memory](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/8_MainMemory.html), [OSTEP paging](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf), [OSTEP TLBs](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf), [OSTEP segmentation](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-segmentation.pdf), [Princeton paged-segmentation diagrams](https://www.cs.princeton.edu/courses/archive/spring02/cs217/lectures/paging.pdf).
