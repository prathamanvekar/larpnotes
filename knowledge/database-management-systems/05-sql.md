# SQL queries and interview patterns

## SQL command families
**SQL** groups its statements into five standard families (teaching categories rather than rigid engine boundaries):

- **DDL (Data Definition Language):** defines structure (`CREATE`, `ALTER`, `DROP`).
- **DML (Data Manipulation Language):** modifies rows (`INSERT`, `UPDATE`, `DELETE`).
- **DQL (Data Query Language):** queries data (`SELECT`, often grouped under DML).
- **DCL (Data Control Language):** manages privileges (`GRANT`, `REVOKE`).
- **TCL (Transaction Control Language):** controls transactions (`COMMIT`, `ROLLBACK`, `SAVEPOINT`).

## CREATE, ALTER and DROP
`CREATE` creates a database object, `ALTER` modifies its definition, and `DROP` removes it entirely. The setup chapter shows `CREATE TABLE`; this scratch example leaves the sample tables untouched:

```sql
CREATE TEMP TABLE draft (id integer PRIMARY KEY);
ALTER TABLE draft ADD COLUMN title text;
DROP TABLE draft;
```

## INSERT, UPDATE and DELETE
`INSERT` adds rows (with upsert support via `ON CONFLICT` in PostgreSQL or `ON DUPLICATE KEY UPDATE` in MySQL), `UPDATE` modifies matching rows, and `DELETE` removes them. Leaving off `WHERE` makes `UPDATE` or `DELETE` affect *every* row in the table. In application code, always bind user input through **parameterized queries (prepared statements)** instead of concatenating strings so you block **SQL injection**. This transaction exercises all three commands and then rolls back cleanly:

```sql
BEGIN;
INSERT INTO Departments VALUES (40, 'Draft');
UPDATE Departments SET dept_name = 'Temporary' WHERE dept_id = 40;
DELETE FROM Departments WHERE dept_id = 40;
ROLLBACK;
```

## DELETE vs TRUNCATE vs DROP

| Aspect | `DELETE` | `TRUNCATE` | `DROP` |
| --- | --- | --- | --- |
| Family | DML | DDL (usually) | DDL |
| Row filter (`WHERE`) | Yes | No (empties all rows) | No (removes table) |
| Schema kept | Yes | Yes | No |
| Row triggers | Fires row triggers | Usually skipped | No |
| Rollback | Yes (in transaction) | Engine-dependent | Engine-dependent |

`DELETE` removes chosen rows with `WHERE` and logs each deletion. `TRUNCATE` empties the entire table via faster storage deallocation (and may reset identity sequences depending on the engine). `DROP` removes both the data and the table definition itself. Note the classic interview myth: PostgreSQL *can* roll back both `TRUNCATE` and `DROP` inside a transaction, whereas MySQL auto-commits DDL, so rollback behavior depends on the engine.

## SELECT, DISTINCT and aliases
`SELECT` picks output expressions, `AS` assigns readable column aliases, and `DISTINCT` deduplicates entire result rows (not just the first column). Without an explicit `ORDER BY`, SQL makes no promise about row order.

```sql
SELECT DISTINCT salary AS amount FROM Employees ORDER BY amount DESC;
```

Result:

| amount |
| --- |
| 100 |
| 80 |
| 70 |

## WHERE, ORDER BY and LIMIT
`WHERE` filters rows before grouping, and `ORDER BY` sets output order (add a tie-breaker like `id` whenever values can tie). `LIMIT` caps the row count in PostgreSQL, while `FETCH FIRST` is more portable across SQL engines. Without `ORDER BY`, `LIMIT` simply returns whichever rows the engine happens to read first.

```sql
SELECT name, salary FROM Employees ORDER BY salary DESC, id LIMIT 2;
```

Result:

| name | salary |
| --- | --- |
| Ana | 100 |
| Ben | 80 |

## LIKE, IN and BETWEEN
`LIKE` matches text patterns using `%` for any sequence of characters and `_` for a single character (case-sensitive in PostgreSQL, though collations differ elsewhere). `IN` checks membership in a list or subquery, and `BETWEEN` is inclusive on both ends. Keep `NULL` behavior in mind across all three predicates.

```sql
SELECT name FROM Employees
WHERE (name LIKE 'A%' OR name IN ('Ben','Dev'))
  AND salary BETWEEN 80 AND 100 ORDER BY id;
```

Result:

