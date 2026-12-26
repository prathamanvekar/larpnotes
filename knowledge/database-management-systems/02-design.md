# ER modelling and database design

## Entities and entity sets
An **entity** is a distinguishable real-world object (such as a single employee), an **entity set** groups entities of the same type, and an **attribute** describes a property of an entity (such as salary). Good database design models business facts and rules first, and decides storage details afterward.

## Simple, composite, multivalued and derived attributes
- **Simple:** an indivisible single value, such as `salary`.
- **Composite:** made of meaningful subparts, such as an address split into city and postcode.
- **Multivalued:** holds several values for one entity, such as multiple phone numbers.
- **Derived:** computed from other data, such as age from birth date (if you persist it, you take on the burden of keeping it up to date).

## Strong vs weak entities
A **strong entity** has its own independent identifying key. A **weak entity** cannot stand alone: it depends on an **identifying (owner) entity** through an **identifying relationship**, combining the owner's key with a **partial key (discriminator)** to identify each row (for example, `(employee_id, dependent_no)` for dependents numbered within each employee). Simply holding a foreign key does not make an entity weak.

ER models also support **generalization/specialization** (IS-A hierarchies), such as `Manager` and `Engineer` beneath `Employee`. In relational tables, these map via single-table, class-table (one table per subtype joined by key), or concrete-table strategies.

## Relationships and relationship sets
A **relationship** links entities together, and a **relationship set** groups links of the same kind. A relationship's **degree** counts how many entity sets participate: **unary/recursive** (`Employee` manages `Employee`), **binary** (`Employee` works in `Department`), or **ternary** (`Supplier` supplies `Part` to `Project`). This is separate from relation degree (column count). Relationships can carry attributes of their own, such as `Enrollment` storing a student's grade for a course.

## Relationship cardinality
- **One-to-one (1:1):** each side links to at most one entity on the other side, such as an employee and an assigned locker.
- **One-to-many (1:N):** one department can have many employees, while each employee belongs to at most one department.
- **Many-to-many (M:N):** students can take multiple courses, and each course can enroll multiple students.

## Total vs partial participation
**Total participation** requires every entity on that side to take part in the relationship (every `Enrollment` must reference a `Student`), whereas **partial participation** makes the link optional (an employee may not yet belong to a department). **Minimum participation** (`0` = optional, `1` = mandatory) and **maximum cardinality** (`1` or `many`) are chosen independently: an employee can have at most one department whether optional (`0..1`) or required (`1..1`), and a department can have many employees whether empty departments are allowed (`0..N`) or disallowed (`1..N`).

Department (1) → Employee (0..many); an Employee has 0..1 Department. Student and Course connect through Enrollment(student_id, course_id, grade).

## ER notation
In **Chen notation**, rectangles denote entity sets, ovals denote attributes (dashed for derived, double for multivalued), and diamonds denote relationships. Double rectangles and double diamonds mark weak entities and identifying relationships, double lines mark total participation, and dashed underlines mark discriminators. **Crow's-foot notation** instead places one/many and optional/mandatory markers right at the ends of each line. Always state which notation you are using so symbols are never mixed without explanation. Our compact diagram labels multiplicities directly.

## Mapping ER models to tables
Each strong entity becomes a table with its own primary key. For a **one-to-many** link (including recursive ones like `Employees.manager_id` referencing `Employees.id`), place the foreign key on the *many* side. For a **one-to-one** link, add `UNIQUE` to the foreign key to prevent duplicates on the referencing side (and `NOT NULL` if participation is required there). Enforcing mandatory participation on *both* sides usually requires more than simple local column constraints.

## Junction tables and weak-entity mapping
A **many-to-many** relationship maps to a **junction table** such as `Enrollment(student_id, course_id, grade)` with two foreign keys and `(student_id, course_id)` as its composite primary key. If you add a surrogate ID instead, add `UNIQUE(student_id, course_id)` so the same pair cannot enroll twice. Ternary relationships usually need one three-key table, because splitting them into three binary tables loses which exact triples belonged together. Map a weak entity like `Dependent` with `(employee_id, dependent_no)` where `employee_id` is also a foreign key, and move multivalued attributes like phone numbers into a separate `EmployeePhone` table instead of comma-separated strings.

Sources: [ER modelling](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [Relational constraints](https://www.postgresql.org/docs/15/ddl-constraints.html).
