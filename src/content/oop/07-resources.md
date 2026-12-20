### Automatic vs dynamic storage duration

**Automatic storage duration** commonly applies to local objects. Their enclosing block controls their storage lifetime. **Dynamic storage duration** applies to allocations with separately managed lifetimes. Code commonly creates these allocations with `new` or smart-pointer creation helpers.

Stack and heap describe common implementations. C++ specifies storage duration without requiring a particular memory region. An automatic smart pointer can own a dynamically allocated object. Ownership connects the pointer's scope to the object's lifetime. They do not need to occupy the same memory region.

### new, delete, pointers and references

For an ordinary class allocation, **`new`** allocates storage and constructs the object. **`delete`** destroys the object and releases that allocation. Use `delete` with `new T`. Use `delete[]` with `new T[n]`. Deletion does not set other copies of the pointer to null.

A **pointer** stores an address. It can be null, and it can change to identify another object. A **reference** is an alias that binds during initialization. Assignment through a reference changes the target. It does not bind the reference to a different target. Raw pointers and references do not manage object lifetimes automatically.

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

This example uses manual allocation to show how it works. Prefer values and standard owning types when they meet the lifetime requirements.

### Passing objects and const member functions

**Pass by value (`T`)** gives a function a separate value. Copying or moving constructs that value as appropriate. Use this approach for small values or when a function needs its own value. Passing a derived object to a base-value parameter causes slicing.

**Pass by reference (`T&`)** gives borrowed access to an existing object and permits modification. **Pass by const reference (`const T&`)** gives borrowed access without ordinary modification through that reference. Use it for larger read-only inputs and polymorphic calls. Borrowing does not generally extend an object's lifetime. A called function must not store the reference for use after that lifetime ends.

A **const member function**, such as `int balance() const`, cannot modify ordinary non-mutable members through `this`. Code can call it on a const object. This restriction does not guarantee deep immutability or thread safety. A pointer member can still identify separate data that can change.

### Memory leaks and dangling pointers

A **memory leak** occurs when a program fails to release allocated memory as intended. Losing the only owning pointer is one cause. A **dangling pointer or reference** identifies an object whose lifetime has ended. Access through it is invalid even if the old bytes appear unchanged.

Returning a reference to a local object can create a dangling reference. Using a pointer after `delete` is another common error. Vector operations can also invalidate stored references to elements. Explain these errors from object lifetimes. Do not execute undefined behavior to demonstrate them.

### RAII: bind cleanup to object lifetime

**Resource Acquisition Is Initialization (RAII)** assigns a resource to an owning object. The object acquires the resource during initialization and releases it during destruction. Resources include memory, files, locks, and sockets. Scope exit then triggers cleanup. Each return path does not need separate cleanup code.

Standard types implement RAII. A `std::vector` owns its allocation. A `std::ofstream` closes its file. A `std::lock_guard` releases its mutex. If a constructor throws, its object is incomplete and its destructor does not run. C++ still destroys fully constructed base and member objects.

Assign acquired resources to owning members promptly. These members can release their resources if later construction fails.

<!-- diagram:oop-raii -->

### unique_ptr: exclusive ownership

**`std::unique_ptr<T>`** gives one owner exclusive control of an object. Copying is not permitted. A move transfers ownership. The helper `std::make_unique<T>` constructs the managed object and returns an owning pointer. Use a raw pointer or reference for temporary borrowed access. Do not delete a borrowed object.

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

This unique-pointer move guarantees an empty source. Other C++ types can give different guarantees for their moved-from objects.

### shared_ptr and weak_ptr

**`std::shared_ptr<T>`** uses a shared control block to manage shared ownership. Copying an owner normally increases the strong-owner count. Releasing the last strong owner destroys the managed object. Prefer `make_shared` when it meets the requirements. Do not construct independent shared pointers from the same owning raw pointer. Their separate control blocks can cause deletion of the same object more than once.

**`std::weak_ptr<T>`** observes an object managed through shared ownership. It does not keep the object alive. Call `lock()` to obtain a shared owner if the object still exists. Otherwise, the result is empty. This operation checks lifetime safely. A weak pointer can break a cycle in which two nodes would otherwise keep each other alive indefinitely.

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

<!-- diagram:oop-ownership -->

Shared ownership requires additional bookkeeping. It does not make access to the managed object's data thread-safe. Use it when several owners must share the lifetime responsibility. Do not replace every pointer with a shared pointer. A weak observer can keep the control block available after destruction of the object.

### Rule of Three, Five and Zero

The **Rule of Three** applies when a class directly manages a resource. The class often needs coordinated destruction, copy construction, and copy assignment. Define the required operations and deliberately disable unsupported copying. A correct destructor alone does not make memberwise copying of an owning raw handle safe.

The **Rule of Five** adds move construction and move assignment. If you control one of these ownership operations, decide the behavior of all five. This guideline does not require five handwritten function bodies. You can default or delete suitable operations.

The **Rule of Zero** uses members that manage their own resources. The containing class then needs no custom special members. Strings and vectors usually give a document correct value copying and cleanup. A unique-pointer member makes a class non-copyable by default. To support copying, explicitly design an operation that creates an independent owned copy.

This declaration-only value type needs no handwritten destructor or copy operations:

```cpp
#include <string>
#include <vector>

struct Document {
    std::string title;
    std::vector<std::string> pages;
};
```

The generated copy duplicates the string and vector values. The generated move can transfer their resources. A user-declared destructor can prevent implicit generation of move operations. Avoid unnecessary special members for this reason. If a resource-owning class cannot support meaningful copying, explicitly delete its copy operations. This prevents accidental sharing of an owning raw pointer.

<details><summary>Check yourself: why can two shared pointers keep each other alive forever?</summary><p>A strong-ownership cycle can keep each strong count above zero after all external owners disappear. Use a weak pointer for a non-owning direction when the ownership contract permits it. Reference counting alone cannot detect an ownership cycle.</p></details>

Sources: [Storage duration](https://en.cppreference.com/w/cpp/language/storage_duration), [new](https://en.cppreference.com/w/cpp/language/new), [delete](https://en.cppreference.com/w/cpp/language/delete), [Const member functions](https://en.cppreference.com/w/cpp/language/member_functions), [RAII](https://en.cppreference.com/w/cpp/language/raii), [unique_ptr](https://en.cppreference.com/w/cpp/memory/unique_ptr), [shared_ptr](https://en.cppreference.com/w/cpp/memory/shared_ptr), [weak_ptr](https://en.cppreference.com/w/cpp/memory/weak_ptr), [Three/Five/Zero](https://en.cppreference.com/w/cpp/language/rule_of_three).
