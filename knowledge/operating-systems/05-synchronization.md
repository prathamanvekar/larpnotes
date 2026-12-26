# Concurrency and synchronization

**Concurrency** means tasks make overlapping progress, whether interleaved on one core or running in parallel across several. Whenever tasks share memory or resources, they need explicit coordination so valid individual steps cannot interleave into broken results.

## Race conditions, atomicity and lost updates

A **race condition** happens when correctness depends on the accidental timing or interleaving of uncoordinated operations, such as two threads updating the same bank balance concurrently. **Atomicity** makes an operation appear indivisible so no other thread can observe or interfere with a half-finished update. Remember that one source line is not automatically atomic: `counter++` actually reads, adds one, and writes back.

In a **lost update**, two threads both read `counter = 0`, compute `1`, and write `1`, losing one increment so the result ends up `1` instead of `2`. That trace illustrates the bug conceptually; in C++, an unsynchronized race on an ordinary variable is undefined behavior rather than a guaranteed `1` or `2`.

Lost-update trace: A reads 0; B reads 0; A writes 1; B writes 1. With a mutex, A reads/writes first, then B reads 1 and writes 2.

## Critical sections and correctness requirements

A **critical section** is code that touches shared state whose consistency needs protection (both the read and the write of a balance update belong inside it, since locking only the final write still leaves the race). Correct critical-section protocols reason about three properties:

- **Mutual exclusion:** at most one thread executes inside the critical section for that resource at a time.
- **Progress:** if the section is free and threads want in, the choice cannot be postponed forever (and uninterested threads cannot block it).
- **Bounded waiting:** once a thread asks to enter, others can overtake it only a bounded number of times.

Mutual exclusion alone prevents simultaneous entry, not starvation, unfairness, or deadlock.

## Mutex locks

A **mutex** is an ownership-based lock allowing one thread at a time into a critical section: a thread locks it before touching shared state and unlocks it afterward, while contenders wait. Only the owning thread should unlock an ordinary mutex.

```cpp
#include <mutex>

std::mutex counter_mutex;
int counter = 0;

void increment() {
    std::lock_guard<std::mutex> guard(counter_mutex);
    ++counter; // the entire read-modify-write is protected
} // guard releases the mutex
```

Every code path touching `counter` must acquire the *same* mutex (separate mutexes protect nothing). Keep critical sections tight, avoid slow I/O while holding a lock, and rely on RAII guards like `std::lock_guard` so exceptions cannot leak the lock. Ordinary mutexes are usually non-recursive, and grabbing multiple locks in inconsistent orders invites deadlock.

## Binary semaphores

A **binary semaphore** coordinates access or event signaling with at most one permit: `wait` takes the permit (or blocks), and `signal` returns it (waking a waiter). Unlike a mutex, it has no ownership rule, so a *different* thread can signal than the one that waited.

Start it at `1` for exclusive access, or at `0` for signaling (where a worker waits until a producer posts; the permit is remembered even if `signal` arrives first). Enforce the `0`/`1` invariant or use a real binary-semaphore API, since repeatedly posting to a general semaphore pushes its count past `1`.

## Counting semaphores

