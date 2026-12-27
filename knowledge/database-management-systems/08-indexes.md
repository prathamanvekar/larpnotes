# Indexing and query optimization

## Indexes and table scans
An **index** is an auxiliary structure that locates matching rows quickly instead of running a **full table scan** across every row. If an index already contains every column a query needs (**covering index**, via `INCLUDE` in PostgreSQL/SQL Server), the engine can run an **index-only scan** and skip table pages altogether. Because indexes consume disk/cache space and slow down writes, adding them only pays off for queries that actually benefit.

## Primary vs secondary indexes
In textbook terminology, a **primary index** is built on the sort key of an ordered data file, while a **secondary index** uses any other column. Real engines often use "primary index" loosely to mean the primary-key index (a PostgreSQL primary-key index does not keep the table physically sorted).

## Clustered vs non-clustered indexes
A **clustered** index sorts the actual table rows on disk by that key (like a phone book, so a table can have only one), while a **non-clustered** index lives separately and stores pointers to rows (like a book's back index, so you can have many). **MySQL InnoDB** stores rows inside its primary-key B+ tree (clustered), so secondary indexes hold the PK and jump back into that tree to read the row; **PostgreSQL** keeps rows unsorted (a heap) with every index pointing to a row's disk location (`ctid`), and `CLUSTER` sorts the table just once without keeping new writes sorted.

## Dense vs sparse indexes
A **dense index** has an entry for every search-key value, while a **sparse index** stores entries only for selected keys or pages and scans locally from there (requiring the underlying file to be sorted by that key).

## Single-column, composite and unique indexes
Indexes can cover one column (**single-column**), an ordered tuple of columns (**composite**), or only rows matching a predicate (**partial index**, `CREATE INDEX ... WHERE ...`). A **unique index** enforces uniqueness alongside lookup speed. Note that PostgreSQL creates unique indexes for `PRIMARY KEY` and `UNIQUE` automatically, *not* for foreign-key columns.

```sql
CREATE INDEX employees_dept_salary_idx ON Employees (dept_id, salary);
```

## Composite column order
By the **leftmost prefix rule**, an ordered `(dept_id, salary)` index groups by `dept_id`, then `salary` within it, directly serving filters on `(dept_id)` or `(dept_id, salary)`. Place **equality columns before range columns** (often summarized as **ESR: Equality, Sort, Range**): `dept_id = 10 AND salary >= 80` fits naturally, while a `salary`-only condition benefits far less unless the engine uses an optimization such as index skip scan.

## Selectivity and useful indexes
**Selectivity** measures how small a slice of rows a filter matches: **high selectivity** means very few rows match (ideal for an index), while low selectivity matches most of the table (a full scan is often faster). Even a boolean column (only two distinct values) can benefit from a **partial index** if one value is rare, such as `WHERE is_banned = true`.

## B-tree vs B+ tree
A **B-tree** is a balanced multiway search tree whose wide nodes keep height at $O(\log_b N)$, finding a row among millions in roughly 3 to 4 page reads (with upper levels usually cached in RAM). Textbooks distinguish classic B-trees (which store row pointers in internal nodes too) from **B+ trees** (which store row pointers *only* in linked leaf nodes). Databases favor B+ trees because internal nodes hold just separator keys and child pointers (higher **fan-out**, shorter height, fewer I/Os) and linked leaves make range scans sequential. Watch out for random insert keys like UUIDv4, which trigger frequent **page splits** and fragmentation compared with sequential keys or UUIDv7. (PostgreSQL labels its implementation "B-tree" even though it belongs to this B+ tree family.)

## B+ tree search and range queries
To find key `35`, compare against separator keys from the root down until reaching the target leaf. For a range like `25` to `45`, descend to `25`'s leaf once and walk the horizontal leaf links until passing `45`.

Root separators [20,40] route key 35 into leaf [20,25,35]. Leaf links continue to [40,45,50]. A range 25..45 reads 25,35,40,45 and stops before 50.

## Hash indexes and limitations
A **hash index** runs a hash function on a column's value to jump straight to a bucket, making exact matches (`=`) very fast. Because hashing scrambles order, it cannot handle ranges (`<`, `>`, `BETWEEN`) or `ORDER BY`, and when two keys land in the same bucket (a collision), the engine still checks the real key. For complex types, PostgreSQL also offers **GIN** (an inverted index mapping items inside JSONB, arrays, or text to rows) and **GiST** (locations and overlapping ranges).

## Why the optimizer may skip an index
A sequential scan often wins on tiny tables or low-selectivity filters where most rows match anyway. Other common index blockers include stale statistics, mismatched composite column order, leading wildcards (`LIKE '%abc'`), implicit type mismatches (text vs integer), and **non-sargable** predicates wrapping the column in a function (`WHERE LOWER(email) = 'a@b.com'` or `WHERE YEAR(created_at) = 2025`, which need either a range rewrite or an expression index).

## Reading EXPLAIN
`EXPLAIN` shows the optimizer's chosen plan and cost estimates (model units, not milliseconds). Check the scan type, row estimates, and filters, along with the join strategy:

- **Nested Loop:** small outer input paired with indexed inner lookups.
- **Hash Join:** large, unsorted equijoins.
- **Sort-Merge Join:** pre-sorted inputs or queries needing sorted output.

`EXPLAIN ANALYZE` actually executes the query to report real timings and row counts, so wrap data-modifying statements inside a rolled-back transaction.

```sql
EXPLAIN SELECT id FROM Employees WHERE dept_id = 10 AND salary >= 80;
```

On our five-row table, the planner will sensibly pick a sequential scan even with an index present, so never judge indexing strategy from tiny samples.

Sources: [Index types](https://www.postgresql.org/docs/15/indexes-types.html), [Composite indexes](https://www.postgresql.org/docs/15/indexes-multicolumn.html), [EXPLAIN](https://www.postgresql.org/docs/15/using-explain.html), [CLUSTER](https://www.postgresql.org/docs/15/sql-cluster.html).
