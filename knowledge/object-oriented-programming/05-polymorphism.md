# Polymorphism

## Compile-time and runtime polymorphism

**Polymorphism** lets different types respond to the same operation in their own ways. With **compile-time polymorphism**, the compiler picks the implementation from types known before the program runs: function and operator overloading handle ad-hoc cases, while **templates** (`template <typename T>`) provide parametric polymorphism, as in `std::sort` and `std::vector<T>`. With **runtime polymorphism**, the actual dynamic type of the object decides which `virtual` override runs.

Sharing a function name does not by itself imply runtime polymorphism, so always ask what picks the target: static types and parameter lists (compile time), or the object's dynamic type (runtime)?

## Function overloading

**Function overloading** lets multiple functions share a name as long as their parameter lists differ. The compiler picks the best match using argument types and conversion rules, then encodes parameter types into symbol names (**name mangling**) so the linker keeps them distinct. A different return type alone cannot overload a function, nor can top-level `const` on a by-value parameter (`void f(int)` and `void f(const int)` declare the same function). By contrast, `T&` vs `const T&` and `const`-qualified member functions *do* form distinct overloads. Be careful with default arguments, since adding `f(int, int = 0)` alongside `f(int)` makes `f(1)` ambiguous; too many overloads can also hurt readability.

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

**Operator overloading** defines how existing C++ operators behave on user-defined types, as long as at least one operand is a class or enum. You cannot invent new operators, alter precedence, or change arity, and five operators (`::`, `.`, `.*`, `?:`, `sizeof`) cannot be overloaded at all. Assignment (`=`), subscripting (`[]`), call (`()`), and member access (`->`) must be non-static members, while stream operators (`<<`, `>>`) must be non-members because their left operand is `std::ostream` or `std::istream`. Making symmetric binary operators like `operator+` non-members also lets implicit conversions apply equally to both operands.

Stick to intuitive semantics: the `operator+` below adds coordinates and returns a fresh `Point` without mutating either operand:

```cpp
struct Point {
    int x, y;
};

Point operator+(const Point& a, const Point& b) {
    return {a.x + b.x, a.y + b.y};
}
```

`Point{1, 2} + Point{3, 4}` evaluates to `{4, 6}`. Small, obvious examples like this work well in interviews; surprising operator behavior mostly confuses callers.

## Overriding, base references and dynamic dispatch

**Function overriding** lets a derived class replace an inherited `virtual` function using the same name, parameter types, `const` qualifier, and ref-qualifiers (with one exception: a **covariant return type** may return a pointer or reference to a more derived type, which is handy for a virtual `clone()` method). Always add `override` so the compiler catches signature mismatches immediately.

A **base pointer or reference** can bind directly to the base subobject of a derived object with no copying, provided the base is accessible and unambiguous. This brings out two distinct types for the same expression: the **static type** is what the compiler sees in the declaration, while the **dynamic type** is the actual most-derived object at runtime. Below, `pointer` has type `Payment*`, while `*pointer` has static type `Payment` and dynamic type `CardPayment`.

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

Because `category()` is non-virtual, it uses **static binding**: the base-typed `reference` calls `Payment::category()`. Because `pay()` is `virtual`, it uses **dynamic binding**: the underlying `CardPayment` object selects `CardPayment::pay()`. One subtle trap is that **default arguments on virtual functions are statically bound**. Calling through a `Payment&` picks `Payment`'s default argument even while running `CardPayment::pay`, so avoid changing default values in overrides. Qualified calls like `reference.Payment::pay()` bypass dynamic dispatch explicitly, and compilers may devirtualize a call whenever they can prove the target statically.

**Overloading vs overriding:** overloads live in the same scope with different parameter lists and resolve at compile time, whereas overrides replace a base `virtual` function with a matching signature and resolve at runtime (staying `virtual` even if the derived declaration omits the keyword). Changing parameters in a derived class hides the base function instead of overriding it.

## Vtables and vptrs: a conceptual model

Most C++ compilers implement dynamic dispatch with a **virtual table (vtable)**: a table of function pointers, typically one per polymorphic class, shared by all instances and stored in read-only memory. Each polymorphic object then carries a hidden **virtual pointer (vptr)** pointing to its class's vtable (which usually increases `sizeof` by one pointer). On a virtual call, runtime code follows the object's `vptr` into the vtable and jumps to the right override.

In the payment example, `reference` stays typed as `Payment&`, yet it points to the `CardPayment` object whose `vptr` selects `CardPayment::pay`. Adding one `virtual` function does not make unrelated non-virtual members dispatch dynamically.

```mermaid
flowchart LR
  R[Payment reference] --> O[Actual CardPayment object]
  O --> V[Conceptual dispatch table]
  V --> F[CardPayment pay]
```

The reference preserves the actual derived object. A typical vptr/vtable implementation selects CardPayment::pay; no particular object layout is required by C++.

