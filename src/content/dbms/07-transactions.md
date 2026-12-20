### Transactions and bank transfers
A **transaction** is a group of database operations treated as one unit of work. A commit makes its changes permanent. A rollback cancels them. To transfer 20 from A to B, debit A and credit B. The application must still check the balance and handle failures.

**ACID** stands for atomicity, consistency, isolation and durability. Suppose A starts with 80 and B with 40. A successful transfer leaves 60 in each account. A rollback restores 80 and 40. Both outcomes preserve the total of 120.

### Atomicity
**Atomicity** means all transaction effects occur or none remain. Failure between debit and credit must not leave a permanent half-transfer. Rollback and recovery support this property.

### Consistency
**Consistency** means a valid transaction preserves correctness rules, such as nonnegative balances and conservation of the transferred amount. The DBMS enforces declared constraints. Application logic must enforce the other rules. This differs from CAP's replica consistency.

### Isolation
**Isolation** controls which changes concurrent transactions can see. Suppose a transfer has debited A but has yet to credit B. At Read Committed, another transaction cannot read that uncommitted debit. Two separate reads can still see different committed states if the transfer commits between them.

### Durability
**Durability** means a successfully committed change survives failures covered by the system's durability contract. Logging and persistent storage support it. It does not replace backups or make an uncommitted change permanent.

### Transaction states
A transaction is **active** while it executes. It becomes **partially committed** after its final statement, before the commit is secure. It then becomes **committed**. An error can put the transaction in the **failed** state. Undo leads to the **aborted** state. The transaction then terminates or restarts as a new attempt. These are textbook states, not necessarily literal client status names.

### COMMIT, ROLLBACK, SAVEPOINT and autocommit
COMMIT accepts the work. ROLLBACK cancels the work. SAVEPOINT permits partial rollback without discarding earlier valid work. PostgreSQL normally commits successful statements individually outside an explicit transaction: **autocommit**. Client-library settings can change how transactions begin.

```sql
BEGIN;
SAVEPOINT trial;
UPDATE Employees SET salary = salary + 10 WHERE id = 1;
ROLLBACK TO SAVEPOINT trial;
COMMIT;
```

### Serial and concurrent schedules
A **schedule** orders operations while respecting each transaction's own order. A **serial schedule** completes one transaction before another starts. A **concurrent schedule** mixes operations from different transactions while preserving each transaction's own order. **Serializability** asks whether concurrent behavior is equivalent to some serial execution, without requiring actual non-overlap.

### Conflict serializability and precedence graphs
Operations conflict when they belong to different transactions, access the same item and at least one writes. For every conflict ordered Ti before Tj, draw Ti → Tj. A schedule is **conflict-serializable** exactly when its precedence graph has no cycle. A topological order gives an equivalent serial order.

Example: r1(A), w1(A), r2(A), w2(A), r2(B), w2(B). Conflicts on A produce T1 → T2, with no reverse edge, so it is equivalent to T1 then T2. Adding a conflicting T2-before-T1 access on B would create a cycle.

<!-- diagram:db-schedule -->

### View serializability
**View serializability** compares a schedule with a serial schedule. Both must read the same initial values and get each read from the same transaction. Both must also have the same final writer for each item. View serializability is broader than conflict serializability. Schedules with blind writes can show the difference. No complex checking algorithm is needed here.

### Recoverable and cascadeless schedules
A **recoverable schedule** permits a reader to commit only after transactions whose writes it read have committed. It can still read uncommitted data. A **cascadeless schedule** reads only committed writes, preventing a failed writer from forcing readers to abort. **Cascading rollback** is that chain of dependent aborts. Serializability and recoverability are separate guarantees.

### Lost updates
T1 and T2 read balance 100. T1 subtracts 10 and writes 90. T2 adds 20 to its old value of 100 and writes 120. T1's update disappears. The correct combined balance was 110. Atomic relative updates or appropriate locking/version checks prevent this read-modify-write error.

### Dirty reads
T1 writes 90 without committing. T2 reads 90. T1 rolls back to 100, so T2 used a value that never committed. This differs from reading an old committed snapshot.

