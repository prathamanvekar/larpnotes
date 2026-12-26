# SOLID design principles

**SOLID** groups five design principles (Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion), each aimed at keeping a different source of change from rippling through your codebase.

## Single Responsibility Principle

The **Single Responsibility Principle (SRP)** states that a component should have one cohesive responsibility and one actor (reason) to change. That does not mean limiting every class to a single method; it means keeping code together when it changes for the same reason. Because a report's calculation rules and its email-delivery logic change independently, separating them ensures swapping email providers never forces edits to calculation code.

## Open/Closed Principle

The **Open/Closed Principle (OCP)** states that modules should be **open for extension, closed for modification**: support new variants by adding new implementations rather than editing stable client code over and over. A checkout that talks to a `PaymentMethod` interface can accept a new wallet provider without adding another `if`/`else` branch inside checkout logic (only wiring or configuration selects the new type). Reserve extension points for real, expected variation rather than speculating about every hypothetical future feature.

## Liskov Substitution Principle

The **Liskov Substitution Principle (LSP)** requires every subtype to honor its base class's contract wherever callers expect that base type; inheritance syntax alone never guarantees substitutability. If `EditableDocument` promises both reading and saving, deriving a `ReadOnlyDocument` that throws on save violates LSP (split out a `ReadableDocument` base instead). Likewise, in the classic **Square/Rectangle** trap, if `Rectangle` promises independent `setWidth` and `setHeight`, inheriting `Square` and coupling both dimensions surprises callers expecting height to stay fixed when width changes. Formally, a subtype must not strengthen preconditions, weaken postconditions, or break base invariants.

## Interface Segregation Principle

The **Interface Segregation Principle (ISP)** states that callers should not be forced to depend on methods they never use. Giving a basic printer a giant office-machine interface forces it to stub out scanning and faxing methods it cannot support. Split capabilities into small, cohesive interfaces like `Printer` and `Scanner` so a multifunction device can implement both, without fragmenting every single method into its own interface.

## Dependency Inversion Principle

The **Dependency Inversion Principle (DIP)** keeps high-level policy independent of concrete low-level details by making *both* depend on shared abstractions, so swapping a collaborator never rewrites policy code. A `Checkout` should talk to a `PaymentMethod` contract instead of constructing a specific card gateway directly. Keep the three related terms distinct: **DIP** is the design rule (depend on abstractions), **dependency injection (DI)** is the technique of passing collaborators in from outside, and **inversion of control (IoC)** is the broader pattern where an external caller or framework drives execution flow.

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

Now `Checkout` can be tested with a tiny fake implementation instead of hitting a live payment gateway, and new providers plug straight into the same interface. This is also the **Strategy** pattern. Pairing it with **Factory** for creation and **Observer** for notifications covers the interview patterns most commonly built on SOLID.

As always, passing a reference borrows without transferring ownership. Take a `std::unique_ptr<PaymentMethod>` when `Checkout` should own its collaborator.

```mermaid
flowchart LR
  C[Checkout policy] --> I[PaymentMethod abstraction]
  P[Card implementation] -.-> I
  T[TestPayment implementation] -.-> I
```

Checkout uses the contract. Concrete providers implement it; supplying a reference from outside is dependency injection, not ownership transfer.

## Favor composition over inheritance

Reach for **composition** for HAS-A or "uses" relationships, and reserve public inheritance for genuine IS-A substitution. A checkout *uses* a payment method; inheriting from a card gateway would give it the wrong identity and lock it into gateway internals.

Composition lets you swap behavior cleanly through members or injected collaborators while keeping inheritance for types that truly share a contract. Keep designs small and resist premature abstraction (YAGNI/KISS): a single concrete class rarely needs an interface until a second implementation or test seam actually exists. Treat SOLID as a lens for evaluating trade-offs, not a checklist demanding extra frameworks or patterns.

<details><summary>Interview recap: explain the design, not just the acronym</summary><p>Identify the protected state, public contract, and owners of collaborators. Explain which change the design boundary limits. Select the simplest suitable approach: value semantics, composition, or runtime polymorphism. Be ready to follow copying, virtual dispatch, and destruction in the C++ examples.</p></details>

Sources: [Design principles](https://pl.cs.jhu.edu/oose/lectures/design-principles.shtml), [Substitutability](https://www.cs.sjsu.edu/~pearce/cs251b/principles/liskov2.htm), [Interface design guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#S-interfaces).
