# Object relationships

## Association: a lasting connection

**Association** describes a lasting link between objects that know about or collaborate with each other, without implying ownership. A doctor and a patient, for instance, can hold pointers, references, or IDs to one another while keeping completely independent lifetimes. An arrow on a diagram shows which side knows about the other, not who is responsible for deleting it.

## Aggregation: independently owned parts

**Aggregation** is a "whole-part" grouping where the parts keep independent lifetimes and outlive the whole. A `Team` groups `Player` objects owned elsewhere, so destroying the team does not destroy the players. Because developers use this term inconsistently (and a raw pointer alone never communicates ownership), always state explicitly who owns the objects and ensure borrowed references stay alive while in use.

## Composition: owned parts

**Composition** is a stronger "whole-part" bond where the whole *owns* its parts and controls their lifetimes. A `Document` storing `Page` values (or `std::unique_ptr<Page>` members) destroys those pages whenever the document itself is destroyed. Be clear about what is actually owned: destroying a file-handle wrapper closes the handle without deleting the underlying file on disk.

```mermaid
flowchart LR
  D[Document] -->|owns lifetime| P[Page values]
  T[Team] -.->|borrows| X[Documents owned elsewhere]
  D -.->|uses for one call| R[Printer]
```

Composition owns the part. The non-owning grouping and one-call dependency shown here do not destroy their borrowed targets.

## Dependency: using something for an operation

A **dependency** is a temporary "uses" relationship needed only to carry out a single operation, typically passed as a parameter or created as a local variable rather than stored as a member. A report exporter that accepts a `Printer&` for one call depends on that interface without keeping it afterward.

The declaration-only snippet below contrasts composition, temporary dependency, and non-owning grouping:

```cpp
#include <string>
#include <vector>

struct Page { std::string text; };
struct Printer { void print(const std::string&) {} };

class Document {
    std::vector<Page> pages_; // Composition: owns its Page values.
public:
    void addPage(const std::string& text) { pages_.push_back({text}); }
    void printTo(Printer& printer) const { // Dependency: borrows for this call.
        for (const auto& page : pages_) printer.print(page.text);
    }
};

struct Team {
    std::vector<Document*> documents; // Non-owning grouping in this design.
};
```

Here `Document` owns its `pages_` and only borrows `printer` during `printTo`, while `Team` holds non-owning pointers to documents managed elsewhere. C++ types express those lifetime contracts; class names alone never enforce them.

| Relationship | Ownership | Lifetime coupling | Typical C++ form | UML notation |
| --- | --- | --- | --- | --- |
| Association | None implied | Independent | Non-owning pointer, ref, or ID | Solid line |
| Aggregation | Shared / external | Part outlives whole | Non-owning pointer or ref | Hollow diamond at whole |
| Composition | Whole owns part | Part dies with whole | Value or `std::unique_ptr` member | Filled diamond at whole |
| Dependency | None | Temporary (one call) | Parameter or local variable | Dashed arrow |
| Inheritance (IS-A) | Subtype extends base | Single object | Public base class | Solid line, hollow triangle |

## IS-A vs HAS-A and inheritance vs composition

Use **IS-A** (public inheritance) only when every derived object can truly substitute for the base without breaking its contract, as `EmailNotifier` substitutes for `Notifier`. Use **HAS-A** (composition via members) when a class simply collaborates with or reuses another object, as `Checkout` uses a `PaymentMethod`: composition lets you swap collaborators freely and keeps implementation details hidden from subclasses.

## Coupling and cohesion

**Coupling** measures how tightly one component depends on another's internals. Relying on stable interfaces keeps coupling low, while reaching into internal fields raises it.

**Cohesion** measures how strongly a component's responsibilities belong together. A report renderer, for example, should focus on rendering instead of also managing database connections and login checks just because they appear on the same screen. Keep classes focused without inventing extra interfaces that do not shield you from a realistic change.

## Reading a basic UML class diagram

A **UML class diagram** sketches each class as a box holding its name, attributes, and operations, using `+` (public), `-` (private), and `#` (protected) for visibility. Beyond the line and arrow shapes in the table above, a **dashed line with a hollow triangle** denotes interface realization. **Multiplicity** labels like `1` or `0..*` state how many instances participate, abstract names appear in italics, and static members are underlined.

```mermaid
classDiagram
  class Document {
    -pages
    +addPage(text)
    +printTo(printer)
  }
  class Page
  class Printer
  Document "1" *-- "0..*" Page : owns
  Document ..> Printer : uses
```

The filled diamond is at the owning Document end; multiplicity allows zero or more Page objects. The dashed arrow denotes a dependency on Printer.

In interviews, treat UML as a quick sketching tool rather than a trivia test: explaining who owns each object, who may call it, and how long it lives matters far more than memorizing every arrow style.

<details><summary>Check yourself: does storing a raw pointer imply ownership?</summary><p>No. In legacy C++, a raw pointer might mean either ownership or simple borrowing. Document the lifetime contract explicitly, and prefer smart pointers like <code>std::unique_ptr</code> whenever a class actually owns what it points to.</p></details>

Sources: [Class relations and UML](https://www.cs.odu.edu/~zeil/cs330/web/website/Lectures/relations/page/relations.html), [UML specification](https://www.omg.org/spec/UML/2.5.1/), [Ownership guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rr-owner).