A **counting semaphore** tracks $N$ interchangeable permits atomically: each `wait` consumes one permit (blocking at `0`), and each `signal` returns one. For a three-connection DB pool, initialize it to `3` so three clients enter, the fourth waits, and releasing returns a slot (you may still need a separate mutex to guard the pool's internal list). Always pair acquires and releases across error paths too.

| Mechanism | Main purpose | Ownership | Initial state example |
| --- | --- | --- | --- |
| Mutex | Protect a critical section | Owner unlocks | Unlocked |
| Binary semaphore | One-permit coordination or event signaling | No mutex-style ownership | 1 for access, 0 for notification |
| Counting semaphore | Limit access to several resources | No mutex-style ownership | Number of available resources |

Because a mutex tracks its owner, the kernel can apply **priority inheritance** when a high-priority thread waits on it; a binary semaphore cannot, since any thread may signal it. Some APIs also offer a **recursive mutex**, which lets the owning thread acquire the same lock multiple times (tracked by a counter) and requires matching unlocks.

## Atomic test-and-set

**Test-and-set** atomically reads a lock flag and sets it to `true`. Starting from `false`, exactly one contender sees `false` and enters, while everyone else sees `true` and retries (a separate read followed by a write cannot guarantee this).

```text
Before   Returns   After   Decision
false    false     true    enter
true     true      true    retry
```

Releasing resets the flag to `false` with proper memory ordering. Test-and-set builds a basic spinlock, though it guarantees neither bounded waiting nor low contention. Two other hardware primitives sit at the core of modern concurrency:

- **Compare-and-swap (CAS):** atomically replaces a value only if it still equals an expected value, powering lock-free structures (watch for the **ABA problem**, where a value flips `A→B→A` between checks).
- **Fetch-and-add:** assigns sequential numbers for fair FIFO **ticket locks**. (RISC CPUs often provide **load-linked/store-conditional (LL/SC)** pairs instead.)

Always use standard library atomics and locks rather than hand-rolling these with plain shared variables.

## Spinlocks and busy waiting versus blocking

A **spinlock** keeps looping (**busy waiting**) until the lock frees up, burning CPU cycles. That pays off only for very short critical sections when the lock holder can run on another core; spinning while the holder is descheduled wastes the exact CPU needed to unlock.

**Blocking** puts the waiter to sleep so other work can run, trading sleep/wake overhead for much better behavior on long or unpredictable waits. Adaptive locks spin briefly before sleeping. On Linux, user-space mutexes like `pthread_mutex_t` sit atop a **futex** (fast user-space mutex): the uncontended path finishes in user space with a single atomic op and calls into the kernel only under contention. In kernel code, never sleep while holding a spinlock, and remember that disabling interrupts shields only the local CPU (making it ineffective on multicore kernels and unavailable to user space).

## Monitors and condition variables

A **monitor** pairs shared state with synchronized methods inside one object, saving callers from remembering a separate locking protocol. A **condition variable** lets a thread sleep until shared state may have changed (such as a buffer becoming non-empty): waiting atomically unlocks the mutex and reacquires it on wakeup. Unlike a semaphore, a notification is not stored if nobody is waiting, so the real condition must live in shared variables.

Textbooks distinguish two signaling rules: **Hoare monitors** pass the lock straight to the woken thread so the condition still holds immediately, whereas **Mesa monitors** (used by pthreads, Java, and C++) simply make the waiter runnable again so another thread can sneak in first. Under Mesa semantics, always recheck the condition in a **`while` loop**, never an `if`.

## Producer-consumer problem

**Problem:** producers create items and consumers remove them from a shared bounded buffer. A producer must not insert into a full buffer, and a consumer must not remove from an empty one. Concurrent modification of queue indices can also corrupt the buffer.

**Why it occurs:** the two sides run at different speeds and can interleave between checking the buffer and modifying it. A mutex protects the queue structure, but a mutex alone does not tell a consumer when an item exists or a producer when space exists.

**Solution:** track free slots and queued items with counting semaphores (`empty = N`, `full = 0`), and guard queue operations with a mutex. Always wait for a semaphore permit *before* locking the mutex, otherwise a thread waiting on a full or empty buffer blocks the peer trying to fix it.

Buffer trace (capacity 3): [] → [A] → [A,B] → [A,B,C]. A further producer must wait. Removing A creates a slot and allows a producer to retry. At [] a consumer must wait.

This Python snippet illustrates the protocol for a buffer of capacity 3 (without full worker lifecycle shutdown):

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

## Readers-writers problem

**Problem:** multiple readers can safely read shared data concurrently, while writers need exclusive access (for example, concurrent config reads vs an update that must not overlap anyone else).

**Why it occurs:** skipping coordination lets readers see half-written state, whereas guarding everything with one mutex needlessly serializes readers. Letting new readers stream in forever, on the other hand, starves waiting writers.

**Solution:** track active readers, active writers, and waiting requests inside a readers-writer lock or monitor (letting readers in when permitted, and writers only when both counts are zero). Under a fair queued policy, once a writer waits, newly arriving readers line up behind it.

Admission trace: R1 starts, R2 joins, W1 waits. A later R3 can join under reader preference, delaying W1. With fair admission it waits behind W1; when R1 and R2 finish, W1 writes exclusively, then R3 proceeds.

Reader-preference policies can starve writers, and writer-preference policies can starve readers. In the classic reader-preference semaphore pattern, `mutex` guards `read_count`: the *first* reader (`read_count == 1`) locks `rw_mutex` to block writers, later readers enter freely, and the *last* reader (`read_count == 0`) unlocks `rw_mutex`. Adding a turnstile queue stops newcomers from cutting ahead of a waiting writer, though extra fairness adds coordination overhead. RW locks pay off mainly when reads strongly outnumber writes.

## Dining philosophers problem

**Problem:** five philosophers alternate between thinking and eating around a table with one fork between each pair; eating requires both adjacent exclusive forks.

**Why it occurs:** if every philosopher picks up one fork first and waits for the other, everyone holds a fork someone else needs and nobody eats. That is circular-wait deadlock, not merely slow scheduling.

**Solution:** number the forks and force everyone to grab the *lower-numbered* fork before the higher-numbered one. A cycle would require numbers to strictly increase all the way around back to the start, which is impossible. (Alternative fixes add a waiter/arbitrator or cap simultaneous attempts at four.)

Naive trace: P0 holds F0, P1 F1, P2 F2, P3 F3, P4 F4. Each then requests the next fork, forming a cycle. Ordered solution: Pi requests min(Fi,F(i+1 mod 5)) before max(...); P4 therefore requests F0 before F4 and cannot complete the circular hold pattern.

The ordered trace illustrates one safe execution (remember that preventing deadlock alone does not guarantee fair turns without a separate starvation rule).

## Sleeping barber problem

**Problem:** one barber serves customers in a finite waiting room: with no customers the barber sleeps, and new arrivals leave if every waiting chair is full while the barber is busy.

**Coordination:** protect the waiting queue with a mutex and track waiting customers with a semaphore starting at `0`. Under the mutex, an arriving customer either takes a chair or leaves; after enqueuing, it signals the customer semaphore. The barber waits on that semaphore, dequeues one customer under the mutex, releases the mutex *before* cutting hair (freeing the chair immediately), and signals a per-customer completion object when done.

```text
Customer:
space? -- no --> leave
  |
enqueue -> signal customers
  |
wait for own completion

Barber:
wait customers -> dequeue
  |
cut hair -> signal completion
```

Because the semaphore remembers permits, an arrival signaling just before the barber sleeps cannot cause a lost wakeup. Never hold the queue mutex while sleeping or cutting hair.

<details><summary>Optional: Dekker's two-participant solution</summary>

Dekker combines one **intent flag** per participant with a shared **turn** variable: when both want in, whoever lacks the turn lowers its flag, waits until the turn flips, and raises its flag again. On exit, it hands the turn over and clears its flag. Unlike strict alternation, an uninterested peer never blocks entry.

This historical busy-wait algorithm assumes atomic reads/writes and sequential consistency to satisfy mutual exclusion, progress, and bounded waiting; modern shared variables lack those guarantees without atomics. Peterson's shorter algorithm below solves the same problem, while production code should always use standard library primitives.

</details>

<details><summary>Optional: atomics, condition-variable wakeups and thread safety</summary>

Hardware ops like compare-and-swap and fetch-add perform indivisible updates, yet compilers and out-of-order CPUs can still reorder ordinary reads and writes. Publishing related state safely requires **memory barriers** or acquire/release semantics that establish **happens-before** ordering. In C/C++, `volatile` targets hardware registers or signal flags, *not* data races or cross-thread ordering; Java's `volatile` guarantees visibility and happens-before ordering, though compound ops like `x++` remain non-atomic. An ordinary C++ data race is undefined behavior.

Condition-variable waits always loop because another thread may invalidate the condition before the waiter reacquires the mutex, and OSes allow spurious wakeups. The predicate checked under the mutex is the real source of truth. Note too that a thread-safe collection does not make a multi-step check-then-act sequence atomic.

**Reentrancy** means a function can safely be entered again before an earlier call finishes; a function protected by one non-recursive global mutex is thread-safe, yet *not* reentrant.

</details>

<details><summary>Optional: Peterson's two-participant solution</summary>

Each participant announces intent and politely defers to the other when both contend:

```python
# Conceptual pseudocode, not a Python synchronization implementation.
flag[i] = True
turn = j
while flag[j] and turn == j:
    pass
# critical section
flag[i] = False
```

The textbook proof assumes atomic accesses and sequential consistency, which plain variables on modern CPUs/compilers do not provide. Treat it as mutual-exclusion intuition rather than production code.

</details>

<details><summary>Check your understanding: why must a producer wait for an empty-slot permit before locking the buffer?</summary><p>If it locks the buffer mutex first and then blocks waiting for space, the consumer cannot acquire the mutex to remove an item and free a slot. That deadlocks both sides, so always grab the availability permit before locking the queue.</p></details>

Sources: [OSTEP locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf), [condition variables](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf), [semaphores](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf), [concurrency problems](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf), [Dekker reasoning](https://www.cs.utexas.edu/~lorenzo/corsi/cs372/06F/hw/6sol.html), [Dijkstra's sleeping barber](https://www.cs.utexas.edu/~EWD/transcriptions/EWD01xx/EWD123.html).
