export const $ = <T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
) => root.querySelector<T>(selector)!;
export const all = <T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
) => Array.from(root.querySelectorAll<T>(selector));
export const setText = (root: ParentNode, selector: string, text: string) => {
  $(selector, root).textContent = text;
};

// Shared active heading for desktop and mobile navigation.
const headings = all<HTMLElement>("main h2[id], main h3[id]");
const tocLinks = all<HTMLAnchorElement>("[data-toc]");
const rail = $(".contents-rail");
const chapterList = $(".contents", rail);
const railToggle = $<HTMLButtonElement>(".rail-toggle", rail);
const quietMotion = matchMedia("(prefers-reduced-motion: reduce)");
const sectionKey = "larpnotes-section:" + location.pathname.replace(/\/$/, "");
function saved(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function remember(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch {}
}
let lastHeading = "";
let saveTimer = 0;
const resumeHeadings = all<HTMLElement>("#notes :is(h2,h3,h4,h5,h6)[id]");
const resumeOffset = 110;
for (const heading of resumeHeadings) {
  const name = heading.textContent!.trim();
  const link = document.createElement("a");
  link.className = "copy-heading";
  link.href = "#" + encodeURIComponent(heading.id);
  link.title = "Copy link";
  link.setAttribute("aria-label", "Copy link to " + name);
  heading.setAttribute("aria-label", name);
  link.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M10 14l4-4m-6 1-2 2a4 4 0 0 0 6 6l3-3m1-3 2-2a4 4 0 0 0-6-6L9 8"/><path d="m5 12 4 4L19 6"/></svg>';
  let timer = 0;
  link.addEventListener("click", async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = new URL(location.pathname, location.origin);
    url.hash = link.hash;
    try {
      await navigator.clipboard.writeText(url.href);
      link.classList.add("copied");
      link.setAttribute("aria-label", "Link copied");
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        link.classList.remove("copied");
        link.setAttribute("aria-label", "Copy link to " + name);
      }, 1600);
    } catch { window.prompt("Copy this link", url.href); }
  });
  heading.append(link);
}
function readingBlock() {
  const main = $("#notes").getBoundingClientRect();
  const y = Math.min(150, innerHeight / 3);
  // In a paragraph gap, anchor the next visible block before falling back to the heading.
  for (const offset of [0, 12, 24, 40, 60]) {
    const point = document.elementFromPoint(main.left + main.width / 2, y + offset);
    const block = point?.closest<HTMLElement>(".prose > :is(p,pre,figure,ul,ol,table,details,h3,h4), #notes h2");
    if (block) return block;
  }
  return document.getElementById(lastHeading);
}
function saveSection() {
  clearTimeout(saveTimer);
  let section = "";
  if (scrollY >= 5) {
    for (const heading of resumeHeadings) {
      if (!heading.getClientRects().length) continue;
      if (heading.getBoundingClientRect().top > resumeOffset + 1) break;
      section = heading.id;
    }
  }
  remember(sectionKey, section);
}
addEventListener("pagehide", saveSection);
const rows = all("[data-toc]", chapterList).map(link => ({ link, value: 0, target: 0 }));
let selectedChapter = "";
let pointerY: number | null = null;
let frame = 0;
let previousTime = 0;

// One clock keeps the text, ticks and strokes together across refresh rates.
function animateIndex(now: number) {
  const elapsed = Math.max(0, Math.min(50, now - previousTime));
  const blend = quietMotion.matches ? 1 : 1 - Math.exp(-elapsed / 90);
  previousTime = now;
  frame = 0;
  let moving = false;
  for (const row of rows) {
    if (row.value === row.target) continue;
    row.value += (row.target - row.value) * blend;
    if (Math.abs(row.value - row.target) < .0015) row.value = row.target;
    else moving = true;
    row.link.style.setProperty("--effect", row.value.toFixed(4));
  }
  if (moving) frame = requestAnimationFrame(animateIndex);
}

