# SQL queries and interview patterns

## SQL command families
**SQL** defines, queries and changes relational data. **DDL** defines structure (CREATE, ALTER, DROP); **DML** changes rows (INSERT, UPDATE, DELETE). SELECT is often classified separately as **DQL**, though many classifications include it within DML. **DCL** controls privileges (GRANT, REVOKE); **TCL** controls transactions (COMMIT, ROLLBACK, SAVEPOINT). These are teaching categories.

## CREATE, ALTER and DROP
CREATE establishes an object, ALTER changes its definition, and DROP removes it. The setup demonstrates CREATE TABLE. This isolated example leaves the sample dataset intact:

```sql
CREATE TEMP TABLE draft (id integer PRIMARY KEY);
ALTER TABLE draft ADD COLUMN title text;
DROP TABLE draft;
```

## INSERT, UPDATE and DELETE
INSERT adds rows (supporting upserts via `ON CONFLICT` in PostgreSQL or `ON DUPLICATE KEY UPDATE` in MySQL), UPDATE changes matching rows, and DELETE removes matching rows. Omitting WHERE can affect every row. In application code, always pass user input through **parameterized queries (prepared statements)** rather than string concatenation to prevent **SQL injection**. This transaction demonstrates the operations and restores the original state:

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

DELETE removes selected rows with WHERE and logs row deletions. TRUNCATE empties a table through faster storage deallocation and can reset identity sequences depending on the engine. DROP removes both its definition and data. PostgreSQL can roll back both TRUNCATE and DROP inside a transaction, whereas MySQL issues an implicit commit for DDL statements; "TRUNCATE can never be rolled back" is engine-dependent.

## SELECT, DISTINCT and aliases
SELECT chooses result expressions; AS gives a readable alias. DISTINCT removes duplicate result rows, not just duplicates in the first column. Without ORDER BY, result ordering is unspecified.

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
WHERE filters rows before grouping. ORDER BY establishes output ordering; add a tie-breaker for deterministic results. PostgreSQL LIMIT restricts row count; FETCH FIRST is a more portable alternative. LIMIT without suitable ordering does not identify the "first" business records.

```sql
SELECT name, salary FROM Employees ORDER BY salary DESC, id LIMIT 2;
```

Result:

| name | salary |
| --- | --- |
| Ana | 100 |
| Ben | 80 |

## LIKE, IN and BETWEEN
LIKE matches a text pattern: % means any sequence; _ means one character. IN tests membership in a list or subquery. BETWEEN includes both endpoints. PostgreSQL LIKE is case-sensitive; other engines/collations differ. NULL affects these predicates too.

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
NULL represents missing or unknown data. Use IS NULL or IS NOT NULL, not = NULL. Comparisons with NULL yield **unknown** under SQL's **three-valued logic** (`TRUE`, `FALSE`, `UNKNOWN`): `UNKNOWN AND FALSE = FALSE`, `UNKNOWN OR TRUE = TRUE`, `UNKNOWN AND TRUE = UNKNOWN`, and `NOT UNKNOWN = UNKNOWN`. WHERE retains only `TRUE` results; even `NULL = NULL` is `UNKNOWN`. Use `COALESCE(a, b)` for the first non-null value, `NULLIF(a, b)` to turn equal values into `NULL` (such as guarding against division by zero), and `IS DISTINCT FROM` for null-safe inequality.

```sql
SELECT name FROM Employees WHERE dept_id IS NULL ORDER BY id;
```

Result:

| name |
| --- |
| Cara |

## Aggregates and COUNT
COUNT(*) counts rows (including all-NULL rows); COUNT(column) counts non-null values. In modern PostgreSQL, MySQL and SQL Server, `COUNT(*)` and `COUNT(1)` are semantically identical, and `COUNT(*)` is idiomatic. SUM, AVG, MIN and MAX ignore NULL inputs. On an empty input, COUNT returns zero; the others generally return NULL. AVG(salary) is not necessarily SUM(salary)/COUNT(*) when salary can be missing. For conditional counts, use `COUNT(*) FILTER (WHERE ...)` (PostgreSQL/standard) or `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` (portable).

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
GROUP BY combines rows with equal grouping values so aggregates describe each group. It reduces several rows to a group result. Group selected non-aggregated fields appropriately (unless functionally dependent on the group key); selecting an ungrouped column errors in PostgreSQL and strict SQL modes (`ONLY_FULL_GROUP_BY` in MySQL). Do not select an arbitrary employee name from a group.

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
WHERE decides which input rows enter grouping. HAVING filters resulting groups, such as departments with at least two employees. Aggregate conditions normally belong in HAVING, not WHERE.

