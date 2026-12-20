# DBMS coverage and verification

The nine-chapter DBMS module is available at /database-management-systems/. The complete standalone edition is knowledge/database-management-systems/; the website independently owns src/content/dbms/. Neither imports the other. The home DBMS entry is now a live native link.

## Syllabus mapping

| Chapter | Coverage |
| --- | --- |
| Fundamentals | Database/DBMS/RDBMS/file-system distinctions; relational terminology; degree/cardinality; schema/instance; external/conceptual/internal levels; logical/physical independence |
| ER design | Entities/sets; simple/composite/multivalued/derived attributes; strong/weak entities; relationships; 1:1/1:N/M:N; total/partial participation; Chen/crow's-foot conventions; mapping; junctions |
| Keys | Super/candidate/primary/alternate/foreign/composite/natural/surrogate keys; integrity; PK/UNIQUE/NOT NULL/CHECK/DEFAULT; CASCADE/SET NULL/RESTRICT; executable shared schema |
| Algebra | Selection/projection/union/difference/intersection/product/rename/join/division; notation; tiny inputs; executable SQL equivalents and result tables; set vs bag semantics |
| SQL | Command families and basic statements; predicates/NULL; aggregates/grouping/HAVING/order; all six major joins individually with results; equi/natural; ON vs WHERE; subqueries/correlation/IN/EXISTS; sets/CTEs/windows/ranks; views/materialized views; procedures/functions/triggers; all six requested interview patterns |
| Dependencies/normalization | FDs/determinants; trivial/full/partial/transitive; prime attributes; closure and candidate keys; anomalies; gradual 1NF/2NF/3NF decomposition; separate 3NF-but-not-BCNF example; losslessness/preservation; denormalization |
| Transactions | ACID individually; transaction states/TCL/autocommit; schedules/conflicts/precedence/view serializability; recoverability/cascadelessness; four anomaly timelines; standard isolation guarantees and engine distinctions; locks/2PL/strict 2PL/deadlocks/optimistic/pessimistic/MVCC; recovery/WAL/undo/redo/checkpoints |
| Indexes | Scans/lookups/costs; primary/secondary; clustered/non-clustered engine distinctions; dense/sparse; single/composite/unique; B-tree/B+ tree; traversal/ranges; hash; SQL index creation; column order/selectivity; optimizer choices; EXPLAIN |
| Practical | SQL/NoSQL/document models; OLTP/OLAP; vertical/horizontal scaling; replication/sharding; CAP definitions; bounded connection pools |

docs/DBMS-SYLLABUS.json records the authored section headings for automated checks in both editions. It complements this coverage review rather than proving correctness by heading count.

## Scope and reading budget

The initial website edition has approximately 8,100 whitespace-delimited words including SQL, result tables, headings and links. Prose is substantially shorter. Suggested revision allocation: foundations/design/keys/algebra 15-20 minutes; SQL 25-30; dependencies/normalization 10-15; transactions 15-20; indexes/practical 10. The 60-90 minute goal is an editorial revision target for a reader with prior exposure, not a measured promise for first-time learning. No timing claim is added to the website.

Advanced normal forms, proofs, relational calculus, optimizer internals and distributed database design remain out of scope. Important distinctions retained include all-candidate-key normal-form definitions, SQL NULL/duplicates, ties in ranking, dependency preservation versus losslessness, serializability versus recovery, standard isolation versus engine guarantees, and ACID consistency versus CAP consistency.

## SQL verification

`npm run verify:dbms` executes 30 query/result cases against PostgreSQL and compares all rows and columns, including NULL and duplicate matches. It also executes 70 SQL blocks from both editions, each with the shared setup in a fresh schema inside a rolled-back transaction. The dataset includes an unassigned employee, a department without employees, salary ties and repeated department matches. All 30 expected results and all 70 blocks passed on PostgreSQL 15. Setup is exercised for every case. These are actual database runs, not a simulated SQL evaluator.

