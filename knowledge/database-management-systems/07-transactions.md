# Transactions, concurrency and recovery

## Transactions and bank transfers
A **transaction** is a unit of work that should complete or be undone as a unit. Transferring 20 from account A to B requires both a debit and a credit. Application logic must still verify funds and handle failures; transactions do not make incorrect business logic correct.

## Atomicity
**Atomicity** means all transaction effects occur or none remain. Failure between debit and credit must not leave a permanent half-transfer. Rollback and recovery support this property.

## Consistency
**Consistency** means a valid transaction preserves correctness rules, such as nonnegative balances and conservation of the transferred amount. The DBMS enforces declared constraints; application logic must enforce other rules. This differs from CAP's replica consistency.

## Isolation
**Isolation** controls concurrent transactions' observations and interference. A transfer should not expose its unfinished debit/credit as committed data. Precise guarantees depend on the isolation level and mechanism.

## Durability
**Durability** means a successfully committed change survives failures covered by the system's durability contract. Logging and persistent storage support it. It does not replace backups or make an uncommitted change permanent.

## Transaction states
A transaction is **active** while executing, **partially committed** after its final statement but before commit is secured, and then **committed**. An error can make it **failed**; undo leads to **aborted**, after which it terminates or restarts as a new attempt. These are textbook states, not necessarily literal client status names.

## COMMIT, ROLLBACK, SAVEPOINT and autocommit
COMMIT accepts work; ROLLBACK abandons it. SAVEPOINT permits partial rollback without discarding earlier valid work. PostgreSQL normally commits successful statements individually outside an explicit transaction: **autocommit**. Client-library settings can change how transactions begin.

```sql
BEGIN;
SAVEPOINT trial;
UPDATE Employees SET salary = salary + 10 WHERE id = 1;
ROLLBACK TO SAVEPOINT trial;
COMMIT;
```

## Serial and concurrent schedules
A **schedule** orders operations while respecting each transaction's own order. A **serial schedule** completes one transaction before another starts. A **concurrent schedule** interleaves work. **Serializability** asks whether concurrent behavior is equivalent to some serial execution, without requiring actual non-overlap.

## Conflict serializability and precedence graphs
Operations conflict when they belong to different transactions, access the same item and at least one writes (`RW`, `WR` or `WW`; two reads `RR` never conflict). For every conflict ordered Ti before Tj, draw Ti → Tj. A schedule is **conflict-serializable** exactly when this precedence graph is acyclic; a topological order supplies an equivalent serial order.

Example: r1(A), w1(A), r2(A), w2(A), r2(B), w2(B). Conflicts on A produce T1 → T2, with no reverse edge, so it is equivalent to T1 then T2. Adding a conflicting T2-before-T1 access on B would create a cycle.

Conflicts on A go from T1 to T2, giving the graph T1 → T2. No reverse edge exists, so the graph is acyclic and the schedule is conflict-serializable.

## View serializability
**View serializability** preserves which initial values are read, which transaction supplies each read, and the final writer of each item relative to a serial schedule. Every conflict-serializable schedule is view-serializable, while the converse is false: blind-write schedules can be view-serializable without being conflict-serializable. No complex checking algorithm is needed here.

## Recoverable and cascadeless schedules
A **recoverable schedule** permits a reader to commit only after transactions whose writes it read have committed. It can still read uncommitted data. A **cascadeless schedule** reads only committed writes, preventing a failed writer from forcing readers to abort. **Cascading rollback** is that chain of dependent aborts. Serializability and recoverability are separate guarantees.

## Lost updates
T1 and T2 read balance 100. T1 subtracts 10 and writes 90; T2 adds 20 using its old read and writes 120. T1's update disappears; the correct combined balance was 110. Prevent this read-modify-write error with atomic relative updates (`UPDATE ... SET balance = balance - 10 WHERE id = 1 AND balance >= 10`), pessimistic row locking (`SELECT ... FOR UPDATE`), or optimistic version checks (`WHERE id = 1 AND version = :expected`, verifying one row updated).

## Dirty reads
T1 writes 90 without committing. T2 reads 90. T1 rolls back to 100, so T2 used a value that never committed. This differs from reading an old committed snapshot.

## Non-repeatable reads
T1 reads a salary as 80. T2 updates that row to 90 and commits. T1 rereads it and sees 90: a previously read row changed between reads.

## Phantom reads
T1 queries salaries >= 80. T2 inserts a qualifying employee and commits. Repeating the predicate in T1 returns an additional row. A phantom changes the qualifying set rather than just a value in an already returned row.

Lost update: T1 reads 100; T2 reads 100; T1 writes 90; T2 writes 120. Dirty read: T1 writes 90; T2 reads 90; T1 aborts. Non-repeatable read: T1 reads 80; T2 commits 90; T1 reads 90. Phantom: T1 counts qualifying rows; T2 inserts a qualifying row and commits; T1 sees another row.

