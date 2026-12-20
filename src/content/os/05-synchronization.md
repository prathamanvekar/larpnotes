**Concurrency** means multiple tasks make progress during overlapping periods of time. On one core their instructions can interleave. On multiple cores they may also execute in parallel. When tasks share memory or resources, the OS and application need rules for coordinating access. Otherwise, individually reasonable operations can combine into an incorrect result.

### Race conditions, atomicity and lost updates

A **race condition** is a situation in which a program's correctness depends on the timing or order of concurrent operations because those operations are not adequately coordinated. For example, two threads updating the same bank balance can overwrite one another's changes. The bug is not that the threads run quickly. It is that the program allows an unsafe interleaving.

**Atomicity** means an operation appears to other participants as one indivisible action: they cannot observe or interfere with a partially completed update. A single source-code statement is not necessarily atomic. Conceptually, `counter++` reads the value, adds one and writes the result.

A **lost update** occurs when a later write overwrites another participant's update using an old value. If A and B both read counter=0, both compute 1 and both store 1, the final result is 1 instead of 2. This trace explains an interleaving in pseudocode. An unsynchronized ordinary shared counter in C++ has undefined behavior, rather than a guaranteed outcome.

<!-- diagram:race -->

### Critical sections and correctness requirements

A **critical section** is a part of a program that accesses shared data or resources whose consistency requires coordinated access. For example, reading a balance and writing its incremented value belong in the same protected update. Protecting only the final write leaves the read-modify-write race intact.

- **Mutual exclusion:** at most one participant executes the critical section for the protected resource at a time. Other participants must wait until it leaves.
- **Progress:** if the critical section is free and participants want to enter, deciding who enters next must not be postponed indefinitely. Participants that are not requesting entry must not prevent that decision.
- **Bounded waiting:** after a participant requests entry, there is a bound on how many times others can enter before its request is served. It prevents indefinite overtaking.

These are properties to reason about, not guarantees supplied by every lock under every scheduler. Mutual exclusion alone prevents simultaneous entry but does not prove fairness or freedom from deadlock.

### Mutex locks

A **mutex** is an ownership-based lock used to allow one thread at a time into a critical section. A thread acquires the mutex before accessing protected state and releases it afterward. If another thread already holds it, the requester must wait. The thread that owns an ordinary mutex is responsible for unlocking it.

```cpp
#include <mutex>

std::mutex counter_mutex;
int counter = 0;

void increment() {
    std::lock_guard<std::mutex> guard(counter_mutex);
    ++counter; // the entire read-modify-write is protected
} // guard releases the mutex
```

Every access participating in this shared counter's protocol must use the same mutex. A different mutex in each thread does not protect shared state. Keep the protected region only as large as correctness needs, and avoid lengthy I/O while holding the lock. RAII guards release a C++ mutex when control leaves the scope. Ordinary mutexes are not necessarily recursive, and acquiring several locks in inconsistent orders can deadlock.

### Binary semaphores

A **binary semaphore** coordinates access or signaling with at most one available permit. A `wait` operation acquires that permit, or blocks if none is available. A `signal` operation releases a permit and can wake a waiter. Unlike a mutex, it generally has no thread-ownership rule: the thread that signals need not be the one that previously waited.

Initialize it to 1 to permit one participant to enter, or to 0 when a participant must wait for a notification. For example, a worker can wait on a semaphore initialized to 0 until a producer finishes preparing data and signals it. The permit is remembered even if the signal happens before the worker waits. Use an actual binary-semaphore API or enforce the 0/1 protocol. Arbitrarily posting to a general semaphore can increase its count above one.

### Counting semaphores

A **counting semaphore** represents a number of available permits. Initialize it to $N$ for $N$ interchangeable resources. Each successful wait consumes one permit. If none is available the caller waits. Signaling returns one permit. The permit accounting must be atomic so two callers cannot acquire the same final permit.

For a pool of three database connections, initialize the semaphore to 3. Three clients can proceed, the fourth waits, and a release lets one waiting client acquire a connection. A semaphore limits how many participants may proceed. A separate mutex may still be needed to protect the pool's internal data structure. Acquire and release exactly once per resource use, including error paths.

