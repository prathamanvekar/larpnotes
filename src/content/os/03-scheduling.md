**CPU scheduling** is the operating system's decision about which ready process or thread should use a CPU next. The scheduler selects the work. The dispatcher switches execution to the selected work. A policy can give priority to short completion times, fast interactive response, fairness or deadlines. High CPU utilization alone does not guarantee good response time.

### Scheduler roles and performance criteria

The **long-term scheduler** admits jobs and controls how much work enters the system. The **short-term scheduler** selects ready work for CPU execution. A **medium-term scheduler** suspends and resumes processes, classically to manage memory through swapping. These are useful textbook roles, not necessarily three separate components in a modern OS.

**CPU utilization** is the fraction of time the CPU is busy; **throughput** is completed work per unit time. A policy also balances turnaround, waiting, response, fairness and deadlines. Improving one measure can worsen another, so state the workload's goal before selecting the best algorithm.

### CPU-bound and I/O-bound workloads

**CPU-bound** work spends most of its time computing, typically with long CPU bursts. **I/O-bound** work has short CPU bursts between longer device/event waits. This describes the current bottleneck, not a permanent property of a program. A mix lets one job compute while another waits for I/O.

### Arrival time, burst time and scheduling metrics

**Arrival time** is the time at which a process becomes available to the scheduler. A process arriving at time 3 cannot run at time 0, even if its burst is short. **CPU burst time** is the CPU service a process needs before it finishes or next waits for I/O. It excludes time spent in the ready queue. In numerical exercises with one burst per process, it is the total CPU service required.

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

For example, if a process arrives at 2, first runs at 4, needs 3 CPU units and completes at 9, then $T=7$, $W=4$ and $R=2$. With intervening I/O, subtract blocked time as well as CPU time when deriving ready-queue waiting time. Preemption affects waiting and completion, but does not reset the first response time.

**Preemptive scheduling** can take the CPU away from a running process. **Non-preemptive scheduling** lets it continue until it finishes its CPU burst or blocks. The following small timelines all use P1 $(A=0,B=5)$, P2 $(1,3)$ and P3 $(2,1)$, with no I/O or switching cost.

### First Come First Served (FCFS)

FCFS serves the ready queue in arrival order. Once a process starts its CPU burst, it keeps the CPU until that burst ends or it blocks, so FCFS is non-preemptive. New arrivals join the back of the queue. It is simple and respects queue order, but a short job cannot pass a long one already ahead of it.

<!-- diagram:schedule-fcfs -->

Here, P2 and P3 wait for P1's five-unit burst. This illustrates the **convoy effect**: many short or I/O-bound jobs are delayed behind a long CPU-bound job. Delaying those short bursts can also leave devices underused.

### Shortest Job First (SJF)

SJF chooses the ready process with the shortest next CPU burst. It is non-preemptive: once chosen, the process finishes its burst even if a shorter job arrives. At time 0 only P1 is ready, so SJF must start P1. At time 5, P3 is shorter than P2 and runs next.

<!-- diagram:schedule-sjf -->

SJF minimizes average waiting time when all jobs arrive together and their CPU bursts are known. A steady stream of short jobs can starve a long job.

Schedulers can estimate the next burst from the previous estimate and the latest measurement. With equal weights, an estimate of 8 ms and a measured burst of 4 ms give a new estimate of 6 ms. A larger weight on the measurement makes the estimate respond faster to changes.

### Shortest Remaining Time First (SRTF)

SRTF is the preemptive version of SJF. Whenever a new job arrives, compare its burst with the running job's **remaining** time. Preempt only when another ready job has a smaller remaining requirement, using the stated tie rule if they are equal.

<!-- diagram:schedule-srtf -->

P2 preempts P1 at time 1 because 3 is less than P1's remaining 4. P3 then preempts P2 at time 2 because 1 is less than P2's remaining 2. SRTF often helps short jobs finish promptly, but needs burst estimates and may introduce frequent context switches. Long jobs can still starve.

