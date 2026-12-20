# Object-oriented programming

Concise interview notes using C++17. Read in order, then revisit copying, virtual calls, ownership and the closing questions. Code blocks are independent translation units: programs with `main` include expected output; declaration-only examples are identified in the text. Mermaid diagrams are optional visual aids; the accompanying explanations are readable without a renderer.

1. [OOP fundamentals](01-fundamentals.md)
2. [Classes and object lifecycle](02-lifecycle.md)
3. [Encapsulation and abstraction](03-encapsulation.md)
4. [Inheritance](04-inheritance.md)
5. [Polymorphism](05-polymorphism.md)
6. [Object relationships](06-relationships.md)
7. [Memory and resource management](07-resources.md)
8. [SOLID design principles](08-design.md)

The website keeps an independent edition in src/content/oop/. Neither edition imports the other. All examples use C++17 and can be checked from the project root with `node scripts/verify-oop-examples.mjs`, using g++ or the compiler named by `CXX`.

No examples intentionally execute undefined behavior. The compiler's dispatch-table layout is illustrated conceptually, not presented as a language guarantee. Algorithms, low-level design catalogues and advanced template techniques are outside this module.
