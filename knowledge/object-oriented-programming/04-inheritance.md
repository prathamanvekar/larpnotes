# Inheritance

## Base classes, derived classes and IS-A

**Inheritance** defines a derived class using one or more base classes. A derived object contains its base subobjects and can add state or behavior. **Public inheritance** models an IS-A relationship: code expecting the base interface should be able to use the derived object while keeping the base contract valid.

A card payment can be a payment method. A payment service that merely uses a database is not a database; storing a database member or reference is a HAS-A/uses relationship instead. Reuse alone is not enough reason to choose public inheritance.

## Single, multiple, multilevel, hierarchical and hybrid inheritance

**Single inheritance** gives a class one direct base. **Multiple inheritance** gives it several direct bases, for example a document implementing both printable and serializable interfaces.

**Multilevel inheritance** is a chain: `Entity` to `Employee` to `Manager`. **Hierarchical inheritance** has several classes deriving from one base: card and bank transfer both derive from payment. **Hybrid inheritance** combines these arrangements; a diamond is a common example. These names describe the shape, not different C++ keywords.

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

The inheritance access mode caps the accessibility of inherited public and protected base members through the derived class:

| Base member | `public` inheritance | `protected` inheritance | `private` inheritance |
| --- | --- | --- | --- |
| `public` | `public` | `protected` | `private` |
| `protected` | `protected` | `protected` | `private` |
| `private` | inaccessible | inaccessible | inaccessible |

With `public` inheritance, an accessible, unambiguous derived-to-base conversion is available to outside callers. The base's private members remain part of the base subobject but are not directly accessible to ordinary derived-class member functions. Use the base's accessible operations. Inheritance access does not grant access to private base data.

This declaration-only C++ example illustrates the public case:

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

With `class Printer : Device`, inheritance defaults to private. Prefer writing the access mode explicitly in interview examples. Private inheritance expresses "implemented in terms of" (occasionally useful for overriding a protected virtual hook or empty-base optimization), whereas ordinary composition is usually clearer for HAS-A relationships.

## Constructor and destructor execution order

Construction initializes virtual bases first (controlled by the most-derived class), then direct non-virtual bases, then members, then the derived constructor body. Direct bases and members each follow their declaration order. Destruction reverses the exact sequence: derived destructor body, members in reverse declaration order, direct non-virtual bases in reverse declaration order and finally virtual bases in reverse initialization order.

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

**Overriding** supplies a derived implementation of an inherited virtual function with a matching signature. **Name hiding** occurs when a derived declaration makes base functions with that name unavailable to ordinary unqualified lookup, even if the parameter list differs.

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

Without `using Logger::log`, the derived text overload hides the base name; `logger.log(7)` would fail to compile. Even when a base function is `virtual`, declaring a derived function with the same name and different parameters hides it rather than overriding it (`override` catches that bug). Adding `using` restores overload visibility. It does not make a non-virtual function virtual. Runtime overriding is covered next.

## Diamond problem and virtual inheritance

A **diamond** occurs when two base classes share a common ancestor and another class inherits from both. With ordinary inheritance, the bottom object contains two ancestor subobjects. An unqualified member access or conversion to that ancestor can be ambiguous.

**Virtual inheritance** makes the relevant paths share one virtual base subobject. It is unrelated to whether member functions are virtual. The most-derived constructor initializes that shared virtual base.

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

Virtual inheritance removes duplicated virtual-base state. When constructing `Assistant`, the virtual-base initializers inside `Student` (`Person(1)`) and `Employee` (`Person(2)`) are ignored; they run only when constructing a `Student` or `Employee` directly. Omitting `Person(42)` from `Assistant` fails to compile if `Person` has no default constructor. Virtual inheritance adds indirect subobject access (typically a hidden offset or pointer) and does not automatically resolve conflicting methods from unrelated bases; disambiguate those explicitly with `object.BaseA::print()` or `using BaseA::print;`. Keep real hierarchies shallow and prefer small interfaces or composition when that avoids ambiguous responsibilities.

<details><summary>Check yourself: does a derived class have direct access to private base fields?</summary><p>No. Those fields exist in its base subobject, but access still goes through the base's permitted interface. Public inheritance does not turn private base members public.</p></details>

Sources: [Derived classes](https://en.cppreference.com/w/cpp/language/derived_class), [Inheritance access](https://learn.microsoft.com/en-us/cpp/cpp/member-access-control-cpp), [Virtual bases](https://learn.microsoft.com/en-us/cpp/cpp/multiple-base-classes), [Construction order](https://en.cppreference.com/w/cpp/language/initializer_list).
