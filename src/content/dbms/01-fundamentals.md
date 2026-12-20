### Databases and DBMS
A **database** is an organized collection of related data. A **Database Management System (DBMS)** defines, stores, queries, protects and manages that data. Applications use the DBMS to share information. The DBMS enforces rules and coordinates concurrent changes.

### File systems vs DBMS
Files are simple and useful for documents or independent datasets. Separate application files can produce duplicated data, inconsistent formats and difficult recovery. A DBMS manages queries, constraints, access control and transactions in one system. A DBMS also requires administration and computing resources. Not every file needs a database.

### DBMS vs RDBMS
An **RDBMS** is a DBMS based on the relational model, usually with tables, relational constraints and SQL. DBMS is the broader category, including document and other models. A display that looks like a table does not prove that the system uses the relational model. These notes use PostgreSQL as the reference SQL dialect and identify important engine differences.

### Relations, tuples, attributes and domains
A **relation** is a set of tuples over named attributes. A **tuple** is a row. An **attribute** is a column. A **domain** defines permitted values, such as positive integer employee IDs. Relations have no defined row order and no duplicate tuples. SQL tables and results can contain duplicates. Constraints or duplicate removal can prevent them.

A relation's **degree** is its number of attributes. Its **cardinality** is its number of tuples. Employees with six columns and five rows has degree six and cardinality five. This differs from ER relationship cardinality.

### Schema vs instance
A **schema** describes structure and rules, such as Employees(id, name, dept_id, salary, manager_id, email). An **instance** is the data at a particular time. Inserting an employee changes the instance. Adding a column changes the schema.

### Three-level architecture and abstraction
The **external level** gives users and applications the views that they need. The **conceptual level** describes the overall logical database and relationships. The **internal level** describes storage and access structures. **Data abstraction** hides lower-level details behind these boundaries.

### Logical and physical data independence
**Physical data independence** permits storage changes, such as adding an index, without changing logical tables or application queries. **Logical data independence** permits conceptual schema changes while preserving external interfaces, for example using a compatible view after splitting a table. Logical independence is usually harder to achieve. A schema change does not automatically keep existing applications working.

Sources: [Database concepts and architecture](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [PostgreSQL concepts](https://www.postgresql.org/docs/15/tutorial-concepts.html).
