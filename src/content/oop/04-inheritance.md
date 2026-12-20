### Base classes, derived classes and IS-A

**Inheritance** defines a derived class from one or more base classes. Each derived object contains the required base subobjects. The derived class can add state or behavior. **Public inheritance** represents an IS-A relationship. Code that expects the base interface should accept the derived object without violating the base contract.

A card payment is a type of payment method. A payment service uses a database, but the service is not itself a database. A member or reference can represent that HAS-A or uses relationship. A wish to reuse code alone does not justify public inheritance.

### Single, multiple, multilevel, hierarchical and hybrid inheritance

With **single inheritance**, a class has one direct base class. With **multiple inheritance**, it has more than one direct base class. For example, a document can implement both printable and serializable interfaces.

**Multilevel inheritance** forms a chain, such as `Entity`, then `Employee`, then `Manager`. **Hierarchical inheritance** gives one base class several derived classes. Card payment and bank transfer can both derive from payment. **Hybrid inheritance** combines inheritance arrangements, often as a diamond. These terms describe hierarchy shapes rather than separate C++ keywords.

<!-- diagram:oop-hierarchies -->

### Public, protected and private inheritance

The inheritance access mode determines access to public and protected base members through the derived class:

- **Public inheritance:** public base members remain public, and protected base members remain protected. Outside callers can use an accessible derived-to-base conversion when it is unambiguous.
- **Protected inheritance:** public and protected base members both have protected access through the derived class.
- **Private inheritance:** public and protected base members both have private access through the derived class.

Private base members still exist in the base subobject. Ordinary member functions of the derived class cannot access them directly. The derived class must use accessible base operations. Selecting an inheritance access mode does not grant access to private base data.

The following C++ declarations show public inheritance. They do not form a complete program:

```cpp
class Device {
    int secret_ = 7;
protected:
    int retries_ = 0;
public:
    int status() const { return secret_; }
};

class Printer : public Device {
public:
    void retry() { ++retries_; } // Protected access is permitted here.
};
```

In `class Printer : Device`, the default inheritance access is private. Writing the access mode explicitly makes interview examples clearer. Private inheritance can reuse an implementation. Ordinary composition usually expresses a HAS-A relationship more clearly.

### Constructor and destructor execution order

Construction initializes base subobjects first and member objects next. The derived constructor body then executes. Direct bases and members each follow their declaration order. Destruction executes the derived destructor body, destroys members in reverse order, and then destroys bases. The most-derived class initializes virtual bases before non-virtual bases.

```cpp
#include <iostream>

struct Base {
    Base() { std::cout << "base construct\n"; }
    ~Base() { std::cout << "base destroy\n"; }
};
struct Member {
    Member() { std::cout << "member construct\n"; }
    ~Member() { std::cout << "member destroy\n"; }
};
struct Derived : Base {
    Member member;
    Derived() { std::cout << "derived construct\n"; }
    ~Derived() { std::cout << "derived destroy\n"; }
};

int main() { Derived object; }
```

Expected output:

```text
base construct
member construct
derived construct
derived destroy
member destroy
base destroy
```

### Overriding vs name hiding

**Overriding** provides a derived implementation of an inherited virtual function with the required matching signature. **Name hiding** occurs when a derived declaration hides base functions with the same name from ordinary unqualified lookup. Different parameter lists do not prevent name hiding.

```cpp
#include <iostream>

struct Logger {
    void log(int) const { std::cout << "integer\n"; }
};
struct FileLogger : Logger {
    using Logger::log; // Keep the base overload available.
    void log(const char*) const { std::cout << "text\n"; }
};

int main() {
    FileLogger logger;
    logger.log(7);
    logger.log("saved");
}
```

Expected output:

```text
integer
text
```

Without `using Logger::log`, the text overload hides the base function name. The call `logger.log(7)` would then fail to compile. The `using` declaration makes the base overload visible again. It does not change a non-virtual function into a virtual function. The next chapter explains runtime overriding.

### Diamond problem and virtual inheritance

A **diamond** has two classes derived from a common ancestor and a further class derived from both. Ordinary inheritance gives the final object two ancestor subobjects. An unqualified access or a conversion to the ancestor can therefore be ambiguous.

**Virtual inheritance** gives the relevant inheritance paths one shared virtual base subobject. This is separate from declaring member functions virtual. The most-derived constructor is responsible for initializing the shared virtual base.

```cpp
#include <iostream>

struct Person {
    int id;
    explicit Person(int value) : id(value) {}
};
struct Student : virtual Person { Student() : Person(1) {} };
struct Employee : virtual Person { Employee() : Person(2) {} };
struct Assistant : Student, Employee {
    Assistant() : Person(42) {}
};

int main() {
    Assistant assistant;
    Person& person = assistant; // One shared Person subobject.
    std::cout << person.id << '\n';
}
```

Expected output:

```text
42
```

<!-- diagram:oop-diamond -->

Virtual inheritance removes duplicate copies of the shared virtual base's state. It does not automatically resolve conflicting methods from unrelated bases. Shallow hierarchies, small interfaces and composition can help keep responsibilities clear.

<details><summary>Check yourself: does a derived class have direct access to private base fields?</summary><p>No. The base subobject contains those fields, but the derived class must use the base's permitted interface. Public inheritance leaves private base members private.</p></details>

Sources: [Derived classes](https://en.cppreference.com/w/cpp/language/derived_class), [Inheritance access](https://learn.microsoft.com/en-us/cpp/cpp/member-access-control-cpp), [Virtual bases](https://learn.microsoft.com/en-us/cpp/cpp/multiple-base-classes), [Construction order](https://en.cppreference.com/w/cpp/language/initializer_list).
