**CPU scheduling** decides which ready task gets the CPU next. The **scheduler** chooses that task, and the **dispatcher** actually hands over control by switching context, returning to user mode, and jumping to the saved program counter (the time this takes is **dispatch latency**). Policies trade off turnaround, response time, fairness, and deadlines, so high CPU utilization alone never proves a system feels responsive.

### Scheduler roles and performance criteria

Textbooks group scheduling into three roles (not always separate modules in modern OSes): the **long-term scheduler** controls how many jobs enter the system, the **short-term scheduler** picks which ready task runs next, and the **medium-term scheduler** swaps processes in and out to ease memory pressure.

**CPU utilization** is the share of time the CPU stays busy, while **throughput** counts completed tasks per unit time. Because improving one metric (like throughput) can hurt another (like interactive response), always state your workload goal before calling an algorithm "best."

### CPU-bound and I/O-bound workloads

**CPU-bound** tasks spend most of their time computing in long bursts, while **I/O-bound** tasks execute short CPU bursts between longer waits for devices or events. This reflects the task's *current* bottleneck rather than a permanent label, and mixing both keeps CPU and devices busy together.

### Arrival time, burst time and scheduling metrics

A process cannot start before its **arrival time** even if its burst is tiny. Its **CPU burst time** counts only required execution on the CPU, excluding time spent waiting in queues (in single-burst exercises, it equals total CPU work).

| Quantity | Meaning |
| --- | --- |
| Arrival time, $A$ | When the process enters the scheduling workload |
| Burst time, $B$ | Required CPU execution time |
| First start, $S$ | First time the process receives CPU service |
| Completion time, $C$ | Time at which the process finishes |
| Turnaround time, $T$ | Entire elapsed time from arrival to completion |
| Waiting time, $W$ | Total time spent ready but not running |
| Response time, $R$ | Delay from arrival until the first CPU service |

For the single-burst exercises below, with no I/O:

$$
T=C-A,\qquad W=T-B,\qquad R=S-A
$$

For example, a process arriving at 2 that first runs at 4, needs 3 CPU units, and finishes at 9 has $T=7$, $W=4$, and $R=2$. (When a task also blocks on I/O, subtract blocked time too to isolate ready-queue waiting.) Preemption increases waiting and completion time, but never resets first response time.

**Preemptive** schedulers can take the CPU back mid-burst, while **non-preemptive** schedulers let a task run until its burst finishes or blocks. All timelines below share `P1 (A=0, B=5)`, `P2 (1, 3)`, and `P3 (2, 1)`, ignoring I/O and switch overhead.

### First Come First Served (FCFS)

FCFS is non-preemptive and runs tasks strictly in arrival order, placing new arrivals at the back of the queue. It is simple and fair by arrival, yet a short task stuck behind a long one cannot overtake it.

<!-- diagram:schedule-fcfs -->

Above, P2 and P3 stall behind P1's five-unit burst. That is the **convoy effect**: short or I/O-bound tasks pile up behind one long CPU-bound job, which also leaves I/O devices sitting idle.

### Shortest Job First (SJF)

SJF is non-preemptive and picks the ready job with the smallest next CPU burst: once started, it finishes even if a shorter job arrives. Here only P1 is ready at time 0, so P1 runs to completion; at time 5, P3 beats P2 and goes next.

<!-- diagram:schedule-sjf -->

SJF minimizes average waiting time when all jobs arrive together and their CPU bursts are known; its preemptive counterpart SRTF minimizes average waiting time when jobs arrive over time with known bursts. A steady stream of short jobs can starve a long job.

Schedulers can predict the next burst with **exponential averaging**:

$$
\tau_{n+1} = \alpha\,t_n + (1 - \alpha)\,\tau_n,\qquad 0 \le \alpha \le 1
$$

Here $t_n$ is the most recently measured burst and $\tau_n$ is the previous estimate. Setting $\alpha = 0$ ignores new measurements; $\alpha = 1$ uses only the latest burst. With $\alpha = 0.5$, an estimate of 8 ms and a measured burst of 4 ms give a new estimate of 6 ms.

### Shortest Remaining Time First (SRTF)

SRTF is the preemptive version of SJF: whenever a new job arrives, it compares the newcomer's burst with the running job's *remaining* time and preempts only if the newcomer is strictly shorter (applying your tie rule on equality).

<!-- diagram:schedule-srtf -->

At time 1, P2 (3) preempts P1 (4 left), and at time 2, P3 (1) preempts P2 (2 left). SRTF finishes short jobs quickly, but requires burst estimates, adds context switches, and can still starve long jobs.

### Round Robin (RR)

Round Robin is preemptive: each ready job runs for at most one **time quantum**, moving to the back of the queue if unfinished (or yielding early if it finishes or blocks). This shares CPU turns smoothly across interactive tasks.

<!-- diagram:schedule-rr -->