function updateIndex() {
  for (const row of rows) {
    const { link } = row;
    if (link.dataset.toc === selectedChapter || link.matches(":focus-visible")) {
      row.target = 1;
    } else if (pointerY === null || quietMotion.matches) {
      row.target = Number(pointerY !== null && link.matches(":hover"));
    } else {
      const rect = link.getBoundingClientRect();
      const distance = Math.abs(pointerY - rect.top - rect.height / 2);
      const p = Math.max(0, 1 - distance / 100);
      row.target = p * p * (3 - 2 * p);
    }
  }
  if (!frame) {
    previousTime = performance.now();
    frame = requestAnimationFrame(animateIndex);
  }
}
function clearPointer() {
  pointerY = null;
  updateIndex();
}
chapterList.addEventListener("pointermove", event => {
  if (event.pointerType === "touch") return;
  pointerY = event.clientY;
  updateIndex();
});
chapterList.addEventListener("pointerleave", clearPointer);
chapterList.addEventListener("scroll", () => {
  if (pointerY !== null) updateIndex();
});
chapterList.addEventListener("focusin", updateIndex);
chapterList.addEventListener("focusout", updateIndex);
quietMotion.addEventListener("change", updateIndex);

function revealHeading() {
  const target = chapterList.querySelector<HTMLElement>("[aria-current]");
  if (!target?.getClientRects().length) return;
  const bounds = chapterList.getBoundingClientRect();
  const row = target.getBoundingClientRect();
  const margin = Math.min(54, bounds.height / 5);
  const delta = row.top < bounds.top + margin
    ? row.top - bounds.top - margin
    : Math.max(0, row.bottom - bounds.bottom + margin);
  if (delta) {
    const jump = quietMotion.matches || Math.abs(delta) > bounds.height;
    chapterList.scrollBy({ top: delta, behavior: jump ? "instant" : "smooth" });
  }
}
let ticking = false;
let headingIndex = 0;
function updateReading() {
  ticking = false;
  // Start at the last heading, but read live positions so layout changes are respected.
  const cutoff = 165;
  while (headingIndex > 0 && headings[headingIndex].getBoundingClientRect().top > cutoff) {
    headingIndex--;
  }
  while (headingIndex + 1 < headings.length &&
         headings[headingIndex + 1].getBoundingClientRect().top <= cutoff) {
    headingIndex++;
  }
  const current = headings[headingIndex];
  if (lastHeading === current.id) return;
  lastHeading = current.id;
  const chapter =
    current.closest<HTMLElement>("[data-chapter]")?.dataset.chapter ??
    "practical";
  if (chapter === selectedChapter) return;
  selectedChapter = chapter;
  for (const link of tocLinks) {
    const active = link.dataset.toc === chapter;
    link.parentElement?.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  updateIndex();
  revealHeading();
}
addEventListener(
  "scroll",
  () => {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveSection, 350);
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateReading);
    }
  },
  { passive: true },
);
function refreshReading() {
  updateReading();
  revealHeading();
}
addEventListener("resize", refreshReading);
document.fonts.ready.then(refreshReading);
chapterList.id = "chapter-index";
let closeTimer = 0;
function setRailOpen(open: boolean) {
  clearTimeout(closeTimer);
  if (open === rail.classList.contains("is-open")) return;
  rail.classList.toggle("is-open", open);
  railToggle.setAttribute("aria-expanded", String(open));
  if (open) revealHeading();
  else clearPointer();
}
rail.addEventListener("pointerenter", event => {
  if (event.pointerType !== "touch") setRailOpen(true);
});
rail.addEventListener("pointerleave", () => {
  if (!rail.querySelector(":focus-visible")) closeTimer = window.setTimeout(() => setRailOpen(false), 130);
});
railToggle.addEventListener("click", event => {
  setRailOpen(event.detail && matchMedia("(hover:hover)").matches ? true : !rail.classList.contains("is-open"));
});
chapterList.addEventListener("focusin", () => setRailOpen(true));
rail.addEventListener("focusout", event => {
  if (!rail.contains(event.relatedTarget as Node | null)) setRailOpen(false);
});
document.addEventListener("pointerdown", event => {
  if (!rail.contains(event.target as Node)) setRailOpen(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && rail.classList.contains("is-open")) {
    if (rail.contains(document.activeElement)) railToggle.focus({preventScroll:true});
    setRailOpen(false);
  }
});