Remember that the vtable/vptr layout is a *common implementation model*, not a mandate of the C++ standard: do not assume exactly one `vptr`, a fixed byte offset, or a specific table layout. Its practical trade-offs are one extra pointer of storage per object and an indirect call that can inhibit inlining.

## Pure virtual functions and abstract classes

A **pure virtual function** is declared with `= 0`, and any class with at least one unimplemented pure virtual function is **abstract**: you cannot instantiate it directly, though you can hold pointers or references to it. A derived class becomes concrete only once it overrides every inherited pure virtual function with a real implementation.

Abstract classes can still have constructors (called by derived classes to initialize base subobjects), data members, and concrete helper methods. In fact, even a regular pure virtual function can carry an out-of-class definition invoked via `Base::fn()`, and a pure virtual destructor (`virtual ~Base() = 0;`) *must* have a definition because derived destructors always invoke their base destructor.

## Interfaces in C++

Unlike Java or C#, C++ has no `interface` keyword. Instead, an **interface-style abstract base class** holds only public pure virtual methods and a virtual destructor (with no instance state), while other abstract base classes share state or default helpers. Both are design conventions built on the same language feature.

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

Here `announce` depends only on the `Notifier` contract, so any new notification channel can plug in via runtime polymorphism without changing `announce`.

## Virtual destructors

Deleting a derived object through a base pointer without a `virtual` base destructor is **undefined behavior** (worse than just skipping derived cleanup or leaking memory). Give polymorphic base classes either a **`public virtual` destructor** (when callers delete through the base pointer) or a **`protected` non-virtual destructor** (when deletion through the base interface should be forbidden). Keep in mind that writing `virtual ~Base() = default;` counts as a user-declared destructor and suppresses implicit move operations (covered under the Rule of Five). Plain value types not meant for polymorphic deletion need no virtual destructor.

## override and final

Marking a derived function **`override`** turns accidental signature mismatches (such as forgetting `const`) into compile errors. Marking a virtual function **`final`** forbids further overrides in subclasses, and marking a class `final` forbids inheriting from it altogether, as in `EmailNotifier` above.

## Object slicing

**Object slicing** happens when a derived object is copied *by value* into a base object: only the base subobject fits in the destination, so derived state and behavior are stripped away permanently and virtual dispatch can no longer recover them.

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

Always pass and store polymorphic objects via pointers or references: a `std::vector<Message>` slices every `Alert` pushed into it, whereas a container of smart base pointers (like `std::unique_ptr<Message>`) keeps each derived object intact. Making a base class abstract (or making its copy operations `protected` or `= delete`) prevents accidental slicing at compile time.

## Upcasting and downcasting

**Upcasting** views a derived object through an accessible base type (such as `Payment& reference = card`), whereas **downcasting** attempts the reverse through a base pointer or reference.

For a safe downcast, `dynamic_cast<Derived*>(basePointer)` checks **Run-Time Type Information (RTTI)** on a polymorphic base class (one with at least one virtual function). It returns `nullptr` on a pointer mismatch, throws `std::bad_cast` on a reference mismatch, and can even cross-cast between sibling bases in multiple inheritance. By contrast, `static_cast` skips the runtime check (causing undefined behavior if you guess wrong). Avoid C-style casts too, because they can silently combine `static_cast`, `const_cast`, and `reinterpret_cast`. If you find yourself downcasting often, the base interface is probably missing a virtual operation.

## Interview follow-ups: construction and destruction

**Why cannot a constructor be virtual?** Virtual dispatch relies on an existing object's dynamic type, and during construction that object does not exist yet. To select a concrete type at runtime, use a factory function; to duplicate an existing polymorphic object, expose a virtual `clone()` method (the "virtual copy constructor" or Prototype idiom).

**What if a constructor or destructor calls a virtual function?** While a base constructor or destructor runs, the object's dynamic type *is* that base class (conceptually, its `vptr` still points to the base vtable because the derived part is either unbuilt or already torn down). As a result, virtual calls resolve to the current class rather than a derived override, and calling a pure virtual function there is undefined behavior. Avoid relying on virtual calls inside constructors or destructors as extension hooks.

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

This output is shown only to illustrate the dispatch rule; avoid virtual calls during construction and destruction in real code.

<details><summary>Check yourself: does making a function virtual prevent slicing?</summary><p>No. Virtual dispatch inspects the object that actually exists; copying a derived object into a base value constructs a brand-new base object with the derived part stripped away. Pass or store pointers or references to preserve polymorphism.</p></details>

Sources: [Overload resolution](https://en.cppreference.com/w/cpp/language/overload_resolution), [Operators](https://en.cppreference.com/w/cpp/language/operators), [Virtual dispatch](https://learn.microsoft.com/en-us/cpp/cpp/virtual-functions), [Vtable model and constructor questions](https://isocpp.org/wiki/faq/virtual-functions), [Abstract classes](https://en.cppreference.com/w/cpp/language/abstract_class), [Virtual destruction and construction rules](https://en.cppreference.com/w/cpp/language/virtual), [Checked casts](https://en.cppreference.com/w/cpp/language/dynamic_cast).
