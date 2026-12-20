# Polymorphism

## Compile-time and runtime polymorphism

**Polymorphism** allows the same operation or interface to have different implementations. **Compile-time polymorphism** selects an operation using information available during compilation, as with function or operator overloading. **Runtime polymorphism** selects an overridden virtual function according to the actual object being used.

The useful question is not merely whether two functions have the same name. Ask what selects the implementation: the call's static types and parameter list, or the dynamic type of an object?

## Function overloading

**Function overloading** defines functions with the same name but different parameter lists. The compiler chooses an applicable overload from the argument types and conversion rules. Return type alone cannot distinguish overloads. Some calls can be ambiguous, so adding overloads carelessly can make an interface harder to use.

```cpp
#include <iostream>

void display(int) { std::cout << "integer\n"; }
void display(double) { std::cout << "decimal\n"; }

int main() {
    display(3);
    display(3.5);
}
```

Expected output:

```text
integer
decimal
```

## Operator overloading

**Operator overloading** gives an existing operator a meaning for a user-defined type. At least one operand must have a class or enumeration type. You cannot invent a new operator, change precedence, or change the number of operands.

Use familiar semantics: adding two small coordinate values should produce their sum, not unexpectedly modify an unrelated object. This declaration-only example returns a new value without modifying its operands:

```cpp
struct Point {
    int x, y;
};

Point operator+(const Point& a, const Point& b) {
    return {a.x + b.x, a.y + b.y};
}
```

For `Point{1, 2} + Point{3, 4}`, the result is `{4, 6}`. Keep interview examples this small; clever operator tricks rarely improve a public API.

## Overriding, base references and dynamic dispatch

**Function overriding** replaces an inherited virtual implementation in a derived class. A matching name and parameters are necessary; qualifiers such as `const` must also match. Use `override` so the compiler checks the intention.

A **base pointer or reference** can refer to the base subobject within an accessible, unambiguous derived object. It does not copy the object. The **static type** is the type of the pointer/reference expression; the **dynamic type** is the actual most-derived object.

```cpp
#include <iostream>

struct Payment {
    const char* category() const { return "payment"; }
    virtual void pay() const { std::cout << "generic payment\n"; }
    virtual ~Payment() = default;
};
struct CardPayment : Payment {
    const char* category() const { return "card category"; }
    void pay() const override { std::cout << "card payment\n"; }
};

int main() {
    CardPayment card;
    Payment& reference = card;
    Payment* pointer = &card;
    std::cout << reference.category() << '\n';
    reference.pay();
    pointer->pay();
}
```

Expected output:

```text
payment
card payment
card payment
```

`category()` is non-virtual, so the base-typed expression selects the base function: **static binding**. `pay()` is virtual, so the actual card object determines the override: **dynamic binding**. A compiler may optimize the mechanism when it can prove the target, while preserving this behavior.

**Overloading vs overriding:** overloads differ in parameters and are chosen at compile time; overrides participate in a virtual hierarchy and preserve the base operation's contract. A different parameter list can hide a base function rather than override it. An override remains virtual even when `virtual` is not repeated.

## Vtables and vptrs: a conceptual model

A common compiler implementation uses a **virtual table (vtable)** containing function targets and a hidden **virtual pointer (vptr)** associated with a polymorphic object. A virtual call uses this information to reach the appropriate override.

For the card example, the reference still denotes the same card object. The dispatch machinery reaches `CardPayment::pay`; the reference does not change its own declared type. Non-virtual members do not gain dynamic dispatch merely because another member is virtual.

```mermaid
flowchart LR
  R[Payment reference] --> O[Actual CardPayment object]
  O --> V[Conceptual dispatch table]
  V --> F[CardPayment pay]
```

The reference preserves the actual derived object. A typical vptr/vtable implementation selects CardPayment::pay; no particular object layout is required by C++.

This is an explanatory implementation model, not a C++ layout requirement. Do not promise exactly one vptr per object, a particular memory offset, or a particular vtable layout. Virtual dispatch can add indirection and object overhead; implementation details and optimizations vary.

## Pure virtual functions and abstract classes

A **pure virtual function** declares an operation with `= 0`. A class with a pure virtual final overrider is an **abstract class**: you cannot instantiate it directly, but pointers and references to it are useful. A derived class becomes concrete only when all required pure virtual operations have non-pure final overriders.

An abstract class can have constructors, data members and implemented functions. Abstract does not mean that every function lacks a body.

## Interfaces in C++

C++ has no separate `interface` keyword. An **interface-style abstract base class** usually declares public pure virtual operations and a virtual destructor, without instance state. A more general abstract base can additionally share state and implementation. This distinction is a design convention, not two different language categories.

