# Classes and object lifecycle

## Defining a class and creating objects

**Data members** store state; **member functions** operate on an object. Each object has its own non-static data members. Member-function code is not copied into every object.

This complete C++17 example defines two independent tickets:

```cpp
#include <iostream>

class Ticket {
    int id_;
    int priority_ = 0;
public:
    static constexpr int maxPriority = 5;
    explicit Ticket(int id) : id_(id) {}
    Ticket& setPriority(int priority) {
        if (priority >= 0 && priority <= maxPriority)
            this->priority_ = priority;
        return *this;
    }
    int id() const { return id_; }
    int priority() const { return priority_; }
};

int main() {
    Ticket first{7}, second{8};
    first.setPriority(3);
    std::cout << first.id() << ' ' << first.priority() << '\n';
    std::cout << second.priority() << ' ' << Ticket::maxPriority << '\n';
}
```

Expected output:

```text
7 3
0 5
```

## Class vs struct and access specifiers

`class` and `struct` support the same core C++ features. Their defaults differ: members and base inheritance are private for `class`, public for `struct`. Conventionally, use a struct for simple public data and a class when an interface maintains rules.

**Public** members form the outside interface. **Private** members are accessible to the class's own member functions and friends. **Protected** adds access for derived classes, subject to C++ access rules; it does not make data public. Prefer private state with controlled operations rather than giving every derived class direct access to representation.

## Instance members, static members and this

An **instance member** belongs to an individual object. A **static data member** belongs to the class rather than to each instance; a non-const static data member has one program-wide definition (out of class or `inline static` since C++17), while `static constexpr` is implicitly `inline` in C++17. Static member functions can be called without an object. `Ticket::maxPriority` is class-wide, while each ticket has its own priority.

The **`this` pointer** identifies the current object inside a non-static member function. `this->priority_` accesses that object's field, and `return *this` returns a reference to the same object, enabling method chaining (`first.setPriority(3).setPriority(4)`) rather than chaining on a copy. Static member functions have no `this`, cannot be declared `const` or `virtual`, and need an object supplied explicitly to use instance state.

## Constructors: default, parameterized and overloaded

A **constructor** initializes an object and establishes its starting state. It has the class name and no return type. A **default constructor** can be called without arguments. A **parameterized constructor** accepts initialization values; **constructor overloading** provides different parameter lists for creating the same type.

Any user-declared constructor (including a parameterized, copy or move constructor) suppresses implicit generation of the default constructor. Add one, or write `= default`, when an empty/default state is meaningful; use `= delete` to explicitly forbid unwanted constructors or conversions. A **delegating constructor** calls another constructor of the same class in its initializer list to avoid repeating initialization logic. `explicit` on a suitable single-argument constructor prevents unintended implicit conversions, such as `process(7)` silently constructing a temporary `Ticket{7}`.

## Member initializer lists

A **member initializer list**, after the constructor's colon, constructs base classes and members before the body runs. Initialization is different from assigning to an already initialized member in the body. Reference members and const members without suitable in-class initializers must be initialized this way.

Members initialize in their declaration order, regardless of the list's written order. Keep those orders consistent. Default member initializers, such as `priority_ = 0`, provide a fallback when a constructor does not initialize that member explicitly.

## Destructors, scope and lifetime

A **destructor** performs cleanup when an object's lifetime ends. Its name is `~ClassName`, and it takes no parameters or return type. It can release a resource; it does not automatically follow and delete raw pointers stored in the object.

An ordinary local object is destroyed when its scope exits, including an early return or exception unwinding. A dynamically created object remains until its owner destroys it. Scope controls where a name is usable; lifetime controls when the object exists. A pointer can remain in scope after its target has died.

```mermaid
flowchart LR
  A[Construction establishes state] --> B[Live object: valid operations]
  B --> C[Scope ends: destructor runs]
```

An automatic object is usable during its lifetime; scope exit triggers its cleanup once.

## Copy construction vs copy assignment

A **copy constructor** initializes a new object from an existing object, commonly `T(const T&)`. The parameter must be a reference because taking `T` by value would require copying the argument first, causing infinite recursion, so C++ forbids `T(T)`. **Copy assignment**, commonly `T& operator=(const T&)`, replaces the state of an object that already exists and returns `*this` so chained assignment (`a = b = c`) works like built-in types. Always account for **self-assignment** (`a = a`) before releasing resources. Initialization written with `=` can still be copy construction.

