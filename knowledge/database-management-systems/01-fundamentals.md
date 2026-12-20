# Database fundamentals

## Databases and DBMS
A **database** is an organized collection of related data. A **Database Management System (DBMS)** defines, stores, queries, protects and manages that data. Applications use it to share information while enforcing rules and coordinating concurrent changes.

## File systems vs DBMS
Files are simple and useful for documents or independent datasets. Separate application files can produce duplicated data, inconsistent formats and difficult recovery. A DBMS centralizes queries, constraints, access control and transactions. It also adds administration and runtime cost; not every file needs a database.

## DBMS vs RDBMS
An **RDBMS** is a DBMS based on the relational model, typically exposing tables, relational constraints and SQL. DBMS is the broader category, including document and other models. A table-like display alone does not establish a relational model. These notes use PostgreSQL as the reference SQL dialect and identify important engine differences.

## Relations, tuples, attributes and domains
A **relation** is a set of tuples over named attributes. A **tuple** is a row; an **attribute** is a column; a **domain** defines permitted values, such as positive integer employee IDs. Relations have no inherent row order or duplicate tuples. SQL tables/results can contain duplicates unless constrained or deduplicated.

A relation's **degree** is its number of attributes; its **cardinality** is its number of tuples. Employees with six columns and five rows has degree six and cardinality five. This differs from ER relationship cardinality.

## Schema vs instance
A **schema** describes structure and rules, such as Employees(id, name, dept_id, salary, manager_id, email). An **instance** is the data at a particular time. Inserting an employee changes the instance; adding a column changes the schema.

## Three-level architecture and abstraction
The **external level** gives users/applications appropriate views. The **conceptual level** describes the overall logical database and relationships. The **internal level** describes storage and access structures. **Data abstraction** hides lower-level details behind these boundaries.

## Logical and physical data independence
**Physical data independence** permits storage changes, such as adding an index, without changing logical tables or application queries. **Logical data independence** permits conceptual schema changes while preserving external interfaces, for example using a compatible view after splitting a table. Logical independence is usually harder; arbitrary schema changes do not automatically preserve applications.

Sources: [Database concepts and architecture](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [PostgreSQL concepts](https://www.postgresql.org/docs/15/tutorial-concepts.html).
