# OOP fundamentals

## Object-oriented programming and its purpose

**Object-oriented programming (OOP)** organizes software around objects that bundle data with the operations that read or update it. Each class defines a type and the interface callers use to interact with objects of that type, keeping related responsibilities together so changes stay localized.

Consider a bank account: it holds a balance and exposes `deposit` and `withdraw` operations, so the rest of the program interacts with those operations instead of editing the balance directly. This style fits systems built around identifiable entities, long-lived state, or multiple implementations behind a shared interface.

## Procedural programming vs OOP

**Procedural programming** structures code around functions that operate on passed-in data, whereas OOP lets objects manage their own data and enforce their own rules. A procedural payment system passes account records from function to function; an object-oriented one gives each account an interface that guards its balance invariants directly.

Both approaches can produce clean, modular code. C++ is multi-paradigm (supporting procedural, object-oriented, and generic programming via templates), which is why free functions like `main` and `std::sort` live outside classes. For small, stateless calculations, a plain function is often clearer than wrapping everything in a class.

## Classes, objects, state, behavior and identity

A **class** is a blueprint that defines a type's members and permitted operations; an **object** is a concrete instance of that type with its own storage and lifetime. (In C++ terminology, even built-in values like `int` are objects, though these notes focus on class types.)

- **State:** the current values stored in an object's members, such as an account's balance.
- **Behavior:** the operations the object exposes, such as withdrawing funds.
- **Identity:** what distinguishes one specific object from another, even when their values match. It helps to separate **object identity** (two live objects occupy distinct addresses, `&a != &b`), **value equality** (their contents compare equal, often via `operator==`), and **business identity** (an application-level key like an account number, which C++ leaves to your design).

```mermaid
flowchart TD
  T[Ticket class: fields + operations] --> A[Ticket 7: priority 3]
  T --> B[Ticket 8: priority 0]
```

Two instances share a type and operations, while their instance state and identities remain distinct.

## The four pillars

OOP rests on four core ideas, each explored with C++ examples in the chapters that follow:

- **Encapsulation:** bundling state with the operations that manage it and controlling access so invariants stay intact.
- **Abstraction:** exposing what callers need to know through a clean contract while hiding internal details.
- **Inheritance:** defining a derived type in terms of an existing base type.
- **Polymorphism:** letting different types respond to the same interface in their own ways.

## Benefits and limitations

When used thoughtfully, OOP protects valid state, contains the ripple effect of changes, encourages reusable interfaces, and makes components easier to test in isolation. Those benefits come from good boundaries, not simply from writing the `class` keyword.

Overusing OOP has real costs: poorly chosen hierarchies tightly couple classes to base internals, unnecessary abstraction layers obscure control flow, and runtime dispatch or shared ownership add overhead. Reach for classes when they clarify responsibilities and lifetimes; reach for plain values and functions when they already tell the story clearly.

<details><summary>Check yourself: do equal member values make two objects identical?</summary><p>No. Two distinct objects can hold identical values while keeping separate addresses and lifetimes. Whether they represent the same real-world entity depends on your application's business identity rules (such as an account number).</p></details>

Sources: [C++ classes](https://en.cppreference.com/w/cpp/language/classes), [C++ design and style](https://www.stroustrup.com/bs_faq2.html).