function showResumeToast() {
  const toast = document.createElement("div");
  toast.className = "resume-toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
    <path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5L5 21Z"/>
    <path d="m9 9 2 2 4-4" stroke-linecap="round"/>
  </svg>`;
  document.body.append(toast);
  const dismiss = () => {
    removeEventListener("pagehide", dismiss);
    toast.remove();
  };
  addEventListener("pagehide", dismiss, { once: true });
  requestAnimationFrame(() => {
    toast.append("Resumed where you left off");
    toast.classList.add("is-visible");
    window.setTimeout(() => {
      toast.classList.remove("is-visible");
      window.setTimeout(dismiss, 250);
    }, 3000);
  });
}
const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
async function resumeSection() {
  try {
    if (location.hash || scrollY || navigation?.type !== "navigate") return;
    const section = saved(sectionKey);
    const target = resumeHeadings.find(heading => heading.id === section);
    if (!target) return;
    await document.fonts.ready;
    if (scrollY || location.hash || !target.getClientRects().length) return;
    window.scrollBy({top: target.getBoundingClientRect().top - resumeOffset, behavior: "instant"});
    refreshReading();
    if (scrollY > 0) showResumeToast();
  } finally {
    document.documentElement.removeAttribute("data-resuming");
  }
}
void resumeSection();
updateReading();

let jumpMotion: Animation | undefined;
function jumpTo(top: number) {
  jumpMotion?.cancel();
  const direction = Math.sign(top - scrollY);
  const distance = Math.abs(scrollY - top);
  const nearby = distance < Math.min(innerHeight * .75, 580);
  window.scrollTo({top, behavior: nearby && !quietMotion.matches ? "smooth" : "instant"});
  if (!nearby && !quietMotion.matches) {
    jumpMotion = $("#notes").animate([
      {transform: `translateY(${direction * 9}px)`}, {transform: "none"},
    ], {duration: 185, easing: "cubic-bezier(.2,.75,.25,1)"});
  }
}
document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || link.target || !link.hash) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  if (rail.contains(link)) setRailOpen(false);
  target.setAttribute("tabindex","-1");
  target.focus({preventScroll:true});
  jumpTo(target.id === "notes" ? 0 : scrollY + target.getBoundingClientRect().top - resumeOffset);
});

all<HTMLAnchorElement>(".mobile-contents a").forEach((link) =>
  link.addEventListener("click", () => {
    // Settle the layout before the browser calculates the anchor position.
    const toc = $<HTMLDetailsElement>(".mobile-toc");
    toc.dataset.navigating = "";
    toc.open = false;
    requestAnimationFrame(() => delete toc.dataset.navigating);
  }),
);

// Pre-indexed hierarchical search prioritized by unit title, heading, subheading, then text.
const dialog = $<HTMLDialogElement>(".search-dialog");
const searchInput = $<HTMLInputElement>("#search-input");
const results = $("[data-search-results]");
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2013\u2014\u2212-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

type SearchKind = "unit" | "heading" | "subheading";
interface SearchEntry {
  order: number;
  id: string;
  kind: SearchKind;
  title: string;
  crumb: string;
  text: string;
  unitNorm: string;
  headingNorm: string;
  subNorm: string;
  textNorm: string;
  allNorm: string;
}

const searchIndex: SearchEntry[] = [];
let selectedIndex = -1;

function makeEntry(
  order: number,
  id: string,
  kind: SearchKind,
  title: string,
  crumb: string,
  unitTitle: string,
  headingTitle: string,
  subTitle: string,
): SearchEntry {
  return {
    order,
    id,
    kind,
    title,
    crumb,
    text: "",
    unitNorm: kind === "unit" ? normalize(unitTitle) : "",
    headingNorm: kind === "heading" ? normalize(headingTitle) : "",
    subNorm: kind === "subheading" ? normalize(subTitle) : "",
    textNorm: "",
    allNorm: normalize(`${unitTitle} ${headingTitle} ${subTitle}`),
  };
}

function finalizeEntry(entry: SearchEntry, fallbackText = "") {
  const plain = (entry.text || fallbackText).replace(/\s+/g, " ").trim();
  entry.text = plain;
  entry.textNorm = normalize(plain);
  entry.allNorm = normalize(`${entry.allNorm} ${plain}`);
  searchIndex.push(entry);
}

function ensureSearchIndex() {
  if (searchIndex.length) return;
  let order = 0;
  all("[data-chapter]").forEach((section) => {
    const chapter = $("h2", section).textContent!.trim();
    const unitEntry = makeEntry(
      order++,
      section.dataset.chapter!,
      "unit",
      chapter,
      "Unit",
      chapter,
      "",
      "",
    );
    const chapterHeadings: string[] = [];
    let currentHeading = "";
    let currentHeadingId = section.dataset.chapter!;
    let current: SearchEntry = unitEntry;

    for (const node of all<HTMLElement>(".prose > *", section)) {
      if (node.tagName === "H3") {
        if (current === unitEntry) finalizeEntry(unitEntry);
        else finalizeEntry(current);
        currentHeading = node.textContent!.trim();
        currentHeadingId = node.id || section.dataset.chapter!;
        chapterHeadings.push(currentHeading);
        current = makeEntry(
          order++,
          currentHeadingId,
          "heading",
          currentHeading,
          chapter,
          chapter,
          currentHeading,
          "",
        );
      } else if (node.tagName === "H4") {
        if (current === unitEntry) finalizeEntry(unitEntry);
        else finalizeEntry(current);
        const subTitle = node.textContent!.trim();
        current = makeEntry(
          order++,
          node.id || currentHeadingId,
          "subheading",
          subTitle,
          currentHeading ? `${chapter} · ${currentHeading}` : chapter,
          chapter,
          currentHeading,
          subTitle,
        );
      } else if (!node.matches(".diagram, .plate")) {
        if (node.querySelector(".katex")) {
          const copy = node.cloneNode(true) as HTMLElement;
          copy.querySelectorAll(".katex").forEach(math => {
            math.replaceWith(math.querySelector("annotation")?.textContent?.replaceAll("\\", "") ?? "");
          });
          current.text += " " + copy.textContent;
        } else current.text += " " + node.textContent;
      }
    }
    if (current === unitEntry) {
      finalizeEntry(unitEntry, chapterHeadings.join(" · "));
    } else {
      finalizeEntry(current);
      if (!unitEntry.text && chapterHeadings.length) {
        unitEntry.text = chapterHeadings.join(" · ");
        unitEntry.textNorm = normalize(unitEntry.text);
        unitEntry.allNorm = normalize(`${unitEntry.allNorm} ${unitEntry.text}`);
      }
    }
  });
}

function fieldMatchBonus(field: string, query: string, tokens: string[]) {
  let bonus = 0;
  if (field === query) bonus += 500;
  else if (field.startsWith(query)) bonus += 200;
  else if (field.includes(query)) bonus += 100;
  const pos = field.indexOf(tokens[0]);
  if (pos >= 0) bonus += Math.max(0, 50 - pos * 0.5);
  return bonus;
}

function scoreEntry(item: SearchEntry, query: string, tokens: string[]): number {
  for (const t of tokens) {
    if (!item.allNorm.includes(t)) return 0;
  }
  const allIn = (field: string) => !!field && tokens.every((t) => field.includes(t));
  if (allIn(item.unitNorm)) return 1_000_000 + fieldMatchBonus(item.unitNorm, query, tokens);
  if (allIn(item.headingNorm)) return 100_000 + fieldMatchBonus(item.headingNorm, query, tokens);
  if (allIn(item.subNorm)) return 10_000 + fieldMatchBonus(item.subNorm, query, tokens);

  let score = 1_000;
  for (const t of tokens) {
    if (item.unitNorm.includes(t)) score += 200;
    else if (item.headingNorm.includes(t)) score += 80;
    else if (item.subNorm.includes(t)) score += 30;
  }
  if (item.textNorm.includes(query)) score += 60;
  return score;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function appendHighlighted(target: Element, text: string, tokens: string[]) {
  if (!text) return;
  const unique = [...new Set(tokens.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!unique.length) {
    target.textContent = text;
    return;
  }
  const pattern = new RegExp(
    `(${unique.map((t) => escapeRe(t).replace(/\s+/g, "[\\s\\u2013\\u2014\\u2212-]+")).join("|")})`,
    "gi",
  );
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0;
    if (idx > last) target.append(document.createTextNode(text.slice(last, idx)));
    const mark = document.createElement("mark");
    mark.textContent = match[0];
    target.append(mark);
    last = idx + match[0].length;
  }
  if (last < text.length) target.append(document.createTextNode(text.slice(last)));
}

function buildSnippet(text: string, tokens: string[], query: string): string {
  if (!text) return "";
  const textNorm = normalize(text);
  let pos = textNorm.indexOf(query);
  if (pos < 0) pos = tokens.map((t) => textNorm.indexOf(t)).find((i) => i >= 0) ?? -1;
  let start = pos > 45 ? pos - 45 : 0;
  if (start > 0) {
    const ws = text.indexOf(" ", start);
    if (ws >= 0 && ws - start < 20) start = ws + 1;
  }
  const end = Math.min(text.length, start + 155);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

function updateSelection(next: number, scroll = true) {
  const links = all<HTMLAnchorElement>("[data-search-results] a");
  if (!links.length || next < 0) {
    selectedIndex = -1;
    links.forEach((a) => a.classList.remove("is-selected"));
    return;
  }
  selectedIndex = ((next % links.length) + links.length) % links.length;
  links.forEach((a, i) => {
    const active = i === selectedIndex;
    a.classList.toggle("is-selected", active);
    if (active && scroll) a.scrollIntoView({ block: "nearest" });
  });
}

function navigateToTarget(id: string) {
  dialog.close();
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    target?.setAttribute("tabindex", "-1");
    target?.focus({ preventScroll: true });
  });
}

const expansions = new Map(Object.entries({
  bfs: "breadth first search", dfs: "depth first search", dp: "dynamic programming",
  bst: "binary search tree", lca: "lowest common ancestor", mst: "minimum spanning tree",
  sjf: "shortest job first", lru: "least recently used", fcfs: "first come first served",
  srtf: "shortest remaining time first", rr: "round robin", tlb: "translation lookaside buffer",
  pcb: "process control block", cpu: "central processing unit", fifo: "first in first out",
  acid: "atomicity consistency isolation durability", fd: "functional dependency",
  bcnf: "boyce codd normal form", pk: "primary key", fk: "foreign key",
  dns: "domain name system", tcp: "transmission control protocol", udp: "user datagram protocol",
  arp: "address resolution protocol", http: "hypertext transfer protocol",
  oop: "object oriented programming", raii: "resource acquisition is initialization",
  srp: "single responsibility principle", lsp: "liskov substitution principle",
  dip: "dependency inversion principle", isp: "interface segregation principle", ocp: "open closed principle",
}));
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) return oneEdit(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

function search() {
  ensureSearchIndex();
  const query = normalize(searchInput.value);
  results.replaceChildren();
  selectedIndex = -1;
  if (!query) {
    setText(document, "[data-search-status]", "");
    return;
  }
  const variants = new Set([query]);
  for (const [short, full] of expansions) {
    if (query.split(" ").includes(short)) variants.add(query.replace(new RegExp("\\b" + short + "\\b"), full));
    if (query.includes(full) && short.length > 2) variants.add(query.replace(full, short));
  }
  const searches = Array.from(variants, phrase => ({ phrase, words: phrase.split(" ") }));
  const tokens = query.split(" ");
  const scored: { item: SearchEntry; score: number }[] = [];
  for (const item of searchIndex) {
    let score = 0;
    const title = normalize(item.title);
    for (const { phrase, words } of searches) {
      const rank = scoreEntry(item, phrase, words);
      if (rank) {
        const direct = title === phrase || title.startsWith(phrase + " (");
        score = Math.max(score, rank + (direct ? 2_000_000 : 0));
      }
    }
    if (score < 10_000 && tokens.some(t => t.length >= 5)) {
      const words = title.split(/[^a-z0-9]+/);
      if (tokens.every(t => title.includes(t) || (t.length >= 5 && words.some(w => oneEdit(t, w))))) {
        score = 5000 + fieldMatchBonus(title, query, tokens);
      }
    }
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.order - b.item.order);

  setText(
    document,
    "[data-search-status]",
    scored.length
      ? `${scored.length} matching sections${scored.length > 12 ? " · showing the first 12" : ""}.`
      : dialog.dataset.searchEmpty ?? "No matching concepts. Try a shorter term, such as “page” or “mutex”.",
  );
  const frag = document.createDocumentFragment();
  scored.slice(0, 12).forEach(({ item }, idx) => {
    const li = document.createElement("li"),
      a = document.createElement("a"),
      title = document.createElement("strong"),
      crumb = document.createElement("small"),
      snippet = document.createElement("p");
    a.href = `#${item.id}`;
    if (idx === 0) {
      selectedIndex = 0;
      a.classList.add("is-selected");
    }
    appendHighlighted(crumb, item.crumb, tokens);
    appendHighlighted(title, item.title, tokens);
    appendHighlighted(snippet, buildSnippet(item.text, tokens, query), tokens);
    a.append(crumb, title, snippet);
    a.addEventListener("click", () => navigateToTarget(item.id));
    li.append(a);
    frag.append(li);
  });
  results.append(frag);
}

