### Indexes and table scans
An **index** is a data structure that helps a database find matching rows without scanning the entire table. A **full table scan** checks every row for a match. An index lookup uses a search key to locate the relevant rows. In some cases, the index itself supplies the data. The database engine determines when this is possible. Indexes use storage and cache space. Maintaining them can slow down writes. Indexes do not make every query faster.

<!-- diagram:db-index-scan -->

### Primary vs secondary indexes
In textbook file organization, a **primary index** follows the primary search key of an ordered file. A **secondary index** uses another search key. Products also use "primary index" for the primary-key index. State the meaning: a PostgreSQL primary-key index does not physically order its table automatically.

### Clustered vs non-clustered indexes
A **clustered organization** arranges table data by a chosen key order. A **non-clustered index** is separate and contains row locators. One table has one physical order at a time but can have many access paths. Implementations differ. PostgreSQL stores tables separately from indexes. CLUSTER reorders a table once. Later writes do not automatically maintain that order. Another engine's clustered-primary-key behavior is not universal.

### Dense vs sparse indexes
A **dense index** covers every search-key occurrence, possibly grouping locators for duplicate values. A **sparse index** covers selected keys/pages and relies on appropriate ordering to search onward between entries. It is not a smaller equivalent that works equally well on an unordered file.

### Single-column, composite and unique indexes
A **single-column index** uses one key; a **composite index** uses ordered key columns. A **unique index** also enforces the engine's uniqueness rules. PostgreSQL supports PRIMARY KEY/UNIQUE with unique indexes; it does not automatically index referencing foreign-key columns.

```sql
CREATE INDEX employees_dept_salary_idx ON Employees (dept_id, salary);
```

### Composite column order
An ordered (dept_id, salary) index groups by department, then salary within it. Department equality followed by a salary range is a natural fit. A salary-only condition often benefits less. Access optimizations depend on the database engine and version. Some optimizations can use later columns without a condition on the first column.

### Selectivity and useful indexes
**Selectivity** describes how strongly a predicate narrows data. A highly selective filter returns relatively few rows. A low-cardinality boolean index can still help a rare-value predicate. Indexes often help selective filters, suitable joins and ordering aligned with their keys.

### B-tree vs B+ tree
A **B-tree** is a balanced multiway search tree. Each node can have many children. This reduces the number of pages that a search visits. In the textbook distinction, record references may appear in internal nodes as well as leaves. A **B+ tree** keeps record or data references at its leaves. Internal separator keys guide searches. Links between leaves support ordered traversal. Product names differ. PostgreSQL's B-tree index belongs to this broad family of balanced trees.

### B+ tree search and range queries
For key 35, use the root separators to select a child. Continue to a leaf. Then find the entry. For a range 25 through 45, find the starting leaf and follow leaf links until exceeding the end. Balanced height and several keys per node suit page-oriented storage. Separator keys are not additional table records.

<!-- diagram:db-btree -->

### Hash indexes and limitations
A **hash index** maps equality keys to buckets. It supports appropriate equality lookups but does not preserve order for ordinary range scans or ORDER BY. Tree indexes support ordered/range access as well as equality. Collisions still require key checks. Hashing does not remove every search cost.

### Why the optimizer may skip an index
A scan can be cheaper on a tiny table or when most rows qualify. Statistics, estimated random I/O, column order and incompatible expressions affect the choice. An index on a column does not automatically support every function of that column. Indexing every column adds write and storage costs. It does not guarantee useful plans. Choose indexes from measured query patterns.

### Reading EXPLAIN
**EXPLAIN** reports the chosen plan and its estimates. Check the scan type, join strategy, row counts and filters. Costs are model units, not milliseconds. **EXPLAIN ANALYZE** executes the statement and reports the actual work. Be careful with statements that change data.

```sql
EXPLAIN SELECT id FROM Employees WHERE dept_id = 10 AND salary >= 80;
```

Our five-row sample may correctly choose a sequential scan despite an index. A tiny example does not prove an index is faster, and a particular plan should not be promised across workloads.

Sources: [Index types](https://www.postgresql.org/docs/15/indexes-types.html), [Composite indexes](https://www.postgresql.org/docs/15/indexes-multicolumn.html), [EXPLAIN](https://www.postgresql.org/docs/15/using-explain.html), [CLUSTER](https://www.postgresql.org/docs/15/sql-cluster.html).
