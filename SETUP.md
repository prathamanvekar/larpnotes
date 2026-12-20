# Setting up larpnotes

larpnotes is a static Astro site. You only need Node.js, npm and a browser to run it locally. Some checks for the examples require additional tools.

## Run locally

Use a Node.js version supported by the installed Astro release. The project was tested with Node.js 26.13.1. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro, usually [http://localhost:4321](http://localhost:4321).

## Build and preview

```sh
npm run check
npm run build
npm run preview
```

Astro writes the site to `dist/`. Serve that directory over HTTP on a static host. The site requires no database, server adapter, account or secrets. For a subdirectory deployment, set `base` in `astro.config.mjs` and rebuild.

## Run tests

Run `npm run build` after changing the source. The tests use the existing production build. Playwright starts its own preview server and uses a local installation of Google Chrome. If you use Playwright-managed Chromium, remove the `channel: "chrome"` setting in `playwright.config.ts`.

```sh
npm test
npm run verify:independence
```

The independence check builds an isolated copy without the `knowledge/` directory and verifies all five subject routes.

The following checks cover examples in both editions. Run each one separately after installing its prerequisites. The OOP check uses a C++17 compiler (`g++` by default, configurable with `CXX`). The DBMS check requires a disposable PostgreSQL 15 server. Follow the [database setup instructions](docs/DBMS-COVERAGE.md) first. The DSA check uses Python.

```sh
npm run verify:oop
npm run verify:dbms
npm run verify:dsa
```

## Reading editions

Edit the website notes in `src/content/`. The [offline edition](knowledge/README.md) opens in Obsidian or any Markdown reader. The two editions are independent. Apply corrections to both when needed.

The Operating Systems notes use `src/content/os/` and `src/data/module.ts` for chapter content, order, IDs and labels. `src/components/Diagram.astro` renders figures and selects the interactive labs. `src/components/TeachingLab.astro` and `src/scripts/teaching.ts` handle the labs and scheduling timelines. Their models live in `src/lib/models.ts` and `src/lib/teaching.ts`.

See the [OS coverage map](docs/COVERAGE.md) and [verification notes](docs/VERIFICATION.md) for sources, checks and limitations.

## Extend the module

To add an OS chapter, author a website Markdown file and register it in `src/data/module.ts`. Chapter headings are rendered by the page; use `###` for subheadings inside chapter content. Keep heading slugs unique across the page. The build derives navigation from these headings.

Place `<!-- diagram:process -->`, `<!-- diagram:process-seven -->`, `<!-- diagram:scheduling -->`, `<!-- diagram:race -->`, `<!-- diagram:deadlock -->`, `<!-- diagram:translation -->`, `<!-- diagram:replacement -->` or `<!-- diagram:address-space -->` at the desired reading position. These are trusted, local editorial markers, expanded into Astro components during the build. Do not insert duplicate interactive figure types on one page without giving their IDs and controllers separate scopes.

For future subjects, create a new content folder, metadata module and route. The contents component accepts chapter/headings props; the typography and figure components can be reused. The root is the subject entry point; OS notes retain their own /operating-systems/ route. Import only the subject's relevant controllers when creating another module rather than assuming every OS lab exists on that page.

## Interaction and accessibility

Search with `/` or the search button; results include paragraph text, not just headings. Escape closes search. Tab navigates its results. Chapter links work without JavaScript. The right index tracks headings on desktop; mobile uses an expandable index. Theme preference persists locally where storage is available. Print notes expands retrieval answers for printing. With scripts disabled, controls are hidden and the complete article, static figures, tables and worked examples remain available.

There are no estimated revision times. Core algorithms have individual explanations and examples; advanced context is shorter or in optional disclosures. Sources link to the original textbooks/university notes and Linux documentation at each chapter. The examples distinguish simplified classroom models from Linux-specific behavior.

## Code and mathematics

Astro uses the official unified Markdown processor with remark-math and rehype-katex. Mathematical expressions use standard dollar delimiters in each edition. KaTeX renders at build time with locally bundled fonts; there is no client-side math service. Shiki uses the custom larpnotes-light and larpnotes-dark themes from src/themes/syntax.mjs, and CSS follows the selected theme. C, C++, Python and SQL fences are highlighted; plain text fences intentionally remain neutral for diagrams and timelines.

## Typography

Google Sans is self-hosted for headings, body text, navigation, controls and diagram labels. Normal and italic variable fonts cover weights 400-700, with Latin and Latin Extended subsets downloaded from Google Fonts. The SIL Open Font License is retained at public/fonts/google-sans/OFL.txt. Code/data retain their technical monospace treatment and mathematical expressions retain KaTeX fonts.

## Home and navigation

Register subjects in `src/data/subjects.ts`. The home page lists Data Structures and Algorithms first. An entry without a route appears as coming soon. Old root links with heading fragments redirect to the Operating Systems page.

Shared navigation, search and Focus mode live in `src/scripts/reading.ts`. The OS entry point in `src/scripts/main.ts` loads this shared behavior and initializes the OS labs. Theme controls use `ThemeInit.astro`, `ThemeSwitch.astro` and `src/scripts/theme.ts`. Shared layout, typography and print styles live in `src/styles/global.css`.

## Computer Networks

The eight chapters at `/computer-networks/` use `src/content/cn/` and `src/data/networks.ts`. The [offline edition](knowledge/computer-networks/README.md) has its own chapter files.

`src/components/NetworkFigure.astro` renders protocol traces and numerical exercises. `src/lib/networks.ts` contains the subnet, delay, Hamming and textbook RSA models. The page loads `src/scripts/networks.ts` and `src/styles/networks.css` alongside the shared reader. See [Computer Networks coverage](docs/NETWORKS-COVERAGE.md) for sources and verification.

## Object-Oriented Programming

The eight C++17 chapters at `/object-oriented-programming/` use `src/content/oop/`. The website loads the scene provider when an animated figure needs it. The OOP verifier compiles the examples in the website and [offline edition](knowledge/object-oriented-programming/README.md) with strict warnings and checks their output. See [OOP coverage](docs/OOP-COVERAGE.md) for details.

## Database Management Systems

The nine PostgreSQL chapters at `/database-management-systems/` use `src/content/dbms/` and `src/data/dbms.ts`. Chapter 3 defines the schema for the SQL examples. The DBMS verifier checks SQL blocks and expected query results in the website and [offline edition](knowledge/database-management-systems/README.md). See [DBMS coverage](docs/DBMS-COVERAGE.md) for the database configuration and verification procedure.

## Data Structures and Algorithms

The 27 Python chapters at `/data-structures-and-algorithms/` use `src/content/dsa/`. The DSA verifier checks Python examples in the website and [offline edition](knowledge/data-structures-and-algorithms/README.md) against reference results.

After editing examples that supply animation data, run `npm run record:dsa`. It regenerates the per-figure JSON files in `public/dsa/` and the build archive in `src/data/dsa-traces.json` from the website edition. Figures load their traces as they enter the viewport. See [DSA coverage](docs/DSA-COVERAGE.md) for details.
