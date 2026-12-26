# Functional dependencies and normalization

## Functional dependencies and determinants
A **functional dependency (FD)** `X → Y` means that any two rows with the same `X` values must always have the same `Y` values, where `X` is the **determinant**. It reflects a rule over *all valid states* of the table, not just patterns seen in one sample; likewise, `employee_id → name` never implies `name → employee_id`.

## Trivial and non-trivial dependencies
An FD is **trivial** when `Y` is already a subset of `X` (for example, `(student_id, course_id) → student_id`), and **non-trivial** otherwise.

## Full, partial and transitive dependencies
A **full dependency** requires *every* attribute in `X`: a grade depends on the full pair `(student_id, course_id)`, never either column alone. A **partial dependency** depends only on a proper subset of a candidate key, as `student_id → student_name` does.

A **transitive dependency** chains through another determinant: `student_id → dept_id` and `dept_id → dept_name` imply `student_id → dept_name`. Not every transitive dependency violates 3NF, so always check the formal superkey and prime-attribute rules below.

## Prime and non-prime attributes
A **prime attribute** appears in *at least one* candidate key; a **non-prime attribute** appears in none. Always check every candidate key, not just the chosen primary key.

## Attribute closure and a candidate key
The **attribute closure** $X^+$ is the set of all attributes determined by $X$ under the given FDs. Take $R(A, B, C, D)$ with $A \to B$ and $BC \to D$: starting from $\{A, C\}$, $A \to B$ adds $B$, and now having both $B$ and $C$ lets $BC \to D$ add $D$, giving $(AC)^+ = \{A, B, C, D\}$. Thus $AC$ is a super key. Because neither $A^+ = \{A, B\}$ nor $C^+ = \{C\}$ covers $R$, $AC$ is minimal. In fact, since neither $A$ nor $C$ appears on the right-hand side of any FD, every key must include both, making $AC$ the sole candidate key.

To derive implied FDs formally, **Armstrong's axioms** are sound and complete: **reflexivity** ($Y \subseteq X \implies X \to Y$), **augmentation** ($X \to Y \implies XZ \to YZ$), and **transitivity** ($X \to Y, Y \to Z \implies X \to Z$), which yield derived rules like union, decomposition, and pseudotransitivity. When hunting for all candidate keys quickly, sort attributes into three buckets: those appearing *only on the LHS or nowhere* must appear in every key, those appearing *only on the RHS* never belong in a minimal key, and you test combinations from the middle bucket. A **canonical (minimal) cover** reduces an FD set to singleton right-hand sides with no extraneous attributes or redundant dependencies.

## Redundancy and modification anomalies
**Normalization** structures tables around their dependencies to eliminate avoidable duplication and three classic bugs:

- **Update anomaly:** changing a repeated department name in one row leaves stale copies elsewhere.
- **Insertion anomaly:** you cannot record a new department until at least one student enrolls in it.
- **Deletion anomaly:** deleting a department's last enrollment wipes out the department itself.

## First Normal Form (1NF)
**1NF** requires every cell to hold a single atomic value from its column's domain, with no repeating groups such as comma-separated lists or `phone1, phone2` column sets. What counts as atomic depends on the domain (plain text can still contain spaces).

Start from `Student(id, name, dept_id, dept_name, courses=[(course_id, grade), ...])` and flatten each enrollment into its own row to satisfy 1NF:

| student_id | name | dept_id | dept_name | course_id | grade |
| --- | --- | --- | --- | --- | --- |
| 1 | Ana | 10 | Engineering | DB | A |
| 1 | Ana | 10 | Engineering | OS | B |
| 2 | Ben | 20 | Sales | DB | B |

Assume `(student_id, course_id)` is the sole candidate key, with `student_id → (name, dept_id)` and `dept_id → dept_name` (names need not be unique, and grades belong to each enrollment).

## Second Normal Form (2NF)
**2NF** builds on 1NF by forbidding partial dependencies: every non-prime attribute must depend on the *whole* of every candidate key, never a proper subset.