| name |
| --- |
| Ana |
| Ben |
| Dev |

## NULL and three-valued logic
`NULL` represents a missing or unknown value, so test for it with `IS NULL` or `IS NOT NULL` rather than `= NULL`. Under SQL's **three-valued logic** (`TRUE`, `FALSE`, `UNKNOWN`), comparing against `NULL` yields `UNKNOWN` (even `NULL = NULL` is `UNKNOWN`): `UNKNOWN AND FALSE = FALSE`, `UNKNOWN OR TRUE = TRUE`, `UNKNOWN AND TRUE = UNKNOWN`, and `NOT UNKNOWN = UNKNOWN`. Because `WHERE` keeps only rows evaluating to `TRUE`, unknown comparisons are dropped. Helpful tools include `COALESCE(a, b)` (first non-null value), `NULLIF(a, b)` (returns `NULL` when equal, great for avoiding divide-by-zero), and `IS DISTINCT FROM` (null-safe inequality).

```sql
SELECT name FROM Employees WHERE dept_id IS NULL ORDER BY id;
```

Result:

| name |
| --- |
| Cara |

## Aggregates and COUNT
`COUNT(*)` counts every row (including all-NULL rows), while `COUNT(column)` counts only non-null values in that column. In modern PostgreSQL, MySQL, and SQL Server, `COUNT(*)` and `COUNT(1)` behave identically, so `COUNT(*)` is idiomatic. `SUM`, `AVG`, `MIN`, and `MAX` ignore `NULL` inputs and return `NULL` on empty sets (whereas `COUNT` returns `0`). Because `AVG` divides only by non-null rows, `AVG(salary)` differs from `SUM(salary)/COUNT(*)` whenever salaries can be `NULL`. For conditional counts, write `COUNT(*) FILTER (WHERE ...)` (PostgreSQL/standard) or `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` (portable).

```sql
SELECT COUNT(*) AS total, COUNT(dept_id) AS assigned,
 SUM(salary) AS total_salary, ROUND(AVG(salary),2) AS avg_salary,
 MIN(salary) AS lowest, MAX(salary) AS highest FROM Employees;
```

Result:

| total | assigned | total_salary | avg_salary | lowest | highest |
| --- | --- | --- | --- | --- | --- |
| 5 | 4 | 410 | 82 | 70 | 100 |

## GROUP BY
`GROUP BY` collapses rows sharing the same grouping values so aggregates summarize each group. Every selected non-aggregated column must appear in `GROUP BY` (unless functionally dependent on the group key); omitting it fails in PostgreSQL and strict MySQL (`ONLY_FULL_GROUP_BY`) rather than picking an arbitrary row.

```sql
SELECT dept_id, COUNT(*) AS employees FROM Employees
GROUP BY dept_id ORDER BY dept_id NULLS LAST;
```

Result:

| dept_id | employees |
| --- | --- |
| 10 | 3 |
| 20 | 1 |
| NULL | 1 |

## HAVING vs WHERE
`WHERE` filters individual rows *before* grouping, whereas `HAVING` filters whole groups *after* aggregation (for example, departments with at least two employees). Aggregate checks belong in `HAVING`, not `WHERE`.

```sql
SELECT dept_id, COUNT(*) AS employees FROM Employees
WHERE dept_id IS NOT NULL GROUP BY dept_id HAVING COUNT(*) >= 2 ORDER BY dept_id;
```

Result:

| dept_id | employees |
| --- | --- |
| 10 | 3 |

