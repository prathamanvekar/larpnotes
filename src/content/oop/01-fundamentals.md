### Object-oriented programming and its purpose

**Object-oriented programming (OOP)** organizes software as objects. Each object combines state with operations that use or change that state. A class defines an object type and its interface. Related responsibilities stay together, which helps limit the effects of changes.

For example, an account stores a balance. Its interface provides deposit and withdrawal operations. Other code uses these operations instead of changing the balance directly. OOP suits systems with identifiable entities or state that continues between operations. It also lets different implementations use the same interface.

### Procedural programming vs OOP

**Procedural programming** organizes work into functions that use data. In OOP, objects manage their own data and behavior. A procedural payment system can pass account records from one function to another. An object-oriented system can instead give each account an interface that enforces its rules.

Either approach can produce a clear, modular design. C++ supports both approaches. A function is often enough for a small calculation. OOP does not require a class for every variable or operation.

### Classes, objects, state, behavior and identity

A **class** defines a type with members and permitted operations. An **object** is an instance that has storage and a lifetime. C++ also uses the term object for values such as integers. These notes mainly describe objects of class types.

- **State:** the values that the members currently hold. An account's balance is part of its state.
- **Behavior:** the operations that an object provides. A withdrawal is an account operation.
- **Identity:** the particular object involved. Two separate accounts can have equal balances. The application can use an account number as a business identifier. C++ does not automatically provide that business identifier.

<!-- diagram:oop-objects -->

### The four pillars

**Encapsulation** controls access to state and the operations that manage it. **Abstraction** exposes a contract and hides details that callers do not need. **Inheritance** creates a derived type from an existing type. **Polymorphism** supports different implementations through one interface. Later chapters explain these four principles with C++ examples.

### Benefits and limitations

Clear object boundaries protect valid state and reduce the effects of changes. They can also provide reusable interfaces and make separate components easier to test. The design produces these benefits. Using the `class` keyword alone does not produce them.

An unsuitable hierarchy can make components depend on each other's details. It can also add unnecessary calls between layers. Runtime dispatch and shared ownership have additional costs. A value or function is preferable when it describes the problem clearly. Objects are useful when they define clear responsibilities and lifetime rules.

<details><summary>Check yourself: do equal member values make two objects identical?</summary><p>No. Separate objects can store equal values. The application defines whether those objects represent the same business entity through its identity rules.</p></details>

Sources: [C++ classes](https://en.cppreference.com/w/cpp/language/classes), [C++ design and style](https://www.stroustrup.com/bs_faq2.html).
