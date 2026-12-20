# Functional dependencies and normalization

## Functional dependencies and determinants
A **functional dependency (FD)** X → Y means any two valid rows agreeing on X agree on Y. X is the determinant. It describes a business rule across every valid instance, not a coincidence in today's sample. employee_id → name does not imply name → employee_id.

## Trivial and non-trivial dependencies
An FD is **trivial** if Y is contained in X: (student_id, course_id) → student_id. Otherwise it is non-trivial.

## Full, partial and transitive dependencies
A **full dependency** requires every attribute of X: an enrollment grade depends on (student_id, course_id) when neither alone determines it. A **partial dependency** holds on a proper subset: student_id determines student_name without needing course_id.

A **transitive dependency** follows through another determinant: student_id → dept_id and dept_id → dept_name imply student_id → dept_name. Not every transitive implication violates 3NF; the formal key/prime-attribute conditions matter.

## Prime and non-prime attributes
A **prime attribute** belongs to at least one candidate key. A **non-prime attribute** belongs to none. Analyze every candidate key, not just the chosen primary key.

## Attribute closure and a candidate key
The **closure** X⁺ contains all attributes determined by X using the supplied FDs. For R(A,B,C,D), assume A → B and BC → D. Start (AC)+ = {A,C}; add B using A → B, then D using BC → D. AC determines R, so it is a super key. A⁺ = {A,B} and C⁺ = {C} do not cover R, making AC minimal and therefore a candidate key. Since A and C cannot be derived from other attributes, every key must contain them; AC is the only candidate key here.

Use **Armstrong's axioms** (sound and complete) to derive implied FDs: **reflexivity** (Y ⊆ X ⇒ X → Y), **augmentation** (X → Y ⇒ XZ → YZ) and **transitivity** (X → Y, Y → Z ⇒ X → Z), plus derived rules (union, decomposition, pseudotransitivity). To find all candidate keys quickly, group attributes into three sets: attributes appearing *only on the LHS or nowhere* must belong to every key; attributes appearing *only on the RHS* never belong to any minimal key; test combinations with the remaining attributes. A **canonical (minimal) cover** simplifies an FD set into singleton RHSs with no extraneous LHS attributes and no redundant FDs.

## Redundancy and modification anomalies
**Normalization** organizes relations around dependencies to reduce avoidable duplication. Repeated department names create an **update anomaly** when copies disagree. An **insertion anomaly** prevents recording a department until an enrollment exists. A **deletion anomaly** loses the last department fact when its final enrollment is removed.

## First Normal Form (1NF)
**1NF** requires a single atomic value from each attribute's domain, without repeating groups (including comma-separated lists or multi-column `phone1, phone2` groups) in the relational representation. Atomicity is relative to the domain; it does not mean text can never contain spaces.

Begin with Student(id, name, dept_id, dept_name, courses=[(course_id, grade), ...]). Represent one enrollment per row to reach 1NF:

| student_id | name | dept_id | dept_name | course_id | grade |
| --- | --- | --- | --- | --- | --- |
| 1 | Ana | 10 | Engineering | DB | A |
| 1 | Ana | 10 | Engineering | OS | B |
| 2 | Ben | 20 | Sales | DB | B |

Assume the only candidate key is (student_id, course_id), student_id determines name and dept_id, and dept_id determines dept_name. Names need not be unique; grades belong to enrollments.

## Second Normal Form (2NF)
**2NF** means 1NF with every non-prime attribute fully dependent on every candidate key: none depends on a proper subset of a candidate key.

Here name, dept_id and dept_name depend on student_id alone, part of the composite key. Split Student(student_id, name, dept_id, dept_name) from Enrollment(student_id, course_id, grade). If every candidate key has one attribute, partial-key violations are impossible, but 3NF can still be violated.

## Third Normal Form (3NF)
For every non-trivial FD X → A with single attribute A on the right, **3NF** requires either X to be a super key or A to be prime. This definition considers all candidate keys. "No transitive dependency of non-key facts on a key" is an intuition, not the complete definition.

Student still repeats department names: dept_id → dept_name, with a non-superkey determinant and non-prime result. Split Student(student_id, name, dept_id) and Department(dept_id, dept_name). Enrollment is unchanged; a department name now has one authoritative home.

1NF: one row per enrollment. 2NF: Student(student_id,name,dept_id,dept_name) + Enrollment(student_id,course_id,grade). 3NF: move Department(dept_id,dept_name) out of Student. Joins on the keys recover the original facts.

## Boyce-Codd Normal Form (BCNF)
**BCNF** requires every non-trivial FD's determinant to be a super key. It removes 3NF's exception for a prime right-hand attribute.

For Teaching(student, course, instructor), assume (student, course) → instructor and instructor → course. Each instructor teaches one course; a course can have several instructors. Candidate keys are (student, course) and (student, instructor), so every attribute is prime. instructor → course satisfies 3NF because course is prime, but violates BCNF because instructor does not identify a student.

Split InstructorCourse(instructor, course) and StudentInstructor(student, instructor). This is a lossless BCNF decomposition. The original rule that each student has only one instructor per course cannot be checked using those tables' local keys alone, illustrating lost dependency preservation.

| Form | Core rule | Always lossless? | Always dependency-preserving? |
| --- | --- | --- | --- |
| 1NF | Atomic values, no repeating groups | N/A | N/A |
| 2NF | 1NF + no partial dependency of non-prime on candidate key | Yes | Yes |
| 3NF | 2NF + every non-trivial X → A: X superkey or A prime | Yes | Yes |
| BCNF | Every non-trivial X → A: X superkey | Yes | Not always |
| 4NF | BCNF + no non-trivial multivalued dependency (X ↠ Y) | Yes | Not always |

Beyond BCNF, **4NF** eliminates independent multivalued facts stored in one table (such as `(employee, skill)` and `(employee, language)` creating Cartesian redundancy), and **5NF** (project-join normal form) removes anomalies tied to join dependencies.

## Lossless decomposition
A **lossless decomposition** reconstructs exactly the original valid relation through a join, without spurious tuples. Under FDs, splitting R into R1 and R2 is lossless if and only if (R1 ∩ R2) → R1 or (R1 ∩ R2) → R2 (the shared attributes form a super key for at least one side). Merely splitting a table is not enough.

## Dependency preservation
**Dependency preservation** means the original FDs can be enforced through individual decomposed relations without joins to check them. It differs from losslessness. A suitable 3NF decomposition can provide both; BCNF decomposition may sacrifice preservation.

## Normalization vs denormalization
**Denormalization** intentionally stores derived or repeated data (such as a cached `order_total` or `follower_count`) to meet a measured read-performance need. It adds update/refresh responsibilities and inconsistency risk. OLTP schemas typically target 3NF/BCNF for clean writes, whereas OLAP warehouses (star and snowflake schemas) intentionally denormalize for analytical reads. Start with a correct logical design, then justify redundancy through workload measurements. More joins do not automatically make normalization too slow.

Sources: [Relational design](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [Normal-form definitions](https://www.cs.gordon.edu/courses/cs352/lectures-2008/Normalization.pdf).
