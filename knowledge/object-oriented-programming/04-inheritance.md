# Inheritance

## Base classes, derived classes and IS-A

**Inheritance** lets a derived class build on one or more base classes, embedding each base subobject inside every derived instance and optionally adding new state or behavior. **Public inheritance** models an **IS-A** relationship: any code expecting the base interface should be able to use a derived object without breaking the base class's contract.

For example, a card payment *is a* payment method, so public inheritance fits; a payment service *uses* a database rather than *being* one, so a member or reference (**HAS-A**) belongs there instead. Wanting to reuse code alone is never enough reason to reach for public inheritance.

## Single, multiple, multilevel, hierarchical and hybrid inheritance

These five terms describe the shape of a class hierarchy rather than separate C++ keywords:

- **Single:** one direct base class (e.g., `CardPayment : public Payment`).
- **Multiple:** more than one direct base class (e.g., a `Document` inheriting both `Printable` and `Serializable`).
- **Multilevel:** a chain of inheritance (`Entity` → `Employee` → `Manager`).
- **Hierarchical:** several derived classes sharing one base (`CardPayment` and `BankTransfer` both deriving from `Payment`).
- **Hybrid:** a mix of the shapes above, commonly forming a diamond.

```mermaid
flowchart TD
  E[Entity] --> W[Employee]
  W --> M[Manager]
  P[Payment] --> C[Card]
  P --> B[Bank transfer]
  R[Printable] --> D[Document]
  S[Serializable] --> D
```

A single edge is single inheritance; a chain is multilevel; a shared base with several derived classes is hierarchical; Document has multiple bases. Combining these shapes produces hybrid inheritance. Arrows here run from base to derived.

## Public, protected and private inheritance

The inheritance access mode determines the maximum access level of inherited public and protected base members through the derived class:

| Base member | `public` inheritance | `protected` inheritance | `private` inheritance |
| --- | --- | --- | --- |
| `public` | `public` | `protected` | `private` |
| `protected` | `protected` | `protected` | `private` |
| `private` | inaccessible | inaccessible | inaccessible |

With `public` inheritance, callers can also convert a derived object to an accessible, unambiguous base type. Keep in mind that `private` base members still occupy storage inside the base subobject. Derived-class methods cannot access them directly, so they must go through the base's public or protected interface regardless of inheritance mode.

The snippet below illustrates `public` inheritance (declarations only, not a standalone program):

```cpp
class Device {
    int secret_ = 7;
protected:
    int retries_ = 0;
public:
    int status() const { return secret_; }
};

class Printer : public Device {
public:
    void retry() { ++retries_; } // Protected access is permitted here.
};
```

If you write `class Printer : Device`, inheritance defaults to `private`, so stating the mode explicitly keeps interview code clear. `private` inheritance means "implemented in terms of." It is occasionally useful for overriding a protected virtual hook or benefiting from empty-base optimization, whereas composition expresses HAS-A relationships far more clearly.

## Constructor and destructor execution order

When constructing a derived object, C++ initializes virtual bases first (driven by the most-derived class), then direct non-virtual base subobjects in declaration order, then member objects in declaration order, and finally runs the derived constructor body. Destruction runs in the exact reverse order: derived destructor body, members, direct non-virtual bases, and finally virtual bases.

```cpp
#include <iostream>

struct Base {
    Base() { std::cout << "base construct\n"; }
    ~Base() { std::cout << "base destroy\n"; }
};
struct Member {
    Member() { std::cout << "member construct\n"; }
    ~Member() { std::cout << "member destroy\n"; }
};
struct Derived : Base {
    Member member;
    Derived() { std::cout << "derived construct\n"; }
    ~Derived() { std::cout << "derived destroy\n"; }
};

int main() { Derived object; }
```

Expected output:

```text
base construct
member construct
derived construct
derived destroy
member destroy
base destroy
```

## Overriding vs name hiding

**Overriding** replaces an inherited `virtual` function with a derived implementation that has a matching signature. **Name hiding** happens when any function declared in a derived class shares a name with a base function and masks *all* base overloads of that name from ordinary lookup, even when their parameter lists differ.

```cpp
#include <iostream>

struct Logger {
    void log(int) const { std::cout << "integer\n"; }
};
struct FileLogger : Logger {
    using Logger::log; // Keep the base overload available.
    void log(const char*) const { std::cout << "text\n"; }
};

int main() {
    FileLogger logger;
    logger.log(7);
    logger.log("saved");
}
```

Expected output:

```text
integer
text
```

Without `using Logger::log;`, declaring `log(const char*)` hides `Logger::log(int)`, so `logger.log(7)` fails to compile. Even if the base function is `virtual`, giving the derived function different parameters hides it instead of overriding it (which is why marking intended overrides with `override` catches the bug immediately). Note that `using` only brings the base overload back into scope; it never turns a non-virtual function into a virtual one. The next chapter covers runtime overriding in full.

## Diamond problem and virtual inheritance

The **diamond problem** arises when two intermediate classes derive from the same base class and a fourth class derives from both. Under ordinary inheritance, the bottom object ends up holding *two* separate base subobjects, making unqualified member access or upcasting to that base ambiguous.

**Virtual inheritance** solves this by merging the shared ancestor into a single base subobject (a separate concept from `virtual` member functions). Because both intermediate paths now share one instance, the most-derived constructor takes responsibility for initializing it.

```cpp
#include <iostream>

struct Person {
    int id;
    explicit Person(int value) : id(value) {}
};
struct Student : virtual Person { Student() : Person(1) {} };
struct Employee : virtual Person { Employee() : Person(2) {} };
struct Assistant : Student, Employee {
    Assistant() : Person(42) {}
};

int main() {
    Assistant assistant;
    Person& person = assistant; // One shared Person subobject.
    std::cout << person.id << '\n';
}
```

Expected output:

```text
42
```

```mermaid
flowchart TD
  P[One virtual Person base] --> S[Student]
  P --> E[Employee]
  S --> A[Assistant]
  E --> A
```

Without virtual inheritance, Assistant contains a Person through each branch. With virtual inheritance on both Person paths, Assistant initializes one shared Person subobject with id 42.

With virtual inheritance, `Student`'s `Person(1)` and `Employee`'s `Person(2)` initializers are ignored whenever an `Assistant` is built; they run only when constructing a `Student` or `Employee` directly. If `Assistant` omits `Person(42)` and `Person` has no default constructor, compilation fails. Keep the trade-offs in mind: virtual inheritance adds an indirection (typically a hidden pointer or offset) to reach the shared base and does not resolve identically named methods from unrelated bases, which still require explicit qualification (`object.BaseA::print()`) or `using BaseA::print;`. In practice, shallow hierarchies, small interfaces, and composition usually beat complex diamonds.

<details><summary>Check yourself: does a derived class have direct access to private base fields?</summary><p>No. Those fields still exist inside the base subobject, but derived classes cannot access them directly regardless of inheritance mode; they must go through the base class's public or protected interface.</p></details>

Sources: [Derived classes](https://en.cppreference.com/w/cpp/language/derived_class), [Inheritance access](https://learn.microsoft.com/en-us/cpp/cpp/member-access-control-cpp), [Virtual bases](https://learn.microsoft.com/en-us/cpp/cpp/multiple-base-classes), [Construction order](https://en.cppreference.com/w/cpp/language/initializer_list).