## Logical query processing order
Think through queries in this conceptual order: **`FROM`/`JOIN` and `ON` → `WHERE` → `GROUP BY` → `HAVING` → window calculations → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`/`FETCH`**. The optimizer may execute steps differently, yet this logical order explains why a `SELECT` alias cannot be referenced in `WHERE` and why filtering window results requires an outer query or CTE.

FROM/ON supplies rows, WHERE filters rows, GROUP BY builds groups, HAVING filters groups, windows calculate per-row results, then SELECT/DISTINCT/ORDER BY/LIMIT shape output.

## INNER JOIN
An inner join returns *every* matching pair satisfying `ON`. If a key matches multiple rows on either side, every combination appears in the output.

```sql
SELECT e.id, e.name, d.dept_name FROM Employees e
INNER JOIN Departments d ON e.dept_id = d.dept_id
ORDER BY e.id NULLS LAST, d.dept_id;
```

Result:

| id | name | dept_name |
| --- | --- | --- |
| 1 | Ana | Engineering |
| 2 | Ben | Engineering |
| 4 | Dev | Sales |
| 5 | Esha | Engineering |

## LEFT JOIN
A left join keeps every row from the left table and fills unmatched right-side columns with `NULL`, so Cara remains even with no department.

```sql
SELECT e.id, e.name, d.dept_name FROM Employees e
LEFT JOIN Departments d ON e.dept_id = d.dept_id
ORDER BY e.id NULLS LAST, d.dept_id;
```

Result:

| id | name | dept_name |
| --- | --- | --- |
| 1 | Ana | Engineering |
| 2 | Ben | Engineering |
| 3 | Cara | NULL |
| 4 | Dev | Sales |
| 5 | Esha | Engineering |

## RIGHT JOIN
A right join keeps every row from the right table, including Support with no employees (you can always rewrite a right join as a `LEFT JOIN` by swapping the two tables, which most engineers find easier to read).

```sql
SELECT e.id, e.name, d.dept_name FROM Employees e
RIGHT JOIN Departments d ON e.dept_id = d.dept_id
ORDER BY e.id NULLS LAST, d.dept_id;
```

Result:

| id | name | dept_name |
| --- | --- | --- |
| 1 | Ana | Engineering |
| 2 | Ben | Engineering |
| 4 | Dev | Sales |
| 5 | Esha | Engineering |
| NULL | NULL | Support |

## FULL OUTER JOIN
A full outer join keeps all matching pairs plus unmatched rows from both sides (both Cara and Support appear). PostgreSQL supports it directly, though some engines require `UNION` of a left and right join.

```sql
SELECT e.id, e.name, d.dept_name FROM Employees e
FULL OUTER JOIN Departments d ON e.dept_id = d.dept_id
ORDER BY e.id NULLS LAST, d.dept_id;
```

Result:

| id | name | dept_name |
| --- | --- | --- |
| 1 | Ana | Engineering |
| 2 | Ben | Engineering |
| 3 | Cara | NULL |
| 4 | Dev | Sales |
| 5 | Esha | Engineering |
| NULL | NULL | Support |

## CROSS JOIN
A cross join pairs every row from the left with every row from the right (two employees times two departments gives four rows). Forgetting a join condition by accident produces the same blow-up.

```sql
SELECT e.name, d.dept_name FROM Employees e CROSS JOIN Departments d
WHERE e.id IN (1,2) AND d.dept_id IN (10,20) ORDER BY e.id,d.dept_id;
```

Result:

| name | dept_name |
| --- | --- |
| Ana | Engineering |
| Ana | Sales |
| Ben | Engineering |
| Ben | Sales |

## SELF JOIN
A self join aliases one table twice so rows can reference other rows in the same table, such as matching each employee to a manager via `manager_id`. Using a `LEFT JOIN` keeps employees who have no manager.

```sql
SELECT e.name AS employee, m.name AS manager FROM Employees e
LEFT JOIN Employees m ON e.manager_id=m.id ORDER BY e.id;
```

Result:

| employee | manager |
| --- | --- |
| Ana | NULL |
| Ben | Ana |
| Cara | NULL |
| Dev | NULL |
| Esha | Ana |

## Equijoins, natural joins and duplicate matches
An **equijoin** matches rows with `=` (such as `e.dept_id = d.dept_id`), independent of whether the join is inner or outer. `NATURAL JOIN` auto-matches every column sharing a name, so adding a new column later can silently change results; stick to explicit `ON` conditions in production code.

Because three employees share Engineering, all three appear in the output. In general, if a key appears $m$ times on the left and $n$ times on the right, the join emits $m \times n$ combinations (two times two gives four).

For INNER, Ana/Ben/Esha match Engineering and Dev matches Sales. LEFT also keeps Cara with NULL department. RIGHT also keeps Support with NULL employee. FULL keeps both unmatched sides.

## ON vs WHERE in an outer join
`ON` decides which pairs *match* during the join, while `WHERE` filters the joined result afterward. Putting a right-table filter in `WHERE` discards the `NULL`-padded rows and accidentally turns a `LEFT JOIN` into an `INNER JOIN`, whereas placing it in `ON` preserves every left row. Conversely, putting a left-table filter inside `LEFT JOIN ... ON` does not drop unmatched left rows; it just stops them from matching, leaving right columns `NULL`.

```sql
SELECT e.name, d.dept_name FROM Employees e LEFT JOIN Departments d
 ON e.dept_id=d.dept_id AND d.dept_name='Engineering' ORDER BY e.id;
