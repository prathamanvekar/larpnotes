# File systems and storage

To a Unix OS, a **regular file** is simply a byte sequence paired with metadata (type, size, owner, permissions, timestamps). Directories map names to those objects, and paths walk those mappings to support `open`, `read`, `write`, `seek`, `rename`, and `unlink`.

## File organization and access methods

Applications access files **sequentially** (log scans), **directly** (jumping to a known fixed-record offset), or through an **index** (key-to-offset lookup). Because ordinary Unix files expose raw byte streams, record formats and record indexes live in application code rather than being confused with filesystem block indexing.

## Directories and pathname lookup

Directory designs progress from **single-level** (one global namespace) and **two-level** (one per user) to a **hierarchical tree**. **Absolute paths** start from `/`, while **relative paths** start from the working directory: resolving `/home/lee/notes` steps through each directory entry in turn. Mount points stitch separate filesystems into one tree; hard links share file entries without copying data, while symbolic links can introduce cycles that path lookup must bound.

## Filenames, inodes and file descriptors

An **inode** stores metadata and block pointers while directory entries store only filenames. Three kernel tables connect a running process to a file: its per-process **file descriptor table**, the system-wide **open file table** (holding offset and access mode), and the in-memory **inode table**. Pipes and sockets use descriptors too.

```text
process fd 3 ──> open file description (offset, flags) ──> inode ──> data
directory entry "notes.txt" ────────────────────────────> inode
```

Descriptors duplicated via `dup` or inherited across `fork()` share the same open file description (and therefore offset), whereas separate `open()` calls normally keep independent offsets; closing one handle leaves other open handles alive.

A **hard link** adds another directory name pointing to the same inode on the same filesystem (disallowed on directories for normal users to avoid cycles). A **symbolic (soft) link** is a separate inode storing a target path string, so it can cross filesystems and dangle if the target moves. `unlink` removes a *name*, not the bytes; an unlinked file's space is reclaimed only once both its link count and all open descriptors drop to zero.

| Property | Hard link | Symbolic (soft) link |
| --- | --- | --- |
| Target reference | Same inode number (increments link count) | Pathname string in its own inode |
| Cross-filesystem | No | Yes |
| Links to directories | Disallowed for normal users (prevents cycles) | Allowed |
| Deleting original name | Data remains intact until link count and open FDs reach zero | Link becomes dangling (broken) |

## File allocation methods

| Allocation | Layout | Consequence |
| --- | --- | --- |
| Contiguous | Consecutive blocks or extents | Fast sequential/random access; growth and large free runs are harder |
| Linked | Block-to-block pointers, or a FAT table of links | Easy growth; random traversal and pointer failures cost more |
| Indexed | An index/inode maps file positions to blocks | Direct lookup; index overhead and indirect levels |

Modern designs often combine extent ranges with indexed metadata. A classic Unix/ext2 inode mixes **12 direct**, **1 single-indirect**, **1 double-indirect** and **1 triple-indirect** block pointers so small files stay fast while large files still scale. With 4 KiB blocks and 4-byte block pointers (1,024 pointers per indirect block), maximum addressable size is:

- Direct: $12 \times 4\text{ KiB} = 48\text{ KiB}$
- Single indirect: $1024 \times 4\text{ KiB} = 4\text{ MiB}$
- Double indirect: $1024^2 \times 4\text{ KiB} = 4\text{ GiB}$
- Triple indirect: $1024^3 \times 4\text{ KiB} = 4\text{ TiB}$ (total $\approx 4.004\text{ TiB}$ before filesystem format limits)

## Free-space management

Filesystems track unused blocks using a **bitmap** (one bit per block, great for spotting contiguous runs), a **free list** (simple single-block pop, weak for long runs), **counting/extents** (`start + length` pairs), or **grouping** (arrays of free-block pointers). Allocation updates both the free-space structure and the file's block map atomically.

## File protection and shared access

Unix grants `r`/`w`/`x` bits to owner, group, and others (`chmod 640 file` gives owner rw, group r, others none). On a **directory**, `r` lists names, `x` allows traversal, and `w` permits creating or deleting entries, which is why deleting a file depends on its *parent directory's* permissions (with sticky bits adding extra limits, and ACLs offering finer rules).

Keep three distinct controls straight: **permissions** decide *who* may access a file, **locks** coordinate *when* authorized processes access it (advisory locks only bind cooperating callers), and **encryption at rest** hides stored bytes from unauthorized disk inspection.

## Filesystem implementation: from names to blocks

On disk, a filesystem stores volume metadata (such as the superblock), directories, inodes, free-space records, and data blocks; in memory, it caches open-file state, dentries, and pages:

```text
Path -> file metadata
           |
     Logical offset
           |
      Cache hit?
      yes -> return data
      no
       |
Block map -> driver -> device
```

