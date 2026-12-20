# Searching

## Linear search
**Linear search** checks each item until it finds a match. It needs no ordering. Best-case time is O(1), worst and uniform-position average time O(n), with O(1) space. Python value in list uses a linear search.

## Binary search and lower bounds
**Binary search** eliminates half a sorted search interval at each step. Maintain a half-open interval [lo,hi). Everything before lo is smaller than the target; everything at or after hi is at least the target. When lo==hi, that position is the lower bound. Time is O(log n), space O(1). In fixed-width languages such as C++ or Java, write `mid = lo + (hi - lo) / 2` to prevent integer overflow.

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
The **upper bound** is the first position strictly greater than the target. Replace < target with <= target in lower_bound. Python bisect_left and bisect_right supply these operations. Their difference counts equal values in sorted data. Inserting into a list using insort still takes O(n) because elements shift. Check the returned index before reading a[pos].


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
A rotated array contains two sorted parts. With distinct keys, at least one half around mid is sorted. Test whether the target belongs to that half before discarding the other half. With duplicates, equal endpoints can hide the sorted side; shrinking endpoints can degrade time to O(n).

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
Search a monotone **feasibility predicate**, not necessarily an array. For minimum feasible capacity, false answers must precede true answers. State bounds that contain a solution. Each midpoint check costs C, giving O(C log R) for an integer range of size R. For **floating-point** binary search, prefer a fixed iteration count (roughly 60 to 100 steps) rather than `while hi - lo > eps`, which can loop forever near IEEE-754 precision limits. Unimodal peak finding applies the same halving idea by comparing `a[mid]` with `a[mid + 1]`.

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
