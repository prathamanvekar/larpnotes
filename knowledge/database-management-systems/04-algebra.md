# Relational algebra

## Operations over relations
**Relational algebra** is a procedural query model: operations take relations as input and produce a relation as output (contrast **relational calculus**, which is declarative and states *what* to retrieve rather than *how*). The six fundamental operators are selection (σ), projection (π), union (∪), set difference (−), Cartesian product (×) and rename (ρ); intersection (`R ∩ S = R − (R − S)`), joins and division can be derived from them. Classical algebra uses set semantics, with no duplicate tuples or inherent ordering. SQL normally uses bags, so DISTINCT may be needed to reproduce an algebraic result.

For set examples, input A(x) contains {10,20}, and B(x) contains {20,30}. They are one-column relations.

## Selection
**Selection** keeps rows satisfying a predicate: σ(salary >= 80)(Employees). Selection itself leaves columns unchanged; this SQL example displays only id, name and salary for clarity. SQL and output:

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
**Projection** keeps attributes: π(dept_id)(Employees), eliminating duplicate tuples in classical algebra. Avoiding SQL NULL in this classical example, project only assigned departments:

```sql
SELECT DISTINCT dept_id FROM Employees WHERE dept_id IS NOT NULL ORDER BY dept_id;
```

Result:

| dept_id |
| --- |
| 10 |
| 20 |

## Union
**Union**, A ∪ B, returns tuples in either compatible relation: {10,20,30}. Corresponding columns need compatible types and the same column count.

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
**Difference**, A − B, retains A's tuples absent from B: {10}. SQL uses EXCEPT; operand order matters.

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
**Cartesian product**, A × B, pairs every row from each input. Two rows times two rows gives four result rows. SQL uses CROSS JOIN.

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
A **theta join**, R ⋈condition S, retains product pairs satisfying its condition. Equality gives an equijoin. A natural join matches common-named attributes and returns one copy of each; this can be fragile under SQL schema changes. Extended algebra also defines **left/right/full outer joins** (⟕, ⟖, ⟗), **semijoin** (⋉, rows of R with a match in S) and **antijoin** (▷, rows of R with no match in S, matching `NOT EXISTS`). The SQL chapter gives individual join explanations, inputs, queries and outputs.

## Division
**Division** asks "which entities relate to every required item?" Using fundamental operators, `R(X, Y) ÷ S(Y) = π_X(R) − π_X((π_X(R) × S) − R)`: start with every candidate X, then subtract candidates paired with any missing Y. Input Taken(student,course) contains (Ana,DB), (Ana,OS), (Ben,DB); Required(course) contains DB and OS. Taken ÷ Required returns Ana. Ben is missing OS.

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

Double NOT EXISTS keeps a student for whom no required course is missing. It also follows the usual rule that every item in an empty required set is satisfied.

Sources: [Relational algebra](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [SQL set combinations](https://www.postgresql.org/docs/15/queries-union.html).
