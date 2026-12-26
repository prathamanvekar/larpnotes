# Keys and constraints

## Consistent sample tables
All queries in this module share these two small tables, using simple integer amounts rather than a full payroll schema. `NULL` always means missing or unknown (never the text `"NULL"`). Notice that Cara has no department and Support has no employees, which makes outer-join and `NULL` edge cases visible right away.

**Departments**

| dept_id | dept_name |
| --- | --- |
| 10 | Engineering |
| 20 | Sales |
| 30 | Support |

**Employees (email omitted here; see setup)**

| id | name | dept_id | salary | manager_id |
| --- | --- | --- | --- | --- |
| 1 | Ana | 10 | 100 | NULL |
| 2 | Ben | 10 | 80 | 1 |
| 3 | Cara | NULL | 70 | NULL |
| 4 | Dev | 20 | 80 | NULL |
| 5 | Esha | 10 | 80 | 1 |

This PostgreSQL script creates both tables with sample data; rerun it before any standalone example that modifies rows.

```sql
CREATE TABLE Departments (
  dept_id integer PRIMARY KEY,
  dept_name text NOT NULL UNIQUE
);
CREATE TABLE Employees (
  id integer PRIMARY KEY,
  name text NOT NULL,
  dept_id integer REFERENCES Departments(dept_id) ON DELETE SET NULL,
  salary integer NOT NULL CHECK (salary >= 0),
  manager_id integer REFERENCES Employees(id),
  email text NOT NULL UNIQUE
);
INSERT INTO Departments VALUES (10,'Engineering'),(20,'Sales'),(30,'Support');
INSERT INTO Employees VALUES
 (1,'Ana',10,100,NULL,'ana@example.com'),
 (2,'Ben',10,80,1,'ben@example.com'),
 (3,'Cara',NULL,70,NULL,'cara@example.com'),
 (4,'Dev',20,80,NULL,'dev@example.com'),
 (5,'Esha',10,80,1,'esha@example.com');
```

## Super key
A **super key** is any set of columns that uniquely identifies every row under the table's business rules (not just in one small sample). If `id` is unique, both `{id}` and `{id, name}` are super keys.

## Candidate key
A **candidate key** is a *minimal* super key: removing any column breaks uniqueness. Here *minimal* means no redundant columns, not fewest columns overall, so a 1-column key and a 2-column key can both be candidate keys. Because both `id` and mandatory unique `email` identify an employee in our schema, both are candidate keys (which is why `email` is `UNIQUE NOT NULL`).

## Primary and alternate keys
The **primary key** is the candidate key you choose as the table's main identifier; every other candidate key becomes an **alternate key**. Picking `id` does not stop `email` from remaining a candidate key, and a primary key can span multiple columns.

## Composite keys
A **composite key** combines multiple columns when no single column identifies a row on its own, as in `Enrollment(student_id, course_id)`. A composite super key that includes extra, unneeded columns is not a candidate key.

## Natural vs surrogate keys
A **natural key** comes from the domain itself (such as an employee badge code), whereas a **surrogate key** is an artificial identifier generated purely for the database (such as an auto-incremented integer). Surrogate keys keep references stable when business fields change, though you still need `UNIQUE` constraints for true business uniqueness.

## Foreign keys
A **foreign key** forces each non-null referencing value to match an existing `PRIMARY KEY` or `UNIQUE` key in another table or the same table (a self-referencing key, like `Employees.manager_id` pointing to `Employees.id`). Foreign keys do not need to be unique (many employees can share a department) and may be `NULL` when the relationship is optional.

## PRIMARY KEY vs UNIQUE
A table can have only one **`PRIMARY KEY`** (unique and `NOT NULL`), but any number of **`UNIQUE`** constraints. In standard SQL, PostgreSQL, and MySQL InnoDB, an ordinary `UNIQUE` column allows multiple `NULL` values (PostgreSQL 15+ adds `UNIQUE NULLS NOT DISTINCT` to forbid them), whereas SQL Server historically allows only one `NULL`, because a second `NULL` would be counted as a duplicate and hence not `UNIQUE`. That is why `UNIQUE` alone on a nullable `email` would not guarantee a mandatory identifier.

## Domain, entity and referential integrity
Databases enforce three foundational integrity rules alongside application logic: **domain integrity** keeps column values within valid types and ranges, **entity integrity** keeps primary keys unique and non-null, and **referential integrity** keeps foreign-key links pointing to real rows.

## NOT NULL, CHECK and DEFAULT
`NOT NULL` forbids missing values, while `CHECK` validates a rule such as `salary >= 0`. Watch out for a classic PostgreSQL trap: `CHECK` allows `NULL` because an `UNKNOWN` predicate is not rejected, so pair it with `NOT NULL` when values are required. `DEFAULT` supplies a fallback only when a column is omitted or given `DEFAULT` explicitly; passing `NULL` still stores `NULL`.

## CASCADE, SET NULL and RESTRICT
When a referenced parent row is deleted (or its key updated), referential actions decide what happens to child rows:

- **`CASCADE`:** deletes (or updates) the dependent child rows automatically.
- **`SET NULL`:** clears nullable foreign-key columns in the child rows.
- **`SET DEFAULT`:** assigns the column's default value (which must itself reference a valid parent).
- **`RESTRICT`:** rejects the deletion immediately while any child row still references it.
- **`NO ACTION` (PostgreSQL default):** also rejects lingering references, but unlike `RESTRICT` it can be deferred until statement or transaction end so another action can clear the reference first.

```sql
-- Syntax snippets (ON UPDATE accepts the same actions)
dept_id integer REFERENCES Departments(dept_id) ON DELETE CASCADE
dept_id integer REFERENCES Departments(dept_id) ON DELETE SET NULL
dept_id integer DEFAULT 0 REFERENCES Departments(dept_id) ON DELETE SET DEFAULT
dept_id integer REFERENCES Departments(dept_id) ON DELETE RESTRICT
dept_id integer REFERENCES Departments(dept_id) ON DELETE NO ACTION
```

Choose these actions from real ownership rules: deleting a department should rarely wipe out its employees automatically.

Sources: [Constraints and referential actions](https://www.postgresql.org/docs/15/ddl-constraints.html), [Relational keys](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html).