An isolated PostgreSQL cluster under .work/dbms-postgres used loopback port 55439 and user notes_verifier. The existing PostgreSQL service and databases were not modified. The website is static and has no database runtime requirement. To repeat verification, start this isolated cluster with pg_ctl, or supply an equivalent disposable server and PSQL/DBMS_VERIFY_PORT environment variables. The verifier assumes the notes_verifier role and postgres database on that disposable server. Do not point it at production.

PowerShell setup for a fresh disposable local cluster, adjusting the binary location as needed:

```powershell
& 'C:/Program Files/PostgreSQL/15/bin/initdb.exe' -D .work/dbms-postgres -U notes_verifier -A trust --no-locale -E UTF8
& 'C:/Program Files/PostgreSQL/15/bin/pg_ctl.exe' -D .work/dbms-postgres -l .work/dbms-postgres.log -o '-h 127.0.0.1 -p 55439' start
npm run verify:dbms
& 'C:/Program Files/PostgreSQL/15/bin/pg_ctl.exe' -D .work/dbms-postgres stop
```

Run initdb only when the cluster does not already exist. Isolation anomaly timelines are conceptual schedules, not a claim that PostgreSQL exposes every standard-permitted anomaly. Multi-session concurrency and benchmark performance are not asserted by the query verifier.

## Teaching figures

Seven figures: relationship-to-key mapping; concrete SQL row/group pipeline; four selectable table joins; three-stage normalization with actual relations; precedence graph and schedule; four selectable two-transaction anomaly timelines; B+ tree search/range. Six play automatically only while visible, pause offscreen/hidden and offer Pause. Reduced motion starts still with explicit Play. Native tables and full timelines remain visible in a still state; the Markdown edition has prose equivalents. Wide figures scroll locally with keyboard access rather than overflowing the page.

Existing shared typography, themes, navigation, search, code colors, transitions and home hover behavior are retained. DBMS styles and playback are module-scoped; no dependency or design token changes were required.

## Sources and checks

Chapter-level sources link to PostgreSQL 15 constraints, joins, SELECT, aggregation, windows, CTEs, isolation, locking, WAL, index types/composite indexes, CLUSTER and EXPLAIN. Academic references: Database System Concepts seventh-edition slides and Gordon College relational-design lectures. IBM CAP and MongoDB transactions documentation check the practical distinctions. The GeeksforGeeks DBMS/SQL interview lists were used only for question-pattern scope, not as the authority for SQL semantics or normal-form definitions.

Checks include production build, Astro diagnostics, isolated website-only build, SQL execution, home navigation, nine-chapter indexes/search/anchors, JavaScript-disabled reading, reduced-motion controls, mobile overflow and automated accessibility in light/dark themes. Recorded results and the scope of review appear below.

## Recorded verification and review scope

The production build and isolated website-only independence build pass five routes: /, /operating-systems/, /computer-networks/, /object-oriented-programming/ and /database-management-systems/. Astro reports zero errors, warnings or hints. All 63 Playwright tests passed before the final three-line DBMS CSS fit correction. The production build and all five focused DBMS tests passed again afterward; existing OS/CN/OOP code was unchanged. The existing OOP check also passes 42 C++17 translation units and 34 output comparisons. The DBMS technical review found no material technical error or missing syllabus topic across all nine chapters.

The visual evidence set under .impeccable/review/dbms-round2/ contains 48 desktop/mobile, light/dark captures. The four SQL-pipeline captures were refreshed after fixing desktop clipping. pipeline-fix.json records desktop client/scroll widths of 712/712 in both themes and mobile widths of 318/600, where local horizontal scrolling is intentional. These measurements establish container fit and scrolling behavior; the scoped reviewer accepted the correction in all four refreshed captures with a ship disposition. They do not constitute whole-site approval or measured revision-time evidence.

The isolated PostgreSQL cluster was stopped after the successful 30-result/70-block verification run.

Source routing is explicit: src/pages/database-management-systems.astro reads only src/content/dbms/*.md in the order registered by src/data/dbms.ts. src/components/DbmsFigure.astro, src/lib/dbms-visuals.ts, src/scripts/dbms.ts and src/styles/dbms.css own the scoped figures; src/scripts/reading.ts supplies the shared reader. SQL verification lives in scripts/verify-dbms-examples.mjs. The knowledge edition remains independent and supplies no website build inputs.