function openSearch() {
  ensureSearchIndex();
  dialog.showModal();
  searchInput.focus();
  searchInput.select();
}
const searchTrigger = $<HTMLButtonElement>("[data-search-open]");
searchTrigger.addEventListener("click", openSearch);
results.addEventListener("pointerover", (event) => {
  const link = (event.target as Element).closest("a");
  if (!link) return;
  const links = all<HTMLAnchorElement>("[data-search-results] a");
  const idx = links.indexOf(link);
  if (idx >= 0 && idx !== selectedIndex) updateSelection(idx, false);
});
results.addEventListener("focusin", (event) => {
  const link = (event.target as Element).closest("a");
  if (!link) return;
  const links = all<HTMLAnchorElement>("[data-search-results] a");
  const idx = links.indexOf(link);
  if (idx >= 0 && idx !== selectedIndex) updateSelection(idx, false);
});
$("[data-search-close]").addEventListener("click", () => dialog.close());
searchInput.addEventListener("input", search);
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    updateSelection(selectedIndex < 0 ? 0 : selectedIndex + 1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    updateSelection(selectedIndex <= 0 ? -1 : selectedIndex - 1);
  } else if (event.key === "Enter" && selectedIndex >= 0) {
    const link = all<HTMLAnchorElement>("[data-search-results] a")[selectedIndex];
    if (link) {
      event.preventDefault();
      link.click();
    }
  }
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  }
});
addEventListener(
  "keydown",
  (event) => {
    if (event.key === "Escape" && dialog.open) {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
    if (!(event.metaKey || event.ctrlKey)) return;

    const key = event.key.toLowerCase();
    if (key === "k" && !dialog.open) {
      event.preventDefault();
      openSearch();
      return;
    }
    if (key === "f") {
      // Pressing Ctrl/Cmd+F again while the search box is focused yields to the browser's built-in find bar.
      if (dialog.open && document.activeElement === searchInput && !event.repeat) {
        dialog.close();
        return;
      }
      event.preventDefault();
      if (!dialog.open) {
        openSearch();
      } else {
        searchInput.focus();
        searchInput.select();
      }
    }
  },
  { capture: true },
);
all<HTMLTableElement>(".prose table").forEach((table) => {
  table.tabIndex = 0;
  table.setAttribute(
    "aria-label",
    "Reference table; scroll horizontally if needed",
  );
});
all<HTMLElement>(".prose pre").forEach((pre) => {
  pre.tabIndex = 0;
  pre.setAttribute("aria-label", "Code example; scroll horizontally if needed");
  const bar = pre.closest(".code-sample")?.querySelector("figcaption");
  if (!bar || !navigator.clipboard?.writeText) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy-code";
  button.title = "Copy code";
  button.setAttribute("aria-label", "Copy code");
  button.innerHTML = `<span role="status"></span>
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">
      <g><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V4a2 2 0 0 0-2-2H5a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2h1"/></g>
      <path d="m4 12 5 5L20 6"/>
    </svg>`;
  const status = button.querySelector("span")!;
  let timer = 0;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent ?? "");
      button.classList.add("copied");
      status.textContent = "Copied";
    } catch {
      button.classList.remove("copied");
      status.textContent = "Couldn’t copy";
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.classList.remove("copied");
      status.textContent = "";
    }, 1600);
  });
  bar.append(button);
});

