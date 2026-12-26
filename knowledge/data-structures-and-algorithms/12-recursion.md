# Recursion

## Base cases and recursive calls
**Recursion** expresses a problem in terms of smaller instances of itself, relying on a **base case** to halt and ensuring every recursive call moves strictly closer to it. Justify correctness by induction: assume the recursive call solves the smaller subproblem, then show the combine step satisfies the contract.

```python
def factorial(n):
    if n < 0:
        raise ValueError('require n >= 0')
    if n == 0:
        return 1
    return n * factorial(n - 1)

assert factorial(0) == 1 and factorial(5) == 120
```

This performs $O(n)$ multiplications with $O(n)$ stack depth (note that big-integer multiplication grows with result size, so this counts operations rather than bit complexity).

## Call stack and Python limits
Each active call holds a stack frame containing its parameters, locals, and return address until it returns, so auxiliary stack space equals the **maximum simultaneous depth**, not the total call count. Because Python does not optimize tail calls, deep recursion triggers `RecursionError`; prefer an explicit stack over blindly raising the recursion limit, which can overflow the C stack and crash the process.

## Recursion trees and complexity
A **recursion tree** sums the work performed across every level of recursive calls. Branching does not automatically imply exponential time: merge sort spawns two half-sized calls per level with $O(n)$ total merge work at each level, yielding $O(n \log n)$. By contrast, naive Fibonacci ($F(n) = F(n-1) + F(n-2)$) recomputes overlapping subproblems exponentially in $\Theta(\phi^n)$ time ($O(2^n)$ as a looser bound) with $O(n)$ stack depth, which memoization drops to $O(n)$.


**Factorial call stack - selected execution states**

| Operation | State |
| --- | --- |
| Next: if n < 0: | n = 5 |
| Next: if n == 0: | n = 4 |
| Next: return n * factorial(n - 1) | n = 3 |
| Next: if n < 0: | n = 1 |
| Next: if n == 0: | n = 0 |
| Return 2 | n = 2 |
| Complete. Result: 120 | n = 5 |


## Divide and conquer
**Divide and conquer** splits a problem into independent subproblems, solves them recursively, and merges the results: binary search takes one half ($T(n) = T(n/2) + O(1) \implies O(\log n)$), while merge sort takes both ($T(n) = 2T(n/2) + O(n)$).

For recurrences $T(n) = aT(n/b) + f(n)$ with $a \ge 1$ and $b > 1$, the **Master Theorem** compares $f(n)$ against $n^{\log_b a}$:

- If $f(n)$ is polynomially smaller, $T(n) = \Theta(n^{\log_b a})$.
- If $f(n)$ matches within a $\log^k n$ factor, $T(n) = \Theta(n^{\log_b a} \log^{k+1} n)$.
- If $f(n)$ is polynomially larger (and satisfies regularity), $T(n) = \Theta(f(n))$.

Always include splitting, merging, and copying inside $f(n)$: passing a list slice at each binary-search step adds hidden copying that indices avoid.

Sources: [Python recursion limit](https://docs.python.org/3/library/sys.html#sys.setrecursionlimit), [Divide and conquer](https://cp-algorithms.com/num_methods/binary_search.html).

## Practice problems

- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) · LeetCode · Easy
- [Letter Combinations of a Phone Number](https://leetcode.com/problems/letter-combinations-of-a-phone-number/) · LeetCode · Medium
- [Construct Quad Tree](https://leetcode.com/problems/construct-quad-tree/) · LeetCode · Medium