```

Result:

| name | dept_name |
| --- | --- |
| Ana | Engineering |
| Ben | Engineering |
| Cara | NULL |
| Dev | NULL |
| Esha | Engineering |

```sql
SELECT e.name, d.dept_name FROM Employees e LEFT JOIN Departments d
 ON e.dept_id=d.dept_id WHERE d.dept_name='Engineering' ORDER BY e.id;
```

Result:

| name | dept_name |
| --- | --- |
| Ana | Engineering |
| Ben | Engineering |
| Esha | Engineering |

## Subqueries and correlated subqueries
A **subquery** sits inside another statement. A **non-correlated** subquery runs independently of the outer row, while a **correlated** subquery references columns from the outer query (though modern optimizers can rewrite both instead of literally looping per row).

Here a non-correlated subquery finds the second-highest *distinct* salary (returning `NULL` if fewer than two distinct non-null salaries exist):

```sql
SELECT MAX(salary) AS second_salary FROM Employees
WHERE salary < (SELECT MAX(salary) FROM Employees);
```

Result:

| second_salary |
| --- |
| 80 |

Employees above their department's average illustrate correlation. Unassigned employees are deliberately excluded:

```sql
SELECT e.name, e.salary FROM Employees e
WHERE e.dept_id IS NOT NULL AND e.salary >
 (SELECT AVG(x.salary) FROM Employees x WHERE x.dept_id=e.dept_id)
ORDER BY e.id;
```

Result:

| name | salary |
| --- | --- |
| Ana | 100 |

## IN vs EXISTS and missing matches
`IN` compares a value against a list or subquery output, while `EXISTS` simply checks whether a subquery returns at least one row (ignoring what `SELECT` inside `EXISTS` chooses). Neither is universally faster.

Use `NOT EXISTS` (or the anti-join pattern `LEFT JOIN ... WHERE right.key IS NULL`) to check for missing relationships without the `NOT IN` trap: `1 NOT IN (2, NULL)` evaluates to `1 <> 2 AND 1 <> NULL`, which is `TRUE AND UNKNOWN = UNKNOWN`, returning **zero rows** whenever the subquery yields any NULL.

```sql
SELECT d.dept_name FROM Departments d WHERE NOT EXISTS
 (SELECT 1 FROM Employees e WHERE e.dept_id=d.dept_id) ORDER BY d.dept_id;
```

Result:

| dept_name |
| --- |
| Support |

## UNION vs UNION ALL, INTERSECT and EXCEPT
`UNION` merges compatible result sets and removes duplicates, while `UNION ALL` keeps duplicates and skips that deduplication cost. `INTERSECT` keeps rows present in both sets, and `EXCEPT` keeps left-side rows absent from the right. Plain forms deduplicate; PostgreSQL also offers `ALL` variants that preserve multiplicities. See the relational algebra chapter for short executable examples.

## Common Table Expressions
A **CTE** (`WITH`) gives a readable name to an intermediate query within a single statement, and **`WITH RECURSIVE`** traverses hierarchies such as `manager_id` org charts or bill-of-materials trees. A CTE is not automatically persisted or faster; PostgreSQL decides whether to inline or materialize it based on the query.

## Window functions, OVER and PARTITION BY
Unlike `GROUP BY` (which collapses each group into one row), a **window function** computes aggregates or rankings across related rows while keeping every individual row intact. Inside `OVER(...)`, `PARTITION BY` defines groups and `ORDER BY` sets calculation order within each group (without necessarily sorting the final output). **`LAG` and `LEAD`** peek at preceding or following rows (ideal for retention and day-over-day comparisons), while `FIRST_VALUE` and `LAST_VALUE` read the frame's boundaries.

Beware of the default frame trap: when `ORDER BY` is present, window aggregates default to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` rather than `ROWS`. Because `RANGE` groups tied `ORDER BY` values together, `LAST_VALUE` stops at the current peer group unless you explicitly specify `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.

## ROW_NUMBER, RANK and DENSE_RANK
- **`ROW_NUMBER()`:** assigns a unique sequential number to every row (add a tie-breaker like `id` if order must be deterministic).
- **`RANK()`:** gives tied rows the same rank and leaves gaps afterward (e.g., `1, 2, 2, 2, 5`).
- **`DENSE_RANK()`:** gives tied rows the same rank with no gaps (`1, 2, 2, 2, 3`).

Leave `id` out of the window `ORDER BY` whenever equal salaries are supposed to tie.

```sql
SELECT name, salary,
 ROW_NUMBER() OVER (ORDER BY salary DESC,id) AS row_no,
 RANK() OVER (ORDER BY salary DESC) AS salary_rank,
 DENSE_RANK() OVER (ORDER BY salary DESC) AS dense_rank
