### Defining a class and creating objects

**Data members** hold an object's state. **Member functions** provide operations on the object. Each object has a separate set of non-static data members. Objects do not each receive a copy of the member-function code.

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

### Class vs struct and access specifiers

`class` and `struct` provide the same core C++ features. With `class`, members and base inheritance are private by default. With `struct`, both are public by default. A struct commonly represents simple public data. A class commonly provides an interface that maintains rules.

**Public** members provide the external interface. The class's member functions and friends can access **private** members. **Protected** members also allow access from derived classes, within C++ access rules. Protected data is still not public. Private state with controlled operations usually protects the representation better than direct access from every derived class.

### Instance members, static members and this

An **instance member** belongs to one object. A **static data member** belongs to the class and is shared across its instances. A static member function does not require an object for the call. In the example, `Ticket::maxPriority` belongs to the class. Each ticket stores its own priority.

The **`this` pointer** refers to the current object within a non-static member function. `this->priority_` selects that object's field. `return *this` returns a reference to the object. A static member function has no `this` pointer. It must receive an object explicitly to use instance state.

### Constructors: default, parameterized and overloaded

A **constructor** initializes an object into its starting state. Its name matches the class name, and it has no return type. A **default constructor** accepts a call without arguments. A **parameterized constructor** accepts values for initialization. **Constructor overloading** provides several parameter lists for constructing the same type.

A declaration of a parameterized constructor does not automatically provide a constructor without arguments. Provide one when the type has a meaningful default state. On a suitable single-argument constructor, `explicit` prevents unintended implicit conversions.

### Member initializer lists

A **member initializer list** follows the constructor's colon. It initializes base classes and members before the constructor body executes. This differs from assigning a value to an already initialized member inside the body. Reference and const members require this initialization when no suitable in-class initializer supplies it.

Members initialize in the order of their declarations. Their order in the initializer list does not change this rule. The two orders should agree. A default member initializer, such as `priority_ = 0`, applies when the constructor does not explicitly initialize that member.

### Destructors, scope and lifetime

A **destructor** performs cleanup at the end of an object's lifetime. It uses the name `~ClassName`, has no parameters and has no return type. A destructor can release resources. It does not automatically delete objects reached through stored raw pointers.

An ordinary local object is destroyed when execution leaves its scope. This includes an early return and stack unwinding after an exception. A dynamically created object continues to exist until its owner destroys it. Scope determines where code can use a name. Lifetime determines when an object exists. A pointer's name can remain in scope after the target object's lifetime ends.

<!-- diagram:oop-lifetime -->

### Copy construction vs copy assignment

A **copy constructor** creates a new object from an existing object. Its usual form is `T(const T&)`. **Copy assignment** changes the state of an existing object. Its usual form is `T& operator=(const T&)`. The `=` symbol can appear in initialization that uses copy construction.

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

Local objects are destroyed in the reverse of their construction order: `c`, then `b`, then `a`. This example prints operations to show the sequence. Ordinary value types often require neither custom copy operations nor a custom destructor.

### Shallow copy vs deep copy

A **shallow copy** copies the values of members, including addresses stored in pointers. Two copied pointers can therefore refer to the same mutable allocation. A change through one pointer can then affect what the other observes. A **deep copy** creates separate owned data for each object.

Compiler-generated copy operations copy each member. Copying a raw pointer copies its address. Copying `std::vector` copies its elements. A raw pointer does not automatically own its target, so a shared address is not necessarily an error. An ownership error occurs when both objects try to delete the same allocation.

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

<!-- diagram:oop-copy -->

### Move semantics: transferring resources

A **move constructor** initializes a new object by transferring resources from a suitable source. **Move assignment** transfers resources into an object that already exists. These operations commonly accept `T&&`. A vector move can transfer the allocation instead of copying each element.

`std::move` casts its argument to an rvalue reference. The selected constructor or assignment operator transfers the resource. For example, moving a `const std::string` normally copies it. The usual move constructor takes a non-const reference because it can change the source.

A missing move constructor can allow a copy. An explicitly deleted move constructor behaves differently. If overload resolution selects the deleted constructor, compilation fails.

A moved-from object does not necessarily retain its previous data or become empty. Standard-library objects generally remain valid, but their state is unspecified unless their contract gives a stronger guarantee. The resource chapter explains ownership and the Rule of Zero.

<details><summary>Check yourself: does <code>Record c = b;</code> assign to c?</summary><p>No. This statement creates c through copy construction. Copy assignment would require c to exist before the operation.</p></details>

Sources: [Constructors](https://learn.microsoft.com/en-us/cpp/cpp/constructors-cpp), [Initialization order](https://en.cppreference.com/w/cpp/language/initializer_list), [Copy construction](https://en.cppreference.com/w/cpp/language/copy_constructor), [Copy assignment](https://en.cppreference.com/w/cpp/language/copy_assignment), [Destruction](https://en.cppreference.com/w/cpp/language/destructor), [Move construction](https://en.cppreference.com/w/cpp/language/move_constructor).
