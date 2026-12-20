# Object relationships

## Association: a lasting connection

**Association** means objects know about or work with one another without the relationship itself specifying ownership. A doctor can be associated with a patient, while each has an independent lifetime. A stored pointer, reference or identifier may represent the connection.

An arrow in a diagram can show which object knows the other. It does not automatically mean that object is responsible for deleting the other one. State ownership separately.

## Aggregation: independently owned parts

**Aggregation** describes a whole that groups parts whose lifetimes are independent of that whole. A team groups players, but removing the team does not necessarily destroy the players. A team might hold non-owning references to player objects owned elsewhere.

The term is used loosely in practice; the precise ownership and lifetime contract matters more than the label. A raw pointer alone does not establish aggregation or ownership. If a group stores borrowed references, the program must ensure the referenced objects outlive their use.

## Composition: owned parts

**Composition** is a whole-part relationship in which the whole owns and controls the lifetime of its parts. A document can contain its pages as value members or own them through unique pointers. Destroying the owner destroys the parts it still owns.

An external resource can have a separate lifetime: destroying a file-handle object closes the handle but does not necessarily erase the file. Identify exactly which object or resource is owned.

```mermaid
flowchart LR
  D[Document] -->|owns lifetime| P[Page values]
  T[Team] -.->|borrows| X[Documents owned elsewhere]
  D -.->|uses for one call| R[Printer]
```

Composition owns the part. The non-owning grouping and one-call dependency shown here do not destroy their borrowed targets.

## Dependency: using something for an operation

A **dependency** exists when code relies on another type or service to carry out work. A report exporter that takes a printer for one call depends on its printing interface, without necessarily storing it afterward. Dependencies can be temporary; associations usually describe a more persistent connection.

This declaration-only example contrasts ownership, borrowing and one-call use:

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

`Document` owns pages, not the printer. `Team` does not delete its document pointers; another owner must keep them alive. These are design contracts expressed with suitable C++ members, not automatic consequences of English names.

| Relationship | Ownership | Lifetime coupling | Typical C++ form | UML notation |
| --- | --- | --- | --- | --- |
| Association | None implied | Independent | Non-owning pointer, ref or ID | Solid line |
| Aggregation | Shared / external | Part outlives whole | Non-owning pointer or ref | Hollow diamond at whole |
| Composition | Whole owns part | Part dies with whole | Value or `std::unique_ptr` member | Filled diamond at whole |
| Dependency | None | Temporary (one call) | Parameter or local variable | Dashed arrow |
| Inheritance (IS-A) | Subtype extends base | Single object | Public base class | Solid line, hollow triangle |

## IS-A vs HAS-A and inheritance vs composition

**IS-A** means substitutability: an email notifier can be used as a notifier. **HAS-A** means an object contains or refers to collaborators: a checkout service has a payment method. Public inheritance expresses the former; members commonly express the latter.

Choose inheritance when the base contract is meaningful for every derived object. Choose composition when you want to assemble behavior or swap a collaborator without pretending the containing object is that collaborator. Composition also makes it easier to avoid exposing a base class's internal details to subclasses.

## Coupling and cohesion

**Coupling** is how strongly one component depends on another's details. Code that reads a collaborator's internal fields is more sensitive to representation changes than code using a stable interface. **Cohesion** is how closely the responsibilities inside one component belong together.

Aim for focused classes and limited dependencies. A report renderer should not also manage database connections and user authentication just because all three are used on the same screen. More classes do not automatically produce lower coupling; unnecessary interfaces can add complexity without isolating a useful change.

## Reading a basic UML class diagram

A **UML class diagram** shows classes, members and relationships. A class box can list its name, attributes and operations. Visibility marks commonly use `+` for public, `-` for private and `#` for protected.

A solid line denotes association; an unfilled diamond at the whole denotes aggregation, and a filled diamond denotes composition. A solid line with an unfilled triangle points from derived to base; a dashed line with an unfilled triangle denotes interface realization. A dashed arrow shows a dependency. Multiplicity such as `1` and `0..*` describes how many objects can participate. Abstract names are often italicized, and static members are underlined.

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

Use these as a compact vocabulary for reasoning. In an interview, explaining who owns an object, who can call it and how long it lives is more useful than reproducing every UML notation.

<details><summary>Check yourself: does storing a raw pointer imply ownership?</summary><p>No. A raw pointer can be borrowed or owning in legacy code. The design must specify the lifetime contract; modern owning pointers make it more explicit.</p></details>

Sources: [Class relations and UML](https://www.cs.odu.edu/~zeil/cs330/web/website/Lectures/relations/page/relations.html), [UML specification](https://www.omg.org/spec/UML/2.5.1/), [Ownership guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rr-owner).
