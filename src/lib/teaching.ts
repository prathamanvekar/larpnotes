export interface SchedulingJob {
  id: string;
  arrival: number;
  burst: number;
  priority?: number;
}
export type SchedulingPolicy = "FCFS" | "SJF" | "SRTF" | "RR" | "Priority";
export type Segment = [id: string, start: number, end: number];

/** Integer-time classroom scheduler. Arrivals enter before quantum-expired requeues. */
export function simulateSchedule(
  jobs: SchedulingJob[],
  policy: SchedulingPolicy,
  quantum = 2,
): Segment[] {
  if (
    !Number.isInteger(quantum) ||
    quantum < 1 ||
    jobs.some(
      (j) =>
        !Number.isInteger(j.arrival) ||
        j.arrival < 0 ||
        !Number.isInteger(j.burst) ||
        j.burst < 1,
    )
  )
    throw new Error(
      "Use nonnegative integer arrivals, positive bursts and quantum.",
    );
  const remaining = jobs.map((j) => j.burst),
    queue: number[] = [],
    result: Segment[] = [];
  let time = 0,
    current = -1,
    used = 0;
  while (remaining.some((r) => r > 0)) {
    jobs.forEach((j, i) => {
      if (j.arrival === time) queue.push(i);
    });
    if (policy === "RR") {
      if (current !== -1 && used === quantum) {
        queue.push(current);
        current = -1;
      }
      if (current === -1) {
        current = queue.shift() ?? -1;
        used = 0;
      }
    } else if (current === -1 || policy === "SRTF" || policy === "Priority") {
      const ready = jobs
        .map((_, i) => i)
        .filter((i) => jobs[i].arrival <= time && remaining[i] > 0);
      const score = (i: number) =>
        policy === "SRTF"
          ? remaining[i]
          : policy === "SJF"
            ? jobs[i].burst
            : policy === "Priority"
              ? (jobs[i].priority ?? 0)
              : jobs[i].arrival;
      ready.sort(
        (a, b) =>
          score(a) - score(b) ||
          (a === current ? -1 : b === current ? 1 : 0) ||
          jobs[a].arrival - jobs[b].arrival ||
          a - b,
      );
      current = ready[0] ?? -1;
    }
    const id = current === -1 ? "Idle" : jobs[current].id;
    const previous = result.at(-1);
    if (previous?.[0] === id) previous[2] = time + 1;
    else result.push([id, time, time + 1]);
    if (current !== -1) {
      remaining[current]--;
      used++;
      if (!remaining[current]) {
        current = -1;
        used = 0;
      }
    }
    time++;
  }
  return result;
}

export function bankerSafety(
  available: number[],
  allocation: number[][],
  maximum: number[][],
) {
  const work = [...available],
    workHistory = [[...work]],
    finished = allocation.map(() => false),
    sequence: number[] = [];
  while (sequence.length < allocation.length) {
    const i = allocation.findIndex(
      (row, p) =>
        !finished[p] && row.every((held, r) => maximum[p][r] - held <= work[r]),
    );
    if (i < 0) break;
    finished[i] = true;
    sequence.push(i);
    allocation[i].forEach((held, r) => (work[r] += held));
    workHistory.push([...work]);
  }
  return { safe: finished.every(Boolean), sequence, workHistory };
}

export type DiskPolicy =
  "FCFS" | "SSTF" | "SCAN" | "C-SCAN" | "LOOK" | "C-LOOK";
