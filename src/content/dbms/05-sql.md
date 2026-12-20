### SQL command families
**SQL** defines, queries and changes relational data. **DDL** defines the structure (CREATE, ALTER, DROP). **DML** changes rows (INSERT, UPDATE, DELETE). SELECT is often classified separately as **DQL**, though many classifications include it within DML. **DCL** controls privileges (GRANT, REVOKE). **TCL** controls transactions (COMMIT, ROLLBACK, SAVEPOINT). These are teaching categories.

### CREATE, ALTER and DROP
CREATE creates an object. ALTER changes its definition. DROP removes the object. The setup demonstrates CREATE TABLE. This separate example does not change the sample data:

```sql
CREATE TEMP TABLE draft (id integer PRIMARY KEY);
ALTER TABLE draft ADD COLUMN title text;
DROP TABLE draft;
```

### INSERT, UPDATE and DELETE
INSERT adds rows. UPDATE changes matching rows. DELETE removes matching rows. If you omit WHERE, the statement can affect every row. This transaction demonstrates the operations and restores the original state:

```sql
BEGIN;
INSERT INTO Departments VALUES (40, 'Draft');
UPDATE Departments SET dept_name = 'Temporary' WHERE dept_id = 40;
DELETE FROM Departments WHERE dept_id = 40;
ROLLBACK;
```

### DELETE vs TRUNCATE vs DROP
DELETE removes selected rows and supports WHERE. TRUNCATE empties a table without a row filter, usually through a different storage/locking path. DROP removes its definition and data. PostgreSQL can roll back TRUNCATE inside a transaction; "TRUNCATE can never be rolled back" is engine-dependent. Identity resets, triggers, locks and implicit commits also differ between engines.

### SELECT, DISTINCT and aliases
SELECT chooses the result expressions. AS gives an expression a readable alias. DISTINCT removes duplicate result rows, not just duplicates in the first column. Without ORDER BY, SQL does not guarantee the result order.

```sql
SELECT DISTINCT salary AS amount FROM Employees ORDER BY amount DESC;
```

Result:

| amount |
| --- |
| 100 |
| 80 |
| 70 |

### WHERE, ORDER BY and LIMIT
WHERE filters rows before grouping. ORDER BY sets the output order. Add a tie-breaker to keep that order consistent when values are equal. PostgreSQL LIMIT restricts the row count. FETCH FIRST works in more database engines. LIMIT without suitable ordering does not identify the "first" business records.

```sql
SELECT name, salary FROM Employees ORDER BY salary DESC, id LIMIT 2;
```

Result:

| name | salary |
| --- | --- |
| Ana | 100 |
| Ben | 80 |

### LIKE, IN and BETWEEN
LIKE matches a text pattern. The % symbol means any sequence of characters. The _ symbol means one character. IN tests membership in a list or subquery. BETWEEN includes both endpoints. PostgreSQL LIKE is case-sensitive. Other database engines and collations can behave differently. NULL affects these predicates too.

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

### NULL and three-valued logic
NULL represents missing or unknown data. Use IS NULL or IS NOT NULL, not = NULL. Comparisons with NULL usually give an unknown result. WHERE keeps only rows for which its condition is true. Even NULL = NULL is unknown.

```sql
SELECT name FROM Employees WHERE dept_id IS NULL ORDER BY id;
```

Result:

| name |
| --- |
| Cara |

### Aggregates and COUNT
COUNT(*) counts rows. COUNT(column) counts non-null values. SUM, AVG, MIN and MAX ignore NULL inputs. For an empty input, COUNT returns zero. SUM, AVG, MIN and MAX generally return NULL. AVG(salary) is not necessarily SUM(salary)/COUNT(*) when salary can be missing.

```sql
SELECT COUNT(*) AS total, COUNT(dept_id) AS assigned,
 SUM(salary) AS total_salary, ROUND(AVG(salary),2) AS avg_salary,
 MIN(salary) AS lowest, MAX(salary) AS highest FROM Employees;
```

Result:

| total | assigned | total_salary | avg_salary | lowest | highest |
| --- | --- | --- | --- | --- | --- |
| 5 | 4 | 410 | 82 | 70 | 100 |

### GROUP BY
GROUP BY combines rows with equal grouping values so aggregates describe each group. It reduces several rows to a group result. Include selected non-aggregated fields in the appropriate grouping. Do not select an arbitrary employee name from a group.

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

### HAVING vs WHERE
WHERE decides which input rows enter grouping. HAVING filters resulting groups, such as departments with at least two employees. Aggregate conditions normally belong in HAVING, not WHERE.

```sql
SELECT dept_id, COUNT(*) AS employees FROM Employees
WHERE dept_id IS NOT NULL GROUP BY dept_id HAVING COUNT(*) >= 2 ORDER BY dept_id;
```

Result:

| dept_id | employees |
| --- | --- |
| 10 | 3 |

### Logical query processing order
Reason in this order: **FROM/JOIN and ON → WHERE → GROUP BY → HAVING → window calculations → SELECT → DISTINCT → ORDER BY → LIMIT/FETCH**. This is a conceptual order, not a physical execution plan. A SELECT alias is generally unavailable in WHERE because of this order. Use an outer query to filter window results.

<!-- diagram:db-query-order -->

### INNER JOIN
An inner join returns every pair satisfying ON. Repeated matches produce repeated output combinations. A join does not select only one matching row.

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

### LEFT JOIN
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

### RIGHT JOIN
A right join preserves every right row. You can often express the same result more simply with LEFT JOIN and reversed inputs. Support remains despite having no employee.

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

