# Transactions, concurrency and recovery

## Transactions and bank transfers
A **transaction** groups database operations into a single all-or-nothing unit of work: `COMMIT` makes its changes permanent, and `ROLLBACK` undoes them. In a transfer of 20 from A (80) to B (40), debiting A and crediting B leaves 60 in each on commit, or restores 80 and 40 on rollback. Either way, the total of 120 holds (application logic still checks sufficient balance and errors). **ACID** stands for the four guarantees below.

## Atomicity
**Atomicity** ensures that either every operation in a transaction succeeds or none of its effects persist, preventing a half-finished transfer if a failure strikes between debit and credit. Rollback and crash recovery enforce this.

## Consistency
**Consistency** ensures that a valid transaction moves the database from one valid state to another, preserving rules like nonnegative balances and total-money conservation. The DBMS enforces declared constraints while application code enforces domain rules. (Do not confuse ACID consistency with CAP's replica consistency.)

## Isolation
**Isolation** controls what concurrent transactions can see of one another's in-flight work. Under `Read Committed`, another transaction cannot observe an uncommitted debit on A, though two separate reads in that transaction can still see different committed states if the transfer commits between them.

## Durability
**Durability** guarantees that once a commit succeeds, its changes survive crashes covered by the engine's durability contract via logging and persistent storage. It neither protects uncommitted work nor replaces offline backups.

## Transaction states
In the textbook lifecycle, a transaction starts **active** while executing, enters **partially committed** after its final statement (before durability is flushed), and finishes **committed**. If an error interrupts execution, it enters **failed**, rolls back to **aborted**, and then either terminates or retries as a new transaction. (Real client libraries expose simpler status names.)

## COMMIT, ROLLBACK, SAVEPOINT and autocommit
`COMMIT` finalizes a transaction, `ROLLBACK` cancels all of it, and `SAVEPOINT` rolls back only part of it while keeping earlier work intact. Outside an explicit `BEGIN` block, PostgreSQL runs in **autocommit** mode, committing each successful statement on its own (client drivers can override this default).

```sql
BEGIN;
SAVEPOINT trial;
UPDATE Employees SET salary = salary + 10 WHERE id = 1;
ROLLBACK TO SAVEPOINT trial;
COMMIT;
```

## Serial and concurrent schedules
A **schedule** interleaves operations from multiple transactions while keeping each transaction's internal order intact. A **serial schedule** runs one transaction completely before starting the next, whereas a **concurrent schedule** overlaps them. **Serializability** asks whether a concurrent schedule produces the same outcome as *some* serial order.

## Conflict serializability and precedence graphs
Two operations **conflict** when they belong to different transactions, access the same item, and at least one is a write (`RW`, `WR`, or `WW`; two reads `RR` never conflict). A concurrent schedule is **conflict-serializable** if it can be rearranged into some serial schedule simply by swapping adjacent *non-conflicting* operations (keeping every conflicting pair in the same order).

A **precedence graph** (serialization graph) tests this cleanly: draw one node per transaction, and add a directed edge `Ti → Tj` whenever an operation of `Ti` conflicts with and precedes one of `Tj`. A schedule is conflict-serializable if and only if this graph has **no cycles**; any topological order gives an equivalent serial schedule.

In the interleaved schedule below (`r` = read, `w` = write; subscript = transaction), `T1` and `T2` overlap, yet every conflict on `A` points `T1 → T2` with no reverse edge (swapping `r2(B)` past `w1(A)` yields `T1` then `T2`). If `T1` later accessed `B` after `w2(B)`, that would add `T2 → T1`, forming a cycle and breaking conflict serializability.

Steps: 1: r1(A), 2: r2(B) [no conflict], 3: w1(A), 4: r2(A) [WR: T1 → T2], 5: w2(A) [RW/WW: T1 → T2], 6: w2(B) [no conflict]. Precedence graph: T1 → T2 (acyclic, so conflict-serializable).

## View serializability
**View serializability** checks equivalence to a serial schedule under three rules: matching initial reads, matching read-from sources, and the same final write per item. Every conflict-serializable schedule is view-serializable, while the reverse fails because **blind writes** (writing without reading first) can make a schedule view-serializable even when its precedence graph has a cycle.

## Recoverable and cascadeless schedules
A **recoverable schedule** lets a transaction commit only after every transaction whose writes it read has already committed (preventing committed data from depending on aborted writes). A stronger **cascadeless schedule** allows reading *only committed writes*, preventing **cascading rollbacks** where one abort forces a chain of dependent readers to abort too. Note that serializability and recoverability are separate properties.

## Lost updates
Suppose `T1` and `T2` both read balance `100`: `T1` subtracts `10` and writes `90`, then `T2` adds `20` to its stale `100` and writes `120`, silently erasing `T1`'s update (the true balance should be `110`). Prevent lost updates with atomic relative updates (`UPDATE ... SET balance = balance - 10 WHERE id = 1 AND balance >= 10`), pessimistic row locks (`SELECT ... FOR UPDATE`), or optimistic version checks (`WHERE id = 1 AND version = :expected`, verifying one row changed).

## Dirty reads
`T1` writes `90` without committing, `T2` reads `90`, and then `T1` rolls back to `100`. `T2` acted on a value that never existed in committed history.

## Non-repeatable reads
`T1` reads a salary of `80`, `T2` updates it to `90` and commits, and `T1` rereads the same row and sees `90`: an already-read row changed mid-transaction.

## Phantom reads
`T1` queries `salary >= 80`, `T2` inserts a new qualifying employee and commits, and repeating the same query in `T1` returns an extra row. Unlike a non-repeatable read, the *set of matching rows* changed rather than an existing row's value.

Lost update: T1 reads 100; T2 reads 100; T1 writes 90; T2 writes 120. Dirty read: T1 writes 90; T2 reads 90; T1 aborts. Non-repeatable read: T1 reads 80; T2 commits 90; T1 reads 90. Phantom: T1 counts qualifying rows; T2 inserts a qualifying row and commits; T1 sees another row.

## Standard isolation levels
These are SQL-standard minimum protections. Possible does not require an engine to exhibit that anomaly. Serializable also excludes other non-serializable outcomes.

| Level | Dirty read | Non-repeatable read | Phantom |
| --- | --- | --- | --- |
| Read Uncommitted | Possible | Possible | Possible |
| Read Committed | Prevented | Possible | Possible |
| Repeatable Read | Prevented | Prevented | Possible |
| Serializable | Prevented | Prevented | Prevented |

Each level defines minimum SQL-standard protections (real engines may be stricter than required):

- **Read Uncommitted:** weakest level (PostgreSQL promotes it to Read Committed).
- **Read Committed (PostgreSQL default):** reads only committed data, though successive statements can see fresh snapshots.
- **Repeatable Read (MySQL InnoDB default):** gives stable reads inside a transaction. InnoDB pairs MVCC snapshots with gap/next-key locks on locking reads to stop phantoms. PostgreSQL uses **Snapshot Isolation**, which prevents phantoms too but still allows **write skew** (for instance, two doctors both checking `on_call >= 2` and stepping down concurrently). SQL-92's table misses anomalies like write skew, which is why engine behavior matters.
- **Serializable:** guarantees outcomes match some serial execution. PostgreSQL implements it via **SSI (Serializable Snapshot Isolation)**, aborting conflicting transactions with SQLSTATE `40001` so applications retry them. Stronger isolation trades extra waits, validation, or retries for cleaner correctness.

## Shared and exclusive locks
In the classic two-mode model, a **shared lock (S)** allows concurrent reads while blocking writers, and an **exclusive lock (X)** blocks all other `S` and `X` locks on that item (`S/S` is compatible; `S/X`, `X/S`, and `X/X` conflict). Real engines add more granular modes, and MVCC reads often avoid `S` locks altogether.

## Two-Phase Locking
**Two-Phase Locking (2PL)** splits lock handling into a **growing phase** (acquiring locks) followed by a **shrinking phase** (releasing locks): once a transaction releases its first lock, it may never acquire another. Basic 2PL guarantees conflict serializability, **but neither cascadelessness nor deadlock freedom**.

## Strict Two-Phase Locking
**Strict 2PL** holds every exclusive (`X`) lock until commit or abort, preventing dirty reads and overwrites while guaranteeing both conflict serializability and cascadeless, strict schedules (deadlocks can still happen). **Rigorous 2PL** holds *both* `S` and `X` locks until commit or abort, which also forces commit order to match serialization order.

## Deadlocks and resolution
A **deadlock** occurs when `T1` holds `A` waiting for `B` while `T2` holds `B` waiting for `A`. Engines handle deadlocks with **detection and recovery** (finding a wait-for cycle and aborting the lowest-cost victim, guarding against repeated starvation), **prevention** (consistent lock order, or timestamp schemes like **Wait-Die** and **Wound-Wait**), or **lock timeouts** (a practical heuristic that cannot prove a true deadlock). Applications should always retry aborted transactions safely.

## Optimistic vs pessimistic concurrency control
**Pessimistic control** assumes conflicts are likely and blocks competing work up front using locks. **Optimistic control** lets transactions proceed without locks, validates at commit time, and retries if a conflict occurred. Optimism wins when contention is low, while frequent retries make it costly under heavy write contention. (Remember: isolation levels define *what* is guaranteed; locking and optimism are *how* engines achieve it.)

## MVCC
**Multi-Version Concurrency Control (MVCC)** keeps older row versions so readers see a consistent committed snapshot while writers create new versions, sharply reducing read-write blocking. Write-write conflicts and some locks still apply, and snapshots are not automatically serializable on their own. Engines reclaim obsolete versions in the background (PostgreSQL runs `VACUUM` to clean dead tuples and prevent XID wraparound; MySQL InnoDB purges old undo logs).

## Recovery and Write-Ahead Logging
**Write-Ahead Logging (WAL)** requires the engine to flush log records durably to disk *before* writing modified data pages, ensuring crash recovery can always restore committed state (weakening durability settings weakens this guarantee).

## Undo, redo and checkpoints
**Undo** rolls back uncommitted changes, while **redo** replays committed changes missing from data pages. Classic **ARIES** recovery pairs **steal** (letting dirty uncommitted pages hit disk, so undo is needed) with **no-force** (skipping flushing every dirty page at commit, so redo is needed) across three phases: **Analysis, Redo, and Undo**. (PostgreSQL relies on MVCC tuple visibility and WAL redo rather than a traditional undo log.) A **checkpoint** (often **fuzzy**, running alongside active traffic) bounds how far back recovery must scan, though it is neither a backup nor proof that active transactions committed.

Sources: [Isolation](https://www.postgresql.org/docs/15/transaction-iso.html), [Locks and deadlocks](https://www.postgresql.org/docs/15/explicit-locking.html), [WAL](https://www.postgresql.org/docs/15/wal-intro.html), [Concurrency and recovery](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html).
