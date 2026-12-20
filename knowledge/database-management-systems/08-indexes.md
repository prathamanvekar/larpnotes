# Indexing and query optimization

## Indexes and table scans
An **index** is an auxiliary structure for locating rows by search keys. A **full table scan** examines rows/pages for matches. An index lookup traverses an access structure and obtains needed table data. When every column required by a query lives inside the index (**covering index**, using `INCLUDE` columns in PostgreSQL/SQL Server), the engine can perform an **index-only scan** without fetching table pages. Indexes cost storage, cache and maintenance on writes; they do not speed up every query.

## Primary vs secondary indexes
In textbook file organization, a **primary index** follows an ordered file's primary search key; a **secondary index** uses another search key. Products also use "primary index" for the primary-key index. State the meaning: a PostgreSQL primary-key index does not physically order its table automatically.

## Clustered vs non-clustered indexes
A **clustered organization** arranges table data by a chosen key order. A **non-clustered index** is separate and contains row locators. One table has one physical order at a time but can have many access paths. Implementations differ: **MySQL InnoDB** stores table rows directly inside its primary-key B+ tree (clustered) and stores the primary-key value in secondary indexes (requiring a second lookup back into the PK tree). **PostgreSQL** stores tables as separate heaps, and all indexes (including the primary-key index) store physical tuple locators (`ctid`); CLUSTER reorders once rather than maintaining that ordering through later writes.

## Dense vs sparse indexes
A **dense index** covers every search-key occurrence, possibly grouping locators for duplicate values. A **sparse index** covers selected keys/pages and relies on appropriate ordering to search onward between entries. It is not a smaller equivalent that works equally well on an unordered file.

## Single-column, composite and unique indexes
A **single-column index** uses one key; a **composite index** uses ordered key columns; a **partial index** (`CREATE INDEX ... WHERE ...`) indexes only a relevant subset of rows. A **unique index** also enforces the engine's uniqueness rules. PostgreSQL supports PRIMARY KEY/UNIQUE with unique indexes; it does not automatically index referencing foreign-key columns.

```sql
CREATE INDEX employees_dept_salary_idx ON Employees (dept_id, salary);
```

## Composite column order
By the **leftmost prefix rule**, an ordered `(dept_id, salary)` index groups by `dept_id`, then `salary` within it, directly serving filters on `(dept_id)` or `(dept_id, salary)`. Place **equality columns before range columns** (often summarized as **ESR: Equality, Sort, Range**): `dept_id = 10 AND salary >= 80` fits naturally, while a `salary`-only condition benefits far less unless the engine uses an optimization such as index skip scan.

## Selectivity and useful indexes
**Selectivity** describes how strongly a predicate narrows data. A highly selective filter returns relatively few rows. A low-cardinality boolean index can still help a rare-value predicate. Indexes often help selective filters, suitable joins and ordering aligned with their keys.

## B-tree vs B+ tree
A **B-tree** is a balanced multiway search tree with high fan-out, keeping height `O(log_b N)` (millions of rows in 3 to 4 page reads, with upper levels cached in RAM). In the textbook distinction, record references may appear in internal nodes as well as leaves. A **B+ tree** keeps record/data references only at leaves, internal nodes holding only separator keys and child pointers (higher **fan-out**, shorter height, fewer page I/Os), and linked leaves for sequential range scans. Random insert keys (such as random UUIDv4) can cause frequent **page splits** and fragmentation compared with sequential keys or UUIDv7. Product names vary; PostgreSQL's B-tree index belongs to this broad balanced-tree family.

## B+ tree search and range queries
For key 35, root separators select a child; continue to a leaf and locate the entry. For a range 25 through 45, find the starting leaf and follow leaf links until exceeding the end. Balanced height and several keys per node suit page-oriented storage. Separator keys are not additional table records.

Root separators [20,40] route key 35 into leaf [20,25,35]. Leaf links continue to [40,45,50]. A range 25..45 reads 25,35,40,45 and stops before 50.

## Hash indexes and limitations
A **hash index** maps equality keys to buckets. It supports appropriate equality lookups but does not preserve order for ordinary range scans or ORDER BY. Tree indexes support ordered/range access as well as equality. Collisions still require key checks; hashing does not eliminate every search cost. For non-scalar data, engines add specialized indexes such as PostgreSQL's **GIN** (inverted index for JSONB, arrays and full-text search) and **GiST** (spatial and range queries).

## Why the optimizer may skip an index
A scan can be cheaper on a tiny table or when most rows qualify (low selectivity). Other common blockers are stale statistics, wrong column order, leading wildcards (`LIKE '%abc'`), implicit type mismatches (comparing text to an integer), and **non-sargable** predicates wrapping the column in a function (`WHERE LOWER(email) = 'a@b.com'` or `WHERE YEAR(created_at) = 2025`, which need a range rewrite or an expression index). Indexing everything adds write/storage cost without ensuring useful plans; choose from measured query patterns.

## Reading EXPLAIN
**EXPLAIN** reports a chosen plan and estimates: inspect scan type, join strategy (**Nested Loop** for small outer + indexed inner, **Hash Join** for large unsorted equijoins, **Sort-Merge Join** when inputs are pre-sorted or output needs order), row counts and filters. Costs are model units, not milliseconds. **EXPLAIN ANALYZE** executes the statement and reports actual work; take care with statements that change data.

```sql
EXPLAIN SELECT id FROM Employees WHERE dept_id = 10 AND salary >= 80;
```

Our five-row sample may correctly choose a sequential scan despite an index. A tiny example does not prove an index is faster, and a particular plan should not be promised across workloads.

Sources: [Index types](https://www.postgresql.org/docs/15/indexes-types.html), [Composite indexes](https://www.postgresql.org/docs/15/indexes-multicolumn.html), [EXPLAIN](https://www.postgresql.org/docs/15/using-explain.html), [CLUSTER](https://www.postgresql.org/docs/15/sql-cluster.html).
