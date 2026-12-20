# ER modelling and database design

## Entities and entity sets
An **entity** is a distinguishable thing, such as one employee. An **entity set** groups similar entities. An **attribute** describes an entity, such as salary. Model the facts and business rules before choosing storage details.

## Simple, composite, multivalued and derived attributes
A **simple attribute** is treated as one value, such as salary. A **composite attribute** has meaningful parts, such as an address with city and postcode. A **multivalued attribute** holds several values, such as phone numbers. A **derived attribute** is computed, such as age from birth date; storing it adds an obligation to keep it current.

## Strong vs weak entities
A **strong entity** has its own identifying key. A **weak entity** depends on an owner and is identified using the owner's key plus a partial key. A dependent numbered within an employee can use (employee_id, dependent_no). A foreign key alone does not make every referencing entity weak.

## Relationships and relationship sets
A **relationship** connects entities; a relationship set groups those connections. Employee works in Department is a relationship type. Relationships can have attributes: Enrollment records a student's grade for a course.

## Relationship cardinality
**One-to-one** permits at most one counterpart on each side, such as a person and an assigned locker under that policy. **One-to-many** permits several employees per department while each employee has at most one department. **Many-to-many** permits students to take several courses and courses to have several students.

## Total vs partial participation
**Total participation** requires every entity on that side to participate, such as every Enrollment referencing a Student. **Partial participation** allows an entity without that relationship, such as an unassigned employee. Minimum participation and maximum cardinality are different rules.

Department (1) → Employee (0..many); an Employee has 0..1 Department. Student and Course connect through Enrollment(student_id, course_id, grade).

## ER notation
Common Chen notation uses rectangles for entity sets, ovals for attributes and diamonds for relationships; doubled notation identifies weak entities or total participation. Crow's-foot notation places one/many and optional/mandatory marks at relationship ends. Identify the notation instead of mixing symbols silently. Our compact diagram labels multiplicities directly.

## Mapping ER models to tables
Map a strong entity to a table with a primary key. Put a foreign key on the many side of a one-to-many relationship. For one-to-one, a foreign key plus UNIQUE limits the referencing side; NOT NULL can require participation there. Requiring participation on both sides may need more than these local constraints.

## Junction tables and weak-entity mapping
Map a many-to-many relationship to a **junction table**, such as Enrollment(student_id, course_id, grade), with two foreign keys and composite primary key (student_id, course_id). This prevents duplicate enrollment for the pair. Map a weak Dependent using (employee_id, dependent_no), with employee_id also a foreign key. Put multivalued phones in EmployeePhone rather than comma-separated cells.

Sources: [ER modelling](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [Relational constraints](https://www.postgresql.org/docs/15/ddl-constraints.html).
