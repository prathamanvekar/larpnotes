# Encapsulation and abstraction

## Encapsulation and data hiding

**Encapsulation** bundles data with the operations that govern it and restricts direct access through a controlled interface. **Data hiding** (usually making fields `private`) is what enforces that boundary, protecting the class's **invariants**: the rules that must always hold whenever an object is in use.

For example, a bank account must keep its balance nonnegative. Its constructor establishes that invariant (throwing an exception on invalid input because constructors have no return value), while mutators like `withdraw` preserve it by returning `false` on rejected requests instead of letting outside code overwrite `balance_` directly. The example below tracks money in integer units rather than floating-point numbers to avoid rounding errors:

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

A **getter** reads part of an object's state and a **setter** updates it, though well-designed classes do not blindly expose a getter and setter for every field. An unrestricted setter that accepts invalid values defeats the point of making the field private, and returning a non-const pointer or mutable reference to internal data opens the same back door.

Domain-specific methods like `withdraw` express valid state transitions far more clearly than raw field setters, while read-only callers should receive `const` access. Keep in mind that `private` is a compile-time language boundary that stops accidental misuse; it does not defend against memory corruption or undefined behavior.

## Abstraction and implementation hiding

**Abstraction** exposes only what callers need to know to use an object while concealing how the work happens internally. A withdrawal contract specifies the input and what happens on insufficient funds, leaving callers completely independent of whether the account stores a single integer balance or computes it from a ledger. **Implementation hiding** keeps those internal choices decoupled from the public interface.

## Encapsulation vs abstraction

The two ideas complement each other but answer different questions: **encapsulation** asks *who can touch this state and through which operations*, while **abstraction** asks *what does a caller actually need to know to use it*. In `Account`, private `balance_` enforces encapsulation, while the `withdraw` interface provides abstraction by hiding bookkeeping details.

Neither concept requires inheritance or pure virtual functions, so avoid reducing encapsulation to "private fields with getters and setters" or abstraction to "abstract classes and interfaces." An ordinary concrete class can offer a strong abstraction; abstract base classes (covered in the polymorphism chapter) are simply one C++ tool for sharing an interface across multiple types.

## Friend functions and friend classes

A **`friend` function** can access a class's `private` and `protected` members without being a member function itself, and declaring a **`friend` class** grants that same access to all of its member functions. Crucially, the owning class must explicitly grant friendship: it is not mutual, not inherited by derived classes, and not transitive (a friend of a friend gets no special access).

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

Writing `friend class ParcelInspector;` instead grants access to every member function of `ParcelInspector`, and it makes no difference whether the `friend` declaration sits under `public`, `private`, or `protected`. Friendship is idiomatic in C++ for symmetric binary operators and stream output (`operator<<` for `std::ostream`), where the left-hand operand belongs to a type you cannot modify. Used narrowly, it actually preserves encapsulation by avoiding unnecessary public getters and setters; overused, it couples too many external functions to your internal representation.

<details><summary>Check yourself: is a private field with an unrestricted setter well encapsulated?</summary><p>No. Making the field private hides its name, but an unchecked setter still lets callers put the object into an invalid state. Real encapsulation enforces invariants rather than just wrapping direct writes in a function name.</p></details>

Sources: [Access control](https://learn.microsoft.com/en-us/cpp/cpp/member-access-control-cpp), [Friend declarations](https://en.cppreference.com/w/cpp/language/friend), [Encapsulation guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rc-class).
