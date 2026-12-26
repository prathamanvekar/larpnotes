# Searching

## Linear search
**Linear search** scans items sequentially without requiring sorted input, taking $O(1)$ best case, $O(n)$ worst and uniform average case, and $O(1)$ space (this is what Python's `value in list` performs).

## Binary search and lower bounds
**Binary search** halves a sorted search range on each comparison, achieving $O(\log n)$ time and $O(1)$ space. The **lower bound** returns the first index whose value is at least `target` (or `len(a)` if none qualifies). Maintain the half-open invariant `[lo, hi)`: everything before `lo` is strictly less than `target`, everything at or after `hi` is at least `target`, and the loop ends when `lo == hi`. In fixed-width languages such as C++ or Java, write `mid = lo + (hi - lo) / 2` to prevent overflow.

```python
def lower_bound(a, target):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo

assert lower_bound([1, 2, 2, 5], 2) == 1
assert lower_bound([], 2) == 0
```

## Upper bounds
The **upper bound** returns the first index strictly greater than `target` (simply change `< target` to `<= target` in `lower_bound`). Python's `bisect_left` and `bisect_right` implement both, so their difference counts occurrences of a value in a sorted array; remember to check bounds before indexing `a[pos]`, and note that `bisect.insort` still shifts list elements in $O(n)$.


**First occurrence of 2 - selected execution states**

| Operation | State |
| --- | --- |
| Next: lo, hi = 0, len(a) | a = [1, 2, 2, 4, 7]; target = 2 |
| Next: mid = (lo + hi) // 2 | a = [1, 2, 2, 4, 7]; target = 2; lo = 0; hi = 5 |
| Next: while lo < hi: | a = [1, 2, 2, 4, 7]; target = 2; lo = 0; hi = 2; mid = 2 |
| Next: hi = mid | a = [1, 2, 2, 4, 7]; target = 2; lo = 0; hi = 2; mid = 1 |
| Next: if a[mid] < target: | a = [1, 2, 2, 4, 7]; target = 2; lo = 0; hi = 1; mid = 0 |
| Next: return lo | a = [1, 2, 2, 4, 7]; target = 2; lo = 1; hi = 1; mid = 0 |
| Complete. Result: 1 | a = [1, 2, 2, 4, 7]; target = 2; lo = 1; hi = 1; mid = 0 |


## Rotated sorted arrays
A rotated sorted array splits around `mid` into two halves where, with distinct keys, at least one half is guaranteed sorted. Check whether `target` lies inside that sorted half to decide which side to discard; when duplicates are allowed, equal endpoints can hide the sorted side and force shrinking both ends, degrading worst-case time to $O(n)$.

```python
def rotated_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[lo] <= a[mid]:
            if a[lo] <= target < a[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        elif a[mid] < target <= a[hi]:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

assert rotated_search([4, 5, 6, 1, 2, 3], 2) == 4
```

## Binary search on answer
When you want the minimum (or maximum) value satisfying a monotone **feasibility predicate**, binary search the answer space itself rather than an array. For a minimum feasible capacity, all `False` values must precede all `True` values across bounds guaranteed to hold an answer; if each check costs $C$ over an integer range of width $R$, runtime is $O(C \log R)$. For **floating-point** binary search, run a fixed number of iterations (typically 60–100) rather than `while hi - lo > eps`, which can loop forever near IEEE-754 precision limits. Unimodal peak finding applies the same halving rule by comparing `a[mid]` with `a[mid + 1]`.

```python
def minimum_capacity(weights, days):
    if days < 1 or any(w < 0 for w in weights):
        raise ValueError('require positive days and nonnegative weights')
    if not weights:
        return 0
    lo, hi = max(weights), sum(weights)
    while lo < hi:
        capacity = (lo + hi) // 2
        used, load = 1, 0
        for weight in weights:
            if load + weight > capacity:
                used += 1
                load = 0
            load += weight
        if used <= days:
            hi = capacity
        else:
            lo = capacity + 1
    return lo

assert minimum_capacity([1, 2, 3, 4, 5], 2) == 9
```

Sources: [Binary search](https://cp-algorithms.com/num_methods/binary_search.html), [Python bisect](https://docs.python.org/3/library/bisect.html).

## Practice problems

- [Search Insert Position](https://leetcode.com/problems/search-insert-position/) · LeetCode · Easy
- [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) · LeetCode · Medium
- [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/) · LeetCode · Medium
- [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) · LeetCode · Hard