### FULL OUTER JOIN
A full outer join preserves unmatched rows from both sides, as well as all matching pairs. Here both Cara and Support remain. PostgreSQL supports FULL OUTER JOIN. Some database engines require a different query.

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

### CROSS JOIN
A cross join returns every combination. The example limits inputs to two employees and two departments, which gives four rows. Accidentally omitting an intended join condition can produce a much larger result.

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

### SELF JOIN
A self join aliases one table into different roles. Match employees to managers through manager_id. You do not need a separate manager table. A left self join also retains employees with no manager.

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

### Equijoins, natural joins and duplicate matches
An **equijoin** uses an equality condition, such as e.dept_id = d.dept_id. This condition does not replace the row-preservation rules for INNER JOIN or LEFT JOIN. NATURAL JOIN uses equality conditions for all column names that the tables share. Adding another shared column name can change the result. Prefer explicit ON conditions in application code.

Departments has one row per key, while several employees reference Engineering. All those employees appear in the join. If both inputs have two rows for a matching key, they produce four matching combinations.

<!-- diagram:db-join -->

### ON vs WHERE in an outer join
ON determines which rows match. WHERE then filters the joined result. A right-side WHERE predicate can discard null-extended rows and remove the preservation intended by LEFT JOIN. Putting the condition in ON instead limits matches while preserving the left rows.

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

### Subqueries and correlated subqueries
A **subquery** is nested inside another statement. A **non-correlated** subquery is independent of the outer row. A **correlated** subquery refers to outer-row values. The optimizer can transform both types. A correlated subquery does not necessarily execute separately for each outer row.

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

### IN vs EXISTS and missing matches
IN compares a value with returned values. EXISTS checks whether a subquery returns any row. Its selected expression does not affect this check. Neither IN nor EXISTS is always faster.

Use NOT EXISTS to check for missing relationships without the NOT IN problem. A subquery NULL can make NOT IN unknown instead of true.

```sql
SELECT d.dept_name FROM Departments d WHERE NOT EXISTS
 (SELECT 1 FROM Employees e WHERE e.dept_id=d.dept_id) ORDER BY d.dept_id;
```

Result:

| dept_name |
| --- |
| Support |

### UNION vs UNION ALL, INTERSECT and EXCEPT
UNION combines compatible results and removes duplicates. UNION ALL keeps duplicates and avoids that deduplication work. INTERSECT keeps common rows. EXCEPT keeps left-side rows that are absent from the right side. Their plain forms remove duplicates. PostgreSQL also supports ALL variants that account for duplicate counts. The algebra chapter gives small executable set examples.

### Common Table Expressions
A **CTE**, introduced with WITH, names a query result within one statement. It improves readability and lets a later query refer to intermediate work. A CTE is not automatically a stored table or a performance improvement. PostgreSQL can inline or materialize it, depending on the query.

### Window functions, OVER and PARTITION BY
A **window function** computes across related rows without collapsing individual rows. OVER defines the window. PARTITION BY separates the groups. ORDER BY inside OVER sets the calculation order within each group. This does not automatically sort final output.

GROUP BY returns one row per department. A window average can attach the department average to each employee. Ordered window aggregates also have a **frame**. For a whole-partition total, specify the frame. Do not rely on the default frame, which can produce a running total.

### ROW_NUMBER, RANK and DENSE_RANK
ROW_NUMBER gives each row a different position. Include a tie-breaker when the order must be consistent. RANK gives ties the same rank and leaves gaps. DENSE_RANK gives ties the same rank without gaps. Do not add id to a salary-ranking window when equal salaries should tie.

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

### Top N per group and Nth-highest salary
Filter window results with an outer query or CTE. This returns the top two **distinct salary bands** per department, so ties may produce more than two employees. For exactly two rows per group, use ROW_NUMBER with salary DESC, id. To find the Nth-highest distinct salary overall, omit PARTITION BY. Use DENSE_RANK. Then filter for rank = N. No such rank means no rows.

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

### Finding duplicate records
Define which columns make a duplicate. Email is constrained unique, so this example finds repeated (dept_id, salary) groups. GROUP BY/HAVING finds duplicate groups, not an arbitrary row that is safe to delete.

```sql
SELECT dept_id,salary,COUNT(*) AS copies FROM Employees
GROUP BY dept_id,salary HAVING COUNT(*) > 1 ORDER BY dept_id,salary;
```

Result:

| dept_id | salary | copies |
| --- | --- | --- |
| 10 | 80 | 2 |

### Highest salary in each department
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

### Views vs materialized views
A **view** stores a query definition and usually reflects current underlying data when queried. A **materialized view** stores the result, which can become stale until refreshed. It trades storage/refresh work for potentially faster reads. PostgreSQL supports REFRESH MATERIALIZED VIEW. Rules for automatic refresh and updates differ between database engines.

### Procedures, functions and triggers
A **stored procedure** packages server-side work, invoked using CALL in PostgreSQL. A **function** returns a value or table and can appear in suitable query expressions. A **trigger** automatically runs on a configured event, such as a row update. Syntax and transaction rules differ between engines. Document hidden side effects. This module does not require you to memorize procedural-language syntax.

Sources: [Joins](https://www.postgresql.org/docs/15/queries-table-expressions.html), [SELECT](https://www.postgresql.org/docs/15/sql-select.html), [Aggregates](https://www.postgresql.org/docs/15/functions-aggregate.html), [Window functions](https://www.postgresql.org/docs/15/tutorial-window.html), [CTEs](https://www.postgresql.org/docs/15/queries-with.html), [Views](https://www.postgresql.org/docs/15/rules-materializedviews.html).
