### Association: a lasting connection

**Association** connects objects that know about or work with each other. This connection does not specify ownership. A doctor and a patient can have an association but independent lifetimes. A stored pointer, reference, or identifier can represent this connection.

A diagram arrow can identify which object knows about another object. The arrow alone does not assign responsibility for deletion. Specify ownership separately.

### Aggregation: independently owned parts

**Aggregation** groups parts whose lifetimes do not depend on the whole. A team groups players. Destruction of the team does not necessarily destroy its players. The team can store non-owning references to players that another object owns.

Developers do not always use this term consistently. Specify the ownership and lifetime contract clearly. A raw pointer alone does not specify aggregation or ownership. Objects accessed through borrowed references must stay alive until all uses of those references end.

### Composition: owned parts

**Composition** connects a whole to parts that it owns. The whole controls their lifetimes. A document can store pages as value members or own them through unique pointers. Destruction of the owner also destroys the parts that it still owns.

An external resource can have an independent lifetime. Destruction of a file-handle object closes the handle but does not necessarily erase the file. Identify the exact object or resource that the owner controls.

<!-- diagram:oop-relationships -->

### Dependency: using something for an operation

A **dependency** exists when code needs another type or service to do its work. A report exporter can accept a printer for one call. It depends on the printing interface but need not store the printer. A dependency can be temporary. An association usually lasts longer.

This declaration-only example shows ownership, borrowing, and use during one call:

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

The class `Document` owns its pages. It does not own the printer. The class `Team` does not delete the documents that its pointers identify. Another owner must keep those documents alive. Suitable C++ members express these contracts. Class names alone do not enforce them.

### IS-A vs HAS-A and inheritance vs composition

**IS-A** means that one type can substitute for another. An email notifier can substitute for a notifier. **HAS-A** means an object contains or refers to collaborators. A checkout service has a payment method. Public inheritance expresses IS-A. Members commonly express HAS-A.

Use inheritance when every derived object can meet the base contract. Use composition to combine behavior or replace collaborators. The containing object does not need the collaborator's identity. Composition also helps keep implementation details hidden from subclasses.

### Coupling and cohesion

**Coupling** measures how much one component depends on another component's details. Direct access to internal fields creates a dependency on that representation. A stable interface can reduce this dependency. **Cohesion** measures how closely a component's responsibilities belong together.

Give classes focused responsibilities and limit their dependencies. A report renderer should not also manage database connections and user authentication. Use on the same screen does not combine these responsibilities. Adding classes does not automatically reduce coupling. An unnecessary interface can add complexity without protecting code from a useful type of change.

### Reading a basic UML class diagram

A **UML class diagram** represents classes, their members, and their relationships. Each class box can show a name, attributes, and operations. Common visibility marks are `+` for public, `-` for private, and `#` for protected.

A solid line represents association. An unfilled diamond at the whole represents aggregation. A filled diamond represents composition. A solid line with an unfilled triangle points from the derived class to the base class. A dashed arrow can represent a dependency. Multiplicity, such as `1` or `0..*`, specifies how many objects can participate.

<!-- diagram:oop-uml -->

Use these symbols to explain a design briefly. In an interview, identify the owner, permitted callers, and object lifetime. These details matter more than knowledge of every UML symbol.

<details><summary>Check yourself: does storing a raw pointer imply ownership?</summary><p>No. Legacy code can use a raw pointer for ownership or borrowing. The design must specify the lifetime contract. Modern owning pointers express ownership more clearly.</p></details>

Sources: [Class relations and UML](https://www.cs.odu.edu/~zeil/cs330/web/website/Lectures/relations/page/relations.html), [UML specification](https://www.omg.org/spec/UML/2.5.1/), [Ownership guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rr-owner).
