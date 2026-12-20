import {
  schedules,
  scheduleMetrics,
  translate,
  type SchedulePolicy,
} from "../lib/models";

import { $, all, setText } from "./reading";

const scheduling = $("[data-lab=scheduling]");
$<HTMLSelectElement>("[data-policy]", scheduling).addEventListener(
  "change",
  (event) => {
    const policy = (event.target as HTMLSelectElement).value as SchedulePolicy;
    const timeline = $("[data-timeline]", scheduling);
    timeline.replaceChildren();
    schedules[policy].forEach(([id, start, end]) => {
      const block = document.createElement("div");
      block.className = `time-block job-${id.slice(1)}`;
      block.style.flex = String(end - start);
      const b = document.createElement("b"),
        s = document.createElement("small");
      b.textContent = id;
      s.textContent = `${start}-${end}`;
      block.append(b, s);
      timeline.append(block);
    });
    const metrics = scheduleMetrics(policy),
      container = $("[data-metrics]", scheduling);
    container.replaceChildren();
    (["waiting", "response", "turnaround"] as const).forEach((key) => {
      const span = document.createElement("span"),
        b = document.createElement("b");
      span.textContent = `Mean ${key} `;
      b.textContent = (
        metrics.reduce((sum, m) => sum + m[key], 0) / metrics.length
      ).toFixed(2);
      span.append(b);
      container.append(span);
    });
    const explanations = {
      SJF: "SJF runs the shortest available burst without preempting it.",
      Priority:
        "Preemptive Priority uses P1=2, P2=3, P3=1; smaller numbers win. P3 preempts P1 at time 2.",
      FCFS: "FCFS runs each job to completion in arrival order.",
      SRTF: "SRTF preempts P1 at time 1, then P2 at time 2, to serve the shortest remaining job.",
      RR: "Round Robin rotates at q=2. Arrivals at a quantum boundary enter before requeued work.",
    };
    setText(
      scheduling,
      "[data-status]",
      `${explanations[policy]} No I/O or switch overhead.`,
    );
  },
);

const deadlock = $("[data-lab=deadlock]");
$("[data-toggle]", deadlock).addEventListener("click", () => {
  const button = $<HTMLButtonElement>("[data-toggle]", deadlock),
    ordered = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(ordered));
  button.textContent = ordered
    ? "Return to circular wait"
    : "Compare ordered acquisition";
  $<SVGPathElement>("[data-edge=request]", deadlock).setAttribute(
    "d",
    ordered ? "M370 100H280" : "M280 100H370",
  );
  $<SVGPathElement>("[data-edge=assignment]", deadlock).style.visibility =
    ordered ? "hidden" : "visible";
  setText(
    deadlock,
    "[data-edge-label=request]",
    ordered ? "assigned" : "requests",
  );
  setText(deadlock, "[data-edge-label=assignment]", ordered ? "" : "assigned");
  setText(
    deadlock,
    "[data-cycle-label]",
    ordered ? "P2 requests R1; holds nothing" : "requests R1",
  );
  $("svg", deadlock).setAttribute(
    "aria-label",
    ordered
      ? "Ordered acquisition: P1 holds R1 and R2; P2 waits for R1 while holding nothing. No cycle."
      : "Deadlock: R1 assigned to P1, P1 requests R2, R2 assigned to P2, P2 requests R1",
  );
  setText(
    deadlock,
    "[data-status]",
    ordered
      ? "Both processes acquire R1 before R2. P1 holds both and can finish; P2 waits without holding R2. Circular wait is prevented."
      : "One instance of R1 and R2. Each process holds one resource and waits for the other: a deadlock.",
  );
});

const translation = $("[data-lab=translation]");
function renderTranslation() {
  const address = $<HTMLInputElement>("[data-address]", translation),
    frame = $<HTMLInputElement>("[data-frame]", translation);
  const result = translate(address.value, Number(frame.value));
  address.setAttribute(
    "aria-invalid",
    String(!/^(?:0x)?[\da-f]{1,4}$/i.test(address.value.trim())),
  );
  frame.setAttribute(
    "aria-invalid",
    String(!frame.validity.valid || frame.value === ""),
  );
  if (!result || !frame.validity.valid || frame.value === "") {
    setText(
      translation,
      "[data-status]",
      "Enter a hexadecimal address from 0 to FFFF and an integer frame from 0 to 255.",
    );
    setText(translation, "[data-physical]", "-");
    return;
  }
  const hex = (n: number) => n.toString(16).toUpperCase();
  setText(
    translation,
    "[data-virtual]",
    `0x${hex(result.page)} | ${hex(result.offset).padStart(3, "0")}`,
  );
  setText(
    translation,
    "[data-mapping]",
    `Page ${result.page} → frame ${frame.value}`,
  );
  setText(translation, "[data-physical]", `0x${hex(result.physical)}`);
  setText(
    translation,
    "[data-status]",
    `Offset 0x${hex(result.offset).padStart(3, "0")} (${result.offset}) is unchanged. ${frame.value} × 4096 + ${result.offset} = ${result.physical}.`,
  );
}
all("input", translation).forEach((input) =>
  input.addEventListener("input", renderTranslation),
);

// With scripts unavailable, diagrams keep their static initial state and captions.
document.documentElement.classList.add("enhanced");