### Non-repeatable reads
T1 reads a salary as 80. T2 updates that row to 90 and commits. T1 rereads it and sees 90: a previously read row changed between reads.

### Phantom reads
T1 queries salaries >= 80. T2 inserts a qualifying employee and commits. Repeating the predicate in T1 returns an additional row. A phantom changes the qualifying set rather than just a value in an already returned row.

<!-- diagram:db-anomalies -->

### Standard isolation levels
These are SQL-standard minimum protections. Possible does not require an engine to exhibit that anomaly. Serializable also excludes other non-serializable outcomes.

| Level | Dirty read | Non-repeatable read | Phantom |
| --- | --- | --- | --- |
| Read Uncommitted | Possible | Possible | Possible |
| Read Committed | Prevented | Possible | Possible |
| Repeatable Read | Prevented | Prevented | Possible |
| Serializable | Prevented | Prevented | Prevented |

**Read Uncommitted** gives the weakest standard guarantees. PostgreSQL treats it as Read Committed. **Read Committed** reads committed data. Successive statements can use different snapshots. **Repeatable Read** gives more stable reads. PostgreSQL also prevents phantom reads at this level. However, serialization anomalies such as write skew can still occur. **Serializable** allows only outcomes that agree with some serial execution. The database can abort work to meet this guarantee. The application must then retry that work. Stronger isolation can require waiting, validation or retries. It does not simply reduce the number of connections by a fixed amount.

### Shared and exclusive locks
A textbook **shared lock (S)** allows reading while excluding conflicting writers. An **exclusive lock (X)** excludes other S and X locks on the item. S/S is compatible. S/X, X/S and X/X are incompatible. Database engines have more lock modes. MVCC reads do not always need this simple type of read lock.

### Two-Phase Locking
**2PL** has two phases. The growing phase acquires locks. The shrinking phase releases locks. After releasing a lock, the transaction cannot acquire another lock. Under standard locking assumptions it guarantees conflict serializability, but can deadlock. Two phases do not mean locking a table twice.

### Strict Two-Phase Locking
**Strict 2PL** holds exclusive locks until commit or abort. Under this model, other transactions cannot read or overwrite uncommitted writes. Some texts use the terms rigorous 2PL or strong strict 2PL when transactions hold both lock types until the end. State which convention you use.

### Deadlocks and resolution
A **deadlock** can occur when T1 owns A and waits for B while T2 owns B and waits for A. A wait-for graph cycle identifies this simple locking deadlock. A database engine can abort one transaction to break the deadlock. The application must handle the retry correctly. Consistent lock order and shorter transactions reduce risk. A timeout alone does not prove deadlock.

### Optimistic vs pessimistic concurrency control
**Pessimistic control** handles possible conflicts before the work continues, usually through locks. **Optimistic control** allows work first. It validates the work at update or commit. It retries work when a conflict occurs. Optimism helps when conflicts are rare, but retries can become costly under contention. Isolation is a guarantee; these are mechanisms.

### MVCC
**Multi-Version Concurrency Control** retains versions so readers can use an appropriate committed snapshot while writers create new versions. It reduces some read/write blocking. Writers can still conflict. Locks can still be necessary. A snapshot is not automatically serializable. Old versions need cleanup. The isolation level still determines the snapshot rules.

### Recovery and Write-Ahead Logging
**Recovery** restores valid durable state after failure. **WAL** requires the database to store the relevant log records durably before it stores the corresponding changed data pages. The database must meet its configured log-durability requirements before it acknowledges commit. Changes to durability settings can weaken these guarantees.

### Undo, redo and checkpoints
**Undo** removes uncommitted effects. **Redo** applies logged changes again when the data pages do not yet contain the durable changes. These are conceptual actions. PostgreSQL uses version visibility and crash recovery. It does not use a generic undo log to reverse in-place changes. A **checkpoint** records progress and synchronizes the necessary state. This limits the work needed for recovery. It is neither a backup nor proof that every active transaction committed.

Sources: [Isolation](https://www.postgresql.org/docs/15/transaction-iso.html), [Locks and deadlocks](https://www.postgresql.org/docs/15/explicit-locking.html), [WAL](https://www.postgresql.org/docs/15/wal-intro.html), [Concurrency and recovery](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html).