FROM Employees ORDER BY salary DESC,id;
```

Result:

| name | salary | row_no | salary_rank | dense_rank |
| --- | --- | --- | --- | --- |
| Ana | 100 | 1 | 1 | 1 |
| Ben | 80 | 2 | 2 | 2 |
| Dev | 80 | 3 | 2 | 2 |
| Esha | 80 | 4 | 2 | 2 |
| Cara | 70 | 5 | 5 | 3 |

## Top N per group and Nth-highest salary
Because window functions run after `WHERE`, wrap them in a CTE or subquery to filter their results. The query below returns the top two *distinct salary bands* per department (so ties can yield more than two employees); swap in `ROW_NUMBER()` ordered by `salary DESC, id` if you want strictly two rows per group. For the $N$-th highest distinct salary overall, drop `PARTITION BY` and filter `DENSE_RANK() = N` (using `OFFSET N-1 LIMIT 1` instead returns an empty result rather than `NULL` unless wrapped in a scalar subquery).

```sql
WITH ranked AS (
 SELECT id,name,dept_id,salary,
 DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS band
 FROM Employees WHERE dept_id IS NOT NULL
) SELECT name,dept_id,salary FROM ranked WHERE band <= 2 ORDER BY dept_id,salary DESC,id;
```

Result:

| name | dept_id | salary |
| --- | --- | --- |
| Ana | 10 | 100 |
| Ben | 10 | 80 |
| Esha | 10 | 80 |
| Dev | 20 | 80 |

## Finding duplicate records
Always state which columns define a duplicate. Because `email` is already `UNIQUE`, this query spots duplicate `(dept_id, salary)` pairs (it identifies duplicated groups, not which specific row is safe to delete).

```sql
SELECT dept_id,salary,COUNT(*) AS copies FROM Employees
GROUP BY dept_id,salary HAVING COUNT(*) > 1 ORDER BY dept_id,salary;
```

Result:

| dept_id | salary | copies |
| --- | --- | --- |
| 10 | 80 | 2 |

## Highest salary in each department
Joining department maxima back to employees preserves all ties, unlike selecting an arbitrary employee with an aggregate.

```sql
SELECT e.name,e.dept_id,e.salary FROM Employees e JOIN
 (SELECT dept_id,MAX(salary) AS maximum FROM Employees
  WHERE dept_id IS NOT NULL GROUP BY dept_id) m
 ON e.dept_id=m.dept_id AND e.salary=m.maximum ORDER BY e.dept_id,e.id;
```

Result:

| name | dept_id | salary |
| --- | --- | --- |
| Ana | 10 | 100 |
| Dev | 20 | 80 |

## Views vs materialized views
A **view** stores only the query definition and reads live data each time it is queried, making it useful for restricting column or row visibility (simple single-table views without aggregates, `DISTINCT`, or `GROUP BY` are often updatable). A **materialized view** persists the computed result on disk, trading extra storage and refresh work (`REFRESH MATERIALIZED VIEW` in PostgreSQL) for faster reads that stay stale until refreshed.

## Procedures, functions and triggers
A **stored procedure** groups reusable server-side logic (invoked via `CALL` in PostgreSQL), a **function** returns a value or table usable inside queries, and a **trigger** fires automatically on `BEFORE`/`AFTER` `INSERT`, `UPDATE`, or `DELETE` events (per row or per statement). Exact syntax and transaction rules vary by engine, so document any side effects clearly rather than memorizing vendor-specific procedural syntax.

Sources: [Joins](https://www.postgresql.org/docs/15/queries-table-expressions.html), [SELECT](https://www.postgresql.org/docs/15/sql-select.html), [Aggregates](https://www.postgresql.org/docs/15/functions-aggregate.html), [Window functions](https://www.postgresql.org/docs/15/tutorial-window.html), [CTEs](https://www.postgresql.org/docs/15/queries-with.html), [Views](https://www.postgresql.org/docs/15/rules-materializedviews.html).
