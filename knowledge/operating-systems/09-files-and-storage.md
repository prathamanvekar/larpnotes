# File systems and storage

A file is a named persistent data abstraction with metadata such as type, size, owner, permissions and timestamps. Directories associate names with filesystem objects; paths locate objects through directory traversal. Common operations include create, open, read, write, seek, close, rename and unlink.

## File organization and access methods

**Sequential access** processes the next data in order, as in scanning a log. **Direct access** seeks to a known offset, useful for fixed-size records. **Indexed access** looks up a record's location by key. Applications may organize records sequentially, by an index or by hashing; Unix normally exposes a file as bytes, not as records with a built-in search key. A record-level index is different from the filesystem's index of data blocks.

## Directories and pathname lookup

A single-level directory shares one namespace; a two-level structure gives users separate directories; a tree permits nested folders. Absolute paths begin at the root, while relative paths use a working directory. Resolving `/home/lee/notes` looks up each successive component. Mount points connect other filesystems into the visible tree. Hard links share an underlying file without duplicating its contents; symbolic links can create lookup cycles, so traversal needs limits/detection.

## Descriptors, inodes and links

On a typical Unix filesystem, an **inode** records metadata and data-block mappings, but not the filename stored in a directory entry. Three kernel tables sit behind open files: the per-process **file descriptor table** (small integers indexing open-resource entries), the system-wide **open file table** (open file descriptions storing current offset and access mode) and the in-memory **inode table** referencing the underlying file. Descriptors can also refer to sockets and pipes.

```text
process fd 3 ──> open file description (offset, flags) ──> inode ──> data
directory entry "notes.txt" ────────────────────────────> inode
```

`dup` and descriptors inherited across fork can share one open file description and therefore an offset. Two independent opens normally have independent offsets. Closing one descriptor does not necessarily close other references.

A **hard link** is another directory entry for the same inode; normally it cannot cross filesystem boundaries, and directories are restricted. A **symbolic link** is a distinct object storing a target path; it can cross filesystems and dangle when the path disappears. Unlinking removes a name. A file with no directory links can remain accessible through open references until those references are released; disk space is then reclaimable.

| Property | Hard link | Symbolic (soft) link |
| --- | --- | --- |
| Target reference | Same inode number (increments link count) | Pathname string in its own inode |
| Cross-filesystem | No | Yes |
| Links to directories | Disallowed for normal users (prevents cycles) | Allowed |
| Deleting original name | Data stays intact until link count and open FDs reach zero | Link becomes dangling (broken) |

## File allocation methods

| Allocation | Layout | Trade-off |
| --- | --- | --- |
| Contiguous | Consecutive blocks / extents | Good sequential and random access; growth and finding large free runs are harder |
| Linked | Each block points to the next; FAT keeps links in a table | Easy growth, slow traversal for random access, pointer/corruption overhead |
| Indexed | An index or inode maps block positions to disk locations | Efficient direct lookup, index overhead; indirect levels support large files |

Modern filesystems often combine indexed metadata with extents describing ranges. A classic Unix/ext2 inode combines **12 direct**, **1 single-indirect**, **1 double-indirect** and **1 triple-indirect** block pointers so small files stay fast while large files still scale. With 4 KiB blocks and 4-byte block pointers (1,024 pointers per indirect block), maximum addressable size is:

- Direct: $12 \times 4\text{ KiB} = 48\text{ KiB}$
- Single indirect: $1024 \times 4\text{ KiB} = 4\text{ MiB}$
- Double indirect: $1024^2 \times 4\text{ KiB} = 4\text{ GiB}$
- Triple indirect: $1024^3 \times 4\text{ KiB} = 4\text{ TiB}$ (total $\approx 4.004\text{ TiB}$ before filesystem format limits)

## Free-space management

A **bitmap** records free/used status with one bit per block and supports finding free runs. A **free list** links unused blocks; taking a single block is straightforward, but locating consecutive space can be expensive. **Counting/extents** store a free run's starting block and length; grouping keeps several free-block addresses together. Allocating a block must update both this free-space state and the file's mapping consistently. These structures track availability, not the open file's current offset.

## File protection and shared access

Unix permissions grant read/write/execute to owner, group and others. `chmod 640 file` means owner read/write, group read, others none. For a **directory**, read lists names, execute permits traversal/search, and write permits entry changes subject to other restrictions. Deleting a file depends mainly on parent-directory permissions, not whether the file itself is writable; sticky-bit directories add restrictions. ACLs add finer policies. Least privilege and kernel checks complement memory isolation.

Permission checks answer who may use a file; locks coordinate concurrent use by authorized participants. Two permitted writers can still race. Advisory locking depends on cooperation and does not replace permissions. Encryption at rest protects stored contents against disclosure under its threat model, a different concern from coordinating writes.

## Filesystem implementation: from names to blocks

Persistent structures include volume metadata such as a superblock, directories, file metadata/block mappings, free-space records and data blocks. Open-file state and caches live in memory. A typical read follows:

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

The filesystem knows how file positions map to storage; the driver carries out device operations. On Linux, the **Virtual File System (VFS)** sits above concrete filesystems (ext4, XFS, Btrfs, tmpfs, `/proc`, NFS) and presents uniform system calls via operation tables (`super_operations`, `inode_operations`, `file_operations`), while the **dentry cache** and inode cache speed up pathname lookup. Cached data can satisfy a read without reaching the device. This separation explains why an open descriptor's state is not the same as persistent inode metadata.

