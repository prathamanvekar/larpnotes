import {
  bankerSafety,
  memoryFit,
  philosopherTrace,
} from "../lib/teaching";

const all = <T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
) => Array.from(root.querySelectorAll<T>(selector));
for (const lab of all<HTMLElement>("[data-teaching]")) {
  const q = <T extends Element = HTMLElement>(selector: string) =>
    lab.querySelector<T>(selector)!;
  const text = (selector: string, value: string) => {
    q(selector).textContent = value;
  };
  const status = (value: string) => text("[data-status]", value);
  const on = (selector: string, fn: () => void) =>
    q(selector).addEventListener("click", fn);
  if (lab.dataset.teaching === "philosophers") {
    let step = 0;
    const render = () => {
      const trace = philosopherTrace(
          q<HTMLSelectElement>("[data-mode]").value === "ordered",
        ),
        current = trace[step - 1];
      all("[data-philosopher]", lab).forEach((node, i) =>
        node.classList.toggle("current", current?.states[i] === "Eating"),
      );
      all("[data-fork]", lab).forEach((node, i) => {
        const fork = (i + 1) % 5;
        node.textContent = `F${fork}: ${current?.owners[fork] === null || !current ? "free" : `P${current.owners[fork]}`}`;
      });
      q("[data-philosopher-statuses]").replaceChildren(
        ...Array.from({ length: 5 }, (_, i) => {
          const span = document.createElement("span");
          span.textContent = `P${i}: ${current?.states[i] ?? "Thinking"}`;
          return span;
        }),
      );
      text("[data-step-count]", `${step} / ${trace.length}`);
      q<HTMLButtonElement>("[data-step]").disabled = step === trace.length;
      status(
        current?.message ??
          "No forks are held. Step through acquisition; compare naive and global-order rules.",
      );
    };
    on("[data-step]", () => {
      step++;
      render();
    });
    on("[data-reset]", () => {
      step = 0;
      render();
    });
    q("[data-mode]").addEventListener("change", () => {
      step = 0;
      render();
    });
  }
  if (lab.dataset.teaching === "banker") {
    let step = 0;
    const render = () => {
      const trial = q<HTMLSelectElement>("[data-mode]").value === "unsafe",
        allocation = trial ? [[5], [2], [2]] : [[3], [2], [2]],
        maximum = [[7], [4], [5]],
        test = bankerSafety([trial ? 1 : 3], allocation, maximum),
        work = test.workHistory[step][0],
        finished = test.sequence.slice(0, step);
      text("[data-work]", `Work = ${work}`);
      text(
        "[data-history]",
        test.workHistory
          .slice(0, step + 1)
          .map((w) => w[0])
          .join(" → "),
      );
      q("[data-banker-rows]").replaceChildren(
        ...allocation.map((a, i) => {
          const row = document.createElement("tr"),
            need = maximum[i][0] - a[0];
          for (const value of [
            `P${i}`,
            a[0],
            need,
            finished.includes(i)
              ? "Finished"
              : need <= work
                ? "Can finish"
                : "Wait",
          ]) {
            const cell = document.createElement("td");
            cell.textContent = String(value);
            row.append(cell);
          }
          return row;
        }),
      );
      q<HTMLButtonElement>("[data-step]").disabled =
        step === test.sequence.length;
      status(
        !test.safe
          ? "Unsafe trial: Work=1, but remaining Needs are 2, 2 and 3. No process is guaranteed to finish. Roll back this grant; unsafe does not prove present deadlock."
          : step === 3
            ? "Safe sequence P1 → P0 → P2 finishes all processes. Work now equals the ten resource units."
            : step
              ? `P${test.sequence[step - 1]} hypothetically finished and returned its Allocation. Use the larger Work budget for the next process.`
              : "Work starts at Available=3. P1 is the first eligible process in this scan.",
      );
    };
    on("[data-step]", () => {
      step++;
      render();
    });
    on("[data-reset]", () => {
      step = 0;
      render();
    });
    q("[data-mode]").addEventListener("change", () => {
      step = 0;
      render();
    });
  }
  if (lab.dataset.teaching === "memory") {
    const render = () => {
      const input = q<HTMLInputElement>("[data-request]"),
        request = Number(input.value),
        policy = q<HTMLSelectElement>("[data-policy]").value;
      if (!input.validity.valid || !input.value) {
        input.setAttribute("aria-invalid", "true");
        status("Enter a request from 25 to 450 KiB in steps of 25.");
        return;
      }
      input.removeAttribute("aria-invalid");
      const result = memoryFit(request, policy),
        paging = policy === "Paging";
      q<HTMLElement>("[data-holes]").hidden = paging;
      q<HTMLElement>("[data-memory-frames]").hidden = !paging;
      all("[data-holes] > div", lab).forEach((node, i) =>
        node.classList.toggle("occupied", result.fits && result.hole === i),
      );
      all("[data-memory-frames] > span", lab).forEach((node, i) =>
        node.classList.toggle("occupied", result.fits && i < result.frames),
      );
      status(
        paging
          ? result.fits
            ? `${request} KiB needs ${result.frames} frames of 50 KiB, placed across separate holes. Internal unused space in the allocation: ${result.waste} KiB.`
            : "The request needs more than the eight free frames. Paging cannot create additional physical capacity."
          : result.fits
            ? `${policy} would select hole ${result.hole + 1}. Allocate ${request} KiB there; the remaining hole space stays free.`
            : `No single hole fits ${request} KiB. This is external fragmentation, even though total free memory is 400 KiB.`,
      );
    };
    q("[data-request]").addEventListener("input", render);
    q("[data-policy]").addEventListener("change", render);
  }
}
