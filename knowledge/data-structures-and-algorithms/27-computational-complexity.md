# Computational complexity

## Polynomial and exponential time
A **polynomial-time algorithm** runs in $O(n^c)$ for some fixed constant $c$ in the encoded input length $n$, whereas exponential bounds like $2^n$ grow far faster (constants and degree still matter in practice). Measuring *encoded* bit length rather than numeric magnitude explains why $O(nW)$ knapsack is **pseudo-polynomial**.

## P and NP
**P** holds decision problems solvable in polynomial time deterministically, while **NP** holds decision problems whose *yes*-answers admit polynomial-time verifiable certificates (never "non-polynomial"; its complement **co-NP** covers short *no*-certificates). Clearly $\text{P} \subseteq \text{NP}$, though whether $\text{P} = \text{NP}$ remains open. Keep decision vs optimization distinct (for example, "does a tour shorter than $K$ exist?" vs "find the shortest tour").

## Polynomial-time reductions
A **polynomial-time reduction** maps instances of decision problem $A$ to decision problem $B$ while preserving yes/no answers, so a fast solver for $B$ yields a fast solver for $A$. To prove $B$ is hard, reduce a *known hard* problem *to* $B$ (not the reverse); note that reductions prove relative difficulty, not necessarily practical implementations.

## NP-hard and NP-complete
A problem is **NP-hard** if every problem in NP reduces to it (it need not lie in NP or even be a decision problem), and **NP-complete** if it is both in NP and NP-hard. Classics include **SAT**, **3-SAT**, Clique, Vertex Cover, Subset Sum, Hamiltonian Cycle, and decision TSP (small tweaks can flip complexity completely: **2-SAT** runs in linear time via SCCs, whereas **3-SAT** is NP-complete). Solving any single NP-complete problem in polynomial time would prove $\text{P} = \text{NP}$.

Remember that NP-hardness never makes small instances, special cases, heuristics, or approximations useless; always specify the exact variant and guarantee before labeling a coding problem NP-complete.

## Optional reading
- [A* search](https://www.redblobgames.com/pathfinding/a-star/introduction.html)
- [Linear programming](https://developers.google.com/optimization/lp/lp_example)
- [Detailed red-black tree implementation](https://opendatastructures.org/ods-python/9_Red_Black_Trees.html)

Sources: [Complexity theory](https://ocw.mit.edu/courses/6-045j-automata-computability-and-complexity-spring-2011/).
