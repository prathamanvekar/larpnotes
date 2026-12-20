A **regular file** is a sequence of bytes that the file system manages as one object. Its metadata includes type, size, owner, permissions and timestamps. Directories map names to objects. Paths traverse these mappings. Programs create, open, read, write, seek, close, rename and unlink files.

### File organization and access methods

**Sequential access** processes data in order, as with a log scan. **Direct access** jumps to a known byte/block offset, useful for fixed-size records. **Indexed access** uses a key-to-location lookup to find a record without scanning every earlier record. Record organization can be sequential, indexed or hashed, but an ordinary Unix file is a byte sequence. Applications often implement the record structure. An application record index is distinct from indexed allocation of filesystem blocks.

### Directories and pathname lookup

A single-level directory puts names in one namespace. A two-level scheme separates users' directories. A hierarchical tree allows nested organization. An **absolute path** starts at the root. A **relative path** starts from a working directory. Resolving `/home/lee/notes` looks up successive directory entries until reaching the target object. Mount points join filesystems into the visible tree. Hard links permit shared file names without copying data. Symbolic links can introduce path cycles, which lookup must limit/detect.

### Filenames, inodes and file descriptors

An **inode** holds a Unix file's metadata and data-block mappings. Filenames reside in directory entries. A **file descriptor** is a process-local integer referring to an **open file description**, which holds state such as file offset and access mode. That description references the underlying object. Pipes and sockets have descriptors too.

<!-- diagram:file-handles -->

`dup` and fork-inherited descriptors can share an open file description and offset. Independent opens generally have separate offsets. Closing one reference need not close the others.

A **hard link** is another name for the same inode, normally on the same filesystem. Directory hard links are restricted. A **symbolic link** stores a target path in a separate object, can cross filesystems and can dangle. Unlink removes a name. Even after the final name is removed, open references can keep data accessible until released, after which the system can recover the storage.

### File allocation methods

| Allocation | Layout | Consequence |
| --- | --- | --- |
| Contiguous | Consecutive blocks or extents | Fast sequential/random access; growth and large free runs are harder |
| Linked | Block-to-block pointers, or a FAT table of links | Easy growth; random traversal and pointer failures cost more |
| Indexed | An index/inode maps file positions to blocks | Direct lookup; index overhead and indirect levels |

Modern designs often combine extent ranges with indexed metadata.

### Free-space management

A **bitmap** uses one bit per block to mark whether it is free. Runs of free bits help find contiguous space. A **free list** links unused blocks, making single-block removal simple but long-run searches harder. **Counting/extents** record a free run as a start block and length. Grouping stores several free-block addresses together. These track unused storage, not a file's read offset. Allocation updates both the free-space record and the file's block mapping consistently.

### File protection and shared access

Unix read/write/execute permissions apply to owner, group and others. `chmod 640 file` gives owner read/write, group read, others none. On a **directory**, read lists names, execute enables traversal, and write enables entry changes subject to restrictions. Removing a file mainly depends on the parent directory, not file writability. Sticky-bit directories add rules. ACLs provide finer controls. Giving only necessary permissions limits damage.

Permissions decide **who may access** a file. Locking coordinates **when authorized participants access** shared state. Concurrent updates can still race even when both writers have permission. Advisory file locks require cooperating applications to follow the locking convention. They do not replace access-control checks. Encryption at rest addresses disclosure of stored bytes, a separate concern.

### Filesystem implementation: from names to blocks

On disk, a filesystem keeps volume metadata (such as a superblock), directories, file metadata/block mappings, allocation records and data. In memory, it keeps open-file state and caches. A file operation follows these layers:

<!-- diagram:file-read -->

The filesystem translates a file's logical position into storage blocks. The driver handles device operations. A cache hit can avoid device I/O entirely. The inode/descriptor distinction above explains why metadata stored on persistent storage and an individual open handle have different lifetimes.

### File caching, journaling and crash durability

Page and metadata caches avoid repeated storage work. Writes can dirty RAM before persistence. Successful `write` or `close` does not generally guarantee that the data survives a crash. `fsync` requests persistence of file data and relevant metadata. A newly created/renamed directory entry may additionally require syncing its parent directory under the filesystem/API contract.

**Journaling** records updates before applying their final locations so recovery can restore consistency after interruption. Metadata-only and data journaling differ. Journaling does not replace backups, guarantee every recent application byte survives, or make arbitrary multi-file operations atomic. Copy-on-write filesystems offer another update strategy. Keep crash consistency, application transactions and backup distinct.

### HDDs, SSDs and disk scheduling

An HDD moves a head over rotating platters. Access time includes **seek time** to reach a cylinder, rotational delay until the sector arrives, and data transfer time. A disk scheduler orders pending requests to reduce unnecessary movement while balancing fairness. An SSD has no moving head, so head movement does not explain its performance. Flash writes and erases still have costs and wear out the storage.

A **track** is a ring on a platter surface. A **sector** is an addressable portion of it. A **cylinder** groups tracks at the same radius across surfaces. Modern devices expose logical block addresses rather than requiring applications to know this geometry. Filesystem blocks can span several device sectors.

### Disk access time and total I/O time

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

### FCFS disk scheduling

FCFS services disk requests in arrival order. It does not reorder them to reduce seek distance, so it is straightforward and preserves queue order, but can make the head travel back and forth unnecessarily.

