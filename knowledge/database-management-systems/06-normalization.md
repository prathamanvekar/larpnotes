# Functional dependencies and normalization

## Functional dependencies and determinants
A **functional dependency (FD)** `X → Y` means that any two rows with the same `X` values must always have the same `Y` values, where `X` is the **determinant**. It reflects a rule over *all valid states* of the table, not just patterns seen in one sample; likewise, `employee_id → name` never implies `name → employee_id`.

## Trivial and non-trivial dependencies
An FD is **trivial** when `Y` is already a subset of `X` (for example, `(student_id, course_id) → student_id`), and **non-trivial** otherwise.

## Full, partial and transitive dependencies
A **full dependency** requires *every* attribute in `X`: a grade depends on the full pair `(student_id, course_id)`, never either column alone. A **partial dependency** depends only on a proper subset of a candidate key, as `student_id → student_name` does.

A **transitive dependency** chains through another determinant: `student_id → dept_id` and `dept_id → dept_name` imply `student_id → dept_name`. Not every transitive dependency violates 3NF, so always check the formal superkey and prime-attribute rules below.

## Prime and non-prime attributes
A **prime attribute** is any column that is part of *at least one* candidate key; a **non-prime attribute** does not belong to any candidate key. For example, if `Employees(id, email, name, salary)` has candidate keys `{id}` and `{email}`, then `id` and `email` are prime (even if only `id` is picked as the primary key), while `name` and `salary` are non-prime. Always check every candidate key, not just the chosen primary key.

## Attribute closure and a candidate key
Suppose someone asks: *"If I know `X`, which other columns can I figure out?"* That full set of columns is the **attribute closure**, written $X^+$. You find it by starting with `X` and applying any rule (FD) whose left side you already have, repeating until nothing new can be added.

Take a table $R(A, B, C, D)$ with two rules: $A \to B$ and $BC \to D$. Let's check what $\{A, C\}$ gives us:

- **Start:** you know $\{A, C\}$.
- **Apply $A \to B$:** because you have $A$, you also know $B$, giving $\{A, B, C\}$.
- **Apply $BC \to D$:** now that you have both $B$ and $C$, you also know $D$, giving $(AC)^+ = \{A, B, C, D\}$.

Because $\{A, C\}$ reaches **every** column in $R$, $AC$ is a **super key**. Neither column works alone ($A^+$ only gives $\{A, B\}$ and $C^+$ only gives $\{C\}$), so $AC$ cannot be shrunk further: it is a **candidate key**. In fact, it is the only one here, because neither $A$ nor $C$ ever appears on the right side of a rule, so no rule can ever generate them from other columns.

**Armstrong's axioms** are the three basic rules for deriving new FDs from existing ones (they are sound and complete, and yield derived rules like union, decomposition, and pseudotransitivity):

- **Reflexivity:** if $Y \subseteq X$, then $X \to Y$ (a group of columns always determines any part of itself).
- **Augmentation:** if $X \to Y$, then $XZ \to YZ$ (adding the same column to both sides keeps the rule valid).
- **Transitivity:** if $X \to Y$ and $Y \to Z$, then $X \to Z$ (rules chain together).

**Finding candidate keys:** start with all columns that never appear on any FD's right side (every key needs them). If their closure covers the table, that is the only key; otherwise, add minimal combinations of columns appearing on *both* sides until it does (right-only columns are never needed).

**Canonical (minimal) cover:** the smallest equivalent FD set, built by splitting right sides into single columns, dropping extra left-side columns, and removing any FD still implied by the rest.

## Redundancy and modification anomalies
**Normalization** structures tables around their dependencies to eliminate avoidable duplication and three classic bugs:

- **Update anomaly:** changing a repeated department name in one row leaves stale copies elsewhere.
- **Insertion anomaly:** you cannot record a new department until at least one student enrolls in it.
- **Deletion anomaly:** deleting a department's last enrollment wipes out the department itself.

## First Normal Form (1NF)
**1NF** requires every cell in a table to hold **one single (atomic) value**, with **no repeating groups** (such as comma-separated lists, nested lists, or `course1, course2` columns). What counts as a single value depends on how your application uses it: `"Engineering"` as plain text is atomic, while `"DB (A), OS (B)"` packed into one cell is not.

**Not in 1NF:**

| student_id | name | dept_id | dept_name | courses |
| --- | --- | --- | --- | --- |
| 1 | Ana | 10 | Engineering | DB (A), OS (B) |
| 2 | Ben | 20 | Sales | DB (B) |

**What it violates:** Ana's `courses` cell jams two enrollments and their grades into one cell. You cannot cleanly filter `WHERE course_id = 'DB'`, update just one grade, or attach a foreign key to `DB`.

