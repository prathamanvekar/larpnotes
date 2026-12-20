### Functional dependencies and determinants
A **functional dependency (FD)** X → Y means that the same X values must always give the same Y values within a table. X is the determinant. The rule must hold for every valid state of the table. Matching values in the current sample do not prove a dependency. employee_id → name does not imply name → employee_id.

### Trivial and non-trivial dependencies
An FD is **trivial** if Y is contained in X: (student_id, course_id) → student_id. Otherwise it is non-trivial.

### Full, partial and transitive dependencies
A **full dependency** needs every attribute of X. For example, an enrollment grade depends on (student_id, course_id). Neither attribute alone determines the grade. A **partial dependency** holds on a proper subset: student_id determines student_name without needing course_id.

A **transitive dependency** follows through another determinant: student_id → dept_id and dept_id → dept_name imply student_id → dept_name. A transitive dependency does not always violate 3NF. Check the formal conditions for keys and prime attributes.

### Prime and non-prime attributes
A **prime attribute** belongs to at least one candidate key. A **non-prime attribute** belongs to none. Analyze every candidate key, not just the chosen primary key.

### Attribute closure and a candidate key
The **attribute closure** $X^+$ contains every attribute that $X$ determines through the given dependencies. For $R(A,B,C,D)$, assume $A \to B$ and $BC \to D$.

Start with $\{A,C\}$. Use $A \to B$ to add $B$. You now have both $B$ and $C$, so $BC \to D$ adds $D$. The result is $(AC)^+ = \{A,B,C,D\}$. Thus $AC$ is a super key.

Neither $A^+=\{A,B\}$ nor $C^+=\{C\}$ covers the relation. Removing either attribute breaks the key, so $AC$ is minimal. Neither $A$ nor $C$ appears on the right of a given dependency. Every key must therefore include both. Here $AC$ is the only candidate key.

### Redundancy and modification anomalies
**Normalization** organizes relations around dependencies to reduce avoidable duplication. Repeated department names create an **update anomaly** when copies disagree. An **insertion anomaly** prevents recording a department until an enrollment exists. A **deletion anomaly** loses the last department fact when its final enrollment is removed.

### First Normal Form (1NF)
**1NF** requires a single value from each attribute's domain, without repeating groups in the relational representation. The domain determines what counts as an atomic value. Text can still contain spaces.

Begin with Student(id, name, dept_id, dept_name, courses=[(course_id, grade), ...]). Represent one enrollment per row to reach 1NF:

| student_id | name | dept_id | dept_name | course_id | grade |
| --- | --- | --- | --- | --- | --- |
| 1 | Ana | 10 | Engineering | DB | A |
| 1 | Ana | 10 | Engineering | OS | B |
| 2 | Ben | 20 | Sales | DB | B |

Assume that (student_id, course_id) is the only candidate key. student_id determines name and dept_id. dept_id determines dept_name. Names do not have to be unique. Grades belong to enrollments.

### Second Normal Form (2NF)
**2NF** requires 1NF. Every non-prime attribute must depend fully on every candidate key. No non-prime attribute can depend on a proper subset of a candidate key.

Here name, dept_id and dept_name depend on student_id alone, part of the composite key. Split Student(student_id, name, dept_id, dept_name) from Enrollment(student_id, course_id, grade). If every candidate key has one attribute, partial-key violations are impossible, but 3NF can still be violated.

### Third Normal Form (3NF)
**3NF** applies a rule to every non-trivial FD X → A, with one attribute A on the right. Either X must be a super key or A must be prime. This definition considers all candidate keys. "No transitive dependency of non-key facts on a key" is an intuition, not the complete definition.

Student still repeats department names: dept_id → dept_name, with a non-superkey determinant and non-prime result. Split Student(student_id, name, dept_id) and Department(dept_id, dept_name). Enrollment does not change. Each department name now has one authoritative location.

<!-- diagram:db-normalization -->

### Boyce-Codd Normal Form (BCNF)
**BCNF** requires every non-trivial FD's determinant to be a super key. It removes 3NF's exception for a prime right-hand attribute.

For Teaching(student, course, instructor), assume (student, course) → instructor and instructor → course. Each instructor teaches one course. A course can have several instructors. Candidate keys are (student, course) and (student, instructor), so every attribute is prime. instructor → course satisfies 3NF because course is prime. It violates BCNF because instructor does not identify a student.

Split InstructorCourse(instructor, course) and StudentInstructor(student, instructor). This is a lossless BCNF decomposition. The original rule allows each student only one instructor per course. The separate tables' local keys cannot enforce this rule alone. This shows lost dependency preservation.

### Lossless decomposition
A **lossless decomposition** reconstructs exactly the original valid relation through a join, without adding incorrect combinations. For a split into two relations under FDs, check the shared attributes. The split is lossless exactly when these attributes determine one of the two relations. Merely splitting a table is not enough.

### Dependency preservation
**Dependency preservation** means the original FDs can be enforced through individual decomposed relations without joins to check them. It differs from losslessness. A suitable 3NF decomposition can provide both guarantees. A BCNF decomposition can lose dependency preservation.

### Normalization vs denormalization
**Denormalization** intentionally stores derived or repeated data to meet a measured read-performance need. You must update or refresh the repeated data. Otherwise, the copies can disagree. Start with a correct logical design, then justify redundancy through workload measurements. More joins do not automatically make normalization too slow.

Sources: [Relational design](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [Normal-form definitions](https://www.cs.gordon.edu/courses/cs352/lectures-2008/Normalization.pdf).