```sql
SELECT dept_id, COUNT(*) AS employees FROM Employees
WHERE dept_id IS NOT NULL GROUP BY dept_id HAVING COUNT(*) >= 2 ORDER BY dept_id;
```

Result:

| dept_id | employees |
| --- | --- |
| 10 | 3 |

## Logical query processing order
Reason in this order: **FROM/JOIN and ON → WHERE → GROUP BY → HAVING → window calculations → SELECT → DISTINCT → ORDER BY → LIMIT/FETCH**. This is a conceptual order, not a physical execution plan. It explains why a SELECT alias is generally unavailable in WHERE and why window results are filtered using an outer query.

FROM/ON supplies rows, WHERE filters rows, GROUP BY builds groups, HAVING filters groups, windows calculate per-row results, then SELECT/DISTINCT/ORDER BY/LIMIT shape output.

## INNER JOIN
An inner join returns every pair satisfying ON. Repeated matches produce repeated output combinations; a join does not silently pick one matching row.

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
A left join preserves every left row. Unmatched right-side columns become NULL. Cara therefore remains with no department label.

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
A right join preserves every right row. Reversing the inputs of a LEFT JOIN often expresses the same result more conveniently. Support remains despite having no employee.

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
A full outer join preserves unmatched rows from both sides, as well as all matching pairs. Here both Cara and Support remain. PostgreSQL supports FULL OUTER JOIN; some engines require another formulation.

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
A cross join returns every combination. The example limits inputs to two employees and two departments, yielding four rows. Accidentally omitting an intended join condition can produce a much larger result.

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
A self join aliases one table into different roles. Match employees to managers through manager_id; no separate manager table is needed. A left self join also retains employees with no manager.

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
An **equijoin** uses equality, such as e.dept_id = d.dept_id; this is a condition style, not a replacement for INNER/LEFT preservation rules. NATURAL JOIN infers equality from all common column names, so adding a same-named column can change its meaning. Prefer explicit ON conditions in application code.

Departments has one row per key, while several employees reference Engineering. All those employees appear in the join. If both inputs have two rows for a matching key, they produce four matching combinations.

For INNER, Ana/Ben/Esha match Engineering and Dev matches Sales. LEFT also keeps Cara with NULL department. RIGHT also keeps Support with NULL employee. FULL keeps both unmatched sides.

## ON vs WHERE in an outer join
ON decides matches; WHERE filters the joined result afterward. A right-side WHERE predicate can discard null-extended rows and remove the preservation intended by LEFT JOIN. Putting the condition in ON instead limits matches while preserving the left rows. Conversely, putting a left-table filter inside a LEFT JOIN's ON clause does not drop unmatched left rows; it only prevents them from matching, leaving right columns NULL.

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
A **subquery** is nested inside another statement. A **non-correlated** subquery is independent of the outer row. A **correlated** subquery refers to outer-row values. Optimizers can transform both; correlated syntax does not guarantee literal repeated execution for each row.

The second-highest **distinct** salary can be found with a non-correlated subquery. This version returns NULL if a second distinct non-null salary does not exist:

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
IN compares a value with returned values. EXISTS asks whether a subquery returns any row; its selected expression is irrelevant to that question. Neither is universally faster.

For missing relationships, `NOT EXISTS` (or the anti-join pattern `LEFT JOIN ... WHERE right.key IS NULL`) avoids the `NOT IN` trap: `1 NOT IN (2, NULL)` evaluates to `1 <> 2 AND 1 <> NULL`, which is `TRUE AND UNKNOWN = UNKNOWN`, returning **zero rows** whenever the subquery yields any NULL.