The filesystem maps logical file offsets onto physical blocks while the driver talks to hardware (cache hits skip disk entirely). On Linux, the **Virtual File System (VFS)** unifies concrete filesystems (`ext4`, `XFS`, `Btrfs`, `tmpfs`, `/proc`, `NFS`) behind common operation tables (`super_operations`, `inode_operations`, `file_operations`), while the **dentry cache** and inode cache speed up path lookups.

## File caching, journaling and crash durability

Because writes sit dirty in RAM caches first, neither `write()` nor `close()` guarantees crash survival; call `fsync()` to push data and file metadata to durable storage (and sync the parent directory when creating or renaming entries).

**Journaling** writes intent to a log before mutating final disk blocks so crash recovery replays the log instead of running a slow full-volume `fsck`:

- **Data journaling:** logs both data and metadata (safest, pays double writes).
- **Ordered metadata journaling (ext4 default):** flushes data blocks *before* committing metadata so crashes never expose stale garbage.
- **Writeback metadata journaling:** logs metadata only (fastest, risks stale bytes after a crash).

Journaling neither replaces backups nor makes multi-file edits atomic. For crash-safe updates, write a temp file, `fsync` it, perform an atomic same-filesystem `rename`, and `fsync` the parent directory. (Copy-on-write filesystems avoid in-place overwrites altogether.)

## HDDs, SSDs and disk scheduling

An HDD moves a mechanical head across spinning platters, so access time combines **seek time** (reaching the cylinder), **rotational latency** (waiting for the sector), and **transfer time**. Disk schedulers reorder pending requests to trim head movement without starving distant tracks. SSDs have no moving heads at all, though flash writes, erases, and wear impose their own trade-offs.

Geometrically, a **track** is a ring on one platter, a **sector** is a slice of a track, and a **cylinder** aligns the same track radius across platters. Modern OSes speak logical block addresses instead of raw geometry, with filesystem blocks spanning multiple device sectors.

## Disk access time and total I/O time

For a simple uncached HDD request:

$$
\begin{aligned}
t_{\mathrm{access}} &= t_{\mathrm{seek}}+t_{\mathrm{rotation}}+B/r \\
t_{\mathrm{I/O}} &= t_{\mathrm{queue}}+t_{\mathrm{controller}} \\
&\quad +t_{\mathrm{access}}
\end{aligned}
$$

Here `B` is bytes transferred and `r` is transfer rate in bytes/second. **Transfer time** is only `B/r`, not the whole access. With uniformly random rotational position, average rotational delay is half a revolution: `30,000/RPM` milliseconds.

For an illustrative 7,200 RPM disk, 5 ms seek, 64 KiB transfer at 125 MiB/s, and negligible queue/controller time: rotation averages 4.17 ms and transfer takes 0.5 ms, totaling **9.67 ms**. Actual caching, overlap and device behavior vary. Head-movement totals below are cylinders, not milliseconds. Converting them to seek time needs a device model.

For the examples below, the head starts at cylinder 50, all requests `[10,20,80,90]` are already pending, cylinders run from 0 to 99, and the initial sweep is upward. Count all physical movement, including circular wrap travel, but stop when the final request is served.

## FCFS disk scheduling

FCFS services disk requests in arrival order. It does not reorder them to reduce seek distance, so it is straightforward and preserves queue order, but can make the head travel back and forth unnecessarily.

For the example arrival order, the path is $50\to10\to20\to80\to90$. Total movement is $40+10+60+10=120$ cylinders. FCFS CPU scheduling and FCFS disk scheduling share the arrival-order idea, but one chooses CPU work while the other orders I/O requests.

## Shortest Seek Time First (SSTF)

SSTF chooses the pending request closest to the current head position, then repeats from the new position. It reduces the next seek locally, not necessarily the best total movement over every possible workload.

From 50, request 20 is nearer than 80, so the path is $50\to20\to10\to80\to90$, also 120 cylinders here. A continuous stream of nearby requests can postpone a distant request indefinitely, causing starvation. Equal distances need a stated tie rule.

## SCAN disk scheduling

SCAN moves in one direction, services requests along the way, reaches the physical end of the disk, then reverses. This elevator-like sweep avoids repeatedly favoring only the closest request. Requests arriving just behind the head may wait for the return sweep.

The upward example follows $50\to80\to90\to99\to20\to10$. Cylinder 99 is a turning point, not a requested cylinder. Movement until the last request is $30+10+9+79+10=138$.

## Circular SCAN (C-SCAN)

C-SCAN services requests while moving in only one direction. At the physical end it returns to the opposite end **without servicing requests during the return**, then starts another sweep. This makes service opportunities more uniform by direction, at the cost of return movement.

The example is $50\to80\to90\to99\to0\to10\to20$. Counting the 99-to-0 return, movement is $30+10+9+99+10+10=168$. Do not treat the physical return as free unless the question explicitly asks for a different accounting convention.

