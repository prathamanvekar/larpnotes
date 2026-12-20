import { test, expect } from "@playwright/test";
import {
  simulateSchedule,
  bankerSafety,
  diskRoute,
  diskMovement,
  memoryFit,
  philosopherTrace,
  type SchedulingPolicy,
  type DiskPolicy,
} from "../src/lib/teaching";
import { replacementTrace } from "../src/lib/models";

test("four numerical practice solutions have independently checked schedules and metrics", () => {
  const exercises: {
    policy: SchedulingPolicy;
    jobs: { id: string; arrival: number; burst: number; priority?: number }[];
    completion: number[];
    waiting: number[];
    response: number[];
  }[] = [
    {
      policy: "FCFS",
      jobs: [
        { id: "P1", arrival: 0, burst: 4 },
        { id: "P2", arrival: 1, burst: 3 },
        { id: "P3", arrival: 2, burst: 1 },
      ],
      completion: [4, 7, 8],
      waiting: [0, 3, 5],
      response: [0, 3, 5],
    },
    {
      policy: "SRTF",
      jobs: [
        { id: "P1", arrival: 0, burst: 7 },
        { id: "P2", arrival: 2, burst: 4 },
        { id: "P3", arrival: 4, burst: 1 },
      ],
      completion: [12, 7, 5],
      waiting: [5, 1, 0],
      response: [0, 0, 0],
    },
    {
      policy: "RR",
      jobs: [
        { id: "P1", arrival: 0, burst: 5 },
        { id: "P2", arrival: 0, burst: 3 },
        { id: "P3", arrival: 0, burst: 1 },
      ],
      completion: [9, 8, 5],
      waiting: [4, 5, 4],
      response: [0, 2, 4],
    },
    {
      policy: "Priority",
      jobs: [
        { id: "P1", arrival: 0, burst: 6, priority: 3 },
        { id: "P2", arrival: 1, burst: 3, priority: 1 },
        { id: "P3", arrival: 2, burst: 2, priority: 2 },
      ],
      completion: [11, 4, 6],
      waiting: [5, 0, 2],
      response: [0, 0, 2],
    },
  ];
  for (const exercise of exercises) {
    const schedule = simulateSchedule(exercise.jobs, exercise.policy);
    for (const [i, job] of exercise.jobs.entries()) {
      const slices = schedule.filter((s) => s[0] === job.id),
        completion = slices.at(-1)![2];
      expect(completion).toBe(exercise.completion[i]);
      expect(completion - job.arrival - job.burst).toBe(exercise.waiting[i]);
      expect(slices[0][1] - job.arrival).toBe(exercise.response[i]);
      expect(slices.reduce((sum, s) => sum + s[2] - s[1], 0)).toBe(job.burst);
    }
  }
});

test("scheduler handles idle time, arrival boundaries, SJF and equal-priority non-preemption", () => {
  expect(simulateSchedule([{ id: "A", arrival: 2, burst: 1 }], "FCFS")).toEqual(
    [
      ["Idle", 0, 2],
      ["A", 2, 3],
    ],
  );
  const jobs = [
    { id: "P1", arrival: 0, burst: 5, priority: 2 },
    { id: "P2", arrival: 1, burst: 3, priority: 3 },
    { id: "P3", arrival: 2, burst: 1, priority: 1 },
  ];
  expect(simulateSchedule(jobs, "SJF")).toEqual([
    ["P1", 0, 5],
    ["P3", 5, 6],
    ["P2", 6, 9],
  ]);
  expect(simulateSchedule(jobs, "Priority")).toEqual([
    ["P1", 0, 2],
    ["P3", 2, 3],
    ["P1", 3, 6],
    ["P2", 6, 9],
  ]);
  expect(
    simulateSchedule(
      [
        { id: "A", arrival: 0, burst: 3, priority: 1 },
        { id: "B", arrival: 1, burst: 1, priority: 1 },
      ],
      "Priority",
    ),
  ).toEqual([
    ["A", 0, 3],
    ["B", 3, 4],
  ]);
});

test("Banker safety recycles allocations and rejects the unsafe trial", () => {
  const original = bankerSafety([3], [[3], [2], [2]], [[7], [4], [5]]);
  expect(original).toEqual({
    safe: true,
    sequence: [1, 0, 2],
    workHistory: [[3], [5], [8], [10]],
  });
  expect(bankerSafety([1], [[5], [2], [2]], [[7], [4], [5]]).safe).toBe(false);
  const multi = bankerSafety(
    [3, 3, 2],
    [
      [0, 1, 0],
      [2, 0, 0],
      [3, 0, 2],
      [2, 1, 1],
      [0, 0, 2],
    ],
    [
      [7, 5, 3],
      [3, 2, 2],
      [9, 0, 2],
      [2, 2, 2],
      [4, 3, 3],
    ],
  );
  expect(multi.safe).toBe(true);
  expect(multi.workHistory.at(-1)).toEqual([10, 5, 7]);
});

test("disk paths count physical wraps and stop after the final request", () => {
  const totals: Record<DiskPolicy, number> = {
    FCFS: 120,
    SSTF: 120,
    SCAN: 138,
    "C-SCAN": 168,
    LOOK: 120,
    "C-LOOK": 130,
  };
  for (const [policy, total] of Object.entries(totals)) {
    const route = diskRoute(policy as DiskPolicy);
    expect(diskMovement(route)).toBe(total);
    expect(
      route
        .filter((s) => s.kind === "request")
        .map((s) => s.cylinder)
        .sort((a, b) => a - b),
    ).toEqual([10, 20, 80, 90]);
  }
});

