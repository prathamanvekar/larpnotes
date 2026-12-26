# Arrays and matrices

## Arrays and dynamic arrays
An **array** stores elements in contiguous memory for $O(1)$ direct index access. In CPython, a `list` is a dynamic array of object references. Indexing, updating, and end-appending or popping take $O(1)$ (amortized for append, since occasional resizing copies $O(n)$ items), while inserting or deleting at index $i$ shifts later references in $O(n - i)$ time.

Be careful with Python aliasing and copies: `b = a` binds a second name to the same list, and `a.copy()` or `a[:]` only makes a shallow $O(n)$ copy (nested mutable objects remain shared). Always initialize independent matrix rows with `[[0] * cols for _ in range(rows)]`, never `[[0] * cols] * rows`.

## Array reversal and rotation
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


**Rotate right by two - selected execution states**

| Operation | State |
| --- | --- |
| Next: if not a: | a = [1, 2, 3, 4, 5]; k = 2 |
| Next: a[left], a[right] = a[right], a[left] | left = 0; right = 4; a = [1, 2, 3, 4, 5] |
| Next: left += 1 | left = 1; right = 3; a = [5, 4, 3, 2, 1] |
| Next: while left < right: | left = 0; right = 1; a = [5, 4, 3, 2, 1] |
| Return None | left = 1; right = 0; a = [4, 5, 3, 2, 1] |
| Next: right -= 1 | left = 3; right = 4; a = [4, 5, 1, 2, 3] |
| Complete. Result: None | a = [4, 5, 1, 2, 3]; k = 2 |


## Subarrays, subsequences and subsets
Keep these three terms sharp: a **subarray** is contiguous, a **subsequence** preserves order while allowing gaps, and a **subset** cares only about membership without requiring order. An array of length $n$ has $\frac{n(n+1)}{2}$ nonempty subarrays and $2^n$ index-selected subsequences (though duplicate values can produce identical value sequences).

## Matrix traversal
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


**Spiral boundaries - selected execution states**

| Operation | State |
| --- | --- |
| Next: if not matrix or not matrix[0]: | matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]] |
| Next: for col in range(left, right + 1): | matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]; top = 0; bottom = 2; left = 0; right = 2; out = [1]; col = 0 |
| Next: out.append(matrix[row][right]) | matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]; top = 1; bottom = 2; left = 0; right = 2; out = [1, 2, 3]; col = 2; row = 1 |
| Next: for col in range(right, left - 1, -1): | matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]; top = 1; bottom = 2; left = 0; right = 1; out = [1, 2, 3, 6, 9, 8]; col = 1; row = 2 |
| Next: for row in range(bottom, top - 1, -1): | matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]; top = 1; bottom = 1; left = 0; right = 1; out = [1, 2, 3, 6, 9, 8, 7, 4]; col = 0; row = 1 |
| Next: for row in range(top, bottom + 1): | matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]; top = 2; bottom = 1; left = 1; right = 1; out = [1, 2, 3, 6, 9, 8, 7, 4, 5]; col = 1; row = 1 |
| Complete. Result: [1, 2, 3, 6, 9, 8, 7, 4, 5] | matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]; top = 2; bottom = 1; left = 1; right = 0; out = [1, 2, 3, 6, 9, 8, 7, 4, 5]; col = 1; row = 1 |


## Kadane's algorithm
**Kadane's algorithm** finds the maximum-sum nonempty contiguous subarray in $O(n)$ time and $O(1)$ space. At each element, choose the better of starting a fresh subarray at `x` or extending the best subarray ending at the previous position (`ending = max(x, ending + x)`), because no weaker suffix ending there could yield a larger extension. Initializing both `ending` and `best` to `a[0]` handles all-negative arrays cleanly.

```python
def kadane(a):
    if not a:
        raise ValueError('require a nonempty array')
    ending = best = a[0]
    for x in a[1:]:
        ending = max(x, ending + x)
        best = max(best, ending)
    return best

assert kadane([-2, 1, -3, 4, -1, 2, 1]) == 6
assert kadane([-5, -2]) == -2
```

Note that `a[1:]` above copies $O(n)$ elements temporarily; iterate with `for i in range(1, len(a)):` and `x = a[i]` for strict $O(1)$ auxiliary space. Only two scalars persist across iterations: `ending` tracks the best sum finishing at the current index, and `best` tracks the global maximum seen so far.

Two other classic $O(n)$, $O(1)$-space array patterns are worth knowing:

- **Boyer-Moore majority vote** cancels pairs of distinct elements to leave the sole candidate occurring more than $n/2$ times, then verifies that candidate in a second pass.
- **Cyclic placement** works when values lie in `1..n`: swap each value into its target slot `v - 1` to expose missing or duplicate entries directly.


**Extend or restart - selected execution states**

| Operation | State |
| --- | --- |
| Next: if not a: | a = [-2, 1, -3, 4, -1, 2, 1] |
| Next: best = max(best, ending) | a = [-2, 1, -3, 4, -1, 2, 1]; ending = 1; best = -2; x = 1 |
| Next: for x in a[1:]: | a = [-2, 1, -3, 4, -1, 2, 1]; ending = -2; best = 1; x = -3 |
| Next: ending = max(x, ending + x) | a = [-2, 1, -3, 4, -1, 2, 1]; ending = 4; best = 4; x = -1 |
| Next: best = max(best, ending) | a = [-2, 1, -3, 4, -1, 2, 1]; ending = 5; best = 4; x = 2 |
| Next: for x in a[1:]: | a = [-2, 1, -3, 4, -1, 2, 1]; ending = 6; best = 6; x = 1 |
| Complete. Result: 6 | a = [-2, 1, -3, 4, -1, 2, 1]; ending = 6; best = 6; x = 1 |


Sources: [Python lists](https://docs.python.org/3/tutorial/datastructures.html), [Maximum subarray](https://cp-algorithms.com/others/maximum_average_segment.html).

## Practice problems

- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) · LeetCode · Easy
- [Rotate Array](https://leetcode.com/problems/rotate-array/) · LeetCode · Medium
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) · LeetCode · Medium
- [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) · LeetCode · Medium
