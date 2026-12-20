# DSA scope, sources and verification

The supplied 27-chapter syllabus is implemented at /data-structures-and-algorithms/. DSA is one of five live notes links and appears first in the subsequently redesigned six-row home index; System Design remains unavailable. Existing subjects retain their routes and content.

## Coverage

| Chapters | Coverage |
| --- | --- |
| 1-3 | Algorithm/data-structure choices; O/Ω/Θ; case and amortized analysis; Python cost model; logarithms/exponents/factorials; Euclid/LCM/primes/sieve/modular arithmetic/combinatorics; bit operators/shifts/masks/XOR/bit counting |
| 4-8 | Dynamic arrays/operations/reversal/rotation/subarrays/subsequences/subsets/matrices/Kadane; string operations/palindromes/anagrams/KMP/Rabin-Karp/Z; eight sorting algorithms with stability/space/case comparisons; linear/binary/bounds/rotated/answer searches; hashing/collisions/chaining/open addressing/linear probing/load/resizing/frequencies |
| 9-13 | Opposite/same/fast-slow pointers; fixed/variable windows and applicability limits; prefix/suffix/difference/XOR/ranges; recursion/base cases/stack/trees/divide-conquer/exponential complexity; backtracking/subsets/permutations/combinations/N-Queens/Sudoku/pruning |
| 14-20 | Singly/doubly/circular lists and operations/reversal/merging/middle/Floyd; stacks/brackets/expressions/monotonic patterns; queues/circular/deque/monotonic queues; binary-tree terminology/types/traversals/height/depth/diameter/balance/LCA/construction; BST operations/validation/predecessor/successor/AVL rotations/red-black overview; heaps/heapify/priority queues/Top-K/median; tries/prefix/autocomplete/bitwise tries |
| 21-24 | Greedy correctness/activity selection/fractional knapsack/Huffman/failure; interval merging/insertion/overlap/meetings/sweep; graph types/representations/BFS/DFS/components/flood fill/cycles/bipartite; DFS/Kahn topological sorting/Dijkstra/Bellman-Ford/Floyd-Warshall/MST/Prim/Kruskal/SCC/DSU/compression/union by size |
| 25-27 | DP state/transition/base cases/memoization/tabulation/space reduction/1D/2D/grid/0-1 and unbounded knapsack/LIS/LCS/edit/partition/stocks; segment/Fenwick construction/queries/updates/comparison; polynomial/exponential/P/NP/reductions/NP-hard/NP-complete |

Optional A*, linear programming and detailed red-black implementation are external links only. No dedicated lessons or figures are included for them.

The heading manifest is docs/DSA-SYLLABUS.json. It records findability, not a proof of factual correctness. Important algorithms have descriptive headings and assumptions, intuition and relevant time/space costs. Some operations are explained as reusable steps rather than complete standalone classes; the module is notes, not a general-purpose algorithm package.

## Editions and implementation

knowledge/data-structures-and-algorithms contains 27 complete chapters with static trace tables and its own README. The website independently owns src/content/dsa. Neither is imported by the other during the website build. The site uses the established reader, Google Sans, syntax palette, theme controls, contents, search and print handling.

Python is the only example language. Code within each chapter executes in order. The numeric BST validator explicitly refers to TreeNode from the preceding chapter. Important Python distinctions include shallow copies, row aliasing, hashability, expected dictionary cost, recursion limits, no tail-call elimination, list/deque differences and the actual memory cost of slices. Two examples explicitly identify their slice overhead rather than claiming constant-space Python code.

`npm run verify:dsa` executes all code blocks in each edition and compares implementations against deterministic small-input oracles. Tests cover all eight sorts, duplicate/negative/empty arrays where supported, search positions, nonempty maximum subarrays, every valid small window width, range sums and exhaustive short binary-alphabet string matches. It checks errors and assertions authored in the snippets as well. This establishes the tested input domain, not correctness for every possible Python object or adversarial large input.

## Practice research

There are 90 chapter practice links across 25 practical chapters, with 3-7 selections per chapter. Fundamentals and Computational Complexity have no forced exercises. The source registry is src/data/dsa-practice.json. All problems use LeetCode's official Easy/Medium/Hard classifications. Each item has a direct canonical problem link and source URL; no invented numeric ratings are used.