With $q=2$, arrivals landing right at a quantum boundary enter the queue before the preempted job is requeued. Shrinking the quantum improves responsiveness at the cost of extra switching overhead, while making it huge reduces RR to FCFS for shorter bursts. As a classic guideline, roughly 80% of CPU bursts should fit inside one quantum so short tasks finish cleanly without heavy switch overhead. Note that RR optimizes fairness and response, not average turnaround.

### Priority scheduling

Priority scheduling always runs the highest-priority ready job (here, **smaller number means higher priority**), either preemptively or non-preemptively, breaking ties with a rule like FCFS or RR.

<!-- diagram:schedule-priority -->

In this preemptive run (`P1=2`, `P2=3`, `P3=1`), P2 waits behind P1 at time 1 while P3 preempts P1 at time 2. If high-priority arrivals never stop, low-priority tasks starve unless mitigated by aging.

### Multilevel Queue scheduling

A Multilevel Queue assigns processes to *fixed* classes (such as interactive vs batch), letting each queue use its own policy (for instance, RR for interactive and FCFS for batch). It also needs an inter-queue rule: strict priority always favors higher queues and can starve lower ones, whereas time-slicing CPU shares across queues avoids that starvation. Its defining trait is fixed queue membership, with no feedback-based migration.

<!-- diagram:queues -->

### Multilevel Feedback Queue (MLFQ) scheduling

MLFQ also maintains multiple priority queues, except tasks *move between queues based on observed behavior*. New jobs start near the top with short quanta and get demoted if they consume their CPU allotment, favoring short and interactive bursts automatically without predicting burst length up front, while longer CPU jobs settle into lower queues with longer quanta.

<!-- diagram:feedback-queues -->

Periodic priority boosts prevent low-queue starvation, and charging cumulative CPU time closes the loophole of yielding right before a quantum expires to stay at the top. Exact parameters vary by OS, so explain the feedback concept first before detailing tuning knobs.

### Scheduling policy comparison

| Policy | Preemptive? | Main selection rule | Main trade-off |
| --- | --- | --- | --- |
| FCFS | No | Arrival order | Simple, but convoy effect |
| SJF | No | Shortest next burst | Good mean waiting under its assumptions; needs estimates |
| SRTF | Yes | Shortest remaining time | Helps short arrivals; switching and starvation risk |
| RR | Yes | Queue rotation with quantum | Fair CPU opportunities; quantum affects overhead |
| Priority | Either | Highest priority | Expresses importance; low priorities can starve |
| Multilevel Queue | Depends on policies | Fixed classes plus interqueue rule | Simple separation, possible queue starvation |
| MLFQ | Usually yes | Priority queues with feedback | Learns behavior; needs demotion/boost rules |

### Interactive scheduling comparison

Use the selector below to compare all policies on the shared nine-unit workload (preemptive priority, lower numbers win). Total timeline length stays nine units because total CPU work never changes.

<!-- diagram:scheduling -->

### Starvation, aging and priority inversion

**Starvation** happens when a runnable task is postponed indefinitely because the scheduler keeps picking other work (unlike deadlock, the rest of the system keeps moving). **Aging** counters starvation by gradually boosting a waiting task's priority over time, as long as scheduling rules let that boost take effect.

**Priority inversion** happens when a high-priority task blocks on a lock held by a low-priority task while a medium-priority task keeps preempting the holder (famously seen on the 1997 Mars Pathfinder mission). **Priority inheritance** temporarily lends the waiter's high priority to the lock holder so it finishes and unlocks quickly, whereas **priority ceiling** protocols prevent inversion up front by tagging each lock with the highest priority of any task that can acquire it.

### Real-world, multicore and real-time scheduling

**Linux CFS and EEVDF:** Linux's Completely Fair Scheduler (CFS) tracked each task's weighted **virtual runtime** (`vruntime`) in a red-black tree and ran the task with the smallest value, so CPU share scaled with `nice` weight. Since Linux 6.6, **EEVDF** (Earliest Eligible Virtual Deadline First) builds on virtual runtime by pairing eligibility with latency-aware virtual deadlines.

**Multicore scheduling:** Symmetric multiprocessing (SMP) commonly gives each core its own run queue to avoid lock contention and preserve cache warmth. **Load balancing** periodically moves tasks across queues (push or pull migration). **Processor affinity** tries to keep a task on the same CPU (soft affinity prefers it; hard affinity pins it) so its L1/L2 caches and NUMA-local memory remain useful.

**Real-time scheduling:** Periodic real-time tasks commonly use **Rate-Monotonic Scheduling (RMS)**, which assigns static priority inversely proportional to task period, or **Earliest Deadline First (EDF)**, which dynamically prioritizes the nearest deadline and can theoretically reach up to 100% single-CPU utilization when deadlines equal periods.