## Caching, journaling and durability

The page cache keeps file data in RAM; metadata caches accelerate lookup. Writes may first dirty memory and reach storage later. A successful `write` or `close` does not generally promise crash durability. `fsync` requests persistence of file data and relevant metadata; making a new/renamed directory entry durable may also require syncing its parent directory according to the filesystem/API contract.

Journaling records planned changes before applying their final updates so recovery replays the log instead of scanning the entire volume (`fsck`). Three modes trade durability against throughput: **data journaling** logs both data and metadata (double write cost), **ordered metadata journaling** (the Linux ext4 default) flushes data blocks *before* committing metadata so crashes never expose stale bytes, and **writeback metadata journaling** logs only metadata (fastest, but may expose old data after a crash). Journaling is not a backup and does not automatically make all recent application data durable or an arbitrary multi-file update atomic. A common crash-safe update pattern writes a temporary file, calls `fsync` on it, performs an atomic same-filesystem `rename`, and calls `fsync` on the parent directory. Copy-on-write filesystems offer another approach to consistent updates. Crash consistency, application-level transactions and backup are separate concerns.

## HDDs, SSDs and disk scheduling

An HDD moves a head over rotating platters. Access time includes **seek time** to reach a cylinder, rotational delay until the sector arrives, and data transfer time. A disk scheduler orders pending requests to reduce unnecessary movement while balancing fairness. An SSD has no moving head, so mechanical head movement is not its performance model; flash still has write/erase and endurance costs.

A **track** is a circular path on a platter surface, divided into **sectors**. Tracks at the same radius across surfaces form a **cylinder**. Current devices expose logical block addresses; applications do not normally select physical cylinder/head/sector positions. Filesystem block size can differ from sector size.

## Disk access time and total I/O time

For a simplified uncached HDD request, total time is:

$$
\begin{aligned}
t_{\mathrm{access}} &= t_{\mathrm{seek}}+t_{\mathrm{rotation}}+B/r \\
t_{\mathrm{I/O}} &= t_{\mathrm{queue}}+t_{\mathrm{controller}} \\
&\quad +t_{\mathrm{access}}
\end{aligned}
$$

`B/r` is transfer time alone, with bytes and bytes/second in consistent units. For a uniformly random rotational position, mean rotation wait is half a revolution, or `30,000/RPM` milliseconds.

Example: 7,200 RPM gives 4.17 ms mean rotational wait. Assume a 5 ms seek and transfer of 64 KiB at 125 MiB/s: transfer takes 0.5 ms. Ignoring queue/controller time, the sum is **9.67 ms**. This is a teaching estimate; device caches and overlap change actual timings. Cylinder totals in scheduling exercises are distances, not times, unless a seek-time model is also specified.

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

SSDs erase larger units than they write, and each flash cell endures finite program/erase cycles. A flash translation layer (FTL) maps logical blocks to physical flash, runs **wear leveling** to distribute writes evenly, and performs background garbage collection that can add extra writes (**write amplification**). TRIM/discard identifies blocks the filesystem no longer needs. Modern **NVMe** SSDs operate over PCIe with deep parallel command queues, removing legacy SATA/AHCI bottlenecks. These explain why an SSD still has device-level performance trade-offs despite having no seek head.

Modern filesystems often use extents, which describe contiguous ranges, together with indexed metadata. ACLs supplement basic permissions. Exact persistence of a newly created or renamed path can require syncing the parent directory as well as the file; follow the filesystem/API contract when implementing crash-safe storage. These details extend the core file, permission and journaling concepts rather than replacing them.

</details>

## RAID fundamentals

Assume N equal-sized disks of capacity S; capacities omit metadata and spare disks.

| Level | Organization | Usable capacity | Failure tolerance |
| --- | --- | --- | --- |
| RAID 0 | Striping only | $N\times S$ | None; one disk loss can destroy the array |
| RAID 1 | Mirroring | `S` for an N-way mirror | Up to N−1 copies can fail if one survives |
| RAID 5 | Distributed single parity, N≥3 | $(N-1)\times S$ | Any one disk |
| RAID 6 | Distributed double parity, N≥4 | $(N-2)\times S$ | Any two disks |
| RAID 10 | Stripe over mirrored pairs, even N≥4 | $\frac{N}{2}\times S$ | One per pair; losing both in a pair loses data |

Parity updates add write cost, especially small writes: updating one block in RAID 5 incurs a **read-modify-write penalty of 4 I/Os** (read old data, read old parity, write new data, write new parity). With four disks, **RAID 10 (stripe of mirrors)** tolerates 4 of the 6 possible two-disk failure pairs (failing only when both disks in one mirrored pair die), whereas **RAID 01 (mirror of stripes)** fails on 4 of the 6 pairs. Rebuilds consume bandwidth and expose remaining disks to risk. RAID improves availability/performance according to its level, but does not protect against accidental deletion, malware, site loss or every corruption mode. Keep independent backups.

Sources: [OSTEP filesystem implementation](https://pages.cs.wisc.edu/~remzi/OSTEP/file-implementation.pdf), [journaling](https://pages.cs.wisc.edu/~remzi/OSTEP/file-journaling.pdf), [disks](https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf), [RAID](https://pages.cs.wisc.edu/~remzi/OSTEP/file-raid.pdf), [inode](https://man7.org/linux/man-pages/man7/inode.7.html), [file interfaces and sharing](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/11_FileSystemInterface.html), [free-space management](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/12_FileSystemImplementation.html).