// Floating precision pill navigation shown only after scrolling past the site header.
const illustrations = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) entry.target.classList.add("in-view");
    else if (!entry.isIntersecting) entry.target.classList.remove("in-view");
  }
}, {threshold: 0});
all(".plate").forEach(figure => illustrations.observe(figure));

const header = document.querySelector<HTMLElement>(".site-header");
const homeAnchor = header?.querySelector<HTMLAnchorElement>(".wordmark");
const headerThemeBtn = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
if (header) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const svgNS = "http://www.w3.org/2000/svg";
  const makeIcon = (paths: string[], cls = "") => {
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.65");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    if (cls) svg.setAttribute("class", cls);
    paths.forEach((d) => {
      const p = document.createElementNS(svgNS, "path");
      p.setAttribute("d", d);
      svg.append(p);
    });
    return svg;
  };

  const nav = document.createElement("nav");
  nav.className = "floating-nav";
  nav.setAttribute("aria-label", "Quick navigation");
  nav.setAttribute("aria-hidden", "true");
  nav.inert = true;

  const homeBtn = document.createElement("a");
  homeBtn.className = "floating-nav-item floating-nav-home";
  homeBtn.href = homeAnchor?.getAttribute("href") || "/";
  homeBtn.setAttribute("aria-label", "Back to home");
  homeBtn.dataset.tip = "Home";
  homeBtn.append(makeIcon(["M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"]));

  const topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "floating-nav-item floating-nav-top";
  topBtn.setAttribute("aria-label", "Back to top");
  topBtn.dataset.tip = "Top";
  topBtn.append(makeIcon(["M12 19V5", "m6 11 6-6 6 6"]));
  topBtn.addEventListener("click", () => {
    jumpTo(0);
  });

  const searchBtn = document.createElement("button");
  searchBtn.type = "button";
  searchBtn.className = "floating-nav-item floating-nav-search";
  searchBtn.setAttribute("aria-label", "Search concepts");
  searchBtn.dataset.tip = "Search";
  searchBtn.append(makeIcon(["M21 21l-5-5", "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0"]));
  searchBtn.addEventListener("click", openSearch);

  const themeBtn = document.createElement("button");
  themeBtn.type = "button";
  themeBtn.className = "floating-nav-item floating-nav-theme";
  const updatePillThemeLabel = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    themeBtn.setAttribute("aria-label", `Toggle ${dark ? "light" : "dark"} mode`);
    themeBtn.dataset.tip = dark ? "Light" : "Dark";
  };
  if (headerThemeBtn?.firstElementChild) {
    themeBtn.append(headerThemeBtn.firstElementChild.cloneNode(true));
  } else {
    themeBtn.append(makeIcon(["M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"]));
  }
  updatePillThemeLabel();
  themeBtn.addEventListener("click", () => {
    headerThemeBtn?.click();
    updatePillThemeLabel();
  });
  new MutationObserver(updatePillThemeLabel).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  const focusButton = (cls: string, exit = false) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = cls;
    button.title = exit ? "Exit Focus (Esc)" : "Focus";
    button.dataset.tip = button.title;
    button.setAttribute("aria-label", exit ? "Exit Focus" : "Focus");
    if (exit) {
      button.append(makeIcon(["M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"]));
    } else {
      button.append(makeIcon([
        "M19.05 9.43a7.5 7.5 0 1 1-4.48-4.48",
      ], "focus-mark"));
    }
    return button;
  };
  const enterFocus = $<HTMLButtonElement>(".focus-entry", header);
  const quickFocus = focusButton("floating-nav-item");
  quickFocus.removeAttribute("title");
  const exitFocus = focusButton("focus-exit", true);
  exitFocus.hidden = true;
  document.body.append(exitFocus);
  nav.append(homeBtn, topBtn, searchBtn, quickFocus, themeBtn);
  document.body.append(nav);

  // Keep the controls stationary. Only the shared highlight travels between them.
  function highlightControls(group: HTMLElement) {
    const highlight = document.createElement("span");
    highlight.className = "nav-highlight";
    highlight.setAttribute("aria-hidden", "true");
    group.append(highlight);
    const controls = all<HTMLElement>(":scope > :is(a,button)", group);
    let current: HTMLElement | undefined;
    const position = () => {
      if (!current) return;
      highlight.style.setProperty("--x", current.offsetLeft + "px");
      highlight.style.width = current.offsetWidth + "px";
    };
    const select = (item?: HTMLElement) => {
      if (current === item) return;
      if (item && !current) {
        current = item;
        position();
        // Set the initial position before enabling travel between siblings.
        void highlight.offsetWidth;
      } else {
        current = item;
        position();
      }
      highlight.classList.toggle("is-active", !!item);
    };
    for (const control of controls) {
      control.addEventListener("pointerenter", event => {
        if (event.pointerType !== "touch") select(control);
      });
      control.addEventListener("focus", () => {
        if (control.matches(":focus-visible")) select(control);
      });
    }
    group.addEventListener("pointerleave", () => select(controls.find(c => c.matches(":focus-visible"))));
    group.addEventListener("focusout", event => {
      if (!group.contains(event.relatedTarget as Node | null)) select();
    });
    new ResizeObserver(position).observe(group);
    return () => select();
  }
  highlightControls($(".header-actions", header));
  const clearHighlight = highlightControls(nav);

  let shown = false;
  const setPillVisible = (visible: boolean) => {
    if (visible === shown) return;
    shown = visible;
    nav.inert = !visible;
    if (visible) {
      nav.removeAttribute("aria-hidden");
      void nav.offsetWidth;
      nav.classList.add("is-visible");
      header.classList.add("is-past");
    } else {
      nav.setAttribute("aria-hidden", "true");
      nav.classList.remove("is-visible");
      header.classList.remove("is-past");
      clearHighlight();
    }
  };

  const notes = $("#notes");
  let motion: Animation | undefined;
  let sidebarReturn: Animation | undefined;
  const switchFocus = (enabled: boolean) => {
    const before = notes.getBoundingClientRect();
    const anchor = readingBlock();
    const top = scrollY > 0 ? anchor?.getBoundingClientRect().top : undefined;
    motion?.cancel();
    sidebarReturn?.cancel();
    rail.style.removeProperty("visibility");
    setRailOpen(false);
    document.body.classList.toggle("reading-focus", enabled);
    exitFocus.hidden = !enabled;
    if (anchor && top !== undefined && scrollY > 0 && anchor.getClientRects().length) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: "instant" });
    }
    setPillVisible(!enabled && header.getBoundingClientRect().bottom <= 8);
    (enabled ? exitFocus : shown ? quickFocus : enterFocus).focus({ preventScroll: true });
    if (!reducedMotion.matches) {
      const after = notes.getBoundingClientRect();
      const duration = 320;
      const easing = "cubic-bezier(.22,.75,.25,1)";
      const dx = before.left - after.left;
      motion = notes.animate([
        { transform: `translate(${dx}px, ${top === undefined ? before.top - after.top : 0}px)` },
        { transform: "none" }
      ], { duration, easing });
      if (!enabled && rail.getClientRects().length) {
        // Reserve the rail immediately, but reveal it only once the notes clear its edge.
        const reveal = () => {
          rail.style.removeProperty("visibility");
          sidebarReturn = rail.animate([{opacity: 0}, {opacity: 1}], {duration: 150, easing});
        };
        if (after.right + dx > rail.getBoundingClientRect().left - 16) {
          rail.style.visibility = "hidden";
          const slide = motion;
          slide.onfinish = () => { if (motion === slide) reveal(); };
        } else {
          reveal();
        }
      }
    }
    requestAnimationFrame(refreshReading);
  };
  const root = document.documentElement;
  let ownsFullscreen = false;
  const leaveFocus = () => {
    switchFocus(false);
    if (ownsFullscreen && document.fullscreenElement === root) {
      void document.exitFullscreen().catch(() => {});
    }
    ownsFullscreen = false;
  };
  enterFocus.onclick = quickFocus.onclick = () => {
    switchFocus(true);
    if (!document.fullscreenEnabled || document.fullscreenElement) return;
    void root.requestFullscreen().then(() => {
      ownsFullscreen = document.fullscreenElement === root;
      if (exitFocus.hidden && ownsFullscreen) void document.exitFullscreen().catch(() => {});
    }).catch(() => {
      // Keep the reading layout available when the browser blocks fullscreen.
    });
  };
  exitFocus.onclick = leaveFocus;
  document.addEventListener("fullscreenchange", () => {
    if (ownsFullscreen && document.fullscreenElement !== root) {
      ownsFullscreen = false;
      if (!exitFocus.hidden) switchFocus(false);
    }
  });
  addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.defaultPrevented && !exitFocus.hidden) leaveFocus();
  });
  new IntersectionObserver(
    (entries) => {
      setPillVisible(exitFocus.hidden && !entries[0].isIntersecting && scrollY > 40);
    },
    { threshold: 0, rootMargin: "-8px 0px 0px 0px" },
  ).observe(header);
}

