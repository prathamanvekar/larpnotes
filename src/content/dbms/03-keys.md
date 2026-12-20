### Consistent sample tables
Queries reuse these small tables. The amounts use integer units for these examples. They do not represent a payroll model. NULL means missing or unknown, not the string "NULL". Cara has no department in this example. Support has no employee.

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

### Super key
A **super key** is any attribute set that uniquely identifies a row under the intended data rules. If id is unique, {id} and {id, name} are both super keys. Uniqueness in this small sample is not sufficient. The key must be unique in every valid instance.

### Candidate key
A **candidate key** is a minimal super key. If you remove any attribute, the remaining attributes no longer guarantee uniqueness. Minimal means that the key has no unnecessary attribute. Different candidate keys can have different numbers of columns. If id and mandatory unique email each identify an employee, each is a candidate key. Our email is UNIQUE and NOT NULL for that reason.

### Primary and alternate keys
The **primary key** is the candidate key chosen as the principal identifier. Other candidate keys are **alternate keys**. Choosing id does not stop email being a candidate key. One primary key constraint can contain several columns.

### Composite keys
A **composite key** contains several attributes. Enrollment(student_id, course_id) needs the pair when neither column alone identifies an enrollment. A composite super key containing unnecessary columns is not a candidate key.

### Natural vs surrogate keys
A **natural key** has domain meaning, such as an officially unique employee code. A **surrogate key** is introduced as an identifier, such as a generated integer. Surrogate keys can provide stable references. You must still enforce business uniqueness separately.

### Foreign keys
A **foreign key** requires a referencing value to match an eligible key in another or the same table. Employees.dept_id references Departments.dept_id. Several Employees rows can have the same department ID. Foreign keys do not have to be unique. A nullable foreign key can mean no department. manager_id references another employee row.

### PRIMARY KEY vs UNIQUE
PRIMARY KEY enforces uniqueness and non-nullness. A table has one primary key but can have several UNIQUE constraints. PostgreSQL's ordinary UNIQUE allows multiple NULLs. Other database engines can behave differently. UNIQUE alone on nullable email would not provide the mandatory identifier assumed above.

### Domain, entity and referential integrity
**Domain integrity** restricts values to types and permitted ranges. **Entity integrity** makes primary keys unique and non-null. **Referential integrity** keeps references valid. They address different problems and complement transaction logic.

### NOT NULL, CHECK and DEFAULT
NOT NULL rejects missing values. CHECK validates a condition, such as salary >= 0. In PostgreSQL, CHECK accepts an unknown result caused by NULL. You can also need NOT NULL to reject missing values. DEFAULT supplies a value when you omit the value or request DEFAULT. It does not replace an explicit NULL.

### CASCADE, SET NULL and RESTRICT
When you delete a referenced row, **CASCADE** deletes its referencing rows. **SET NULL** clears nullable foreign keys. **RESTRICT** rejects the deletion while references remain. Choose based on ownership and retention rules. Deleting a department should not casually delete employees. PostgreSQL's default NO ACTION can differ from RESTRICT when checking is deferred. Similar actions can apply to key updates.

Sources: [Constraints and referential actions](https://www.postgresql.org/docs/15/ddl-constraints.html), [Relational keys](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html).
