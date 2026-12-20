# Deadlocks

A deadlock is a set of participants permanently waiting for events that only other participants in the set can cause. The classic case is A holding L1 while waiting for L2, and B holding L2 while waiting for L1.

## Resources and request-use-release

A resource type has one or more interchangeable instances, for example the connections in a pool. A participant **requests**, **uses** and **releases** an instance. When a request cannot be granted it waits, potentially retaining resources other participants need. Current allocations and outstanding requests describe these dependencies.

## Deadlock conditions and resource allocation graphs

The reusable-resource model requires four conditions together: **mutual exclusion**, **hold and wait**, **no preemption** of held resources, and **circular wait**. Their presence permits deadlock; merely observing that an OS allows all four does not prove that it is currently deadlocked.

| Condition | Meaning |
| --- | --- |
| Mutual exclusion | At least one resource permits only one holder at a time |
| Hold and wait | A participant keeps an allocation while requesting more |
| No preemption | A held resource is released by its holder, not simply forcibly reclaimed |
| Circular wait | Each participant in a cycle waits for a resource held by the next |

In a resource allocation graph, `P → R` is a request and `R → P` is an assignment. No cycle means no deadlock. With one instance per resource type, a cycle establishes deadlock. With multiple instances, a cycle is necessary but not sufficient: another instance may become available. A wait-for graph collapses resources into process dependencies; simple cycle detection applies to the single-instance model.

```text
R1 → P1 → R2 → P2 → R1
assignment, request, assignment, request
One instance of each resource: neither process can finish.
```

## Deadlock prevention, avoidance, detection and recovery

| Strategy | Principle | Cost |
| --- | --- | --- |
| Prevention | Break a necessary condition structurally | Global lock order breaks circular wait; all-at-once requests waste utilization; not every resource is preemptible |
| Avoidance | Admit only allocations that keep the state safe | Requires advance maximum demands and runtime checks |
| Detection | Allow deadlock, then find it | Graph cycle tests for single instances; resource-vector algorithms for multiple instances |
| Recovery | Abort participants or preempt/roll back suitable resources | Lost work, consistency concerns and possible repeated victim starvation |
| Ostrich (ignore) | Pretend deadlocks do not occur and handle rare stalls operationally | Zero runtime overhead; used by general-purpose OSes such as Linux and Windows for most user-space deadlocks |

A **safe state** has at least one order in which every process can obtain its declared remaining maximum, finish and release resources. An **unsafe state** has no such guaranteed order. Unsafe does not mean already deadlocked; actual future requests may still allow progress. Every deadlocked state is unsafe, but not every unsafe state is deadlocked. Safe does not mean every arbitrary future allocation is acceptable.

## Prevention: remove a necessary condition

| Condition broken | Technique | Trade-off |
| --- | --- | --- |
| Mutual exclusion | Make resources read-only/shareable, or use spooling where applicable | Many resources (such as mutexes and writable state) remain inherently exclusive |
| Hold and wait | Request all resources atomically up front, or release held ones before requesting more | Low utilization and possible starvation of large requests |
| No preemption | Reclaim or roll back held resources if a later request blocks | Only practical when state can be cleanly saved and restored (as in DB transactions or CPU registers) |
| Circular wait | Impose a global total order on resource acquisition (as in dining philosophers) | Requires caller discipline across components and libraries |

Preempting a resource is different from preempting CPU execution.

## Detection and recovery

Detection uses **current requests**, not the maximum future demands used by avoidance. For single-instance resources, cycle detection on the wait-for graph runs in $O(V + E)$ time via DFS. For multiple instances, repeatedly check whether a participant's outstanding request fits the available budget (`Request[i] <= Work` across every resource type); if so, simulate finishing it and return its allocation. This takes $O(m n^2)$ time for $n$ processes and $m$ resource types. The resource-holding participants left unable to finish identify the deadlocked set in this model.

To recover, abort an appropriate participant, roll back to a checkpoint or reclaim resources whose state can safely be restored. Victim selection weighs priority, work already completed, remaining need, resources held and how many processes are affected. Check again afterward: several cycles may need several interventions. Balance lost work and fairness when choosing victims. Merely unlocking a mutex does not restore a half-written data structure.

## Banker's algorithm

Keep vectors `Available`, per-process matrices `Allocation` and `Max`, and compute $\mathrm{Need}=\mathrm{Max}-\mathrm{Allocation}$. To test safety, copy `Available` into `Work`. Repeatedly find an unfinished process with $\mathrm{Need}[i]\le\mathrm{Work}$ componentwise (for every resource type simultaneously), mark it finished, and add its allocation to Work. All finish means safe; getting stuck means unsafe. This is a hypothetical completion test, not a demand that jobs run serially in practice, and runs in $O(m n^2)$ time for $n$ processes and $m$ resource types.

For a resource request $\mathrm{Request}_i$: (1) reject with an error if $\mathrm{Request}_i > \mathrm{Need}_i$; (2) wait if $\mathrm{Request}_i > \mathrm{Available}$; (3) otherwise tentatively set `Available -= Request`, `Allocation += Request` and `Need -= Request`, run the safety test, and commit only if safe. Roll back unsafe trials. A request exceeding available resources must wait even if the current state is safe.

Example with one resource type and 10 total units:

| Process | Allocation | Max | Need |
| --- | --- | --- | --- |
| P0 | 3 | 7 | 4 |
| P1 | 2 | 4 | 2 |
| P2 | 2 | 5 | 3 |

Available = 3. Sequence P1 → P0 → P2 works: Work goes `3 → 5 → 8 → 10`. Granting P0 two more units would leave Available=1 and Needs `(2,2,3)`; none can be guaranteed to finish, so reject that tentative allocation. This demonstrates unsafe allocation, not proof of present deadlock.

The safety test asks a concrete question: **can someone finish with what is available, return what they hold, and let the next process finish?** Do not add a process's maximum demand to Work when it finishes; return only its current Allocation. Work is a hypothetical budget used by the test, not an extra allocation made to all processes at once.

```text
Work=3: P1 needs 2, so it can finish -> returns 2 -> Work=5
Work=5: P0 needs 4, so it can finish -> returns 3 -> Work=8
Work=8: P2 needs 3, so it can finish -> returns 2 -> Work=10
Trial grant 2 to P0: Work=1; remaining needs 2,2,3 -> no guaranteed next finisher.
```

## Deadlock, starvation and livelock

**Deadlock:** participants are stuck waiting on each other. **Starvation:** a participant is repeatedly denied service while others progress. **Livelock:** participants keep taking steps but no useful progress occurs, such as two workers continually releasing and retrying in sync. Aging and fair queues address starvation; ordering addresses deadlock; randomized backoff can help livelock. Timeouts can detect lack of progress but do not by themselves prove deadlock or safely undo partially completed work.

Sources: [UIC deadlocks](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/7_Deadlocks.html), [OSTEP concurrency problems](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf).
