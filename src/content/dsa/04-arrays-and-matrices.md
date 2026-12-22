
### Arrays and dynamic arrays
An **array** stores elements in contiguous memory for $O(1)$ direct index access. In CPython, a `list` is a dynamic array of object references. Indexing, updating, and end-appending or popping take $O(1)$ (amortized for append, since occasional resizing copies $O(n)$ items), while inserting or deleting at index $i$ shifts later references in $O(n - i)$ time.

Be careful with Python aliasing and copies: `b = a` binds a second name to the same list, and `a.copy()` or `a[:]` only makes a shallow $O(n)$ copy (nested mutable objects remain shared). Always initialize independent matrix rows with `[[0] * cols for _ in range(rows)]`, never `[[0] * cols] * rows`.

### Array reversal and rotation
Reversing a slice swaps opposite ends inward in $O(n)$ time and $O(1)$ space. To rotate an array right by $k$ positions in place (after handling empty inputs and reducing `k %= n`), reverse the entire array, then reverse the first $k$ elements and the remaining $n - k$ elements separately.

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
Keep these three terms sharp: a **subarray** is contiguous, a **subsequence** preserves order while allowing gaps, and a **subset** cares only about membership without requiring order. An array of length $n$ has $\frac{n(n+1)}{2}$ nonempty subarrays and $2^n$ index-selected subsequences (though duplicate values can produce identical value sequences).

### Matrix traversal
Visiting every cell of an $r \times c$ matrix takes $O(rc)$ time. For **spiral traversal**, maintain `top`, `bottom`, `left`, and `right` bounds, shrinking each boundary as soon as its edge is visited and rechecking bounds before traversing the opposite edge so a single remaining row or column is never visited twice. Transposing swaps rows and columns (in place only for square matrices; rectangular matrices need a new $c \times r$ grid), and rotating a square matrix $90^\circ$ clockwise simply transposes it and reverses each row.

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
**Kadane's algorithm** finds the maximum-sum nonempty contiguous subarray in $O(n)$ time and $O(1)$ space. At each element, choose the better of starting a fresh subarray at `x` or extending the best subarray ending at the previous position (`ending = max(x, ending + x)`), because no weaker suffix ending there could yield a larger extension. Initializing both `ending` and `best` to `a[0]` handles all-negative arrays cleanly.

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

Iterating by index avoids `a[1:]`, which would copy $O(n)$ elements. Only two scalars persist across iterations: `ending` tracks the best sum finishing at the current index, and `best` tracks the global maximum seen so far.

Two other classic $O(n)$, $O(1)$-space array patterns are worth knowing:

- **Boyer-Moore majority vote** cancels pairs of distinct elements to leave the sole candidate occurring more than $n/2$ times, then verifies that candidate in a second pass.
- **Cyclic placement** works when values lie in `1..n`: swap each value into its target slot `v - 1` to expose missing or duplicate entries directly.

<!-- diagram:kadane -->

Sources: [Python lists](https://docs.python.org/3/tutorial/datastructures.html), [Maximum subarray](https://cp-algorithms.com/others/maximum_average_segment.html).

### Practice problems: Arrays and matrices

- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) · LeetCode · Easy
- [Rotate Array](https://leetcode.com/problems/rotate-array/) · LeetCode · Medium
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) · LeetCode · Medium
- [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) · LeetCode · Medium
