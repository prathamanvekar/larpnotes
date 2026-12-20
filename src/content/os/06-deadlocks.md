A **deadlock** occurs when a group of tasks cannot progress because each waits for an action only a blocked task in the group can perform. For example, P1 holds lock A and waits for B. P2 holds B and waits for A.

### Resources and the request-use-release cycle

A resource type can have one or several interchangeable **instances**, such as three connections in a pool. A participant requests an instance, uses it and releases it. If a request cannot be satisfied, it waits. Retaining other resources while waiting creates dependencies. Resource ownership and outstanding requests are the state a detector must examine.

### Deadlock conditions and resource allocation graphs

The reusable-resource model requires **mutual exclusion**, **hold and wait**, **no preemption** of resources, and **circular wait** together. An OS permitting all four does not prove it is currently deadlocked. The conditions allow deadlock to occur.

| Condition | Meaning |
| --- | --- |
| Mutual exclusion | At least one resource is usable by only one holder at a time |
| Hold and wait | A participant retains a resource while requesting another |
| No preemption | A held resource cannot simply be forcibly reclaimed; its holder releases it |
| Circular wait | A cycle of participants each waits for a resource held by the next |

In a resource allocation graph, `P → R` is a request; `R → P` is an assignment. Acyclic means no deadlock. A cycle proves deadlock when each resource type has one instance. With multiple instances, a cycle is necessary but not enough: another instance may allow progress. A wait-for graph collapses single-instance resource dependencies into process-to-process edges.

<!-- diagram:deadlock -->

### Deadlock prevention, avoidance, detection and recovery

| Strategy | Method | Trade-off |
| --- | --- | --- |
| Prevention | Break a necessary condition; for example, global lock ordering breaks circular wait | May reduce utilization; not all resources can be preempted |
| Avoidance | Grant only requests that retain a safe state | Requires declared maximum demand and runtime checks |
| Detection | Permit deadlock, then test dependencies/resources | Single-instance cycle tests or multi-instance vector algorithms |
| Recovery | Abort, roll back or preempt suitable resources | Lost work, consistency concerns, victim starvation |

A **safe state** has an order in which every process can obtain its remaining declared maximum, finish and release resources. **Unsafe** means no such guaranteed order exists. An unsafe state may still complete if actual future requests are smaller. Safe does not mean all possible future allocations are acceptable.

### Prevention: break a necessary condition

Make resources shareable where safe, require all needed resources up front, or release held resources before requesting more. Another option is a global acquisition order, already illustrated by dining philosophers. Each rule breaks a necessary condition but has costs: advance requests waste capacity, and some resources cannot safely be shared or preempted. Resource preemption is different from taking CPU time away from a thread.

### Detection and recovery

Detection examines **current outstanding requests**, unlike avoidance's declared maximum future needs. With several resource instances, repeatedly ask whether a participant's current request fits the available budget. If so, simulate its completion and return its allocation. Participants still holding resources that cannot be eliminated identify the deadlocked set in this model.

Recovery may abort a participant, restore a checkpoint, or reclaim a resource whose state can safely be restored. Recheck after each intervention. One victim may not break every cycle. Consider lost work and avoid repeatedly choosing the same victim. Forcibly unlocking a mutex does not repair a partially modified data structure.

### Banker's algorithm and safety-check example

Maintain `Available`, `Allocation`, `Max`, and $\mathrm{Need}=\mathrm{Max}-\mathrm{Allocation}$. For safety, set `Work=Available`. Repeatedly choose an unfinished process with $\mathrm{Need}\le\mathrm{Work}$ componentwise, pretend it finishes, and add its Allocation to Work. All finish means safe. Getting stuck means unsafe. This hypothetical sequence does not require actual serial execution.

For a request: reject demand above Need. Wait if above Available. Tentatively allocate otherwise, run the safety test, and commit only if safe. Roll back unsafe trials.

One resource type, ten units total:

| Process | Allocation | Max | Need |
| --- | --- | --- | --- |
| P0 | 3 | 7 | 4 |
| P1 | 2 | 4 | 2 |
| P2 | 2 | 5 | 3 |

Available=3. Safe sequence P1 → P0 → P2 raises Work `3 → 5 → 8 → 10`. Granting P0 two more units leaves Available=1, Need `(2,2,3)`: none is guaranteed to finish. Reject that trial. It is unsafe, not proof of existing deadlock.

The safety test asks a specific question: **can someone finish with what is available, return what they hold, and let the next process finish?** Do not add a process's maximum demand to Work when it finishes. Return only its current Allocation. Work is a hypothetical budget used by the test, not an extra allocation made to all processes at once.

<!-- diagram:banker -->

### Deadlock, starvation and livelock

**Deadlock:** participants wait on each other. **Starvation:** one repeatedly loses service while others progress. **Livelock:** participants take steps without useful progress, such as continuously yielding to each other. Ordering helps deadlock, fairness/aging helps starvation, and randomized backoff can help livelock. A timeout detects delay. It does not prove deadlock or automatically undo partial work safely.

<details><summary>Check your understanding: can an unsafe state finish successfully?</summary><p>Yes. Safety assumes each process might ask for its full declared maximum. Actual demand may be smaller. Unsafe means the guarantee is absent. It does not establish present deadlock.</p></details>

Sources: [UIC deadlocks](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/7_Deadlocks.html), [OSTEP concurrency problems](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf).