**How to fix it:** Give each enrollment its own row, and put `course_id` and `grade` in separate columns.

**Fixed (in 1NF):**

| student_id | name | dept_id | dept_name | course_id | grade |
| --- | --- | --- | --- | --- | --- |
| 1 | Ana | 10 | Engineering | DB | A |
| 1 | Ana | 10 | Engineering | OS | B |
| 2 | Ben | 20 | Sales | DB | B |

Going forward, assume **`(student_id, course_id)`** is the sole candidate key (neither column identifies a row alone), with `student_id → (name, dept_id)` and `dept_id → dept_name` (names need not be unique, and each grade belongs to one student-course pair).

## Second Normal Form (2NF)
**2NF** builds on 1NF by forbidding **partial dependencies**: every non-prime attribute must depend on the *entire* candidate key, never on just *part* of it. (If every candidate key has only one column, a table is automatically in 2NF because there is no smaller part of the key to depend on.)

**What our 1NF table violates:** Its candidate key is the pair `(student_id, course_id)`. While `grade` genuinely needs *both* columns (Ana got `A` in `DB` and `B` in `OS`), `name`, `dept_id`, and `dept_name` depend on **`student_id` alone**, which is only half the key. That repeats Ana's details on every course she takes, risking inconsistent updates and making it impossible to store a student who has not enrolled in any course yet.

**How to fix it:** Move the columns that depend only on `student_id` into a separate `Student` table, and leave only columns needing the full pair `(student_id, course_id)` in `Enrollment`.

**Fixed (in 2NF):**

**`Student`** *(key: `student_id`)*

| student_id | name | dept_id | dept_name |
| --- | --- | --- | --- |
| 1 | Ana | 10 | Engineering |
| 2 | Ben | 20 | Sales |

**`Enrollment`** *(key: `(student_id, course_id)`)*

| student_id | course_id | grade |
| --- | --- | --- |
| 1 | DB | A |
| 1 | OS | B |
| 2 | DB | B |

`Student` is now in 2NF because `student_id` is a single-column key (so `dept_name` depends on the whole key, even though it still depends *through* `dept_id`, which 3NF fixes next).

## Third Normal Form (3NF)
**3NF** builds on 2NF by requiring every non-trivial FD `X → A` (with a single attribute `A` on the right) to have either a **super key** `X` or a **prime attribute** `A`, checked across *all* candidate keys. In plain terms, no non-key column should depend on another non-key column ("no transitive dependency on a key" is a handy shortcut, though the formal rule handles overlapping candidate keys).

**What our 2NF `Student` table violates:** (`Enrollment` is already clean.) In `Student`, `dept_id → dept_name` breaks 3NF because `dept_id` is **not** a super key (multiple students can share department `10`) and `dept_name` is **non-prime**. As soon as a second student joins department `10`, `"Engineering"` is stored twice: renaming it in one row leaves stale data (update anomaly), you cannot add an empty department (insertion anomaly), and deleting a department's last student loses the department's name (deletion anomaly).

**How to fix it:** Move `dept_id → dept_name` into its own `Department` table, keeping `dept_id` in `Student` as a foreign key.

**Fixed (in 3NF):**

**`Student`** *(key: `student_id`)*

| student_id | name | dept_id |
| --- | --- | --- |
| 1 | Ana | 10 |
| 2 | Ben | 20 |

**`Department`** *(key: `dept_id`)*

| dept_id | dept_name |
| --- | --- |
| 10 | Engineering |
| 20 | Sales |

*(Keep `Enrollment` unchanged.)* Every department name now has a single authoritative row.

1NF: one row per enrollment. 2NF: Student(student_id,name,dept_id,dept_name) + Enrollment(student_id,course_id,grade). 3NF: move Department(dept_id,dept_name) out of Student. Joins on the keys recover the original facts.

## Boyce-Codd Normal Form (BCNF)
**BCNF** tightens 3NF by dropping the prime-attribute exception: in *every* non-trivial FD `X → A`, the left side **`X` must be a super key**. Every BCNF table is therefore in 3NF, though a 3NF table can still fail BCNF when candidate keys overlap.

**Not in BCNF (even though it IS in 3NF):** Consider `Teaching(student, course, instructor)` with three rules: each instructor teaches only **one** course (`instructor → course`), a course can have **multiple** instructors, and each student has only **one** instructor per course (`(student, course) → instructor`).

| student | course | instructor |
| --- | --- | --- |
| Ana | DB | Prof. Rao |
| Ben | DB | Prof. Rao |
| Cara | DB | Prof. Lee |