## Standard isolation levels
These are SQL-standard minimum protections. Possible does not require an engine to exhibit that anomaly. Serializable also excludes other non-serializable outcomes.

| Level | Dirty read | Non-repeatable read | Phantom |
| --- | --- | --- | --- |
| Read Uncommitted | Possible | Possible | Possible |
| Read Committed | Prevented | Possible | Possible |
| Repeatable Read | Prevented | Prevented | Possible |
| Serializable | Prevented | Prevented | Prevented |

**Read Uncommitted** offers the weakest standard promises; PostgreSQL maps it to Read Committed. **Read Committed** (PostgreSQL's default) reads committed data, though successive statements can use different snapshots. **Repeatable Read** strengthens read stability. MySQL InnoDB defaults to Repeatable Read, using MVCC snapshots for consistent reads and gap/next-key locks for locking reads to prevent phantoms. PostgreSQL implements Repeatable Read as Snapshot Isolation, which prevents phantoms but still permits **write skew** (for example, two transactions both checking `on_call >= 2` and each stepping down). SQL-92's anomaly table misses phenomena such as write skew, which is why real engines differ. **Serializable** permits only outcomes consistent with some serial execution; PostgreSQL uses **SSI (Serializable Snapshot Isolation)**, aborting conflicting work (SQLSTATE `40001`) so the application must retry. Stronger isolation costs waiting, validation or retries, not simply a fixed reduction in connection count.

## Shared and exclusive locks
A textbook **shared lock (S)** allows reading while excluding conflicting writers. An **exclusive lock (X)** excludes other S and X locks on the item. S/S is compatible; S/X, X/S and X/X are incompatible. Real engines have more modes; MVCC reads need not take this simple kind of read lock.

## Two-Phase Locking
**2PL** has a growing phase acquiring locks and a shrinking phase releasing them; no new lock is acquired after releasing one. Under standard locking assumptions, basic 2PL guarantees conflict serializability, **but not cascadelessness or deadlock freedom**. Two phases do not mean locking a table twice.

## Strict Two-Phase Locking
**Strict 2PL** holds exclusive locks until commit/abort, preventing reads or overwrites of uncommitted writes and guaranteeing both conflict serializability and cascadeless/strict schedules (though deadlocks remain possible). **Rigorous 2PL** (strong strict 2PL) holds both shared and exclusive locks until the end, additionally ensuring commit order matches serialization order. State the convention you use.

## Deadlocks and resolution
A **deadlock** can occur when T1 owns A and waits for B while T2 owns B and waits for A. Classic strategies include **detection and recovery** (finding a wait-for graph cycle and aborting the lowest-cost victim, watching for starvation), **prevention** (consistent lock ordering, or timestamp schemes such as **Wait-Die** and **Wound-Wait**), and **lock timeouts** (a heuristic that alone does not prove deadlock). The application must retry aborted transactions safely.

## Optimistic vs pessimistic concurrency control
**Pessimistic control** coordinates conflicts before proceeding, commonly through locks. **Optimistic control** allows work and validates it at update/commit, retrying conflicts. Optimism helps when conflicts are rare, but retries can become costly under contention. Isolation is a guarantee; these are mechanisms.

## MVCC
**Multi-Version Concurrency Control** retains versions so readers can use an appropriate committed snapshot while writers create new versions. It reduces some read/write blocking. It does not mean writers never conflict, locks disappear, or every snapshot is serializable. Old versions require cleanup (PostgreSQL runs `VACUUM` to reclaim dead tuples and prevent transaction-ID wraparound; MySQL InnoDB purges obsolete undo-log versions); snapshot rules still depend on the isolation level.

## Recovery and Write-Ahead Logging
**Recovery** restores valid durable state after failure. **WAL** requires relevant log records to become persistent before corresponding changed data pages. Commit acknowledgement must satisfy the configured log-durability contract; changing durability settings can weaken guarantees.

## Undo, redo and checkpoints
**Undo** removes uncommitted effects; **redo** reapplies logged changes when data pages lag durable records. Classic **ARIES** recovery pairs **steal** (dirty uncommitted pages may flush to disk, requiring undo) and **no-force** (avoiding flushing every modified page at commit, requiring redo) across three phases: **Analysis, Redo and Undo**. These are conceptual actions: PostgreSQL uses version visibility and WAL redo rather than a generic in-place undo log. A **checkpoint** (often **fuzzy**, running alongside active work) records progress and bounds recovery work. It is neither a backup nor proof that every active transaction committed.

Sources: [Isolation](https://www.postgresql.org/docs/15/transaction-iso.html), [Locks and deadlocks](https://www.postgresql.org/docs/15/explicit-locking.html), [WAL](https://www.postgresql.org/docs/15/wal-intro.html), [Concurrency and recovery](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html).