### Round Robin (RR)

Round Robin gives each ready process at most one **time quantum**, then moves unfinished work to the back of the queue. A process that finishes or blocks before its quantum ends gives up the CPU early. This makes RR preemptive and shares CPU opportunities across the queue.

<!-- diagram:schedule-rr -->

The example uses $q=2$. Arrivals at a quantum boundary enter the queue before the preempted job is requeued. A small quantum improves responsiveness but increases switching overhead. A very large quantum makes RR behave like FCFS for bursts shorter than that quantum. RR does not try to minimize average turnaround time.

### Priority scheduling

Priority scheduling runs the highest-priority ready process. State the numeric convention: in these notes, a **smaller priority number means higher priority**. A priority scheduler can be non-preemptive, or preempt a running process when higher-priority work arrives. Equal-priority jobs usually need a secondary rule such as FCFS or RR.

<!-- diagram:schedule-priority -->

This example is preemptive, with priorities P1=2, P2=3 and P3=1. P2 does not preempt P1 at time 1; P3 does at time 2. Low-priority work can starve if higher-priority work keeps arriving. Aging is one way to address this.

### Multilevel Queue scheduling

A Multilevel Queue scheduler divides work into fixed classes, such as interactive and batch jobs. Each queue can have its own policy: interactive work might use RR and batch work FCFS. Processes normally remain in their assigned queue.

The scheduler must also choose **between queues**. Strict priority always serves a higher queue first and can starve lower queues. Allocating a share of CPU time to each queue avoids that particular strict-priority problem. The key idea is fixed classification, not feedback-based movement.

<!-- diagram:queues -->

### Multilevel Feedback Queue (MLFQ) scheduling

MLFQ also has several priority queues, but processes **move between them based on observed behavior**. A typical policy starts new work near the top, gives short turns there, and demotes work that consumes its CPU allotment. This favors short and interactive bursts without knowing their length in advance. Lower queues can use longer quanta for sustained CPU work.

<!-- diagram:feedback-queues -->

Periodic boosts help work in low queues make progress. Charging cumulative CPU usage prevents a job from avoiding movement to a lower-priority queue by yielding just before each turn expires. The exact rules differ between implementations. Explain the feedback idea before listing implementation details. Unlike Multilevel Queue, queue membership is not fixed.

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

Use the selector to compare these policies on the shared workload. Priority is preemptive. Smaller numbers win. The timeline length is nine CPU units with every policy because the total CPU work does not change.

<!-- diagram:scheduling -->

### Starvation, aging and priority inversion

**Starvation** is indefinite postponement of a process that could make progress because the scheduler or resource policy repeatedly favors other work. The system continues running, but that process may wait without a useful bound. For example, a low-priority ready process may never run while higher-priority jobs keep arriving. This differs from deadlock, where a set of participants cannot proceed because they are waiting on one another.

**Aging** gradually improves a waiting process's effective priority so it eventually competes with work that previously outranked it. For instance, a scheduler might improve priority after each waiting interval. Aging reduces starvation only if the scheduling and admission rules let the increased priority take effect. It is not a claim that all policies are automatically fair.

**Priority inversion** occurs when high-priority work waits for a lock held by low-priority work while medium-priority work delays the holder. **Priority inheritance** temporarily raises the lock holder's effective priority so it can run and release the resource. Inheritance addresses this dependency, while aging addresses prolonged waiting more generally.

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

<details><summary>Check your understanding: why can waiting time be nonzero when response time is zero?</summary><p>A process can start immediately on arrival, giving zero first-response delay, then wait after preemption. Response counts only the delay before its first execution. Waiting includes every interval spent in the ready queue.</p></details>

Sources: [OSTEP scheduling](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf), [OSTEP MLFQ](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-mlfq.pdf), [UIC CPU scheduling](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/5_CPU_Scheduling.html).