<details class="numerical-practice self-check">
<summary class="practice-toggle"><span class="review-label">Practice · 4 problems</span><span class="review-question">FCFS, SRTF, Round Robin and priority scheduling</span></summary>

Use one CPU and integer time units. Each process has one CPU burst and no I/O. Context switches take no time. Break ties by arrival time, then by process ID.

Before you open each solution, draw a Gantt chart. Calculate the completion, turnaround, waiting and response times for each process.

<section class="schedule-problem">

#### Problem 1: FCFS

| Process | Arrival | Burst |
| --- | --- | --- |
| P1 | 0 | 4 |
| P2 | 1 | 3 |
| P3 | 2 | 1 |

Find the schedule and average waiting and turnaround times.

<details class="self-check schedule-answer"><summary class="practice-toggle">Show FCFS worked solution</summary>

<div data-schedule="0 P1 4 P2 7 P3 8"></div>

| Process | Completion | Turnaround | Waiting | Response |
| --- | --- | --- | --- | --- |
| P1 | 4 | 4 | 0 | 0 |
| P2 | 7 | 6 | 3 | 3 |
| P3 | 8 | 6 | 5 | 5 |

For P2, $T=7-1=6$ and $W=6-3=3$. Average waiting is $8/3\approx2.67$. Average turnaround is $16/3\approx5.33$.

</details>

</section>

<section class="schedule-problem">

#### Problem 2: SRTF

| Process | Arrival | Burst |
| --- | --- | --- |
| P1 | 0 | 7 |
| P2 | 2 | 4 |
| P3 | 4 | 1 |

Use preemptive SRTF. Find every preemption and the average waiting time.

<details class="self-check schedule-answer"><summary class="practice-toggle">Show SRTF worked solution</summary>

<div data-schedule="0 P1 2 P2 4 P3 5 P2 7 P1 12"></div>

At time 2, P1 has 5 units left, so P2's 4 wins. At time 4, P2 has 2 left, so P3's 1 wins.

| Process | Completion | Turnaround | Waiting | Response |
| --- | --- | --- | --- | --- |
| P1 | 12 | 12 | 5 | 0 |
| P2 | 7 | 5 | 1 | 0 |
| P3 | 5 | 1 | 0 | 0 |

Average waiting is $(5+1+0)/3=2$. All first responses are zero here, even though P1 waits after being preempted.

</details>

</section>

<section class="schedule-problem">

#### Problem 3: Round Robin

| Process | Arrival | Burst |
| --- | --- | --- |
| P1 | 0 | 5 |
| P2 | 0 | 3 |
| P3 | 0 | 1 |

Use $q=2$ and initial queue P1, P2, P3. Find the schedule and average response and waiting times.

<details class="self-check schedule-answer"><summary class="practice-toggle">Show Round Robin worked solution</summary>

<div data-schedule="0 P1 2 P2 4 P3 5 P1 7 P2 8 P1 9"></div>

| Process | Completion | Turnaround | Waiting | Response |
| --- | --- | --- | --- | --- |
| P1 | 9 | 9 | 4 | 0 |
| P2 | 8 | 8 | 5 | 2 |
| P3 | 5 | 5 | 4 | 4 |

Average response is $(0+2+4)/3=2$. Average waiting is $13/3\approx4.33$. P2's arrival is zero in this question, unlike the shared interactive example.

</details>

</section>

<section class="schedule-problem">

#### Problem 4: Preemptive priority scheduling

| Process | Arrival | Burst | Priority |
| --- | --- | --- | --- |
| P1 | 0 | 6 | 3 |
| P2 | 1 | 3 | 1 |
| P3 | 2 | 2 | 2 |

Smaller priority numbers mean higher priority. Find the Gantt chart, each waiting time and average turnaround time.

<details class="self-check schedule-answer"><summary class="practice-toggle">Show Priority worked solution</summary>

<div data-schedule="0 P1 1 P2 4 P3 6 P1 11"></div>

P2 preempts P1 at time 1. P3 does not preempt P2, but outranks P1 when P2 finishes.

| Process | Completion | Turnaround | Waiting | Response |
| --- | --- | --- | --- | --- |
| P1 | 11 | 11 | 5 | 0 |
| P2 | 4 | 3 | 0 | 0 |
| P3 | 6 | 4 | 2 | 2 |

Average turnaround is $(11+3+4)/3=6$. Average waiting is $7/3\approx2.33$. If a problem supplies switching overhead, insert those intervals before calculating completion times.

</details>
</section>
</details>

<details><summary>Check your understanding: why can waiting time be nonzero when response time is zero?</summary><p>Because response time measures only the delay before a task's *first* turn on the CPU. If it starts right on arrival and is later preempted, its response time stays 0 while waiting time accumulates every interval spent back in the ready queue.</p></details>

Sources: [OSTEP scheduling](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf), [OSTEP MLFQ](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-mlfq.pdf), [UIC CPU scheduling](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/5_CPU_Scheduling.html).