For the example arrival order, the path is $50\to10\to20\to80\to90$. Total movement is $40+10+60+10=120$ cylinders. FCFS CPU scheduling and FCFS disk scheduling share the arrival-order idea, but one chooses CPU work while the other orders I/O requests.

### Shortest Seek Time First (SSTF)

SSTF chooses the pending request closest to the current head position, then repeats from the new position. It reduces the next seek locally, not necessarily the best total movement over every possible workload.

From 50, request 20 is nearer than 80, so the path is $50\to20\to10\to80\to90$, also 120 cylinders here. A continuous stream of nearby requests can postpone a distant request indefinitely, causing starvation. Equal distances need a stated tie rule.

### SCAN disk scheduling

SCAN moves in one direction, services requests along the way, reaches the physical end of the disk, then reverses. This elevator-like sweep avoids repeatedly favoring only the closest request. Requests arriving just behind the head may wait for the return sweep.

The upward example follows $50\to80\to90\to99\to20\to10$. Cylinder 99 is a turning point, not a requested cylinder. Movement until the last request is $30+10+9+79+10=138$.

### Circular SCAN (C-SCAN)

C-SCAN services requests while moving in only one direction. At the physical end it returns to the opposite end **without servicing requests during the return**, then starts another sweep. This makes service opportunities more uniform by direction, at the cost of return movement.

The example is $50\to80\to90\to99\to0\to10\to20$. Counting the 99-to-0 return, movement is $30+10+9+99+10+10=168$. Do not treat the physical return as free unless the question explicitly asks for a different accounting convention.

### LOOK disk scheduling

LOOK follows the same bidirectional sweep idea as SCAN but reverses at the **last pending request** in that direction. It does not continue to a physical endpoint with no work to serve.

The example is $50\to80\to90\to20\to10$, moving 120 cylinders. The distinction from SCAN is the unnecessary trip to cylinder 99, not a different rule for servicing requests along the sweep.

### Circular LOOK (C-LOOK)

C-LOOK services requests in one direction like C-SCAN, but wraps from the highest pending request to the lowest pending request instead of visiting the disk endpoints. It does not service intervening requests during the wrap.

The example is $50\to80\to90\to10\to20$, moving $30+10+80+10=130$ cylinders. LOOK reverses and serves downward; C-LOOK wraps and resumes upward. State the initial direction and whether wrap travel is counted before comparing totals.

### Disk scheduling comparison and head-movement visualization

| Policy | Selection/movement rule | Main concern |
| --- | --- | --- |
| FCFS | Arrival order | Potentially long seeks |
| SSTF | Nearest pending request | Distant requests may starve |
| SCAN | Sweep to disk end, reverse | Travel to endpoint even without a request |
| C-SCAN | One-way service, return between physical ends | Return travel is real movement |
| LOOK | Reverse at last pending request | Wait depends on sweep position |
| C-LOOK | One-way service, wrap between pending extremes | Wrap travel still counts |

<!-- diagram:disk-scheduling -->

<details><summary>Optional: flash and filesystem implementation details</summary>

SSDs erase larger units than they write. A flash translation layer maps logical blocks to physical flash, and background garbage collection can add extra writes, called write amplification. TRIM/discard identifies blocks the filesystem no longer needs. These explain why an SSD still has device-level performance trade-offs despite having no seek head.

Modern filesystems often use extents, which describe contiguous ranges, together with indexed metadata. ACLs supplement basic permissions. Exact persistence of a newly created or renamed path can require syncing the parent directory as well as the file. Follow the filesystem/API contract when implementing crash-safe storage. These details extend the core file, permission and journaling concepts rather than replacing them.

</details>

### RAID levels, capacity and failure tolerance

For N equal disks of size S, ignoring metadata/spares:

| Level | Layout | Capacity | Disk-failure tolerance |
| --- | --- | --- | --- |
| 0 | Striping | $N\times S$ | None |
| 1 | N-way mirror | S | Up to N−1 if one copy survives |
| 5, N≥3 | Distributed single parity | $(N-1)\times S$ | Any one |
| 6, N≥4 | Distributed double parity | $(N-2)\times S$ | Any two |
| 10, even N≥4 | Stripe over mirrored pairs | $\frac{N}{2}\times S$ | One per pair; both lost in a pair loses data |

Parity adds small-write cost. A rebuild uses bandwidth and exposes the surviving disks. RAID does not protect against deletion, malware, site loss or every corruption scenario. Independent backups remain necessary.

<details><summary>Check your understanding: why can df report full storage after a large file was deleted?</summary><p>An open reference can keep an unlinked file's storage allocated. The pathname has disappeared, but the underlying object remains until references are released. This is one possible cause, not the only reason df and du differ.</p></details>

Sources: [OSTEP filesystem implementation](https://pages.cs.wisc.edu/~remzi/OSTEP/file-implementation.pdf), [journaling](https://pages.cs.wisc.edu/~remzi/OSTEP/file-journaling.pdf), [disks](https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf), [RAID](https://pages.cs.wisc.edu/~remzi/OSTEP/file-raid.pdf), [inode](https://man7.org/linux/man-pages/man7/inode.7.html), [fsync](https://man7.org/linux/man-pages/man2/fsync.2.html), [file interfaces and sharing](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/11_FileSystemInterface.html), [free-space management](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/12_FileSystemImplementation.html).