The official Top Interview 150 page supplied titles and difficulties for 78 distinct selected problems. Every selected study-plan problem link was opened successfully through the official page. The seven additional distinct problems were checked on official problem pages/search results: Range Sum Query - Immutable, Range Sum Query - Mutable, Count of Smaller Numbers After Self, Subarray Sum Equals K, Sliding Window Maximum, Network Delay Time and Min Cost to Connect All Points. Reused problems appear only where they exercise a different chapter's technique. Raw checking evidence is retained locally under .work/dsa; it is not part of the website. LeetCode's catalogue API returned HTTP 403, so it was not treated as verification evidence.

Selections use the supplied syllabus as their coverage contract and the official study plan as a practical cross-check. Striver's A2Z supports the topic progression. NeetCode's dynamic page was available but did not expose a readable catalogue in the research tool, so it was not used to assert problem metadata. No problem statements or solutions are reproduced.

## Visuals and motion

There are 31 integrated figure groups with 80 scenarios, including all eight sorting algorithms. Array cells, pointers, graph nodes/edges, linked references, trees/heaps, bit rows, intervals, recursion stacks, grids and DP tables show execution state. Most scenarios were recorded from the actual Python functions using scripts/record-dsa-traces.py (`npm run record:dsa`). The recorder reads website content only and writes public per-figure JSON plus a build-only archive. Growth curves use operation-count formulas, and the two-state AVL rotation is an authored structural demonstration. Neither is presented as a benchmark.

The renderer is src/lib/dsa-visuals.ts. DsaFigure.astro supplies the initial state and a static execution transcript. The small controller loads each figure's JSON only when visible, stops timers offscreen/hidden, and supplies Pause, Replay, speed and scenario controls. Reduced-motion starts still. The source trace archive is build-only; playback fetches public/dsa/*.json individually. The initial page does not fetch every scenario file.

Geometry is locally scrollable at narrow widths, retaining readable labels. The canvas reserves height so playback does not push the article around. Array cells retain keyed identity for transform transitions. Static captures establish layout and discrete state, not continuous motion quality. Static execution transcripts expose intermediate variables, links and complete layout states for readers who need exact details; they are not a replacement for the accompanying explanations.

## Technical references

Primary/reference sources include [Python data structures](https://docs.python.org/3/tutorial/datastructures.html), [collections](https://docs.python.org/3/library/collections.html), [heapq](https://docs.python.org/3/library/heapq.html), [bisect](https://docs.python.org/3/library/bisect.html), [sorting](https://docs.python.org/3/howto/sorting.html), [CP-Algorithms](https://cp-algorithms.com/), [Open Data Structures](https://opendatastructures.org/ods-python/), [USACO Guide](https://usaco.guide/), [MIT complexity material](https://ocw.mit.edu/courses/6-045j-automata-computability-and-complexity-spring-2011/), [Boot.dev DSA](https://www.boot.dev/courses/learn-data-structures-and-algorithms-python), [Top Interview 150](https://leetcode.com/studyplan/top-interview-150/), [Striver's A2Z](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet) and [VisuAlgo](https://visualgo.net/en). Chapter sources link directly to relevant topics.

## Verification checkpoint

Before the subsequent user-directed Antigravity UI redesign, `npm run verify:dsa` passed 74 Python blocks and 19,367 deterministic oracle comparisons in each independently maintained edition. All 69 Playwright tests passed. Type checking reported zero errors, warnings or hints; production and isolated website-only builds passed all six routes after the scoped fixes. The five scoped review fixes were resolved and accepted for shipping.

The later redesign changes the home index, notes topbars, search and theme controls. Those changes require a separate regression checkpoint; the results above describe the completed DSA implementation before that redesign. Static screenshots establish discrete states and layout rather than continuous motion quality.

## Post-Antigravity verification

Checked the redesigned numbered home, six subject rows (five live links and the System Design placeholder), revised notes headers, search and theme controls. Production build, Astro diagnostics (zero errors/warnings/hints), six-route website-only independence build, and both editions' Python checks pass: 74 blocks and 19,367 oracle comparisons per edition. The full browser run passed 68 of 69 tests; its sole failure was the old five-row home assertion. Updated that test for six rows while checking all five live links and the placeholder announcement; both subject tests pass on the focused rerun. No application code needed a regression fix. Desktop/mobile home and search captures are in .impeccable/review/antigravity-check/.
