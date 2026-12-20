### Compile-time and runtime polymorphism

**Polymorphism** lets different types respond to the same operation in different ways. With **compile-time polymorphism**, the compiler chooses the implementation from the types it knows. Function overloading and operator overloading use this form. With **runtime polymorphism**, the object's dynamic type determines which override a virtual call invokes.

Two functions can have the same name without using runtime polymorphism. Identify what selects the implementation. Does selection use static types and parameters, or does it use the object's dynamic type?

### Function overloading

**Function overloading** gives the same name to functions with different parameter lists. The compiler uses argument types and conversion rules to select an applicable overload. A different return type alone cannot define another overload. Additional overloads can make calls ambiguous and make the interface harder to use.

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

### Operator overloading

**Operator overloading** defines how an existing operator works with a user-defined type. At least one operand must have a class or enumeration type. You cannot create a new operator. You also cannot change its precedence or number of operands.

Give operators their expected meaning. This addition operator adds the corresponding coordinates and returns a new point. It leaves both operands unchanged:

```cpp
struct Point {
    int x, y;
};

Point operator+(const Point& a, const Point& b) {
    return {a.x + b.x, a.y + b.y};
}
```

The expression `Point{1, 2} + Point{3, 4}` produces `{4, 6}`. Use small examples like this in interviews. Unusual operator behavior usually makes a public API harder to understand.

### Overriding, base references and dynamic dispatch

**Function overriding** supplies a derived implementation of an inherited virtual function. The name and parameters must match. Qualifiers, including `const`, must also match. Add `override` to make the compiler check these requirements.

A **base pointer or reference** can refer to the base part of a derived object without copying it. The conversion requires an accessible, unambiguous base.

The **static type** is the type the compiler sees for an expression. The **dynamic type** is the type of the most-derived object that the expression identifies. In this example, `*pointer` has static type `Payment` and dynamic type `CardPayment`. The pointer itself has type `Payment*`.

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

The non-virtual function `category()` uses **static binding**. The base-typed expression selects the base function. The virtual function `pay()` uses **dynamic binding**. The actual card object selects the override. The compiler can optimize a call when it knows the target, but it must preserve this behavior.

**Overloading vs overriding:** overloads have different parameters, and the compiler selects them at compile time. Overrides belong to a virtual hierarchy and must preserve the base operation's contract. A function with different parameters can hide a base function instead of overriding it. An override stays virtual even if its declaration omits `virtual`.

### Vtables and vptrs: a conceptual model

Compilers commonly implement dispatch with a **virtual table (vtable)**. This table contains function targets. A hidden **virtual pointer (vptr)** connects a polymorphic object to this information. A virtual call uses it to select the correct override.

In the card example, the reference still identifies the same card object. Dispatch selects `CardPayment::pay`. The reference keeps its declared type. A virtual member does not make the other, non-virtual members use dynamic dispatch.

<!-- diagram:oop-dispatch -->

This model explains a common implementation. C++ does not require this layout. Do not assume one vptr per object, a fixed memory offset, or a fixed vtable layout. Virtual dispatch can require an indirect call and additional object storage. Compilers can use different implementations and optimizations.

### Pure virtual functions and abstract classes

A **pure virtual function** declares an operation with `= 0`. A class is an **abstract class** if any final overrider is pure virtual. You cannot create an object of that class directly. You can use pointers and references to it. A derived class becomes concrete only when every required pure virtual operation has a non-pure final overrider.

An abstract class can contain constructors, data members, and functions with implementations. Some of its functions can have bodies.

### Interfaces in C++

C++ does not have an `interface` keyword. An **interface-style abstract base class** usually contains public pure virtual operations and a virtual destructor. It usually has no instance state. Other abstract base classes can share state and implementations. These are design conventions within the same language category.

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

The function `announce` uses the sending contract. Another implementation can supply that contract without a change to the call. Runtime polymorphism makes this possible.

### Virtual destructors

A **virtual destructor** gives the correct destruction sequence when deletion uses a base pointer to a derived object. For ordinary C++17 deletion, the base destructor must be virtual. Otherwise, this deletion causes **undefined behavior**. The result can be more serious than a missing message or a memory leak.

Use a public virtual destructor if owners can delete derived objects through the base interface. A protected non-virtual destructor can prevent deletion through that interface. Ordinary value types do not need a virtual destructor if they do not support this use.

### override and final

The keyword `override` makes a signature mismatch a compile error. Omitting a required `const` is one example. The keyword `final` prevents further overrides of a virtual function. On a class, it prevents inheritance from that class. The `EmailNotifier` example checks the override and prevents further inheritance.

### Object slicing

**Object slicing** occurs when a copy by value puts a derived object into a base object. The copy includes only the base subobject. The result is a base object. Virtual dispatch cannot recover the derived state that the copy excluded.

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

<!-- diagram:oop-slicing -->

Use pointers or references to preserve polymorphic behavior. A `std::vector<Message>` stores base values, so inserting an alert slices it. A collection of suitable owning base pointers can keep the derived objects intact.

### Upcasting and downcasting

**Upcasting** accesses a derived object through an accessible base type. The declaration `Payment& reference = card` is an example. **Downcasting** tries to access a more specific derived type through a base pointer or reference.

For a checked downcast, `dynamic_cast<Derived*>(basePointer)` requires a suitable polymorphic base. It returns `nullptr` if the object has no matching accessible target. A failed reference cast throws `std::bad_cast`. Check a pointer result before use. A downcast with `static_cast` does not check the type at runtime. An incorrect assumption about the derived type can cause undefined behavior.

Frequent downcasts can indicate a missing operation in the shared interface. Consider a suitable virtual operation before adding another cast.

### Interview follow-ups: construction and destruction

**Why cannot a constructor be virtual?** A constructor creates an object of the selected concrete type. Runtime dispatch cannot select it from an existing derived object because that object does not yet exist. C++ therefore does not permit virtual constructors. A separate factory can select the concrete type to create.

**What if a constructor or destructor calls a virtual function?** Dispatch on that object uses the class whose constructor or destructor is running. It does not select a more-derived override. Derived state is not ready during base construction. Base destruction occurs after destruction of the derived state. Do not use these calls as extension hooks. A virtual call to a pure virtual function this way causes undefined behavior.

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

This example demonstrates the dispatch rule. Avoid virtual calls during construction in normal designs.

<details><summary>Check yourself: does making a function virtual prevent slicing?</summary><p>No. Virtual dispatch uses the object that exists. A copy into a base value creates a base object. Use a pointer or reference to the original derived object to preserve polymorphism.</p></details>

Sources: [Overload resolution](https://en.cppreference.com/w/cpp/language/overload_resolution), [Operators](https://en.cppreference.com/w/cpp/language/operators), [Virtual dispatch](https://learn.microsoft.com/en-us/cpp/cpp/virtual-functions), [Vtable model and constructor questions](https://isocpp.org/wiki/faq/virtual-functions), [Abstract classes](https://en.cppreference.com/w/cpp/language/abstract_class), [Virtual destruction and construction rules](https://en.cppreference.com/w/cpp/language/virtual), [Checked casts](https://en.cppreference.com/w/cpp/language/dynamic_cast).