In our table, `name`, `dept_id`, and `dept_name` depend on `student_id` alone, so we split out `Student(student_id, name, dept_id, dept_name)` and `Enrollment(student_id, course_id, grade)`. Whenever every candidate key has only one column, 2NF holds automatically (though 3NF can still fail).

## Third Normal Form (3NF)
**3NF** builds on 2NF by requiring every non-trivial FD `X → A` (with a single attribute `A` on the right) to have either a **super key** `X` or a **prime attribute** `A`, checked across *all* candidate keys. ("No transitive dependency on a key" is a handy shortcut, not the full definition.)

`Student` still repeats department names because of `dept_id → dept_name`, where `dept_id` is not a super key and `dept_name` is non-prime. Splitting into `Student(student_id, name, dept_id)` and `Department(dept_id, dept_name)` (leaving `Enrollment` unchanged) gives every department name one authoritative row.

1NF: one row per enrollment. 2NF: Student(student_id,name,dept_id,dept_name) + Enrollment(student_id,course_id,grade). 3NF: move Department(dept_id,dept_name) out of Student. Joins on the keys recover the original facts.

## Boyce-Codd Normal Form (BCNF)
**BCNF** tightens 3NF by dropping the prime-attribute exception: in *every* non-trivial FD, the determinant must be a super key.

Consider `Teaching(student, course, instructor)`, where each instructor teaches one course (`instructor → course`), a course can have multiple instructors, and each student has one instructor per course (`(student, course) → instructor`). Both `(student, course)` and `(student, instructor)` are candidate keys, so every attribute is prime. That lets `instructor → course` pass 3NF, yet it violates BCNF because `instructor` alone does not identify a student.

Splitting into `InstructorCourse(instructor, course)` and `StudentInstructor(student, instructor)` is lossless and satisfies BCNF, but loses **dependency preservation**: neither table's local key can now stop a student from enrolling with two instructors for the same course without a join.

| Form | Core rule | Always lossless? | Always dependency-preserving? |
| --- | --- | --- | --- |
| 1NF | Atomic values, no repeating groups | N/A | N/A |
| 2NF | 1NF + no partial dependency of non-prime on candidate key | Yes | Yes |
| 3NF | 2NF + every non-trivial $X \to A$: $X$ superkey or $A$ prime | Yes | Yes |
| BCNF | Every non-trivial $X \to A$: $X$ superkey | Yes | Not always |
| 4NF | BCNF + no non-trivial multivalued dependency ($X \twoheadrightarrow Y$) | Yes | Not always |

Beyond BCNF, **4NF** eliminates independent multivalued facts stored in one table (such as `(employee, skill)` and `(employee, language)` creating Cartesian redundancy), and **5NF** (project-join normal form) removes anomalies tied to join dependencies.

## Lossless decomposition
A **lossless decomposition** reconstructs exactly the original valid relation through a join, without adding spurious tuples. Under FDs, splitting $R$ into $R_1$ and $R_2$ is lossless if and only if $(R_1 \cap R_2) \to R_1$ or $(R_1 \cap R_2) \to R_2$ (the shared attributes form a super key for at least one side). Merely splitting a table is not enough.

## Dependency preservation
**Dependency preservation** means every original FD can be checked inside a single decomposed table without joining tables back together. A 3NF decomposition can always achieve both losslessness and dependency preservation, whereas BCNF guarantees losslessness but can sacrifice dependency preservation.

## Normalization vs denormalization
**Denormalization** intentionally duplicates or caches derived data (such as `order_total` or `follower_count`) to speed up measured read bottlenecks, at the cost of keeping every copy in sync. OLTP schemas usually aim for 3NF/BCNF to keep writes clean, while OLAP warehouses (star and snowflake schemas) denormalize deliberately for analytical scans. Start normalized, then add redundancy only where benchmarks justify it.

Sources: [Relational design](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [Normal-form definitions](https://www.cs.gordon.edu/courses/cs352/lectures-2008/Normalization.pdf).
