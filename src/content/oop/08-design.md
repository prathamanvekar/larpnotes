**SOLID** names five design principles: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion. Each principle helps manage a different cause of change or coupling.

### Single Responsibility Principle

The **Single Responsibility Principle (SRP)** gives a component one related set of responsibilities and one reason to change. A class can still have several functions.

A report's calculation rules can change independently of its delivery method. Separate calculation from email delivery. A change of email provider then leaves the calculation logic unchanged. Keep operations together when they change for the same reason. Do not create a separate class for every small function.

### Open/Closed Principle

The **Open/Closed Principle (OCP)** supports new variations through extensions. Stable client logic should not need repeated changes for each variation.

A checkout can call a `PaymentMethod` interface. It can then accept a new implementation without another branch for the payment type. Configuration or creation code must still select that implementation. OCP permits changes to existing code. Add extension points for actual variations rather than every possible future feature.

### Liskov Substitution Principle

The **Liskov Substitution Principle (LSP)** requires a subtype to meet the base contract wherever a client expects that contract. The subtype must preserve the client's valid assumptions. Inheritance syntax does not guarantee this behavior.

A `ReadableDocument` promises reading. An `EditableDocument` also promises to save changes. A read-only document breaks the editable contract if it always rejects saving. Give it a separate reading capability. A subtype must not require stronger input conditions or give weaker guarantees than the base contract permits.

### Interface Segregation Principle

The **Interface Segregation Principle (ISP)** prevents unnecessary dependencies on operations that a client does not use. A simple printer should not need a large office-machine interface. Otherwise, it must provide scanning and faxing methods that cannot work.

Provide small interfaces for capabilities, such as `Printer` and `Scanner`. A multifunction device can implement both. Group related operations in the same interface. A separate interface for every method does not automatically improve the design.

### Dependency Inversion Principle

The **Dependency Inversion Principle (DIP)** makes high-level policy depend on abstractions. The policy does not depend directly on a particular low-level implementation. Low-level details implement those abstractions. A collaborator can then change without a change to the policy.

A checkout should use a payment contract. It should not construct a particular card gateway inside its own implementation. **Dependency injection** supplies the collaborator from outside. This technique can support DIP, but the technique and the principle have different meanings.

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

A small test implementation can now exercise the checkout without a real network payment. Another concrete provider can use the same interface. The lifetime contract still applies. Supplying a reference does not transfer ownership.

<!-- diagram:oop-dependencies -->

### Favor composition over inheritance

**Favor composition** means combine collaborators for HAS-A or uses relationships. Use public inheritance when substitution meets the base contract. A checkout uses a payment method. Inheritance from a card gateway would give the checkout an incorrect identity. It would also create a dependency on gateway implementation details.

Composition lets members or injected collaborators provide different behavior. Inheritance remains useful when types share a valid contract. Choose a small design that limits the effect of the expected change. These principles help you assess trade-offs. They do not require a framework or a collection of design patterns.

<details><summary>Interview recap: explain the design, not just the acronym</summary><p>Identify the protected state, public contract, and owners of collaborators. Explain which change the design boundary limits. Select the simplest suitable approach: value semantics, composition, or runtime polymorphism. Be ready to follow copying, virtual dispatch, and destruction in the C++ examples.</p></details>

Sources: [Design principles](https://pl.cs.jhu.edu/oose/lectures/design-principles.shtml), [Substitutability](https://www.cs.sjsu.edu/~pearce/cs251b/principles/liskov2.htm), [Interface design guidance](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#S-interfaces).
