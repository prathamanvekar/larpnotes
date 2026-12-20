# SOLID design principles

**SOLID** groups five design principles: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation and Dependency Inversion. Each addresses a different source of change or coupling.

## Single Responsibility Principle

The **Single Responsibility Principle (SRP)** gives a component one coherent responsibility and one actor or reason to change. It does not mean that a class may have only one function.

A report's calculation rules and its delivery method change for different reasons. Keep report calculation separate from email delivery so changing an email provider does not require editing calculation logic. Group operations that change together; splitting every trivial function into a separate class is not the goal.

## Open/Closed Principle

The **Open/Closed Principle (OCP)** states that modules should be **open for extension, closed for modification**: gain needed variations through extension without repeatedly changing stable client logic.

A checkout that calls a `PaymentMethod` interface can accept a new implementation without adding another payment-type branch to the checkout. Some configuration or creation code still needs to select that implementation. OCP does not mean never editing existing code; introduce extension points where variation is real, not for every imagined future feature.

## Liskov Substitution Principle

The **Liskov Substitution Principle (LSP)** requires a subtype to work wherever the base contract is expected without breaking the client's assumptions. Inheritance syntax alone does not guarantee substitutability.

Suppose a `ReadableDocument` promises reading, and an `EditableDocument` also promises saving changes. Making a read-only document inherit the editable contract and always reject saving surprises callers; model the reading capability separately instead. Likewise, in the classic **Square/Rectangle** violation, if `Rectangle` guarantees independent `setWidth` and `setHeight`, subclassing `Square` to couple both sides breaks callers expecting height to remain unchanged when width changes. Formally, a subtype must not strengthen preconditions, weaken postconditions or break base invariants.

## Interface Segregation Principle

The **Interface Segregation Principle (ISP)** states that clients should not be forced to depend on methods they do not need. A simple printer should not be forced to implement a large office-machine interface with scanning and faxing methods that always fail.

Offer small capability interfaces such as `Printer` and `Scanner`, and let a multifunction device implement both if needed. Keep related operations together; one interface per method is not automatically better.

## Dependency Inversion Principle

The **Dependency Inversion Principle (DIP)** makes high-level policy depend on abstractions rather than on the details of one low-level implementation. Details implement those abstractions so the policy remains stable when a collaborator changes.

A checkout should depend on a payment contract, rather than construct a particular card gateway internally. Keep the related terms distinct: **DIP** is the architectural rule (depend on abstractions), **dependency injection (DI)** is the technique of supplying collaborators from outside, and **inversion of control (IoC)** is the broader pattern where external code or a framework controls execution flow.

```cpp
#include <iostream>

struct PaymentMethod {
    virtual bool pay(int amount) = 0;
    virtual ~PaymentMethod() = default;
};
struct TestPayment final : PaymentMethod {
    bool pay(int amount) override { return amount > 0; }
};
class Checkout {
    PaymentMethod& payment_; // Borrowed: collaborator must outlive Checkout.
public:
    explicit Checkout(PaymentMethod& payment) : payment_(payment) {}
    bool complete(int amount) { return payment_.pay(amount); }
};

int main() {
    TestPayment payment;
    Checkout checkout{payment};
    std::cout << std::boolalpha << checkout.complete(50) << '\n';
}
```

Expected output:

```text
true
```

The checkout's behavior can now be exercised with a small test implementation, without a real network payment. The same interface supports another concrete provider (the **Strategy** pattern; combined with **Factory** for creation and **Observer** for notifications, these cover the core interview patterns built on SOLID). Lifetime still matters: injecting a reference does not transfer ownership. Use `std::unique_ptr<PaymentMethod>` when `Checkout` should own its collaborator.

```mermaid
flowchart LR
  C[Checkout policy] --> I[PaymentMethod abstraction]
  P[Card implementation] -.-> I
  T[TestPayment implementation] -.-> I
```

Checkout uses the contract. Concrete providers implement it; supplying a reference from outside is dependency injection, not ownership transfer.

## Favor composition over inheritance

**Favor composition** means assemble collaborators when the relationship is HAS-A or uses, and reserve public inheritance for sound substitutability. A checkout uses a payment method; making checkout inherit from a card gateway would give it the wrong identity and bind it to implementation details.

Composition lets behavior vary through members or injected collaborators. Inheritance remains useful for genuinely shared contracts. Choose the smallest design that isolates the expected change and avoid premature abstraction (YAGNI/KISS): a single concrete class rarely needs an interface until a real second implementation or test boundary exists. These principles guide trade-offs rather than requiring a framework or a catalogue of design patterns.

<details><summary>Interview recap: explain the design, not just the acronym</summary><p>Name the state an object protects, its public contract, who owns its collaborators, and which change your boundary isolates. Then explain whether value semantics, composition or runtime polymorphism is the simplest way to express it. Be ready to trace copying, virtual dispatch and destruction in the C++ examples.</p></details>

Sources: [Design principles](https://pl.cs.jhu.edu/oose/lectures/design-principles.shtml), [Substitutability](https://www.cs.sjsu.edu/~pearce/cs251b/principles/liskov2.htm), [Interface design guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#S-interfaces).