| Mechanism | Main purpose | Ownership | Initial state example |
| --- | --- | --- | --- |
| Mutex | Protect a critical section | Owner unlocks | Unlocked |
| Binary semaphore | One-permit coordination or event signaling | No mutex-style ownership | 1 for access, 0 for notification |
| Counting semaphore | Limit access to several resources | No mutex-style ownership | Number of available resources |

### Atomic test-and-set

**Test-and-set** atomically returns a lock flag's old value and sets it to true. Starting with false, only one contender can receive false and acquire the lock. The others receive true and retry. A separate ordinary read followed by a write does not provide this guarantee.

<!-- diagram:test-set -->

Releasing sets the flag to false with appropriate memory-ordering guarantees. This can build a spinlock, but atomic acquisition alone does not ensure bounded waiting or efficient contention. Use standard lock/atomic APIs rather than implementing it with ordinary shared variables.

### Spinlocks and busy waiting versus blocking

A **spinlock** repeatedly checks until a lock becomes available instead of putting the waiting thread to sleep. This is busy waiting: it consumes CPU while waiting. It can be useful for a very short critical section when the holder can run on another core. Spinning while the holder cannot run wastes the CPU needed to release the lock.

**Blocking** suspends the waiter and lets other work run, at the cost of sleeping, waking and scheduling. For long or unpredictable waits, blocking is usually preferable. Some locks spin briefly before blocking. Kernel code must not sleep while holding a kernel spinlock. Disabling interrupts is not a general user-space synchronization solution.

### Monitors and condition variables

A **monitor** groups shared state with operations that access it under mutual exclusion. It provides a structured way to protect an object's invariants instead of relying on callers to remember a separate locking convention.

A **condition variable** lets a thread wait for a possible change in shared state. For example, it can wait for a nonempty buffer. Waiting atomically releases the associated mutex and reacquires it before returning. A notification tells a waiter to check the condition again. The condition itself is stored in shared data. Unlike a semaphore permit, a notification is not a remembered resource count.

### Producer-consumer problem

**Problem:** producers create items and consumers remove them from a shared bounded buffer. A producer must not insert into a full buffer, and a consumer must not remove from an empty one. Concurrent modification of queue indices can also corrupt the buffer.

**Why it occurs:** the two sides run at different speeds and can interleave between checking the buffer and modifying it. A mutex protects the queue structure, but a mutex alone does not tell a consumer when an item exists or a producer when space exists.

**Solution:** coordinate availability with `empty=N` and `full=0` counting semaphores, and protect the queue with a mutex. Wait for a permit **before** taking the queue mutex, so a thread waiting for space or data does not prevent its peer from creating it.


This Python example expresses the protocol. The buffer capacity is three. It is a synchronization example, not a complete worker lifecycle:

```python
from collections import deque
from threading import Lock, Semaphore

buffer = deque()
empty = Semaphore(3)
full = Semaphore(0)
mutex = Lock()

def produce(item):
    empty.acquire()       # wait for a free slot
    with mutex:
        buffer.append(item)
    full.release()        # announce one available item

def consume():
    full.acquire()        # wait for an item
    with mutex:
        item = buffer.popleft()
    empty.release()       # return one free slot
    return item
```

A condition-variable solution instead waits while the buffer is full/empty, modifies it under the same mutex, and notifies the other side. Recheck the predicate in a loop after waking. Waking is permission to try again, not proof that the resource is still available.

### Readers-writers problem

**Problem:** several readers may safely inspect shared data together, but a writer must have exclusive access. For example, many requests can read a configuration while an update must not overlap any reader or another writer.

**Why it occurs:** using no coordination lets readers observe an incomplete update. Using a single mutex for every operation is safe but unnecessarily serializes readers. Allowing new readers indefinitely can prevent a waiting writer from ever obtaining an exclusive turn.

**Solution:** use a readers-writer lock or an equivalent monitor that tracks active readers, active writers and waiting requests. Admit a reader only when the policy permits it. Admit a writer only when there are no active readers or writers. In the fair-admission demonstration below, once a writer is queued, later readers wait behind it.


Reader-preference policies can starve writers. Writer-preference policies can starve readers under a continuous stream of writers. A suitably fair queued policy prevents repeated overtaking, though fairness can add coordination cost. Reader-writer locks pay off when shared reads are frequent enough to justify that cost.

### Dining philosophers problem

