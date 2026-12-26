# Memory and resource management

## Automatic vs dynamic storage duration

C++ specifies four **storage durations** (commonly backed by the stack, heap, and static/thread segments, though the standard defines lifetimes rather than memory regions):

- **Automatic:** local objects whose lifetimes end automatically with their enclosing block.
- **Dynamic:** heap-style allocations created with `new` or smart-pointer helpers and kept alive until explicitly released.
- **Static:** globals and `static` locals or members that persist until program exit (since C++11, function-local `static` initializes lazily and thread-safely, which enables Meyers' Singleton).
- **Thread (`thread_local`):** one independent instance per thread.

An automatic smart pointer sitting on the stack can own a dynamically allocated object on the heap, tying the object's lifetime to the pointer's scope even though they live in different regions.

## new, delete, pointers and references

**`new`** allocates memory and runs the constructor, while **`delete`** runs the destructor and frees the memory. Always match `new T` with `delete` and `new T[n]` with `delete[]` (mixing them is undefined behavior), and remember that `delete` leaves any other copies of that pointer dangling rather than setting them to `nullptr`.

| Feature | `new` / `delete` | `malloc` / `free` |
| --- | --- | --- |
| Constructors / destructors | Calls them automatically | Allocates / releases raw bytes only |
| Type safety | Returns typed pointer (`T*`) | Returns `void*`, requires cast in C++ |
| Size argument | Computed by compiler | Passed manually in bytes |
| Failure behavior | Throws `std::bad_alloc` (or `nullptr` with `std::nothrow`) | Returns `NULL` / `nullptr` |

Never mix `new` with `free` or `malloc` with `delete` (undefined behavior). Prefer `nullptr` over `NULL` or `0` in modern C++ so overload resolution selects pointer overloads unambiguously.

A **pointer** stores a memory address, can be `nullptr`, and can be reseated to point somewhere else. A **reference** is an alias bound at initialization: assigning through it modifies the original object rather than rebinding the alias to a different target. Neither raw pointers nor references manage lifetimes on their own.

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

This example uses manual `new`/`delete` purely to show the mechanics; in production code, reach for plain values and smart pointers instead.

## Passing objects and const member functions

- **Pass by value (`T`):** gives the function its own independent copy or moved-in object. Good for small types or when the function needs a local copy, but passing a derived object to a base-value parameter slices it.
- **Pass by reference (`T&`):** borrows an existing object so the function can modify it directly.
- **Pass by const reference (`const T&`):** borrows large read-only inputs and polymorphic objects without copying or allowing modification through that reference. Borrowing never extends the object's lifetime, so never stash a borrowed reference past the caller's lifetime.
- **Rvalue reference (`T&&`):** binds expiring objects so a function can move resources out of them.

A **`const` member function** (such as `int balance() const`) promises not to modify non-mutable members through `this` and can therefore be called on `const` objects. Use `mutable` on internal bookkeeping fields like a cache or `std::mutex` when updating them does not change the object's observable value (**logical** vs **bitwise** constness). Note that `const` on a member function is shallow: it does not stop mutation of separate heap data reached through a pointer member, nor does it guarantee thread safety.

## Memory leaks and dangling pointers

A **memory leak** happens when allocated memory is never freed (for example, after overwriting the only owning pointer); files, locks, and sockets leak the same way when left unclosed. A **dangling pointer or reference** points to an object whose lifetime has already ended (such as a reference to a local variable, a use-after-free after `delete`, or a `std::vector` iterator invalidated by reallocation). Reading or writing through it is undefined behavior even if the old bytes happen to still look plausible.

## RAII: bind cleanup to object lifetime

**Resource Acquisition Is Initialization (RAII)** ties every resource (memory, files, locks, sockets) to an owning object: the constructor acquires it, and the destructor releases it automatically when scope ends, even on early returns or exceptions. Standard types follow this everywhere (`std::vector` frees its buffer, `std::ofstream` closes its file, `std::lock_guard` unlocks its mutex). Unlike garbage-collected languages (which reclaim memory non-deterministically and still need `try`/`finally`, `try-with-resources`, or `with` for non-memory handles), C++ handles all resources uniformly through deterministic destructors.

Two edge cases matter in interviews: if a constructor throws, the object never finished constructing so its own destructor will not run (though already-constructed base classes and member objects *are* destroyed, which is why wrapping raw handles in owning members prevents leaks). And since C++11, destructors are implicitly `noexcept`: letting an exception escape a destructor during stack unwinding calls `std::terminate`.

```mermaid
flowchart LR
  A[Owner constructed: acquire] --> B[Use resource]
  B --> C[Return or exception]
  C --> D[Owner destroyed: release]
```

A fully constructed automatic owner cleans up on scope exit, including exception unwinding. A constructor that throws does not run its own destructor; its already constructed members clean themselves up.

## unique_ptr: exclusive ownership

**`std::unique_ptr<T>`** expresses sole ownership: it cannot be copied, only moved to transfer ownership to a new owner. With its default deleter it typically carries zero size overhead over a raw `T*`, and custom deleters let it wrap C handles like `FILE*`. Create objects with `std::make_unique<T>` for exception safety, and pass raw pointers or references only when borrowing without deleting.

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

Moving a `std::unique_ptr` guarantees that the source becomes `nullptr` (a stronger guarantee than many other C++ types give their moved-from state).

## shared_ptr and weak_ptr

**`std::shared_ptr<T>`** shares ownership through a reference-counted control block: copying increments the strong count, and destroying the last strong owner destroys the object. Never construct two independent `shared_ptr` instances from the same raw owning pointer, or their separate control blocks will double-delete the object.

**`std::weak_ptr<T>`** observes a `shared_ptr`-managed object without keeping it alive, which breaks cyclic references that would otherwise leak forever. Calling `lock()` safely returns a `shared_ptr` if the object is still alive, or an empty one if it has already expired.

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

Shared ownership comes with real overhead and subtle rules: the control block's reference count is atomic (thread-safe), **but concurrent access to the managed object itself is not thread-safe**. Prefer `std::make_shared` because it allocates the object and control block together for better cache locality, keeping in mind that a lingering `weak_ptr` delays freeing that entire combined block until the weak count also drops to zero. Save `shared_ptr` for genuinely shared lifetimes rather than defaulting to it everywhere.

## Rule of Three, Five and Zero

- **Rule of Three:** if a class manually manages a resource, it usually needs a custom destructor, copy constructor, and copy assignment operator together (or explicit `= delete` on copying), because a custom destructor alone does not make memberwise copying safe.
- **Rule of Five:** modern C++ adds the move constructor and move assignment operator, so defining or deleting any one of these five special members means deliberately deciding the behavior of all five (using `= default` or `= delete` where appropriate).
- **Rule of Zero:** prefer composing types that already manage their own resources (`std::string`, `std::vector`, smart pointers), so your class needs no custom special members at all. Adding a `std::unique_ptr` member automatically makes a class move-only unless you explicitly write a deep copy.

This plain value struct needs zero handwritten lifecycle functions:

```cpp
#include <string>
#include <vector>

struct Document {
    std::string title;
    std::vector<std::string> pages;
};
```

Compiler-generated copies duplicate both the string and vector, while generated moves transfer their buffers. Watch how C++17 suppresses implicit special members: a user-declared destructor or copy operation suppresses implicit **move** generation (leaving implicit copies deprecated in C++17), whereas a user-declared move operation deletes implicit **copy** operations.

When writing copy assignment manually for an owning resource, guard against self-assignment or use the **copy-and-swap idiom**. That idiom constructs a temporary copy and swaps internals with a `noexcept` `swap`, giving both self-assignment safety and the strong exception guarantee. If copying has no sensible meaning, delete the copy operations explicitly.

<details><summary>Check yourself: why can two shared pointers keep each other alive forever?</summary><p>Because reference counting alone cannot detect cycles: if A holds a strong <code>shared_ptr</code> to B and B holds one to A, neither count drops to zero even after every external reference disappears. Make one direction a non-owning <code>std::weak_ptr</code> to break the cycle.</p></details>

Sources: [Storage duration](https://en.cppreference.com/w/cpp/language/storage_duration), [new](https://en.cppreference.com/w/cpp/language/new), [delete](https://en.cppreference.com/w/cpp/language/delete), [Const member functions](https://en.cppreference.com/w/cpp/language/member_functions), [RAII](https://en.cppreference.com/w/cpp/language/raii), [unique_ptr](https://en.cppreference.com/w/cpp/memory/unique_ptr), [shared_ptr](https://en.cppreference.com/w/cpp/memory/shared_ptr), [weak_ptr](https://en.cppreference.com/w/cpp/memory/weak_ptr), [Three/Five/Zero](https://en.cppreference.com/w/cpp/language/rule_of_three).
