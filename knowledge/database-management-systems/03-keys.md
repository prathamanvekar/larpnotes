# Keys and constraints

## Consistent sample tables
Queries reuse these small tables. Amounts are integer teaching units, not a payroll model. NULL means missing/unknown, not the string "NULL". Cara deliberately has no department; Support deliberately has no employee.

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

The following PostgreSQL setup is complete. Recreate it before an independent example that changes data.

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
A **super key** is any attribute set that uniquely identifies a row under the intended data rules. If id is unique, {id} and {id, name} are both super keys. Uniqueness in today's small sample is insufficient: it must hold for every valid instance.

## Candidate key
A **candidate key** is a minimal super key: removing any attribute destroys the guarantee. Here *minimal* means no redundant attribute, not necessarily the fewest columns overall: a 1-column key and a 2-column key can both be candidate keys. If id and mandatory unique email each identify an employee, each is a candidate key. Our email is UNIQUE and NOT NULL for that reason.

## Primary and alternate keys
The **primary key** is the candidate key chosen as the principal identifier. Other candidate keys are **alternate keys**. Choosing id does not stop email being a candidate key. One primary key constraint can contain several columns.

## Composite keys
A **composite key** contains several attributes. Enrollment(student_id, course_id) needs the pair when neither column alone identifies an enrollment. A composite super key containing unnecessary columns is not a candidate key.

## Natural vs surrogate keys
A **natural key** has domain meaning, such as an officially unique employee code. A **surrogate key** is introduced as an identifier, such as a generated integer. Surrogates can provide stable references but do not remove the need to enforce business uniqueness separately.

## Foreign keys
A **foreign key** requires a referencing value to match a `PRIMARY KEY` or `UNIQUE` key in another or the same table (a self-referencing foreign key, such as `manager_id` referencing `Employees.id`). Employees.dept_id references Departments.dept_id. Repeated department IDs in Employees are expected: foreign keys need not be unique. A nullable foreign key can mean no department.

## PRIMARY KEY vs UNIQUE
PRIMARY KEY enforces uniqueness and non-nullness. A table has one primary key but can have several UNIQUE constraints. Standard SQL, PostgreSQL and MySQL (InnoDB) allow multiple NULLs in an ordinary UNIQUE column (PostgreSQL 15+ adds `UNIQUE NULLS NOT DISTINCT` to forbid them). SQL Server historically allows only one NULL in a standard UNIQUE constraint. UNIQUE alone on nullable email would not provide the mandatory identifier assumed above.

## Domain, entity and referential integrity
**Domain integrity** restricts values to types and permitted ranges. **Entity integrity** makes primary keys unique and non-null. **Referential integrity** keeps references valid. They address different problems and complement transaction logic.

## NOT NULL, CHECK and DEFAULT
NOT NULL rejects missing values. CHECK validates a condition, such as salary >= 0. In PostgreSQL, CHECK evaluating to unknown because of NULL is not a violation, so NOT NULL may also be needed. DEFAULT supplies a value when omitted or requested with DEFAULT; it does not replace an explicit NULL.

## CASCADE, SET NULL and RESTRICT
On referenced-row deletion, **CASCADE** deletes corresponding referencing rows; **SET NULL** clears nullable foreign keys; **SET DEFAULT** assigns the column's default value (which must still satisfy the reference); **RESTRICT** rejects deletion immediately while references remain. In PostgreSQL, the default **NO ACTION** also rejects deletion, but unlike RESTRICT it can be deferred until statement or transaction end so another action may clear the reference first. Choose based on ownership and retention rules. Deleting a department should not casually delete employees. Similar actions can apply to key updates.

Sources: [Constraints and referential actions](https://www.postgresql.org/docs/15/ddl-constraints.html), [Relational keys](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html).