```sql
SELECT d.dept_name FROM Departments d WHERE NOT EXISTS
 (SELECT 1 FROM Employees e WHERE e.dept_id=d.dept_id) ORDER BY d.dept_id;
```

Result:

| dept_name |
| --- |
| Support |

## UNION vs UNION ALL, INTERSECT and EXCEPT
UNION combines compatible results and removes duplicates. UNION ALL keeps duplicates and avoids that deduplication work. INTERSECT keeps common rows; EXCEPT keeps left-side rows absent from the right. Their plain forms remove duplicates; PostgreSQL also supports ALL variants for multiplicities. The algebra chapter gives small executable set examples.

## Common Table Expressions
A **CTE**, introduced with WITH, names a query result within one statement. It improves readability and lets a later query refer to intermediate work. **`WITH RECURSIVE`** handles hierarchical data such as traversing `manager_id` org-chart chains or bill-of-materials trees. A CTE is not automatically a persistent table or performance optimization; PostgreSQL may inline or materialize it depending on the query.

## Window functions, OVER and PARTITION BY
A **window function** computes across related rows without collapsing individual rows. OVER defines the window; PARTITION BY separates groups, and its ORDER BY establishes calculation order within each group. This does not automatically sort final output. **`LAG`/`LEAD`** read preceding or following rows (essential for consecutive-row, retention and day-over-day problems), while `FIRST_VALUE`/`LAST_VALUE` read frame boundaries.

GROUP BY returns one row per department; a window average can attach that average to each employee. Ordered window aggregates also have a **frame** defaulting to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` (not `ROWS`). Because `RANGE` groups peers with equal `ORDER BY` values, ties accumulate together, and `LAST_VALUE` stops at the current peer group unless you explicitly specify `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.

## ROW_NUMBER, RANK and DENSE_RANK
ROW_NUMBER gives different positions to rows; include a tie-breaker when deterministic ordering matters. RANK gives ties the same rank and leaves gaps. DENSE_RANK gives ties the same rank without gaps. Do not add id to a salary-ranking window when equal salaries should tie.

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
Filter window results with an outer query or CTE. This returns the top two **distinct salary bands** per department, so ties may produce more than two employees. For exactly two rows per group, use ROW_NUMBER with salary DESC, id. For the Nth-highest distinct salary overall, omit PARTITION BY, use DENSE_RANK and filter rank = N (returning no rows if absent; an alternative `SELECT DISTINCT salary ... ORDER BY salary DESC OFFSET N-1 LIMIT 1` returns empty rather than NULL unless wrapped in a scalar subquery).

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
Define which columns make a duplicate. Email is constrained unique, so this example finds repeated (dept_id, salary) groups. GROUP BY/HAVING finds duplicate groups, not an arbitrary row that is safe to delete.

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
A **view** stores a query definition and usually reflects current underlying data when queried; simple single-table views without aggregates, `DISTINCT` or `GROUP BY` are often updatable, and views help restrict column/row visibility. A **materialized view** stores the result, which can become stale until refreshed. It trades storage/refresh work for potentially faster reads. PostgreSQL supports REFRESH MATERIALIZED VIEW; automatic refresh and updateability rules vary by engine.

## Procedures, functions and triggers
A **stored procedure** packages server-side work, invoked using CALL in PostgreSQL. A **function** returns a value or table and can appear in suitable query expressions. A **trigger** runs automatically on a configured event (`BEFORE` or `AFTER` `INSERT`/`UPDATE`/`DELETE`, either per row or per statement). Syntax and transaction rules differ between engines. Keep hidden side effects documented; memorizing procedural-language syntax is outside this module.

Sources: [Joins](https://www.postgresql.org/docs/15/queries-table-expressions.html), [SELECT](https://www.postgresql.org/docs/15/sql-select.html), [Aggregates](https://www.postgresql.org/docs/15/functions-aggregate.html), [Window functions](https://www.postgresql.org/docs/15/tutorial-window.html), [CTEs](https://www.postgresql.org/docs/15/queries-with.html), [Views](https://www.postgresql.org/docs/15/rules-materializedviews.html).
