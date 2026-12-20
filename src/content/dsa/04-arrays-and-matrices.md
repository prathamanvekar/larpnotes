
### Arrays and dynamic arrays
An **array** stores elements in consecutive memory locations so you can access each one directly by index. In CPython, a list is a dynamic array of object references. Index access and replacement take O(1). Traversal takes O(n). Insertion or deletion at index i shifts later references, taking O(n-i) time without resizing. Append and removal at the end take O(1) amortized time. A resize can cost O(n).

Assignment b=a shares the same list. a.copy() and a[:] make shallow copies in O(n): nested mutable objects remain shared. Never initialize independent matrix rows with [[0]*cols]*rows. Use [[0]*cols for _ in range(rows)].

### Array reversal and rotation
Reversal exchanges elements at opposite positions. It takes O(n) time and O(1) space. Reversing the whole array, then its two parts rotates right by k. Normalize k modulo n and handle an empty array first.

```python
def rotate(a, k):
    if not a:
        return
    k %= len(a)
    def reverse(left, right):
        while left < right:
            a[left], a[right] = a[right], a[left]
            left += 1
            right -= 1
    reverse(0, len(a) - 1)
    reverse(0, k - 1)
    reverse(k, len(a) - 1)

a = [1, 2, 3, 4, 5]
rotate(a, 2)
assert a == [4, 5, 1, 2, 3]
```

<!-- diagram:rotation -->

### Subarrays, subsequences and subsets
A **subarray** contains consecutive elements. A **subsequence** keeps the original order but can skip elements. A **subset** selects elements without requiring their original order. There are n(n+1)/2 nonempty subarrays and 2ⁿ index-selected subsequences. Duplicate values can make several selections produce the same value sequence.

### Matrix traversal
A rectangular matrix has r rows and c columns. Visiting every cell takes O(rc). Row-major traversal visits each row from left to right. Spiral traversal maintains top, bottom, left and right boundaries. Shrink a boundary after visiting it and recheck bounds before the opposite edge. These boundary checks prevent repeated visits when only one row or column remains. Transposing swaps row and column indices (in place only for square matrices; rectangular inputs require a new c×r matrix). Rotating a square matrix clockwise can transpose then reverse each row.

```python
def spiral(matrix):
    if not matrix or not matrix[0]:
        return []
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    out = []
    while top <= bottom and left <= right:
        for col in range(left, right + 1):
            out.append(matrix[top][col])
        top += 1
        for row in range(top, bottom + 1):
            out.append(matrix[row][right])
        right -= 1
        if top <= bottom:
            for col in range(right, left - 1, -1):
                out.append(matrix[bottom][col])
            bottom -= 1
        if left <= right:
            for row in range(bottom, top - 1, -1):
                out.append(matrix[row][left])
            left += 1
    return out

assert spiral([[1, 2, 3], [4, 5, 6]]) == [1, 2, 3, 6, 5, 4]
```

<!-- diagram:matrix -->

### Kadane's algorithm
**Kadane's algorithm** finds a maximum-sum nonempty contiguous subarray. At each element, either extend the best subarray ending at the previous element or start again. No other subarray ending at the previous position can give a better extension. Time is O(n), with O(1) extra space. Initializing from the first value handles all-negative arrays.

```python
def kadane(a):
    if not a:
        raise ValueError('require a nonempty array')
    ending = best = a[0]
    for i in range(1, len(a)):
        x = a[i]
        ending = max(x, ending + x)
        best = max(best, ending)
    return best

assert kadane([-2, 1, -3, 4, -1, 2, 1]) == 6
assert kadane([-5, -2]) == -2
```

The loop uses indices because the Python list slice `a[1:]` would copy O(n) elements. Only two sums must survive each step. `ending` is the best sum that ends here. `best` is the largest sum seen anywhere so far. Two other classic $O(n)$, $O(1)$-space array patterns are **Boyer-Moore majority vote** (cancel pairs of distinct values to find the sole candidate appearing more than $n/2$ times, then verify in a second pass) and **cyclic placement** for values constrained to `1..n` (swap each value into its target index `v - 1` to find missing or duplicate entries).

<!-- diagram:kadane -->

Sources: [Python lists](https://docs.python.org/3/tutorial/datastructures.html), [Maximum subarray](https://cp-algorithms.com/others/maximum_average_segment.html).

### Practice problems: Arrays and matrices

- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) · LeetCode · Easy
- [Rotate Array](https://leetcode.com/problems/rotate-array/) · LeetCode · Medium
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) · LeetCode · Medium
- [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) · LeetCode · Medium