```cpp
#include <iostream>
#include <string>

struct Notifier {
    virtual void send(const std::string& message) const = 0;
    virtual ~Notifier() = default;
};
struct EmailNotifier final : Notifier {
    void send(const std::string& message) const override {
        std::cout << "email: " << message << '\n';
    }
};

void announce(const Notifier& notifier) { notifier.send("ready"); }

int main() {
    EmailNotifier email;
    announce(email);
}
```

Expected output:

```text
email: ready
```

`announce` depends on the sending contract and can use another implementation without rewriting its call. This is a practical reason for runtime polymorphism.

## Virtual destructors

A **virtual destructor** enables the correct destruction sequence when a derived object is deleted through a base pointer. In ordinary C++17 deletion, deleting through a base pointer with a non-virtual base destructor is **undefined behavior**, not merely a guaranteed missing log message or a predictable memory leak.

Use a public virtual destructor when a base interface permits owning polymorphic deletion. A protected non-virtual destructor can instead forbid deletion through the base interface. Not every class needs a virtual destructor: ordinary value types with no such use do not need that cost or contract.

## override and final

`override` makes a signature mismatch a compile error, such as accidentally dropping `const`. `final` on a virtual function prevents further overriding; `final` on a class prevents deriving from it. The `EmailNotifier` example uses both, making its override checked and its implementation class non-extendable.

## Object slicing

**Object slicing** occurs when a derived object is copied into a base object by value: only the base subobject is copied. The new object is genuinely a base object. A virtual function cannot recover derived state that was never copied into it.

```cpp
#include <iostream>

struct Message {
    virtual const char* kind() const { return "message"; }
    virtual ~Message() = default;
};
struct Alert : Message {
    const char* kind() const override { return "alert"; }
};

void byValue(Message message) { std::cout << message.kind() << '\n'; }
void byReference(const Message& message) { std::cout << message.kind() << '\n'; }

int main() {
    Alert alert;
    byValue(alert);
    byReference(alert);
}
```

Expected output:

```text
message
alert
```

```mermaid
flowchart LR
  A[Alert object] -->|copy base by value| B[New Message object]
  A -->|bind base reference| R[Same Alert object]
```

A base-value copy prints message; a base reference to the Alert prints alert. A reference does not create a sliced copy.

Use pointers or references when you need polymorphic behavior. A `std::vector<Message>` also stores base values and slices inserted alerts; a collection of suitable owning base pointers can preserve derived objects.

## Upcasting and downcasting

**Upcasting** views a derived object through an accessible base type, as in `Payment& reference = card`. **Downcasting** attempts to recover a more specific derived type from a base pointer or reference.

For runtime-checked downcasting, `dynamic_cast<Derived*>(basePointer)` requires a suitable polymorphic base and returns `nullptr` when the pointed-to object has no matching accessible target. A failed reference cast throws `std::bad_cast`. Check the result before use. A `static_cast` downcast performs no runtime type check; using it when the object is not the assumed derived type can lead to undefined behavior.

Frequent downcasts may indicate that an operation belongs in the shared interface. Do not use a cast merely to avoid designing the appropriate virtual operation.

## Interview follow-ups: construction and destruction

**Why cannot a constructor be virtual?** Construction creates the selected concrete type; there is no already-constructed derived object on which to select a constructor by runtime dispatch. C++ does not allow virtual constructors. A separate factory can choose what concrete object to create.

**What if a constructor or destructor calls a virtual function?** For calls on the object being constructed or destroyed, dispatch stays within the current construction/destruction class, not a more-derived override. Derived state is not ready during base construction and is already torn down during base destruction. Avoid such calls as extension hooks; calling a pure virtual function this way is undefined behavior.

```cpp
#include <iostream>

struct Base {
    Base() { show(); }
    virtual void show() const { std::cout << "base\n"; }
    virtual ~Base() { show(); }
};
struct Derived : Base {
    void show() const override { std::cout << "derived\n"; }
};

int main() {
    Derived object;
    object.show();
}
```

Expected output:

```text
base
derived
base
```

This is a behavior demonstration, not a recommendation to call virtual functions during construction.

<details><summary>Check yourself: does making a function virtual prevent slicing?</summary><p>No. Virtual dispatch selects behavior for the object that actually exists. Copying into a base value creates a base object, so preserving polymorphism requires a pointer or reference to the original derived object.</p></details>

Sources: [Overload resolution](https://en.cppreference.com/w/cpp/language/overload_resolution), [Operators](https://en.cppreference.com/w/cpp/language/operators), [Virtual dispatch](https://learn.microsoft.com/en-us/cpp/cpp/virtual-functions), [Vtable model and constructor questions](https://isocpp.org/wiki/faq/virtual-functions), [Abstract classes](https://en.cppreference.com/w/cpp/language/abstract_class), [Virtual destruction and construction rules](https://en.cppreference.com/w/cpp/language/virtual), [Checked casts](https://en.cppreference.com/w/cpp/language/dynamic_cast).
