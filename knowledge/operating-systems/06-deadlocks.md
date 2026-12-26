# Deadlocks

A **deadlock** occurs when a set of tasks stall permanently because each waits on a resource held by another blocked task in the set (for example, P1 holds lock A waiting for B, while P2 holds B waiting for A).

## Resources and the request-use-release cycle

A resource type may have one instance or several interchangeable ones (like three pooled connections). A task requests an instance, uses it, and releases it, blocking whenever no instance is free. Holding one resource while waiting for another creates the dependency chains detectors inspect.

## Deadlock conditions and resource allocation graphs

Deadlock requires all four Coffman conditions simultaneously (permitting them makes deadlock *possible*, not guaranteed right now):

| Condition | Meaning |
| --- | --- |
| Mutual exclusion | At least one resource is usable by only one holder at a time |
| Hold and wait | A participant retains a resource while requesting another |
| No preemption | A held resource cannot simply be forcibly reclaimed; its holder releases it |
| Circular wait | A cycle of participants each waits for a resource held by the next |

In a **resource allocation graph (RAG)**, `P → R` marks a request and `R → P` marks an assignment. No cycle means no deadlock; with *single-instance* resources, a cycle proves deadlock (and collapsing resources into process-to-process edges gives a **wait-for graph**). With *multiple instances*, a cycle is necessary but not sufficient because another instance may let a task finish and break the wait.

```text
R1 → P1 → R2 → P2 → R1
assignment, request, assignment, request
One instance of each resource: neither process can finish.
```

## Deadlock prevention, avoidance, detection and recovery

| Strategy | Method | Trade-off |
| --- | --- | --- |
| Prevention | Break a necessary condition; for example, global lock ordering breaks circular wait | May reduce utilization; not all resources can be preempted |
| Avoidance | Grant only requests that retain a safe state | Requires declared maximum demand and runtime checks |
| Detection | Permit deadlock, then test dependencies/resources | Single-instance cycle tests or multi-instance vector algorithms |
| Recovery | Abort, roll back or preempt suitable resources | Lost work, consistency concerns, victim starvation |
| Ostrich (ignore) | Pretend deadlocks do not occur and handle rare stalls operationally | Zero runtime overhead; used by general-purpose OSes such as Linux and Windows for most user-space deadlocks |

A **safe state** means there is at least one ordering in which every process can still obtain its remaining declared maximum, finish, and release its resources. An **unsafe state** has no such guarantee (though it may still finish if actual future requests stay below maximums). Keep the inclusion rule straight: **every deadlocked state is unsafe, but not every unsafe state is deadlocked**.

## Prevention: break a necessary condition

| Condition broken | Technique | Trade-off |
| --- | --- | --- |
| Mutual exclusion | Make resources read-only/shareable, or use spooling where applicable | Many resources (like mutexes and writable state) remain inherently exclusive |
| Hold and wait | Request all resources atomically up front, or release held ones before requesting more | Low utilization and possible starvation of large requests |
| No preemption | Reclaim or roll back held resources if a later request blocks | Only practical when state can be cleanly saved and restored (as in DB transactions or CPU registers) |
| Circular wait | Impose a global total order on resource acquisition (as in dining philosophers) | Requires caller discipline across components and libraries |

Resource preemption is different from taking CPU time away from a thread.

## Detection and recovery

Detection inspects **current outstanding requests** rather than avoidance's declared future maximums. For single-instance resources, DFS cycle detection on the wait-for graph takes $O(V + E)$ time. For multi-instance resources, repeatedly look for an unfinished task whose current `Request[i] <= Work` across every resource type, simulate completion, and return its allocation to `Work` in $O(m n^2)$ time ($n$ processes, $m$ resource types). Any task left holding resources that cannot be eliminated belongs to the deadlocked set.

Recovery aborts a victim, rolls back to a checkpoint, or preempts restorable resources, then rechecks (one victim may not break every cycle). Victim selection weighs priority, work done, remaining need, resources held, and blast radius while avoiding repeatedly killing the same task. Forcibly unlocking a mutex never repairs half-mutated data.

## Banker's algorithm and safety-check example

Track `Available`, `Allocation`, `Max`, and $\mathrm{Need}=\mathrm{Max}-\mathrm{Allocation}$. To test safety ($O(m n^2)$), start with `Work = Available`, repeatedly pick an unfinished process where $\mathrm{Need}\le\mathrm{Work}$ across *all* resource types, pretend it finishes, and add its `Allocation` back to `Work`. If every process can finish, the state is safe; otherwise it is unsafe.

For an incoming request $\mathrm{Request}_i$: (1) reject with an error if $\mathrm{Request}_i > \mathrm{Need}_i$; (2) make the process wait if $\mathrm{Request}_i > \mathrm{Available}$; (3) tentatively subtract from `Available`/`Need` and add to `Allocation`, run the safety test, and roll back if unsafe.

One resource type, ten units total:

| Process | Allocation | Max | Need |
| --- | --- | --- | --- |
| P0 | 3 | 7 | 4 |
| P1 | 2 | 4 | 2 |
| P2 | 2 | 5 | 3 |

With `Available = 3`, the safe sequence `P1 → P0 → P2` grows `Work` from `3 → 5 → 8 → 10`. Granting P0 two extra units leaves `Available = 1` and `Need = (2, 2, 3)`, so no process is guaranteed to finish. We reject that trial because it is *unsafe* (not proof of an existing deadlock).

Keep the safety question crystal clear: **can someone finish using only what is available, return what they hold, and unblock the next?** Return only a process's current `Allocation` to `Work`, never its `Max`. (`Work` is a scratch budget inside the test, not extra resources handed out at once.)

```text
Work=3: P1 needs 2, so it can finish -> returns 2 -> Work=5
Work=5: P0 needs 4, so it can finish -> returns 3 -> Work=8
Work=8: P2 needs 3, so it can finish -> returns 2 -> Work=10
Trial grant 2 to P0: Work=1; remaining needs 2,2,3 -> no guaranteed next finisher.
```

## Deadlock, starvation and livelock

Keep these three liveness failures separate: in **deadlock**, tasks block forever waiting on one another (fixed by ordering or avoidance); in **starvation**, one task is repeatedly passed over while others proceed (fixed by fairness or aging); in **livelock**, tasks stay active without useful progress, like two people endlessly stepping aside for each other (fixed by randomized backoff). Timeouts catch stalls but never prove deadlock or safely undo partial updates.

<details><summary>Check your understanding: can an unsafe state finish successfully?</summary><p>Yes. Safety tests the worst case where every process asks for its full declared maximum. If actual requests stay smaller, an unsafe state can still complete cleanly; "unsafe" only means the guarantee is gone.</p></details>

Sources: [UIC deadlocks](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/7_Deadlocks.html), [OSTEP concurrency problems](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf).