This small trace makes the difference visible:

```cpp
#include <iostream>

class Record {
public:
    Record() { std::cout << "default\n"; }
    explicit Record(int) { std::cout << "value\n"; }
    Record(const Record&) { std::cout << "copy\n"; }
    Record& operator=(const Record&) {
        std::cout << "assign\n";
        return *this;
    }
    ~Record() { std::cout << "destroy\n"; }
};

int main() {
    Record a;
    Record b{7};
    Record c = b; // New c: copy construction.
    a = b;       // Existing a: copy assignment.
}
```

Expected output:

```text
default
value
copy
assign
destroy
destroy
destroy
```

Locals are destroyed in reverse construction order: `c`, `b`, then `a`. Copy construction also applies when passing or returning by value unless **copy elision** applies (mandatory for prvalues since C++17, optional NRVO for named locals). The trace deliberately logs operations; normal value types often need no custom copying or destructor at all.

## Shallow copy vs deep copy

A **shallow copy** copies member values, including pointer addresses. If two pointer members then refer to the same mutable allocation, changes through one can affect the other. A **deep copy** duplicates the owned data so each object has an independent resource.

Compiler-generated copying is memberwise: copying a raw pointer copies its address, while copying `std::vector` copies its elements. A pointer is not automatically an owner, so sharing an address is not inherently a bug. Trouble starts when two objects both believe they must delete that same allocation, causing a **double free** (undefined behavior). For directly owned heap storage, implement a deep copy or forbid copying and prefer containers like `std::vector`.

```cpp
#include <iostream>
#include <vector>

struct View { int* value; }; // Non-owning: nobody deletes through View.
struct Scores { std::vector<int> values; };

int main() {
    int number = 4;
    View a{&number}, b = a;
    *b.value = 9;
    std::cout << *a.value << '\n';
    Scores original{{4}}, copy = original;
    copy.values[0] = 9;
    std::cout << original.values[0] << ' ' << copy.values[0] << '\n';
}
```

Expected output:

```text
9
4 9
```

```mermaid
flowchart LR
  A[Pointer in A] --> S[Shared int]
  B[Shallow pointer copy in B] --> S
  C[Vector in original] --> X[Owned elements]
  D[Vector in copy] --> Y[Independent elements]
```

Copying a raw address aliases the same value; copying a vector duplicates its elements.

## Move semantics: transferring resources

A **move constructor** initializes a new object by taking resources from an expiring source (an **rvalue**, such as a temporary or `std::move` result, rather than a named persistent **lvalue**); **move assignment** replaces an existing object's state by transfer. They commonly take `T&&`. For a vector, moving can transfer its internal pointer instead of copying every element, typically leaving the source pointer as `nullptr` so its destructor does nothing.

`std::move` does not move anything itself; it casts an expression to an rvalue reference so overload resolution can choose a move operation. A copy can still be selected if moving is unavailable (for example, moving a `const std::string` copies it because the usual move constructor takes a non-const reference). Mark move operations `noexcept` when they cannot throw: `std::vector` falls back to copying during reallocation unless moving is `noexcept`, to preserve the strong exception guarantee. Do not assume a moved-from object contains its old data or is always empty. Standard-library moved-from objects are generally valid but have unspecified state unless their contract says more. Ownership and the Rule of Zero return in the resource chapter.

<details><summary>Check yourself: does <code>Record c = b;</code> assign to c?</summary><p>No. It creates c, so it uses copy construction here. Assignment requires c to exist already.</p></details>

Sources: [Constructors](https://learn.microsoft.com/en-us/cpp/cpp/constructors-cpp), [Initialization order](https://en.cppreference.com/w/cpp/language/initializer_list), [Copy construction](https://en.cppreference.com/w/cpp/language/copy_constructor), [Copy assignment](https://en.cppreference.com/w/cpp/language/copy_assignment), [Destruction](https://en.cppreference.com/w/cpp/language/destructor), [Move construction](https://en.cppreference.com/w/cpp/language/move_constructor).