Both **`(student, course)`** and **`(student, instructor)`** uniquely identify a row (knowing the instructor automatically tells you the course via `instructor → course`). That makes both pairs candidate keys, so all three columns are **prime attributes**.

**What it violates:** Look at `instructor → course` (for example, `Prof. Rao → DB`). It *passes* 3NF because `course` is a prime attribute, yet it **violates BCNF** because `instructor` alone is **not** a super key (`Prof. Rao` appears on both Ana's and Ben's rows). That repeats `"Prof. Rao teaches DB"` across every student taking their class: updating it on one row creates a contradiction, and if both students drop out you lose which course they teach.

**How to fix it:** Pull the violating FD `instructor → course` into its own table, and link students to instructors in the second table.

**Fixed (in BCNF):**

**`InstructorCourse`** *(key: `instructor`)*

| instructor | course |
| --- | --- |
| Prof. Rao | DB |
| Prof. Lee | DB |

**`StudentInstructor`** *(key: `(student, instructor)`)*

| student | instructor |
| --- | --- |
| Ana | Prof. Rao |
| Ben | Prof. Rao |
| Cara | Prof. Lee |

Joining on `instructor` recovers the exact three original rows (**lossless**, because `instructor` is the key of `InstructorCourse`), and `"Prof. Rao teaches DB"` is stored once. The trade-off is losing **dependency preservation**: neither table alone contains both `student` and `course`, so no single table's key can stop `Ana` from enrolling with both `Prof. Rao` and `Prof. Lee` (both teaching `DB`) without checking across a join.

| Form | Core rule | Always lossless? | Always dependency-preserving? |
| --- | --- | --- | --- |
| 1NF | Atomic values, no repeating groups | N/A | N/A |
| 2NF | 1NF + no partial dependency of non-prime on candidate key | Yes | Yes |
| 3NF | 2NF + every non-trivial $X \to A$: $X$ superkey or $A$ prime | Yes | Yes |
| BCNF | Every non-trivial $X \to A$: $X$ superkey | Yes | Not always |
| 4NF | BCNF + no non-trivial multivalued dependency ($X \twoheadrightarrow Y$) | Yes | Not always |

Beyond BCNF, **4NF** eliminates independent multivalued facts stored in one table (such as `(employee, skill)` and `(employee, language)` creating Cartesian redundancy), and **5NF** (project-join normal form) removes anomalies tied to join dependencies.

For beginner-friendly walkthroughs with worked tables: [4NF](https://en.wikipedia.org/wiki/Fourth_normal_form), [5NF](https://en.wikipedia.org/wiki/Fifth_normal_form), and [GeeksforGeeks: Normal Forms](https://www.geeksforgeeks.org/dbms/normal-forms-in-dbms/).

## Lossless decomposition
A **lossless decomposition** means splitting a table into smaller tables loses no data and creates no fake extra rows ("spurious tuples") when you join them back together. When splitting table $R$ into $R_1$ and $R_2$, the split is lossless if and only if the shared column(s) $R_1 \cap R_2$ uniquely identify rows in at least one side (form a super key): $(R_1 \cap R_2) \to R_1$ or $(R_1 \cap R_2) \to R_2$.

For example, joining `R1(A, B)` and `R2(B, C)` on shared column `B` is lossless when `B → C` (just like `dept_id → dept_name` when joining `Student` and `Department`): every `B` matches **one** `C`, so no fake combinations appear. Without that key, if the original rows were `(1, x, p)` and `(2, x, q)`, joining `(1, x)` with `(x, q)` invents fake rows like `(1, x, q)` and `(2, x, p)`.

## Dependency preservation
**Dependency preservation** means every original rule (FD) can still be checked inside a single split table, without joining tables back together (so ordinary single-table constraints can enforce it). You can always reach **3NF** while keeping both losslessness and dependency preservation, whereas **BCNF** guarantees losslessness but can sometimes lose dependency preservation (as we just saw with `Teaching`).

## Normalization vs denormalization
**Denormalization** intentionally copies or caches derived data (such as `order_total` or `follower_count`) to speed up slow, frequently read queries, at the cost of keeping every copy in sync on updates. **OLTP** systems (everyday transactional apps) usually aim for 3NF/BCNF to keep writes clean and consistent, while **OLAP** warehouses (analytics and reporting systems, using star and snowflake schemas) denormalize deliberately for faster large scans. Start normalized, then add duplication only when benchmarks show you need it.

Sources: [Relational design](https://codex.cs.yale.edu/avi/db-book/slides-dir/index.html), [Normal-form definitions](https://www.cs.gordon.edu/courses/cs352/lectures-2008/Normalization.pdf).
