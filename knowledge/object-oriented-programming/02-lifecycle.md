# Classes and object lifecycle

## Defining a class and creating objects

**Data members** store an object's state, and **member functions** operate on it. Each object holds its own copy of non-static data members, while all instances share a single copy of the compiled member-function code.

The following complete C++17 program creates two separate tickets:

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

`class` and `struct` support the exact same C++ features; the only language difference is their default access level. In a `class`, both members and base-class inheritance default to `private`, whereas in a `struct` both default to `public`. By convention, engineers use `struct` for plain data bundles and `class` for types that enforce invariants through an interface.

Access specifiers control who can reach a member: **`public`** forms the external interface, **`private`** restricts access to the class's own member functions and friends, and **`protected`** opens access to derived classes as well (still hidden from outside callers). Keeping data `private` behind controlled methods protects your internal representation far better than exposing `protected` fields to every subclass.

## Instance members, static members and this

An **instance member** belongs to a single object, whereas a **`static` data member** belongs to the class and is shared across all instances. A non-const static data member has one program-wide definition (defined out of class or marked `inline static` since C++17). A `static constexpr` data member is implicitly `inline` in C++17. Static member functions can be called through the class name without an object, as `Ticket::maxPriority` illustrates above while each ticket tracks its own `priority_`.

Inside a non-static member function, the implicit **`this` pointer** points to the object on which the function was called, so `this->priority_` selects that object's field. Returning `*this` by reference lets callers chain calls (`first.setPriority(3).setPriority(4)`), whereas returning by value would mutate a temporary copy instead. Static member functions have no `this` pointer, cannot be `const` or `virtual`, and can touch instance state only through an object passed to them explicitly.

## Constructors: default, parameterized and overloaded

A **constructor** shares the class's name, has no return type, and puts a new object into a valid starting state. It can be **default** (callable with no arguments), **parameterized** (taking initial values), or **overloaded** with multiple parameter lists for different ways of creating the same type.

As soon as you declare *any* constructor (parameterized, copy, or move), C++ stops generating a default constructor for you. Add `= default` when a default state makes sense, or `= delete` to explicitly reject unwanted calls or conversions. A **delegating constructor** calls another constructor of the same class in its initializer list to avoid duplicating setup logic. On single-argument constructors, mark them `explicit` unless implicit conversion is intentional; otherwise, a call like `process(7)` can silently construct a temporary `Ticket{7}`.

## Member initializer lists

The **member initializer list** sits after the colon in a constructor header and initializes base classes and members *before* the constructor body runs, rather than default-initializing them first and reassigning them later. Reference members and `const` members must be initialized here (unless they have an in-class default initializer).

One classic gotcha: members always initialize in the order they are **declared in the class**, not the order written in the initializer list, so keep both orders identical to avoid subtle bugs. A default member initializer such as `priority_ = 0` serves as a fallback whenever a constructor does not initialize that member explicitly.

## Destructors, scope and lifetime

A **destructor** (`~ClassName`, with no parameters and no return type) runs when an object's lifetime ends, giving it a chance to release owned resources. It does not, however, automatically delete objects pointed to by raw pointer members.

Local objects are destroyed automatically when execution leaves their enclosing scope, including on early returns or stack unwinding during an exception; heap-allocated objects live until their owner destroys them explicitly. Keep **scope** and **lifetime** distinct: scope is where a *name* is visible in code, while lifetime is when the *object itself* exists in memory, so a pointer's name can stay in scope long after the object it pointed to is gone.

```mermaid
flowchart LR
  A[Construction establishes state] --> B[Live object: valid operations]
  B --> C[Scope ends: destructor runs]
```

An automatic object is usable during its lifetime; scope exit triggers its cleanup once.

## Copy construction vs copy assignment

A **copy constructor** (`T(const T&)`) creates a *new* object from an existing one. Its parameter must be a reference: taking `T` by value would require copying the argument just to call the constructor, causing infinite recursion, so C++ forbids `T(T)`. **Copy assignment** (`T& operator=(const T&)`) overwrites an *already existing* object and returns `*this` so chained assignments (`a = b = c`) work like built-ins. Whenever an assignment operator releases resources before copying, guard against **self-assignment** (`a = a`). Note that `=` also appears in declarations like `Record c = b;`, which still calls the copy constructor because `c` is being created for the first time.

The following program prints which operation occurs:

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

Local objects are destroyed in reverse construction order (`c`, then `b`, then `a`). Copying can also happen when passing or returning by value, unless the compiler eliminates it via **copy elision** (guaranteed for prvalues since C++17, optional NRVO for named locals). This example prints each lifecycle hook purely to make the sequence visible; ordinary value types rarely need custom copy operations or destructors.

## Shallow copy vs deep copy

A **shallow copy** copies each member's value verbatim, so copying a pointer copies only the *address*, leaving both objects pointing to the same mutable memory where edits through one show up in the other. A **deep copy** allocates independent storage so each object owns its own copy of the data.

By default, compiler-generated copy operations copy member by member. A raw pointer shares its address, while `std::vector` deep-copies its elements. Sharing an address is harmless when the pointer does not own the target, as in `View` below. The bug happens when two owners both try to `delete` the same allocation, causing a **double free** (undefined behavior). If a class owns heap memory directly, either write a deep copy or forbid copying altogether and lean on containers like `std::vector`.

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

A **move constructor** initializes a new object by transferring internal resources from an expiring source (an **rvalue**, such as a temporary or a `std::move` result, rather than a named persistent **lvalue**), and **move assignment** transfers those resources into an existing object. Both normally accept `T&&`. Moving a vector, for instance, steals its internal heap pointer instead of copying every element and resets the source's pointer to `nullptr` so the source destructor has nothing to free.

Note that `std::move` does not move any data itself; it merely casts its argument to an rvalue reference so overload resolution can choose a move operation. Calling `std::move` on a `const std::string`, for example, silently falls back to copying because moving needs a non-const reference to empty out the source. Also mark move operations `noexcept` whenever possible: `std::vector` refuses to move elements during reallocation unless their move constructor is `noexcept`, so it can preserve the strong exception guarantee.

There is an important difference between an omitted move constructor and a deleted one: if a move constructor is simply not declared, C++ can fall back to copying, whereas if it is explicitly `= delete` and chosen by overload resolution, compilation fails. After a move, standard-library objects stay valid (safe to destroy or reassign), though their exact value is unspecified unless the type guarantees more. The resource chapter ties this into ownership and the Rule of Zero.

<details><summary>Check yourself: does <code>Record c = b;</code> assign to c?</summary><p>No. Even though it uses <code>=</code>, it is initializing a brand-new object <code>c</code> via the copy constructor. Copy assignment applies only when the left-hand object already exists.</p></details>

Sources: [Constructors](https://learn.microsoft.com/en-us/cpp/cpp/constructors-cpp), [Initialization order](https://en.cppreference.com/w/cpp/language/initializer_list), [Copy construction](https://en.cppreference.com/w/cpp/language/copy_constructor), [Copy assignment](https://en.cppreference.com/w/cpp/language/copy_assignment), [Destruction](https://en.cppreference.com/w/cpp/language/destructor), [Move construction](https://en.cppreference.com/w/cpp/language/move_constructor).