## LOOK disk scheduling

LOOK follows the same bidirectional sweep idea as SCAN but reverses at the **last pending request** in that direction. It does not continue to a physical endpoint with no work to serve.

The example is $50\to80\to90\to20\to10$, moving 120 cylinders. The distinction from SCAN is the unnecessary trip to cylinder 99, not a different rule for servicing requests along the sweep.

## Circular LOOK (C-LOOK)

C-LOOK services requests in one direction like C-SCAN, but wraps from the highest pending request to the lowest pending request instead of visiting the disk endpoints. It does not service intervening requests during the wrap.

The example is $50\to80\to90\to10\to20$, moving $30+10+80+10=130$ cylinders. LOOK reverses and serves downward; C-LOOK wraps and resumes upward. State the initial direction and whether wrap travel is counted before comparing totals.

## Disk scheduling comparison and head-movement visualization

| Policy | Selection/movement rule | Main concern |
| --- | --- | --- |
| FCFS | Arrival order | Potentially long seeks |
| SSTF | Nearest pending request | Distant requests may starve |
| SCAN | Sweep to disk end, reverse | Travel to endpoint even without a request |
| C-SCAN | One-way service, return between physical ends | Return travel is real movement |
| LOOK | Reverse at last pending request | Wait depends on sweep position |
| C-LOOK | One-way service, wrap between pending extremes | Wrap travel still counts |

Head paths from cylinder 50: FCFS 10,20,80,90 (120); SSTF 20,10,80,90 (120); SCAN 80,90,99,20,10 (138); C-SCAN 80,90,99,0,10,20 (168); LOOK 80,90,20,10 (120); C-LOOK 80,90,10,20 (130). Endpoint stops are not requests.

<details><summary>Optional: flash and filesystem implementation details</summary>

SSDs erase larger units than they write, and each flash cell endures finite program/erase cycles. A flash translation layer (FTL) maps logical blocks to physical flash, performs **wear leveling** to spread writes evenly, and runs background garbage collection that can add extra writes (**write amplification**). TRIM/discard identifies blocks the filesystem no longer needs. Modern **NVMe** SSDs speak over PCIe with deep parallel command queues, removing legacy SATA/AHCI bottlenecks. These explain why an SSD still has device-level performance trade-offs despite having no seek head.

Modern filesystems often use extents, which describe contiguous ranges, together with indexed metadata. ACLs supplement basic permissions. Exact persistence of a newly created or renamed path can require syncing the parent directory as well as the file. Follow the filesystem/API contract when implementing crash-safe storage. These details extend the core file, permission and journaling concepts rather than replacing them.

</details>

## RAID levels, capacity and failure tolerance

For N equal disks of size S, ignoring metadata/spares:

| Level | Layout | Capacity | Disk-failure tolerance |
| --- | --- | --- | --- |
| 0 | Striping | $N\times S$ | None |
| 1 | N-way mirror | S | Up to N−1 if one copy survives |
| 5, N≥3 | Distributed single parity | $(N-1)\times S$ | Any one |
| 6, N≥4 | Distributed double parity | $(N-2)\times S$ | Any two |
| 10, even N≥4 | Stripe over mirrored pairs | $\frac{N}{2}\times S$ | One per pair; both lost in a pair loses data |

Parity adds small-write cost: updating one block in RAID 5 requires a **read-modify-write penalty of 4 I/Os** (read old data, read old parity, write new data, write new parity). With four disks, **RAID 10 (stripe of mirrors)** tolerates 4 of the 6 possible two-disk failure pairs (failing only when both disks in one mirrored pair die), whereas **RAID 01 (mirror of stripes)** fails on 4 of the 6 pairs. A rebuild uses bandwidth and exposes the surviving disks. RAID does not protect against deletion, malware, site loss or every corruption scenario. Independent backups remain necessary.

<details><summary>Check your understanding: why can df report full storage after a large file was deleted?</summary><p>If a running process still holds an open file descriptor to that deleted file, removing the pathname unlinks only the directory entry; the kernel reclaims the underlying blocks only once the last open descriptor closes. (This is a common reason <code>df</code> and <code>du</code> disagree.)</p></details>

Sources: [OSTEP filesystem implementation](https://pages.cs.wisc.edu/~remzi/OSTEP/file-implementation.pdf), [journaling](https://pages.cs.wisc.edu/~remzi/OSTEP/file-journaling.pdf), [disks](https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf), [RAID](https://pages.cs.wisc.edu/~remzi/OSTEP/file-raid.pdf), [inode](https://man7.org/linux/man-pages/man7/inode.7.html), [file interfaces and sharing](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/11_FileSystemInterface.html), [free-space management](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/12_FileSystemImplementation.html).