**Problem:** five philosophers alternate between thinking and eating. A fork lies between each neighboring pair, and each philosopher needs both adjacent forks to eat. Forks are exclusive resources.

**Why it occurs:** if each philosopher takes one fork and then waits for the other, everyone holds a resource another needs. Nobody can eat and release their forks. This is circular wait and can deadlock. It is not merely a slow schedule.

**Solution:** number the forks and require everyone to acquire the lower-numbered fork before the higher-numbered one. A cycle would require resource numbers to increase all the way around and return to the start, which is impossible. Other solutions use an arbitrator or allow at most four philosophers to attempt fork acquisition at once.

<!-- diagram:philosophers -->

The ordered trace shows one possible safe execution, not the only legal execution. Deadlock prevention alone does not establish that every philosopher is served fairly. Starvation needs a separate fairness argument.

### Sleeping barber problem

**Problem:** one barber serves one customer at a time, with a finite waiting room. With no customers the barber sleeps. An arrival finding every waiting chair occupied while the barber is busy leaves.

**Coordination:** protect the waiting queue with a mutex and count queued customers with a semaphore initially zero. Under the mutex, an arrival either finds capacity and enqueues or leaves. After enqueuing it signals the customer semaphore. The barber waits on that semaphore, removes a customer under the mutex, releases the mutex and performs the haircut. The freed waiting chair can now accept another arrival. A per-customer completion signal lets the correct customer wait until its haircut finishes.

<!-- diagram:barber -->

The stored semaphore permit prevents a lost wakeup if an arrival signals just before the barber waits. Never hold the queue mutex while waiting for customers or cutting hair. A FIFO queue gives service order to admitted customers. Full-room arrivals are rejected rather than waiting indefinitely.

<details><summary>Optional: Dekker's two-participant solution</summary>

Dekker combines an **intent flag per participant** with a shared **turn** to resolve contention. If both want entry, the one without the turn withdraws its flag, waits for its turn and announces intent again. On exit, the holder gives the other the turn and clears its own flag. Unlike strict alternation, an uninterested peer does not prevent entry.

This historical busy-wait solution assumes atomic reads/writes and sequential consistency. It illustrates mutual exclusion, progress and bounded waiting under those assumptions. Ordinary modern shared variables do not supply them. Peterson's shorter construction below addresses the same two-participant problem. Production code should use standard synchronization primitives.

</details>

<details><summary>Optional: atomics, condition-variable wakeups and thread safety</summary>

Hardware operations such as compare-and-swap and fetch-add support indivisible updates. Publishing related memory safely also needs the language's memory-ordering rules. Use standard locks or well-understood atomics rather than assuming `volatile` is synchronization. An ordinary C++ data race is undefined behavior.

Condition-variable waits use a loop because another participant can change the predicate before the awakened thread reacquires the mutex, and some APIs permit spurious wakeups. The predicate, checked under the mutex, is the source of truth. A thread-safe collection also does not automatically make a multi-call check-then-act sequence atomic.

Reentrancy means safe entry before a previous call finishes. A function protected by one non-recursive global mutex may be thread-safe but not reentrant.

</details>

<details><summary>Optional: Peterson's two-participant solution</summary>

Each participant announces intent and gives the other precedence when both want to enter:

```python
# Conceptual pseudocode, not a Python synchronization implementation.
flag[i] = True
turn = j
while flag[j] and turn == j:
    pass
# critical section
flag[i] = False
```

The textbook proof assumes atomic accesses and sequential consistency. Ordinary shared variables on modern compiler/CPU combinations do not satisfy those assumptions. Use this to understand mutual-exclusion reasoning, not as a replacement for a mutex.

</details>

<details><summary>Check your understanding: why must a producer wait for an empty-slot permit before locking the buffer?</summary><p>If it holds the buffer mutex while waiting for space, the consumer may be unable to acquire that mutex to remove an item. The producer would be waiting for a change it is preventing. Obtain the availability permit first, then protect the actual queue update.</p></details>

Sources: [OSTEP locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf), [condition variables](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf), [semaphores](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf), [concurrency problems](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf), [Dekker reasoning](https://www.cs.utexas.edu/~lorenzo/corsi/cs372/06F/hw/6sol.html), [Dijkstra's sleeping barber](https://www.cs.utexas.edu/~EWD/transcriptions/EWD01xx/EWD123.html).
