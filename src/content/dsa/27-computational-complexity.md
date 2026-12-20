
### Polynomial and exponential time
A **polynomial-time algorithm** has a bound O(nᶜ) for a fixed constant c in input length n. Exponential bounds such as 2ⁿ grow much faster. Practical feasibility also depends on constants and constraints. A high-degree polynomial can still be unusable. For integer inputs, measure encoded length, not only the integer's numeric value. This explains why O(nW) knapsack is called pseudo-polynomial.

### P and NP
**P** contains decision problems solvable in polynomial time by a deterministic algorithm. **NP** contains decision problems whose yes-answers have certificates verifiable in polynomial time (its complement **co-NP** captures short no-certificates). NP does not mean non-polynomial. P is contained in NP. Whether P=NP remains an open question. Distinguish deciding whether a tour shorter than K exists from optimizing the minimum tour length.

### Polynomial-time reductions
A **polynomial-time reduction** transforms one decision problem A into another B while preserving yes/no answers. If A reduces to B, an efficient solver for B would solve A efficiently. To show that B is hard, reduce a known hard problem to B, not the reverse. Reductions compare problem difficulty. They are not necessarily practical implementations.

### NP-hard and NP-complete
A problem is **NP-hard** if every problem in NP reduces to it under the specified reduction notion. It need not itself be in NP or even be a decision problem. A problem is **NP-complete** if it is both in NP and NP-hard. SAT is a standard NP-complete decision problem; other classics include **3-SAT**, Clique, Vertex Cover, Subset Sum, Hamiltonian Cycle and the decision version of TSP. (Small boundary changes flip complexity dramatically: **2-SAT** is solvable in linear time via SCCs, whereas **3-SAT** is NP-complete.) Finding one polynomial-time algorithm for any NP-complete problem would prove P=NP.

NP-hardness does not mean every small instance is impossible or every approximation is useless. Restricted cases can still have efficient solutions. Heuristics and approximation algorithms can also help. State the exact problem variant and guarantee rather than calling every difficult coding problem NP-complete.

### Optional reading
- [A* search](https://www.redblobgames.com/pathfinding/a-star/introduction.html)
- [Linear programming](https://developers.google.com/optimization/lp/lp_example)
- [Detailed red-black tree implementation](https://opendatastructures.org/ods-python/9_Red_Black_Trees.html)

Sources: [Complexity theory](https://ocw.mit.edu/courses/6-045j-automata-computability-and-complexity-spring-2011/).
