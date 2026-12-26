# Fundamentals

## Algorithms and data structures
An **algorithm** is a finite sequence of steps that solves a well-defined problem, and a **data structure** organizes data to support the operations that algorithm needs. The two choices go hand in hand: a sorted array enables fast binary search, for example, but inserting into the middle can require shifting many elements.

Before writing code, define the inputs, outputs, and constraints, then state an **invariant**: a property that holds throughout execution. Showing that the invariant holds initially, is preserved by every step, and leads to termination proves correctness far more reliably than memorizing code.

## Time and space complexity
**Time complexity** describes how the operation count grows with input size $n$, while **space complexity** describes how memory usage grows. Always state whether space includes the output; unless noted otherwise, these notes report **auxiliary space** (extra memory beyond the input itself).

Be careful not to judge complexity by loop nesting alone. A nested loop where two pointers each advance at most $n$ times still runs in $O(n)$ total steps, and a loop that repeatedly halves a positive size runs in $O(\log n)$.

## Big-O, Big-Omega and Big-Theta
Asymptotic notations bound a function's growth rate: **$O(f(n))$** is an upper bound, **$\Omega(f(n))$** is a lower bound, and **$\Theta(f(n))$** is a tight bound. They do **not** mean worst, best, and average case; any of the three notations can describe any case you specify. Asymptotic analysis drops constant factors and lower-order terms, though those constants still matter when picking a practical implementation.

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
Linear search finds the first item in $\Theta(1)$ time in its best case and takes $\Theta(n)$ when the item is absent. Average-case bounds always depend on an assumed input distribution (if every position is equally likely, average time is $\Theta(n)$), whereas *expected* time can also come from random choices inside the algorithm itself.

## Amortized complexity
**Amortized analysis** bounds the average cost per operation over a worst-case sequence without making any probability assumption (using aggregate, accounting, or potential methods). For example, when a dynamic array grows by a fixed factor (such as doubling), $n$ appends cause only $O(n)$ total element copies, so append is $O(1)$ amortized even though an individual resize still takes $O(n)$.

## Python cost model
In Python, list indexing is $O(1)$, appending is amortized $O(1)$, inserting or deleting near the front is $O(n)$, and slicing $k$ elements takes $O(k)$ time and extra space. Dictionary and set operations run in *expected* $O(1)$ time rather than guaranteed worst-case $O(1)$.

Because Python integers have arbitrary precision, arithmetic and bit operations slow down once numbers grow very large. Unless noted otherwise, the complexity bounds below assume fixed machine-sized integers; always compare constraints against your operation count before coding.

Sources: [Python data structures](https://docs.python.org/3/tutorial/datastructures.html), [Boot.dev DSA](https://www.boot.dev/courses/learn-data-structures-and-algorithms-python).