test("fragmentation and corrected FIFO/LRU short example match the explanations", () => {
  expect(memoryFit(200, "First Fit").fits).toBe(false);
  expect(memoryFit(200, "Paging")).toMatchObject({
    fits: true,
    frames: 4,
    waste: 0,
  });
  expect(memoryFit(175, "Paging")).toMatchObject({
    fits: true,
    frames: 4,
    waste: 25,
  });
  expect(memoryFit(425, "Paging").fits).toBe(false);
  expect(replacementTrace([1, 2, 3, 1, 4, 2], 3, "FIFO").at(-1)!.faults).toBe(
    4,
  );
  expect(replacementTrace([1, 2, 3, 1, 4, 2], 3, "LRU").at(-1)!.faults).toBe(5);
});

test("ordered philosopher trace never double-owns forks and all participants finish", () => {
  const naive = philosopherTrace(false),
    ordered = philosopherTrace(true);
  expect(naive.at(-1)!.owners).toEqual([0, 1, 2, 3, 4]);
  expect(naive.at(-1)!.states.every((s) => s === "Waiting for neighbor")).toBe(
    true,
  );
  expect(ordered.at(-1)!.states.every((s) => s === "Finished")).toBe(true);
  expect(ordered.at(-1)!.owners).toEqual([null, null, null, null, null]);
  expect(ordered[16].message).toContain("lower-numbered F0");
});

test("numerical disclosure, formulas and theme-aware syntax highlighting render", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  const practice = page.locator(".numerical-practice");
  await expect(practice).not.toHaveAttribute("open");
  await practice.locator(":scope > summary").click();
  await expect(practice.locator("h4")).toHaveCount(4);
  await expect(practice.locator(".review-arrow")).toHaveCount(5);
  const problems = practice.locator(".schedule-problem");
  for (const [index, end] of [8, 12, 9, 11].entries()) {
    const problem = problems.nth(index);
    const toggle = problem.locator("summary");
    await toggle.click();
    await expect(problem.getByRole("img", {name: /^Gantt chart/})).toBeVisible();
    await expect(problem.locator(".schedule-chart > small")).toHaveText(String(end));
    await toggle.click();
  }
  await practice
    .getByText("Show FCFS worked solution", { exact: true })
    .click();
  await expect(practice.locator(".katex").first()).toBeVisible();
  await expect(page.locator(".katex-error")).toHaveCount(0);
  await expect(page.locator(".chapter-reading-time")).toHaveCount(0);
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (t) => (document.documentElement.dataset.theme = t),
      theme,
    );
    const colors = await page
      .locator("[data-chapter=processes] pre span[style]")
      .evaluateAll((nodes) => [
        ...new Set(nodes.map((n) => getComputedStyle(n).color)),
      ]);
    expect(colors.length).toBeGreaterThan(2);
  }
  const schedule = page.locator("[data-lab=scheduling]");
  await schedule.getByLabel("CPU scheduling policy").selectOption("Priority");
  await expect(schedule.locator("[data-status]")).toContainText(
    "P3 preempts P1",
  );
});

test("removed synchronization panels leave the explanations available", async ({page})=>{
  await page.goto('/operating-systems/');
  await expect(page.locator('[data-teaching=buffer], [data-teaching=readers]')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Producer-consumer problem',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Readers-writers problem',exact:true})).toBeVisible();
});

test("philosophers, Banker, memory, page faults and disk controls work", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  const philosophers = page.locator("[data-teaching=philosophers]");
  for (let i = 0; i < 6; i++)
    await philosophers.getByRole("button", { name: "Next transition" }).click();
  await expect(philosophers.locator("[data-status]")).toContainText("Deadlock");
  await philosophers
    .getByLabel("Dining philosophers acquisition rule")
    .selectOption("ordered");
  for (let i = 0; i < 20; i++)
    await philosophers.getByRole("button", { name: "Next transition" }).click();
  await expect(
    philosophers.locator("[data-philosopher-statuses]"),
  ).not.toContainText("Waiting");
  const banker = page.locator("[data-teaching=banker]");
  for (let i = 0; i < 3; i++)
    await banker
      .getByRole("button", { name: "Finish an eligible process" })
      .click();
  await expect(banker.locator("[data-work]")).toHaveText("Work = 10");
  await banker.getByLabel("Banker allocation scenario").selectOption("unsafe");
  await expect(banker.locator("[data-status]")).toContainText("Unsafe trial");
  const memory = page.locator("[data-teaching=memory]");
  await memory.getByLabel("Memory placement policy").selectOption("Paging");
  await memory.getByLabel("Request size (KiB)").fill("175");
  await expect(memory.locator("[data-status]")).toContainText("25 KiB");
  const fault=page.locator('[data-motion="page-fault"]');
  await fault.locator('select').selectOption('absent');
  await expect(fault.locator('svg')).toContainText('Disk');
  const disk=page.locator('[data-motion="disk-scheduling"]');
  for(const [policy,total] of [['C-SCAN',168],['C-LOOK',130],['SCAN',138]] as const) {
    await disk.locator('select').selectOption(policy);
    await expect(disk.locator('svg')).toContainText(`${total} cylinders`);
  }
});
