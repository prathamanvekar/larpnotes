# Arrays and matrices

## Arrays and dynamic arrays
An **array** stores indexed elements. A Python list is a dynamic array of object references. Index access and replacement take O(1). Traversal takes O(n). Insertion or deletion at index i shifts later references, taking O(n-i) time. Append is O(1) amortized; capacity growth can make one append O(n). Removing the final element is O(1).

Assignment b=a shares the same list. a.copy() and a[:] make shallow copies in O(n): nested mutable objects remain shared. Never initialize independent matrix rows with [[0]*cols]*rows. Use [[0]*cols for _ in range(rows)].

## Array reversal and rotation
Reversal exchanges opposite positions. It takes O(n) time and O(1) space. Reversing the whole array, then its two parts rotates right by k. Normalize k modulo n and handle an empty array first.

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
A **subarray** is contiguous. A **subsequence** preserves order but can skip elements. A **subset** selects elements without requiring their original order. There are n(n+1)/2 nonempty subarrays and 2ⁿ index-selected subsequences. Duplicate values can make several selections produce the same value sequence.

## Matrix traversal
A rectangular matrix has r rows and c columns. Visiting every cell takes O(rc). Row-major traversal visits each row from left to right. Spiral traversal maintains top, bottom, left and right boundaries. Shrink a boundary after visiting it and recheck bounds before the opposite edge. This prevents duplicates in single-row and single-column cases. Transposing swaps row and column indices (in place only for square matrices; rectangular inputs need a new c×r matrix); rotating a square matrix clockwise can transpose then reverse each row.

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
**Kadane's algorithm** finds a maximum-sum nonempty contiguous subarray. At each element, either extend the best subarray ending at the previous element or start again. No other previous subarray can improve that choice. Time is O(n), with O(1) extra space. Initializing from the first value handles all-negative arrays.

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

The slice a[1:] above uses O(n) temporary space in Python. For a strict O(1) auxiliary implementation, replace that loop with for i in range(1,len(a)) and set x=a[i]. The algorithmic recurrence itself needs only two scalar values. Two additional $O(n)$, $O(1)$-space array patterns are **Boyer-Moore majority vote** (pair off distinct elements to isolate the sole candidate appearing more than $n/2$ times, then verify in a second pass) and **cyclic placement** for values in `1..n` (swap each value into target index `v - 1` to expose missing or duplicate entries).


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
