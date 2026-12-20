# Indexing and query optimization

## Indexes and table scans
An **index** is an auxiliary structure for locating rows by search keys. A **full table scan** examines rows/pages for matches. An index lookup traverses an access structure and obtains needed table data, unless the index can supply it under the engine's rules. Indexes cost storage, cache and maintenance on writes; they do not speed up every query.

## Primary vs secondary indexes
In textbook file organization, a **primary index** follows an ordered file's primary search key; a **secondary index** uses another search key. Products also use "primary index" for the primary-key index. State the meaning: a PostgreSQL primary-key index does not physically order its table automatically.

## Clustered vs non-clustered indexes
A **clustered organization** arranges table data by a chosen key order. A **non-clustered index** is separate and contains row locators. One table has one physical order at a time but can have many access paths. Implementations differ: PostgreSQL tables are separate from indexes, and CLUSTER reorders once rather than maintaining that ordering through later writes. Another engine's clustered-primary-key behavior is not universal.

## Dense vs sparse indexes
A **dense index** covers every search-key occurrence, possibly grouping locators for duplicate values. A **sparse index** covers selected keys/pages and relies on appropriate ordering to search onward between entries. It is not a smaller equivalent that works equally well on an unordered file.

## Single-column, composite and unique indexes
A **single-column index** uses one key; a **composite index** uses ordered key columns. A **unique index** also enforces the engine's uniqueness rules. PostgreSQL supports PRIMARY KEY/UNIQUE with unique indexes; it does not automatically index referencing foreign-key columns.

```sql
CREATE INDEX employees_dept_salary_idx ON Employees (dept_id, salary);
```

## Composite column order
An ordered (dept_id, salary) index groups by department, then salary within it. Department equality followed by a salary range is a natural fit. A salary-only condition often benefits less; access optimizations differ by engine/version, so "later columns can never use the index" is too absolute.

## Selectivity and useful indexes
**Selectivity** describes how strongly a predicate narrows data. A highly selective filter returns relatively few rows. A low-cardinality boolean index can still help a rare-value predicate. Indexes often help selective filters, suitable joins and ordering aligned with their keys.

## B-tree vs B+ tree
A **B-tree** is a balanced multiway search tree with high fan-out, keeping page traversals small. In the textbook distinction, record references may appear in internal nodes as well as leaves. A **B+ tree** keeps record/data references at leaves, internal separator keys for navigation, and linked leaves for ordered traversal. Product names vary; PostgreSQL's B-tree index belongs to this broad balanced-tree family.

## B+ tree search and range queries
For key 35, root separators select a child; continue to a leaf and locate the entry. For a range 25 through 45, find the starting leaf and follow leaf links until exceeding the end. Balanced height and several keys per node suit page-oriented storage. Separator keys are not additional table records.

Root separators [20,40] route key 35 into leaf [20,25,35]. Leaf links continue to [40,45,50]. A range 25..45 reads 25,35,40,45 and stops before 50.

## Hash indexes and limitations
A **hash index** maps equality keys to buckets. It supports appropriate equality lookups but does not preserve order for ordinary range scans or ORDER BY. Tree indexes support ordered/range access as well as equality. Collisions still require key checks; hashing does not eliminate every search cost.

## Why the optimizer may skip an index
A scan can be cheaper on a tiny table or when most rows qualify. Statistics, estimated random I/O, column order and incompatible expressions affect the choice. An index on a column does not automatically support every function of that column. Indexing everything adds write/storage cost without ensuring useful plans; choose from measured query patterns.

## Reading EXPLAIN
**EXPLAIN** reports a chosen plan and estimates: inspect scan type, join strategy, row counts and filters. Costs are model units, not milliseconds. **EXPLAIN ANALYZE** executes the statement and reports actual work; take care with statements that change data.

```sql
EXPLAIN SELECT id FROM Employees WHERE dept_id = 10 AND salary >= 80;
```

Our five-row sample may correctly choose a sequential scan despite an index. A tiny example does not prove an index is faster, and a particular plan should not be promised across workloads.

Sources: [Index types](https://www.postgresql.org/docs/15/indexes-types.html), [Composite indexes](https://www.postgresql.org/docs/15/indexes-multicolumn.html), [EXPLAIN](https://www.postgresql.org/docs/15/using-explain.html), [CLUSTER](https://www.postgresql.org/docs/15/sql-cluster.html).
