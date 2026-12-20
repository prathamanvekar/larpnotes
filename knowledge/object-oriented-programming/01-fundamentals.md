# OOP fundamentals

## Object-oriented programming and its purpose

**Object-oriented programming (OOP)** organizes software around objects that combine state with operations on that state. A class defines a kind of object and its interface. The aim is to keep related responsibilities together and make changes easier to contain.

For example, an account owns a balance and exposes deposit and withdrawal operations. Other code asks the account to perform a valid operation instead of editing its balance directly. OOP is useful when a system has meaningful entities, long-lived state or interchangeable implementations.

## Procedural programming vs OOP

**Procedural programming** organizes a program primarily as functions that operate on data. OOP gives objects responsibility for managing their data and behavior. A procedural payment system might pass account records between functions; an object-oriented design can give each account an interface that protects its rules.

Both approaches can be modular and well designed. C++ is multi-paradigm, supporting procedural, object-oriented and generic programming (templates), so free functions such as `main` and `std::sort` live outside classes. A small calculation often needs only a function; OOP does not mean turning every variable or operation into a class.

## Classes, objects, state, behavior and identity

A **class** is a user-defined type describing members and permitted operations. An **object** is an instance with a lifetime and its own storage. In C++, the word object also includes values such as integers; here we mainly discuss class objects.

- **State:** current member values, such as an account's balance.
- **Behavior:** operations, such as withdrawing money.
- **Identity:** which particular object this is. Two accounts can hold the same balance while remaining distinct objects. Distinguish **object identity** (separate live objects having distinct addresses, `&a != &b`), **value equality** (comparing member values, often with `operator==`) and **business identity** (a domain identifier such as an account number, rather than a built-in C++ mechanism).

```mermaid
flowchart TD
  T[Ticket class: fields + operations] --> A[Ticket 7: priority 3]
  T --> B[Ticket 8: priority 0]
```

Two instances share a type and operations, while their instance state and identities remain distinct.

## The four pillars

**Encapsulation** groups state and operations behind a controlled boundary. **Abstraction** presents the useful contract while hiding implementation details. **Inheritance** defines a derived type from an existing type. **Polymorphism** lets one interface express different implementations. The following chapters explain each pillar with C++ examples.

## Benefits and limitations

Good object boundaries localize changes, protect valid state and enable reusable interfaces. OOP can also make independent parts easier to test. These benefits come from the design, not simply from writing `class`.

Poorly chosen hierarchies create tight dependencies and unnecessary indirection. Runtime dispatch and shared ownership can add costs. Prefer a simple value or function when it expresses the problem clearly; use objects when they give responsibilities and lifetime a useful home.

<details><summary>Check yourself: do equal member values make two objects identical?</summary><p>No. Equal state can belong to two distinct objects. Whether two objects represent the same business entity depends on the application's identity rules.</p></details>

Sources: [C++ classes](https://en.cppreference.com/w/cpp/language/classes), [C++ design and style](https://www.stroustrup.com/bs_faq2.html).
