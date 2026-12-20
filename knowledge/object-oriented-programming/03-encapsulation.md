# Encapsulation and abstraction

## Encapsulation and data hiding

**Encapsulation** bundles state with the operations that manage it and controls how other code can interact with that state. **Data hiding** restricts direct access to representation, commonly using private members. The important result is a protected invariant: a rule that must remain true for a usable object.

An account should not let unrelated code set a negative balance. Constructors establish this invariant, public mutators preserve it and destructors clean up. Because constructors cannot return a status code, `Account`'s constructor throws to prevent an invalid object from existing, while `withdraw` returns `bool` to report an expected rejection. This teaching example uses integer units, avoiding floating-point money calculations:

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

## Getters, setters and valid object state

A **getter** exposes information; a **setter** changes state. They are tools, not a requirement to expose every field. A setter that permits invalid state defeats the reason for hiding the data. Returning a non-const pointer or mutable reference to private data can bypass checks just as effectively as a public field.

Prefer meaningful commands such as `withdraw` when a change has rules. Return read-only information when callers only need to inspect it. Private access is a language-level boundary for ordinary code, not a security barrier against arbitrary memory corruption.

## Abstraction and implementation hiding

**Abstraction** presents the essential capabilities of something without making callers manage its internal details. An account's withdrawal contract tells callers what it does and how failure is reported; they do not need to know whether the balance is stored directly or retrieved from another component.

**Implementation hiding** keeps those choices behind the public interface. Callers rely on the contract rather than reaching into the representation.

## Encapsulation vs abstraction

Encapsulation answers, **who may access or change the state, and through which operations?** Abstraction answers, **what must the caller know to use this object?** The account uses both: private state prevents unchecked writes, and a small withdrawal interface hides bookkeeping.

Neither requires inheritance or a pure virtual function. Avoid reducing encapsulation to "private fields with getters and setters" or abstraction to "abstract classes and interfaces." A concrete class can provide a strong abstraction. An abstract base class, introduced later, is one C++ mechanism for expressing an interface shared by implementations.

## Friend functions and friend classes

A **friend function** is granted access to a class's private and protected members without becoming a member function. A **friend class** grants its member functions that access. Friendship is explicit permission from the class whose data is accessed; it is not automatically reciprocal, inherited or transitive.

This complete program grants a narrow inspection function access:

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

Declaring `friend class ParcelInspector;` would instead grant the inspector's members access. Access specifiers (`public`, `private`, `protected`) do not restrict a `friend` declaration itself. Friendship is idiomatic in C++ for symmetric binary operators and stream output (`operator<<` for `std::ostream`), where the left operand belongs to a class you cannot modify. Used narrowly, it does not break encapsulation because the owning class grants access instead of widening its public interface with getters and setters; broad friendship increases coupling to representation.

<details><summary>Check yourself: is a private field with an unrestricted setter well encapsulated?</summary><p>Its syntax hides the field, but its interface may still expose every invalid change. Encapsulation should protect the object's rules, not merely rename direct writes.</p></details>

Sources: [Access control](https://learn.microsoft.com/en-us/cpp/cpp/member-access-control-cpp), [Friend declarations](https://en.cppreference.com/w/cpp/language/friend), [Encapsulation guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rc-class).