export interface DiskStop {
  cylinder: number;
  kind: "request" | "turn" | "wrap";
}
export function diskRoute(policy: DiskPolicy): DiskStop[] {
  const requests = [10, 20, 80, 90],
    high = [80, 90],
    low = [10, 20];
  if (policy === "FCFS")
    return requests.map((cylinder) => ({ cylinder, kind: "request" }));
  if (policy === "SSTF") {
    const pending = [...requests],
      route: DiskStop[] = [];
    let head = 50;
    while (pending.length) {
      pending.sort((a, b) => Math.abs(a - head) - Math.abs(b - head) || a - b);
      head = pending.shift()!;
      route.push({ cylinder: head, kind: "request" });
    }
    return route;
  }
  const route: DiskStop[] = high.map((cylinder) => ({
    cylinder,
    kind: "request",
  }));
  if (policy === "SCAN" || policy === "C-SCAN")
    route.push({ cylinder: 99, kind: "turn" });
  if (policy === "C-SCAN") route.push({ cylinder: 0, kind: "wrap" });
  const tail =
    policy === "SCAN" || policy === "LOOK" ? [...low].reverse() : low;
  route.push(
    ...tail.map((cylinder) => ({ cylinder, kind: "request" as const })),
  );
  return route;
}
export function diskMovement(route: DiskStop[], start = 50) {
  return route.reduce(
    (sum, stop, i) =>
      sum + Math.abs(stop.cylinder - (i ? route[i - 1].cylinder : start)),
    0,
  );
}

export interface PhilosopherStep {
  owners: (number | null)[];
  states: string[];
  message: string;
}
export function philosopherTrace(ordered: boolean): PhilosopherStep[] {
  const owners: (number | null)[] = Array(5).fill(null),
    states = Array<string>(5).fill("Thinking"),
    trace: PhilosopherStep[] = [];
  const save = (message: string) =>
    trace.push({ owners: [...owners], states: [...states], message });
  if (!ordered) {
    for (let i = 0; i < 5; i++) {
      owners[i] = i;
      states[i] = "Holds one fork";
      save(`P${i} acquires F${i}.`);
    }
    states.fill("Waiting for neighbor");
    save(
      "Deadlock: each philosopher holds one fork and waits for a fork held by a neighbor.",
    );
  } else {
    for (let i = 0; i < 5; i++) {
      const first = Math.min(i, (i + 1) % 5),
        second = Math.max(i, (i + 1) % 5);
      owners[first] = i;
      states[i] = `Holds F${first}`;
      save(`P${i} acquires lower-numbered F${first}.`);
      owners[second] = i;
      states[i] = "Holds both forks";
      save(`P${i} acquires higher-numbered F${second}.`);
      states[i] = "Eating";
      save(`P${i} can eat; no circular wait forms.`);
      owners[first] = null;
      owners[second] = null;
      states[i] = "Finished";
      save(
        `P${i} releases both forks. Other valid ordered executions can overlap non-neighbors.`,
      );
    }
  }
  return trace;
}

export function memoryFit(request: number, policy: string) {
  const holes = [100, 150, 150];
  if (policy === "Paging")
    return {
      fits: Math.ceil(request / 50) <= 8,
      hole: -1,
      frames: Math.ceil(request / 50),
      waste: Math.ceil(request / 50) * 50 - request,
    };
  const candidates = holes
    .map((size, i) => ({ size, i }))
    .filter((h) => h.size >= request);
  if (policy === "Best Fit")
    candidates.sort((a, b) => a.size - b.size || a.i - b.i);
  if (policy === "Worst Fit")
    candidates.sort((a, b) => b.size - a.size || a.i - b.i);
  return {
    fits: !!candidates.length,
    hole: candidates[0]?.i ?? -1,
    frames: 0,
    waste: 0,
  };
}

export const faultScenarios: Record<string, string[]> = {
  resident: [
    "The CPU accesses a valid page. The TLB has no cached translation.",
    "The page-table walk finds a present, permitted mapping.",
    "Cache the translation in the TLB and perform the access. No page fault occurred.",
  ],
  absent: [
    "The CPU accesses a valid page. The TLB misses.",
    "The page-table entry is not present, so the CPU raises a page-fault exception.",
    "The kernel validates the address and gets a frame, evicting a victim if necessary.",
    "Read this file-backed page from storage. The faulting thread may block; another thread can run.",
    "Update the mapping and translation state. Retry the instruction; the access now succeeds.",
  ],
  invalid: [
    "The CPU attempts an unmapped or prohibited access.",
    "Address translation or permission checking raises a fault.",
    "The kernel rejects the access rather than paging in arbitrary memory; the process may receive an error signal.",
  ],
};
