import { test, expect } from "@playwright/test";
import {
  references,
  replacementTrace,
  translate,
  scheduleMetrics,
  schedules,
  type Policy,
} from "../src/lib/models";

test("FIFO reproduces Belady’s anomaly; recency and optimal policies do not", () => {
  const faults = (capacity: number, policy: Policy) =>
    replacementTrace(references, capacity, policy).at(-1)!.faults;
  expect(faults(3, "FIFO")).toBe(9);
  expect(faults(4, "FIFO")).toBe(10);
  expect(faults(3, "LRU")).toBe(10);
  expect(faults(4, "LRU")).toBe(8);
  expect(faults(3, "Optimal")).toBe(7);
  expect(faults(4, "Optimal")).toBe(6);
});

test("page replacement preserves residency and accounting invariants for all policies", () => {
  for (const policy of ["FIFO", "LRU", "Optimal", "Clock"] as Policy[]) {
    for (const capacity of [1, 3, 4, 6]) {
      let previous: (number | null)[] = Array(capacity).fill(null),
        faults = 0;
      for (const step of replacementTrace(references, capacity, policy)) {
        expect(step.hit).toBe(previous.includes(step.page));
        expect(step.faults).toBe(faults + (step.hit ? 0 : 1));
        expect(step.frames).toContain(step.page);
        expect(new Set(step.frames.filter((p) => p !== null)).size).toBe(
          step.frames.filter((p) => p !== null).length,
        );
        expect(step.frames).toHaveLength(capacity);
        expect(step.hand).toBeGreaterThanOrEqual(0);
        expect(step.hand).toBeLessThan(capacity);
        previous = step.frames;
        faults = step.faults;
      }
    }
  }
});

test("LRU and FIFO distinguish recency from insertion time", () => {
  const refs = [1, 2, 3, 1, 4, 2];
  const fifo = replacementTrace(refs, 3, "FIFO"),
    lru = replacementTrace(refs, 3, "LRU");
  expect(fifo[4].evicted).toBe(1);
  expect(lru[4].evicted).toBe(2);
  expect(fifo[5].hit).toBe(true);
  expect(lru[5].hit).toBe(false);
});

test("Clock gives referenced pages a second chance and advances its hand", () => {
  const trace = replacementTrace([1, 2, 3, 1, 4], 3, "Clock");
  expect(trace[3].hit).toBe(true);
  expect(trace[3].hand).toBe(0);
  expect(trace[4].evicted).toBe(1);
  expect(trace[4].bits).toEqual([1, 0, 0]);
  expect(trace[4].hand).toBe(1);
});

test("translation keeps all twelve offset bits, including boundary addresses", () => {
  expect(translate("2ABC", 9)).toEqual({
    address: 10940,
    page: 2,
    offset: 2748,
    physical: 39612,
  });
  expect(translate("0xFFFF", 255)?.physical).toBe(0xfffff);
  expect(translate("0000", 0)?.physical).toBe(0);
  expect(translate("FFFF", 0)?.offset).toBe(4095);
  for (const bad of ["", "hello", "-1", "10000", "12.3"])
    expect(translate(bad, 9)).toBeNull();
  for (const bad of [-1, 256, 1.5, NaN])
    expect(translate("ABCD", bad)).toBeNull();
});

test("schedules respect arrivals, bursts and independently calculated metrics", () => {
  for (const policy of ["FCFS", "SRTF", "RR"] as const) {
    const metrics = scheduleMetrics(policy);
    expect(schedules[policy][0][1]).toBe(0);
    expect(schedules[policy].at(-1)![2]).toBe(9);
    for (const [i, job] of [
      { id: "P1", arrival: 0, burst: 5 },
      { id: "P2", arrival: 1, burst: 3 },
      { id: "P3", arrival: 2, burst: 1 },
    ].entries()) {
      const segments = schedules[policy].filter((s) => s[0] === job.id);
      expect(segments.reduce((sum, s) => sum + s[2] - s[1], 0)).toBe(job.burst);
      expect(segments.every((s) => s[1] >= job.arrival)).toBe(true);
      expect(metrics[i].turnaround).toBe(metrics[i].completion - job.arrival);
      expect(metrics[i].waiting).toBe(metrics[i].turnaround - job.burst);
    }
  }
  expect(scheduleMetrics("FCFS").map((m) => m.waiting)).toEqual([0, 4, 6]);
  expect(scheduleMetrics("SRTF").map((m) => m.waiting)).toEqual([4, 1, 0]);
  expect(scheduleMetrics("RR").map((m) => m.response)).toEqual([0, 1, 2]);
});
