# Recursion

## Base cases and recursive calls
**Recursion** solves a problem through smaller instances of the same problem. A base case stops expansion. Each call must make progress toward it. An invariant or induction argument explains why combining correct smaller results produces the required answer.

```python
def factorial(n):
    if n < 0:
        raise ValueError('require n >= 0')
    if n == 0:
        return 1
    return n * factorial(n - 1)

assert factorial(0) == 1 and factorial(5) == 120
```

This performs O(n) multiplications with O(n) stack depth. Big-integer multiplication costs grow with the result size, so this is not a bit-complexity bound.

## Call stack and Python limits
Each active call retains parameters, local variables and a return position. Returning removes its frame. Auxiliary space depends on maximum active depth, not the total number of calls. Python does not eliminate tail calls. Deep recursion can raise RecursionError. Raising the limit without checking stack safety can crash a process; an explicit stack is often safer for long chains.

## Recursion trees and complexity
A **recursion tree** shows calls and their subproblems. Add the work across each level. Binary branching does not automatically mean exponential time: balanced merge sort has two half-sized calls and O(n) work per level, giving O(n log n).

Naive Fibonacci uses F(n)=F(n-1)+F(n-2). It repeats subproblems, taking Θ(φⁿ) time and O(n) stack depth. O(2ⁿ) is a valid looser upper bound. Memoization reduces repeated states to O(n) arithmetic steps.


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
**Divide and conquer** splits a problem into smaller independent parts, solves each part, then combines results. Binary search follows one half: T(n)=T(n/2)+O(1), giving O(log n). Merge sort follows both halves: T(n)=2T(n/2)+O(n). For recurrences $T(n) = aT(n/b) + f(n)$ with $a \ge 1$ and $b > 1$, the **Master Theorem** compares $f(n)$ against $n^{\log_b a}$: if $f(n)$ is polynomially smaller, $T(n) = \Theta(n^{\log_b a})$; if matching (within $\log^k n$), $\Theta(n^{\log_b a} \log^{k+1} n)$; if polynomially larger (and regular), $\Theta(f(n))$. A recurrence must include partitioning, merging and copying costs. Passing a slice at each binary-search call adds copying that an index-based implementation avoids.

Sources: [Python recursion limit](https://docs.python.org/3/library/sys.html#sys.setrecursionlimit), [Divide and conquer](https://cp-algorithms.com/num_methods/binary_search.html).

## Practice problems

- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) · LeetCode · Easy
- [Letter Combinations of a Phone Number](https://leetcode.com/problems/letter-combinations-of-a-phone-number/) · LeetCode · Medium
- [Construct Quad Tree](https://leetcode.com/problems/construct-quad-tree/) · LeetCode · Medium
