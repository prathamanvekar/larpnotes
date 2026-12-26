# Database fundamentals

## Databases and DBMS
A **database** is an organized collection of related data, and a **Database Management System (DBMS)** is the software that defines, stores, queries, protects, and manages it. Applications rely on the DBMS to share data safely while it enforces integrity rules and coordinates concurrent changes.

## File systems vs DBMS
Plain files work well for documents and standalone datasets, but building shared applications directly on separate files leads to duplicated, inconsistent data, awkward ad-hoc querying, weak concurrency isolation, and fragile crash recovery. A DBMS centralizes queries, constraints, access control, and transactions in one system. That comes with real setup, memory, and administrative overhead, so not every file belongs in a database.

## DBMS vs RDBMS
An **RDBMS** is a DBMS built on the relational model, organizing data into tables with relational constraints and SQL, while **DBMS** is the broader umbrella that also includes document, key-value, wide-column, and graph systems. Showing data in a grid does not by itself make a store relational. These notes use **PostgreSQL** as the reference SQL dialect and call out key differences in other engines such as MySQL.

## Relations, tuples, attributes and domains
In the relational model, a **relation** is a mathematical set of **tuples** (rows) over named **attributes** (columns), where each attribute's **domain** restricts its permitted values (for example, positive integer employee IDs). True relations have no guaranteed row order and no duplicate tuples. SQL tables, by contrast, allow duplicates unless constraints or `DISTINCT` remove them.

A relation's **degree** is its number of columns, and its **cardinality** is its number of rows. `Employees`, with six columns and five rows, has degree 6 and cardinality 5. (Do not confuse this with *relationship* cardinality in ER modeling, which counts how many entities participate in a link.)

## Schema vs instance
A **schema** defines the database's structure and rules, such as `Employees(id, name, dept_id, salary, manager_id, email)`, whereas an **instance** is the actual snapshot of rows stored at a given moment. Inserting an employee updates the instance; adding a column changes the schema.

## Three-level architecture and abstraction
The **ANSI/SPARC three-schema architecture** separates databases into three layers so lower-level details stay hidden behind clean boundaries (**data abstraction**):

- **External (view) level:** tailored views exposing only what specific users or applications need.
- **Conceptual (logical) level:** the overall schema of entities, relationships, and constraints across the database.
- **Internal (physical) level:** how data is actually laid out on disk, including indexes and access paths.

## Logical and physical data independence
**Physical data independence** lets you change storage details (such as adding an index or reorganizing page layout) without rewriting tables or application queries. **Logical data independence** lets you alter the conceptual schema while keeping external views compatible (for instance, exposing a view after splitting a table). Logical independence is harder to achieve because views have to absorb structural and semantic changes, whereas physical tuning leaves the logical schema untouched. Even so, schema changes do not automatically keep every existing application working without careful planning.

Sources: [Database concepts and architecture](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [PostgreSQL concepts](https://www.postgresql.org/docs/15/tutorial-concepts.html).
