# Verification record

Verified locally on 7 December 2026 using Node 26.13.1, Astro 7.4.14 and Google Chrome through Playwright. No hosting deployment was performed.

## Technical accuracy and syllabus coverage

The ten-group editorial audit is in [COVERAGE.md](COVERAGE.md). Both editions were checked against the listed primary textbook/university references and Linux manuals. Linux-specific claims are distinguished from generic teaching models. Source links appear within every chapter, including the offline edition.

Numerical tests independently check:

- FIFO's canonical anomaly: nine faults at three frames, ten at four.
- LRU and Optimal totals on that reference string, plus residency/accounting invariants across all four policies and several capacities.
- FIFO arrival order versus LRU recency, and Clock's reference-bit/hand behavior.
- Virtual translation at zero, maximum supported virtual address/frame, page offsets and invalid input boundaries.
- CPU schedules' burst conservation, arrival constraints, completion/response/waiting/turnaround relationships and the printed example values.

The Banker example was traced manually: Available=3 gives safe Work values 3→5→8→10 in sequence P1,P0,P2; granting P0 two units leaves Work=1 and all Needs above it. Disk head movement was recalculated: LOOK=120, SCAN=138 under the stated final-request convention. Flat page-table size, TLB effective access time and illustrative page-fault effective time were recalculated.

## Website functionality

All **34 tests passed** against the static production build. The suite covers:

- The notes route directly serves ten chapters, twenty figures and ten expandable retrieval questions.
- Every local fragment target exists, IDs are unique, and the initial browser load has no runtime errors or failed asset requests.
- Valid process transitions, disabled impossible transitions and reset.
- Switching CPU policies; lost-update versus mutex traces.
- Page-replacement stepping, run-to-end, frame/policy changes and reset.
- Address validation and ordered-acquisition graph comparison.
- Paragraph-level search, keyboard opening, empty-result handling, result navigation and Escape closing.
- Active contents after anchor navigation and theme persistence across reload.
- Complete article and chapter navigation with JavaScript disabled.

`npm run check` finishes with **zero errors, warnings or hints**. `npm run build` emits a home route and a separate notes route plus local CSS, JavaScript and fonts. No React/Vue/runtime UI framework or content service is used. The client script is a small static bundle before compression.

## Responsive layout and accessibility

Desktop 1440px, mobile 390px and narrow mobile 320px captures were inspected. Tests visit multiple deep chapters and find no document-wide horizontal overflow. Wide tables and SVG diagrams scroll within their own regions; the mobile contents list closes after selecting a chapter.

Automated axe checks report **zero violations** for WCAG A/AA tags in the tested light, dark and mobile open-search states. This is an automated check, not a full accessibility certification. Keyboard focus styles, native links/buttons, semantic labels, reduced motion, live simulator statuses, font fallback, search dialog focus and no-JavaScript article access were also considered in implementation/review.

Readable viewport captures are under `.impeccable/review/`. A single extremely tall Chrome screenshot produced compositing artifacts, so the complete desktop essay was additionally captured as `desktop-segment-01.png` through `desktop-segment-34.png`, with overlap. Those sequential viewport captures are the full-document review evidence. Dedicated process and replacement states cover interactive-panel readability.

## Editorial independence

`npm run verify:independence` builds an isolated copy containing only the website inputs and no knowledge directory. It passes and verifies that all ten chapter sections and six interactive labs are emitted. The original offline notes are neither moved nor read by this check. There are no build/runtime imports from knowledge and no synchronization process.

## Practical limits

- Revision-time estimates have been removed; core explanations are not constrained by a fixed reading budget.
- Linux commands were documented from Linux sources; they were not executed on this Windows host.
- This run used Chrome. Dedicated Firefox, Safari, screen-reader and physical-device testing were not performed.
- The built page is usable offline when served locally; external source links naturally require connectivity. There is no installable PWA/service-worker cache.
- Interactive models intentionally use small, deterministic classroom examples and state their assumptions; they are not simulators of a particular current kernel's scheduling/reclaim implementation.

## Seven-state model update

Added resident versus suspended state definitions, event-completion and activation paths, a classical swapping transition diagram, an offline text diagram, and the distinction from Linux process labels. The figure uses seven labeled nodes and preserves the five-state interactive example. Navbar subtitle removed.

## Content-depth revision checks

Additional tests independently calculate the four exercise schedules, completion/waiting/response metrics, the Priority example, disk movement including circular wraps, Banker safe/unsafe trials, ordered philosopher completion, fragmentation and the corrected FIFO/LRU trace. Browser tests exercise the new labs, nested practice solutions, rendered math, absence of timing labels and multiple syntax-token colors in both themes.

## Heading and typography regression

The page-fault definition is normal paragraph text below the concise Demand paging and page faults heading in both editions. Browser checks verify concise outline entries and consistent computed sizes for chapter headings, section headings, nested headings and body paragraphs, including collapsible sections, at desktop and mobile widths.

## Minimal home and motion checks

The home links to /operating-systems/, notes link back through the wordmark, and theme preference persists across both. Browser checks cover four equal typographic subjects, one published destination and three placeholders, keyboard activation, no-JavaScript navigation and legacy root hash forwarding. Home captures at 1440, 390 and 320px in both themes fit within one viewport and pass automated WCAG A/AA checks. Motion tests enable normal motion, verify the arrow transforms while the hit target stays fixed, check return to rest, and verify no transform/transition under reduced motion.

## Four-subject placeholder checks

All four entries have matching computed typography, foreground/background/border styles and arrow transitions. Activating a planned subject leaves the URL and layout unchanged and announces unavailability. No Computer Networks, OOPs or DBMS routes exist. A growth test adds further entries and verifies natural vertical scrolling without horizontal overflow. All six home captures were refreshed for the equal-weight layout.
