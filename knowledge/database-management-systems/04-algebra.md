# Relational algebra

## Operations over relations
**Relational algebra** is a procedural query model where operations transform relations into new relations (unlike **relational calculus**, which is declarative and specifies *what* to retrieve rather than *how*). Its six fundamental operators are selection (`σ`), projection (`π`), union (`∪`), set difference (`−`), Cartesian product (`×`), and rename (`ρ`); intersection (`R ∩ S = R − (R − S)`), joins, and division are all derived from them. Classical algebra operates on unordered sets with no duplicates, whereas SQL defaults to bags (multisets) that allow duplicates unless you add `DISTINCT`.

In the set examples below, `A(x)` contains `{10, 20}` and `B(x)` contains `{20, 30}`.

## Selection
**Selection** filters rows matching a condition: `σ(salary >= 80)(Employees)`. Strictly speaking, selection keeps every column intact; the query below prints just `id`, `name`, and `salary` for readability:

```sql
SELECT id, name, salary FROM Employees WHERE salary >= 80 ORDER BY id;
```

Result:

| id | name | salary |
| --- | --- | --- |
| 1 | Ana | 100 |
| 2 | Ben | 80 |
| 4 | Dev | 80 |
| 5 | Esha | 80 |

## Projection
**Projection** keeps only chosen columns, `π(dept_id)(Employees)`, removing duplicates in classical algebra. Filtering out `NULL` here reproduces the clean classical set:

```sql
SELECT DISTINCT dept_id FROM Employees WHERE dept_id IS NOT NULL ORDER BY dept_id;
```

Result:

| dept_id |
| --- |
| 10 |
| 20 |

## Union
**Union** (`A ∪ B`) returns rows appearing in either relation (`{10, 20, 30}`). Both inputs must have the same number of columns with compatible types.

```sql
WITH A(x) AS (VALUES (10),(20)), B(x) AS (VALUES (20),(30))
SELECT x FROM A UNION SELECT x FROM B ORDER BY x;
```

Result:

| x |
| --- |
| 10 |
| 20 |
| 30 |

## Set difference
**Difference** (`A − B`, written `EXCEPT` in SQL) keeps rows in `A` that are missing from `B` (`{10}`). Unlike union and intersection, swapping the two inputs changes the result.

```sql
WITH A(x) AS (VALUES (10),(20)), B(x) AS (VALUES (20),(30))
SELECT x FROM A EXCEPT SELECT x FROM B ORDER BY x;
```

Result:

| x |
| --- |
| 10 |

## Intersection
**Intersection**, A ∩ B, retains common tuples: {20}. SQL uses INTERSECT.

```sql
WITH A(x) AS (VALUES (10),(20)), B(x) AS (VALUES (20),(30))
SELECT x FROM A INTERSECT SELECT x FROM B ORDER BY x;
```

Result:

| x |
| --- |
| 20 |

## Cartesian product
**Cartesian product** (`A × B`, written `CROSS JOIN` in SQL) pairs every row of `A` with every row of `B`, so two rows times two rows yields four pairs.

```sql
WITH A(x) AS (VALUES (10),(20)), B(y) AS (VALUES (20),(30))
SELECT x, y FROM A CROSS JOIN B ORDER BY x, y;
```

Result:

| x | y |
| --- | --- |
| 10 | 20 |
| 10 | 30 |
| 20 | 20 |
| 20 | 30 |

## Rename
**Rename**, ρ, names relations or attributes to avoid ambiguity, especially when a relation appears twice. SQL aliases express the idea:

```sql
SELECT e.name AS employee FROM Employees AS e WHERE e.id = 1;
```

Result:

| employee |
| --- |
| Ana |

## Joins
A **theta join** (`R ⋈condition S`) filters a Cartesian product by a join predicate; using equality produces an **equijoin**. A **natural join** matches all shared column names automatically and keeps one copy of each, which makes it fragile whenever a table later gains a matching column name. Extended algebra also defines **left/right/full outer joins** (`⟕`, `⟖`, `⟗`), **semijoin** (`⋉`, rows in `R` that have a match in `S`), and **antijoin** (`▷`, rows in `R` with no match in `S`, matching `NOT EXISTS`). The SQL chapter walks through each join with full inputs and outputs.

## Division
**Division** answers "which entities are linked to *every* required item?" Using fundamental operators, `R(X, Y) ÷ S(Y) = π_X(R) − π_X((π_X(R) × S) − R)`: start with all candidate `X` values, then subtract any candidate missing at least one required `Y`. Below, `Taken` has `(Ana, DB)`, `(Ana, OS)`, and `(Ben, DB)`, while `Required` has `DB` and `OS`, so `Taken ÷ Required` returns only `Ana` (Ben is missing OS).

```sql
WITH Taken(student,course) AS (VALUES ('Ana','DB'),('Ana','OS'),('Ben','DB')),
Required(course) AS (VALUES ('DB'),('OS'))
SELECT DISTINCT t.student FROM Taken t
WHERE NOT EXISTS (
 SELECT 1 FROM Required r WHERE NOT EXISTS (
  SELECT 1 FROM Taken t2 WHERE t2.student=t.student AND t2.course=r.course
 )
) ORDER BY t.student;
```

Result:

| student |
| --- |
| Ana |

The double `NOT EXISTS` keeps every student for whom no required course is missing, and naturally treats an empty `Required` set as satisfied by every student.

Sources: [Relational algebra](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [SQL set combinations](https://www.postgresql.org/docs/15/queries-union.html).
