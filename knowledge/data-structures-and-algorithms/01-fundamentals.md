# Fundamentals

## Algorithms and data structures
An **algorithm** is a finite sequence of steps that solves a defined problem. A **data structure** organizes data to support required operations. Choose both together. A sorted array makes searches fast but insertions expensive.

Define inputs, outputs and constraints first. State an invariant: a fact that remains true as the algorithm runs. Check initialization, preservation and termination. This explains correctness more clearly than memorizing code.

## Time and space complexity
**Time complexity** describes how operation counts grow with input size n. **Space complexity** describes memory growth. State whether space includes output. These notes report auxiliary space unless stated otherwise. Input storage is excluded.

A nested loop is not automatically quadratic. Two pointers that each advance at most n times take O(n) total steps. A loop that repeatedly halves a positive size takes O(log n).

## Big-O, Big-Omega and Big-Theta
**O(f(n))** is an asymptotic upper bound. **Ω(f(n))** is a lower bound. **Θ(f(n))** is a tight bound. These symbols do not mean worst, best and average case. Each can describe any specified case. Ignore constant factors and lower-order terms for asymptotic analysis, but consider them when choosing a practical implementation.

| Growth rate | Typical safe $n$ (~1 s in C++/fast Python) | Example |
| --- | --- | --- |
| $O(1)$ | Unlimited | Array index, hash lookup |
| $O(\log n)$ | $> 10^{18}$ | Binary search, Euclid GCD |
| $O(n)$ | $10^6$ to $10^7$ | Two pointers, linear scan |
| $O(n \log n)$ | $10^5$ to $5 \times 10^5$ | Merge sort, heap ops |
| $O(n^2)$ | $10^3$ to $5 \times 10^3$ | Nested pairs, basic DP |
| $O(2^n)$ | $\le 20$ | Subsets, bitmask DP |
| $O(n!)$ | $\le 10$ | Permutations |


**Operation counts, not elapsed time - selected execution states**

| Operation | State |
| --- | --- |
| n = 1: compare growth as input size increases | n = 1 |
| n = 3: compare growth as input size increases | n = 3 |
| n = 6: compare growth as input size increases | n = 6 |
| n = 9: compare growth as input size increases | n = 9 |
| n = 11: compare growth as input size increases | n = 11 |
| n = 14: compare growth as input size increases | n = 14 |
| n = 16: compare growth as input size increases | n = 16 |


## Best, average and worst cases
Linear search finds the first item in Θ(1) time in its best case. It takes Θ(n) time when the item is absent. Average-case claims require an input distribution. Uniformly distributed successful positions give Θ(n) average time. Expected time can also depend on an algorithm's random choices.

## Amortized complexity
**Amortized analysis** bounds the total cost of a sequence of operations, without a probability assumption (using aggregate, accounting or potential methods). A dynamic array occasionally copies n elements when it grows. Geometric capacity growth gives O(n) total copying across n appends. Thus append is O(1) amortized, but one append can take O(n).

## Python cost model
List indexing is O(1). A slice of k elements takes O(k) time and additional space. List append is amortized O(1); insertion or deletion near the front is O(n). Dictionary and set operations are expected O(1), not guaranteed worst-case O(1).

Python integers have arbitrary precision. Arithmetic and bit operations on very large integers are not constant-time. Complexity statements below use the usual machine-sized value model unless stated otherwise. Compare constraints with your operation count before coding.

Sources: [Python data structures](https://docs.python.org/3/tutorial/datastructures.html), [Boot.dev DSA](https://www.boot.dev/courses/learn-data-structures-and-algorithms-python).
