import {
  simulateSchedule,
  type SchedulingPolicy,
  type Segment,
} from "./teaching";
export type Policy = "FIFO" | "LRU" | "Optimal" | "Clock";
export const references = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
export interface PageStep {
  page: number;
  frames: (number | null)[];
  bits: number[];
  hand: number;
  hit: boolean;
  faults: number;
  slot: number;
  evicted: number | null;
}

/** Deterministic classroom model. Empty slots fill from index zero. */
export function replacementTrace(
  refs: number[],
  capacity: number,
  policy: Policy,
): PageStep[] {
  if (!Number.isInteger(capacity) || capacity < 1)
    throw new Error("Frame count must be positive.");
  const frames: (number | null)[] = Array(capacity).fill(null);
  const bits = Array<number>(capacity).fill(0);
  const lastUsed = Array<number>(capacity).fill(-1);
  let hand = 0,
    faults = 0;
  return refs.map((page, index) => {
    let slot = frames.indexOf(page);
    const hit = slot !== -1;
    let evicted: number | null = null;
    if (!hit) {
      faults++;
      slot = frames.indexOf(null);
      if (slot === -1) {
        if (policy === "FIFO" || policy === "Clock") {
          if (policy === "Clock")
            while (bits[hand] === 1) {
              bits[hand] = 0;
              hand = (hand + 1) % capacity;
            }
          slot = hand;
        } else if (policy === "LRU")
          slot = lastUsed.indexOf(Math.min(...lastUsed));
        else {
          const distances = frames.map((p) => {
            const next = refs.indexOf(p!, index + 1);
            return next === -1 ? Infinity : next;
          });
          slot = distances.indexOf(Math.max(...distances));
        }
      }
      evicted = frames[slot];
      frames[slot] = page;
      if (policy === "FIFO" || policy === "Clock") hand = (slot + 1) % capacity;
    }
    bits[slot] = 1;
    lastUsed[slot] = index;
    return {
      page,
      frames: [...frames],
      bits: [...bits],
      hand,
      hit,
      faults,
      slot,
      evicted,
    };
  });
}

export const jobs = [
  { id: "P1", arrival: 0, burst: 5, priority: 2 },
  { id: "P2", arrival: 1, burst: 3, priority: 3 },
  { id: "P3", arrival: 2, burst: 1, priority: 1 },
];
export type SchedulePolicy = SchedulingPolicy;
export const schedules = Object.fromEntries(
  (["FCFS", "SJF", "SRTF", "RR", "Priority"] as const).map((policy) => [
    policy,
    simulateSchedule(jobs, policy),
  ]),
) as Record<SchedulePolicy, Segment[]>;
export function scheduleMetrics(policy: SchedulePolicy) {
  return jobs.map((job) => {
    const slots = schedules[policy].filter((slot) => slot[0] === job.id);
    const completion = slots.at(-1)![2];
    return {
      id: job.id,
      completion,
      turnaround: completion - job.arrival,
      waiting: completion - job.arrival - job.burst,
      response: slots[0][1] - job.arrival,
    };
  });
}

export function translate(hex: string, frame: number) {
  if (
    !/^(?:0x)?[\da-f]{1,4}$/i.test(hex.trim()) ||
    !Number.isInteger(frame) ||
    frame < 0 ||
    frame > 255
  )
    return null;
  const address = parseInt(hex, 16);
  return {
    address,
    page: Math.floor(address / 4096),
    offset: address % 4096,
    physical: frame * 4096 + (address % 4096),
  };
}
