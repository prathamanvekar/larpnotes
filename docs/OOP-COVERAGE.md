# OOP coverage and verification

## Scope

Eight connected chapters cover the supplied interview syllabus using C++17. The home OOPs entry opens /object-oriented-programming/. DBMS remains a placeholder. Existing OS and CN content is untouched.

| Chapter | Essential coverage |
| --- | --- |
| Fundamentals | OOP purpose, procedural comparison, class/object, state/behavior/identity, four pillars, benefits and limitations |
| Classes and lifecycle | Members, class/struct defaults, public/private/protected, instance/static/this, default/parameterized/copy constructors, overloading, initialization lists, destruction, scope/lifetime, copy construction/assignment, shallow/deep copy, introductory moves |
| Encapsulation and abstraction | Valid-state invariants, data hiding, getters/setters, public contracts/private implementation, concrete abstraction, friend functions/classes and friendship limits |
| Inheritance | Base/derived, all five hierarchy shapes, access modes, private base accessibility, construction/destruction order, overriding/name hiding, diamond/virtual bases, IS-A |
| Polymorphism | Compile/runtime selection, function/operator overloads, overriding, static/dynamic binding, base pointers/references, virtual calls, conceptual vtable/vptr, pure virtual/abstract/interface-style bases, virtual destructors, override/final, slicing, up/downcasts, constructor/destructor follow-ups |
| Relationships | Association, aggregation, composition, dependency, ownership/lifetime, IS-A/HAS-A, composition vs inheritance, coupling/cohesion, basic UML notation |
| Resources | Storage duration, new/delete, pointers/references, passing by value/reference/const reference, const methods, leaks/dangling, RAII, unique/shared/weak pointers, ownership cycles, Three/Five/Zero |
| Design | Each SOLID principle with a practical problem/example, dependency injection vs inversion, favoring composition; no pattern catalogue or full LLD module |

The machine-readable heading audit is docs/OOP-SYLLABUS.json. Tests check every listed section in both independently readable editions. Definitions and explanations live in prose; this audit table is not a substitute for them.

## Reading budget and examples

The initial standalone draft is approximately 7,600 whitespace-delimited words including code, diagram definitions, source links and questions. The core prose is substantially shorter. A revision pass can allocate about 25 minutes to lifecycle/copying, 25 to inheritance/polymorphism, and 20 to relationships/resources/SOLID, with the brief foundations and retrieval questions filling the remaining time. This is an editorial 60-90 minute target, not a measured guarantee for a first-time learner.

There are 21 independent C++ translation units per edition, 17 with runnable main functions and expected output. `npm run verify:oop` compiles both editions with g++ using C++17, Wall, Wextra, Werror and pedantic, then compares actual output with each documented output block. Declaration-only examples are explicitly labeled and syntax-checked. Undefined behavior is described rather than executed.

## Technical checks

Research used cppreference, Microsoft C++ documentation, Standard C++ FAQ/Core Guidelines, university design/UML teaching material and common interview-question lists to identify follow-ups. Interview lists are secondary scope references, not the authority for language semantics. Sources are linked at the end of each chapter.

Particular checks: member declaration order controls initialization; a copy constructor creates a new object while assignment updates an existing one; raw pointer copying is not ownership; virtual inheritance differs from virtual functions; constructor/destructor virtual calls do not dispatch into more-derived state; deleting a derived object through a non-virtual base destructor is undefined in the illustrated C++17 setting; vtables are an implementation model; slicing creates a base value; weak observers do not keep the managed object alive; RAII is not limited to memory; std::move does not itself transfer a resource.

No template metaprogramming, CRTP, ABI offsets, advanced operator tricks, exception-guarantee catalogue or design-pattern syllabus was added.

## Website and diagrams

Twelve compact SVG figures include object instances, lifetime, shallow/deep copying, five inheritance shapes, selectable virtual-base sharing, dynamic dispatch, slicing, ownership relationships, basic UML, RAII cleanup, shared/weak lifetimes and inverted dependencies. Five structural diagrams are static; seven mechanisms use the existing visible-only player, Pause and reduced-motion still/explicit Play. OOP rendering is loaded only on a page containing OOP animations. No client dependencies were added.

The standalone edition contains Mermaid diagrams plus prose equivalents and needs neither the website nor JavaScript. The website uses its own Markdown under src/content/oop/ and does not import knowledge/. `verify:independence` builds all four routes from isolated website inputs.

## Validation status

Final checks passed after the mobile hierarchy/UML label fix:

- `npm run check`: zero errors, warnings and hints.
- `npm run build`: all four routes generated successfully.
- `npm test`: all 56 Playwright tests passed, including the six OOP tests.
- `npm run verify:independence`: isolated website-only build passed for all four routes, with no knowledge directory.
- `npm run verify:oop`: all 42 C++17 translation units compiled with `-Wall -Wextra -Werror -pedantic`; all 34 program outputs matched. These represent 21 unique snippets and 17 unique runnable examples, maintained in both editions.

The OOP tests cover syllabus headings, model states, home navigation, contents/search/anchors, selection/playback, no-JavaScript reading, narrow screens and automated accessibility in both themes. This is scoped automated evidence, not proof of every possible interaction or accessibility requirement.

## Finish review and evidence

A fresh review read all eight standalone chapters and sampled screenshots and source. It found no technical content gap and returned FIX for one P2 finding: hierarchy/UML labels were too small on narrow mobile screens. Dedicated 360-unit layouts at widths up to 600px resolved that issue; measured labels render at approximately 13px at 320px and 15.9px at 390px, with desktop geometry preserved. A scoped follow-up returned SHIP for that single issue after inspecting four fix captures. The formerly pending full test run is complete with all 56 tests green.

Evidence is retained in .impeccable/review/oop-round2/ (34 captures) and .impeccable/review/oop-mobile-fix/ (eight 320px/390px light/dark captures plus metrics.json). The follow-up reviewer did not inspect all eight fix captures. Dynamic states were captured using the actual animation clock; still images do not prove continuous motion quality. The review does not claim the entire site is finding-free. The 60-90 minute revision budget remains an editorial target rather than measured learner timing.

The module extends the approved Read surface and reuses its shell, Contents, search, syntax highlighting, themes, font, navigation and visible-only playback with Pause. No dependencies or design tokens changed. OS/CN Markdown was untouched.

## Sources

Each chapter ends with its relevant primary language and teaching references, including cppreference, Microsoft C++ documentation, the Standard C++ FAQ/Core Guidelines and university UML/design material. Those references support semantic details and explanations.

The [GeeksforGeeks OOP interview question list](https://www.geeksforgeeks.org/interview-prep/oops-interview-questions/) was used as a secondary scope-only cross-check for common interview follow-ups. It is not a semantic authority for C++ behavior. The supplied syllabus remains the coverage contract; the chapter-level primary references determine language accuracy.
