# Memory and resource management

## Automatic vs dynamic storage duration

**Automatic storage duration** commonly applies to local objects whose storage is managed with their enclosing block. **Dynamic storage duration** applies to allocations whose lifetime is managed separately, commonly through `new` or smart-pointer creation helpers.

Stack and heap are useful implementation terms, but C++ specifies storage duration rather than requiring a particular memory region. C++ also specifies **static storage duration** (globals and `static` locals or members living until program exit; function-local `static` initializes lazily and thread-safely since C++11, enabling Meyers' Singleton) and **thread storage duration** (`thread_local`, one instance per thread). An automatic smart pointer can own a dynamically allocated object. Its own scope and its pointee's lifetime are related through ownership, not because both live in the same region.

## new, delete, pointers and references

For an ordinary class allocation, **`new`** obtains storage and constructs an object. **`delete`** destroys that object and releases its allocation. Always pair `new T` with `delete` and `new T[n]` with `delete[]`; mismatching them is undefined behavior. Deleting a pointer does not set other copies of that pointer to null.

| Feature | `new` / `delete` | `malloc` / `free` |
| --- | --- | --- |
| Constructors / destructors | Calls them automatically | Allocates / releases raw bytes only |
| Type safety | Returns typed pointer (`T*`) | Returns `void*`, requires cast in C++ |
| Size argument | Computed by compiler | Passed manually in bytes |
| Failure behavior | Throws `std::bad_alloc` (or `nullptr` with `std::nothrow`) | Returns `NULL` / `nullptr` |

Never mix `new` with `free` or `malloc` with `delete` (undefined behavior). Prefer `nullptr` over `NULL` or `0` so overload resolution picks pointer overloads cleanly.

A **pointer** stores an address, can be null and can be reseated. A **reference** is an alias bound during initialization; assigning through it changes the target rather than rebinding the reference. Neither raw pointers nor references manage lifetime automatically.

```cpp
#include <iostream>

struct Task { int priority = 0; };

int main() {
    Task local;
    Task& alias = local;
    Task* pointer = &local;
    alias.priority = 2;
    std::cout << pointer->priority << '\n';
    Task* dynamic = new Task{3};
    std::cout << dynamic->priority << '\n';
    delete dynamic;
    dynamic = nullptr; // Other aliases, if any, would still need care.
}
```

Expected output:

```text
2
3
```

Manual allocation is shown to explain the mechanism. Prefer values and standard owning types when their lifetime model fits.

## Passing objects and const member functions

**Pass by value (`T`)** gives the function a separate value, constructed by copy or move as appropriate. Use it for small values or when the function needs its own value. Passing a derived object into a base-value parameter slices it.

**Pass by reference (`T&`)** borrows an existing object and allows modification. **Pass by const reference (`const T&`)** borrows without allowing ordinary modification through that reference; it is useful for larger read-only inputs and polymorphic calls. Borrowing does not extend an arbitrary object's lifetime for later storage in the callee.

A **const member function**, such as `int balance() const`, promises not to modify ordinary non-mutable members through `this`. It can be called on a const object. Mark internal bookkeeping fields `mutable` (for example, a cache or `std::mutex`) when they must change without altering the object's observable value (**logical constness** vs **physical/bitwise constness**). It is not automatic deep immutability or thread safety: a pointer member can still refer to separately mutable data. An rvalue-reference parameter (`T&&`) binds expiring values so a function can move from them.

## Memory leaks and dangling pointers

A **memory leak** occurs when allocated memory is no longer released as intended, for example after losing the only owning pointer. A **dangling pointer or reference** refers to an object whose lifetime has ended. Dereferencing it is invalid even if old bytes appear unchanged.

Typical causes include returning a reference to a local, using a pointer after `delete` (use-after-free), leaking non-memory resources such as files, locks or sockets, and keeping iterators, pointers or references into a vector after reallocation invalidates them. Avoid demonstrating these by running undefined behavior; reason from the lifetime boundary instead.

## RAII: bind cleanup to object lifetime

**Resource Acquisition Is Initialization (RAII)** gives a resource an owning object that acquires it during initialization and releases it during destruction. Resources include memory, files, locks and sockets. Cleanup then follows scope exit rather than being remembered at every return path.

Standard types already implement this: `std::vector` owns its allocation, `std::ofstream` closes its file, and `std::lock_guard` releases its mutex. Unlike garbage-collected languages (which free memory non-deterministically and still require `try`/`finally`, `try-with-resources` or `with` blocks for files and locks), C++ handles cleanup deterministically for all resources through destructors. A thrown constructor means that object was not fully constructed, so its destructor does not run; already constructed base/member objects are cleaned up. Destructors are implicitly `noexcept` since C++11: letting an exception escape a destructor during stack unwinding calls `std::terminate`. Put acquired resources into owning members promptly.

```mermaid
flowchart LR
  A[Owner constructed: acquire] --> B[Use resource]
  B --> C[Return or exception]
  C --> D[Owner destroyed: release]
```

A fully constructed automatic owner cleans up on scope exit, including exception unwinding. A constructor that throws does not run its own destructor; its already constructed members clean themselves up.

## unique_ptr: exclusive ownership

**`std::unique_ptr<T>`** owns one object exclusively. It cannot be copied; moving it transfers ownership. With the default deleter it typically adds zero size overhead over a raw `T*`, and it supports custom deleters for C handles such as `FILE*`. `std::make_unique<T>` constructs the managed object exception-safely and returns its owner. Use a raw pointer or reference for temporary non-owning access, without deleting the borrowed object.

```cpp
#include <iostream>
#include <memory>
#include <utility>

struct Task {
    ~Task() { std::cout << "task destroyed\n"; }
};

int main() {
    auto owner = std::make_unique<Task>();
    auto nextOwner = std::move(owner);
    std::cout << std::boolalpha << (owner == nullptr) << '\n';
    std::cout << (nextOwner != nullptr) << '\n';
}
```

Expected output:

```text
true
true
task destroyed
```

The empty source is a guarantee of this unique-pointer move, not a universal promise about every moved-from C++ object.

## shared_ptr and weak_ptr

**`std::shared_ptr<T>`** represents shared ownership through a shared control block. Copying an owner normally increases the strong-owner count; when its last strong owner is released, the managed object is destroyed. Prefer `make_shared` when suitable. Do not create separate shared pointers from the same owning raw pointer: separate control blocks can cause duplicate deletion.

**`std::weak_ptr<T>`** observes a shared-owned object without keeping the object alive. Call `lock()` to obtain a shared owner if it still exists; otherwise the result is empty. This safely checks lifetime and can break ownership cycles, such as two nodes that would otherwise own each other indefinitely.

```cpp
#include <iostream>
#include <memory>

int main() {
    std::weak_ptr<int> observer;
    {
        auto first = std::make_shared<int>(7);
        observer = first;
        auto second = first;
        std::cout << first.use_count() << '\n';
        if (auto alive = observer.lock()) std::cout << *alive << '\n';
    }
    std::cout << std::boolalpha << observer.expired() << '\n';
}
```

Expected output:

```text
2
7
true
```

```mermaid
flowchart TD
  A[Shared owner A] --> O[Managed object]
  B[Shared owner B] --> O
  W[Weak observer] -.-> O
  O --> C[Last strong owner released: object destroyed]
```

A weak observer does not increase the strong-owner count. Its lock operation obtains a temporary strong owner only if the object is still alive.

Shared ownership adds bookkeeping: control-block reference counts are updated atomically (thread-safe), **but concurrent access to the managed object's data itself is not thread-safe**. Prefer `std::make_shared` because it allocates the object and control block together for better cache locality; the trade-off is that a surviving `weak_ptr` delays freeing that entire combined block until the weak count also drops to zero. Use `shared_ptr` when ownership is genuinely shared, not as a default replacement for every pointer.

## Rule of Three, Five and Zero

The **Rule of Three** says a class directly managing a resource often needs to define or deliberately disable destruction, copy construction and copy assignment together. Fixing only its destructor can leave unsafe memberwise copying of its owning raw handle.

The **Rule of Five** also considers move construction and move assignment. If you take control of one of these ownership operations, decide explicitly what all five should mean. It is a design guideline, not a requirement to hand-write five bodies. Some operations can be defaulted or deleted.

The **Rule of Zero** prefers members that already manage their resources, so your class needs no custom special members. A document containing strings and vectors usually gets correct value copying and cleanup from its members. A class containing a unique pointer is naturally non-copyable unless you explicitly design a deep-copy operation.

For example, this declaration-only value type needs no manual destructor or copy logic:

```cpp
#include <string>
#include <vector>

struct Document {
    std::string title;
    std::vector<std::string> pages;
};
```

Its generated copy duplicates its string/vector values; its generated move can transfer their resources. Under C++17 rules, a user-declared destructor or copy operation suppresses implicit **move** generation (implicit copy remains in C++17, though deprecated), while a user-declared move operation deletes implicit **copy** operations. When writing copy assignment manually for an owning resource, guard against self-assignment or use the **copy-and-swap idiom** (copy first, then swap internals with a `noexcept` swap for self-assignment safety and the strong exception guarantee). When copying a resource-owning class is not meaningful, explicitly delete the copy operations instead of accidentally sharing an owning raw pointer.

<details><summary>Check yourself: why can two shared pointers keep each other alive forever?</summary><p>A cycle of strong ownership can keep every strong count above zero after outside owners disappear. Make a non-owning direction weak when that matches the real ownership model; a raw reference count cannot discover an ownership cycle on its own.</p></details>

Sources: [Storage duration](https://en.cppreference.com/w/cpp/language/storage_duration), [new](https://en.cppreference.com/w/cpp/language/new), [delete](https://en.cppreference.com/w/cpp/language/delete), [Const member functions](https://en.cppreference.com/w/cpp/language/member_functions), [RAII](https://en.cppreference.com/w/cpp/language/raii), [unique_ptr](https://en.cppreference.com/w/cpp/memory/unique_ptr), [shared_ptr](https://en.cppreference.com/w/cpp/memory/shared_ptr), [weak_ptr](https://en.cppreference.com/w/cpp/memory/weak_ptr), [Three/Five/Zero](https://en.cppreference.com/w/cpp/language/rule_of_three).
