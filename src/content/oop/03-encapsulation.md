### Encapsulation and data hiding

**Encapsulation** combines state with the operations that manage it. It also controls how other code accesses that state. **Data hiding** limits direct access to the representation, usually through private members. This protects an **invariant**: a rule that must stay true while the object is usable.

An account can require its balance to stay nonnegative. Unrelated code must not be able to break that rule. Operations should enforce the rule instead of accepting any value through a setter. The following example uses integer units rather than floating-point calculations for money:

```cpp
#include <iostream>
#include <stdexcept>

class Account {
    int balance_;
public:
    explicit Account(int opening) : balance_(opening) {
        if (opening < 0) throw std::invalid_argument("negative balance");
    }
    bool withdraw(int amount) {
        if (amount <= 0 || amount > balance_) return false;
        balance_ -= amount;
        return true;
    }
    int balance() const { return balance_; }
};

int main() {
    Account account{100};
    std::cout << std::boolalpha << account.withdraw(30) << '\n';
    std::cout << account.withdraw(90) << '\n';
    std::cout << account.balance() << '\n';
}
```

Expected output:

```text
true
false
70
```

### Getters, setters and valid object state

A **getter** returns information about an object. A **setter** changes its state. These functions do not require an interface to expose every field. A setter that accepts invalid state removes the protection provided by data hiding. A mutable reference to private data can also let callers bypass checks, like a public field.

An operation such as `withdraw` can express the rules for a state change. Callers that only inspect information should receive read-only access. Private access controls ordinary C++ code through language rules. It does not protect against arbitrary memory corruption.

### Abstraction and implementation hiding

**Abstraction** exposes the capabilities that callers need without requiring them to manage implementation details. A withdrawal contract describes the operation and its failure result. The account can store its balance directly or get it from another component. Callers do not need to know which method it uses.

**Implementation hiding** keeps these internal choices separate from the public interface. Callers use the contract instead of accessing the representation directly.

### Encapsulation vs abstraction

Encapsulation defines **who can access or change state and which operations permit that access**. Abstraction defines **what a caller must know to use an object**. The account applies both ideas. Its private state prevents unchecked writes. Its withdrawal interface hides the bookkeeping steps.

Neither concept depends on inheritance or pure virtual functions. A concrete class can provide a clear abstraction. C++ also supports abstract base classes for interfaces shared by different implementations. A later chapter explains this mechanism.

### Friend functions and friend classes

A **friend function** can access the private and protected members of a class without being one of its member functions. Declaring a **friend class** gives that class's member functions the same access. The class that owns the data explicitly grants this permission. Friendship does not automatically work in reverse, pass to derived classes, or extend through other friends.

The following complete program grants access to one inspection function:

```cpp
#include <iostream>

class Parcel {
    int weight_;
public:
    explicit Parcel(int weight) : weight_(weight) {}
    friend int shippingWeight(const Parcel& parcel);
};

int shippingWeight(const Parcel& parcel) { return parcel.weight_; }

int main() {
    Parcel parcel{3};
    std::cout << shippingWeight(parcel) << '\n';
}
```

Expected output:

```text
3
```

The declaration `friend class ParcelInspector;` would give access to that inspector's member functions instead. Friendship can support closely related operations. However, broad friendship makes more code depend on the representation. The ordinary public interface is preferable when it already supports the required operation.

<details><summary>Check yourself: is a private field with an unrestricted setter well encapsulated?</summary><p>The field is hidden, but the setter can still allow invalid changes. Effective encapsulation protects the object's rules. A different name for an unchecked write does not provide that protection.</p></details>

Sources: [Access control](https://learn.microsoft.com/en-us/cpp/cpp/member-access-control-cpp), [Friend declarations](https://en.cppreference.com/w/cpp/language/friend), [Encapsulation guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rc-class).
