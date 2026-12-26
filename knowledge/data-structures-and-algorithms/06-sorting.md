# Sorting

## Stability, in-place work and comparison costs
A **stable sort** preserves the original relative order of equal keys, which is essential when sorting records by multiple fields. An **in-place sort** uses $O(1)$ extra data storage (note that recursion can still consume stack space). Any comparison-based sort requires $\Omega(n \log n)$ comparisons in the worst case; non-comparison algorithms like counting and radix sort bypass that bound by exploiting key structure.

## Bubble sort
**Bubble sort** repeatedly swaps adjacent out-of-order elements so each pass floats the largest remaining item to the end. It is stable (when equal keys are not swapped), runs in $O(1)$ space, and takes $O(n^2)$ average/worst time, improving to $O(n)$ best case with an early-exit flag.

```python
def bubble_sort(a):
    for end in range(len(a) - 1, 0, -1):
        changed = False
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                changed = True
        if not changed:
            break
    return a
```

## Selection sort
**Selection sort** finds the minimum remaining item and swaps it into the next prefix position. It always performs $O(n^2)$ comparisons in $O(1)$ space and is normally unstable, though it performs only $O(n)$ swaps.

```python
def selection_sort(a):
    for i in range(len(a)):
        smallest = i
        for j in range(i + 1, len(a)):
            if a[j] < a[smallest]:
                smallest = j
        a[i], a[smallest] = a[smallest], a[i]
    return a
```

## Insertion sort
**Insertion sort** grows a sorted prefix by shifting strictly larger elements right to insert the next key. Shifting only strictly larger values keeps it stable in $O(1)$ space, with $O(n)$ best-case time and $O(n^2)$ average/worst time, making it ideal for small or nearly sorted arrays.

```python
def insertion_sort(a):
    for i in range(1, len(a)):
        value = a[i]
        j = i - 1
        while j >= 0 and a[j] > value:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = value
    return a
```

## Merge sort
**Merge sort** divides the array in half recursively and merges the sorted halves with two pointers. Because each of the $O(\log n)$ recursion levels merges $O(n)$ elements, time is guaranteed $O(n \log n)$ in every case, using $O(n)$ auxiliary array space plus $O(\log n)$ stack depth. Taking from the left half on ties keeps the sort stable.

```python
def merge_sort(a):
    if len(a) < 2:
        return a.copy()
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result
```

## Quick sort
**Quick sort** partitions elements around a pivot and recursively sorts both sides. Random pivot selection yields expected $O(n \log n)$ time and $O(\log n)$ stack space on distinct keys, though the worst case remains $O(n^2)$ time and $O(n)$ stack depth. Notice that this unstable two-way Lomuto partition always degrades to $\Theta(n^2)$ on all-equal keys regardless of pivot choice; **Dutch National Flag** (three-way) partitioning splits into `< pivot`, `== pivot`, and `> pivot` so duplicates are grouped once and skipped. When you only need the $k$-th smallest or largest item, **Quickselect** recurses into just one side for expected $O(n)$ time (still $O(n^2)$ worst case).

```python
from random import randrange

def quick_sort(a):
    def sort(lo, hi):
        if lo >= hi:
            return
        pick = randrange(lo, hi + 1)
        a[pick], a[hi] = a[hi], a[pick]
        pivot = a[hi]
        boundary = lo
        for j in range(lo, hi):
            if a[j] < pivot:
                a[boundary], a[j] = a[j], a[boundary]
                boundary += 1
        a[boundary], a[hi] = a[hi], a[boundary]
        sort(lo, boundary - 1)
        sort(boundary + 1, hi)
    sort(0, len(a) - 1)
    return a
```

## Heap sort
**Heap sort** builds a max-heap bottom up in **$O(n)$** time (not $O(n \log n)$) and repeatedly extracts the maximum to the end of the array, restoring the heap in $O(\log n)$ per removal. With iterative sifting, it achieves guaranteed $O(n \log n)$ time in all cases with $O(1)$ extra space, though it is unstable.

```python
def heap_sort(a):
    def sift(root, end):
        while 2 * root + 1 < end:
            child = 2 * root + 1
            if child + 1 < end and a[child + 1] > a[child]:
                child += 1
            if a[root] >= a[child]:
                break
            a[root], a[child] = a[child], a[root]
            root = child
    for i in range(len(a) // 2 - 1, -1, -1):
        sift(i, len(a))
    for end in range(len(a) - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift(0, end)
    return a
```


**Bubble Sort - selected execution states**

| Operation | State |
| --- | --- |
| Next: for end in range(len(a) - 1, 0, -1): | a = [5, 1, 4, 2, 3] |
| Next: if a[j] > a[j + 1]: | a = [1, 5, 4, 2, 3]; end = 4; changed = true; j = 1 |
| Next: if a[j] > a[j + 1]: | a = [1, 4, 2, 5, 3]; end = 4; changed = true; j = 3 |
| Next: if a[j] > a[j + 1]: | a = [1, 4, 2, 3, 5]; end = 3; changed = false; j = 0 |
| Next: a[j], a[j + 1] = a[j + 1], a[j] | a = [1, 2, 4, 3, 5]; end = 3; changed = true; j = 2 |
| Next: for j in range(end): | a = [1, 2, 3, 4, 5]; end = 2; changed = false; j = 0 |
| Complete. Result: [1, 2, 3, 4, 5] | a = [1, 2, 3, 4, 5]; end = 2; changed = false; j = 1 |


## Counting sort
**Counting sort** tallies occurrences of integer keys in $[0, k]$ and converts counts into prefix sums that give each element's final slot in $O(n + k)$ time and space (impractical when $k$ is huge). Walking the input backward while decrementing counts preserves stability.

```python
def counting_sort(a):
    if not a:
        return []
    if min(a) < 0:
        raise ValueError('require nonnegative integer keys')
    count = [0] * (max(a) + 1)
    for x in a:
        count[x] += 1
    for i in range(1, len(count)):
        count[i] += count[i - 1]
    out = [0] * len(a)
    for x in reversed(a):
        count[x] -= 1
        out[count[x]] = x
    return out
```

## Radix sort
**LSD radix sort** stably sorts nonnegative integers one digit at a time from least to most significant, so each pass preserves tie ordering from earlier digits. For $d$ digits in base $b$, it takes $O(d(n + b))$ time and $O(n + b)$ extra space; signed integers require separate handling.

```python
def radix_sort(a):
    if any(x < 0 for x in a):
        raise ValueError('require nonnegative integers')
    out = a.copy()
    place = 1
    maximum = max(a, default=0)
    while maximum // place:
        buckets = [[] for _ in range(10)]
        for x in out:
            buckets[x // place % 10].append(x)
        out = [x for bucket in buckets for x in bucket]
        place *= 10
    return out

for sort in (bubble_sort, selection_sort, insertion_sort, merge_sort,
             quick_sort, heap_sort, counting_sort, radix_sort):
    assert sort([5, 1, 3, 1, 0]) == [0, 1, 1, 3, 5]
    assert sort([]) == []
```

## Practical comparison and Python sorting
Bubble, selection, and insertion sorts fit learning or tiny inputs (insertion sort also shines on nearly sorted data). Merge sort guarantees $O(n \log n)$ and stability at $O(n)$ space, quick sort offers low-overhead average speed when pivot choice and stack depth are managed, and heap sort guarantees $O(n \log n)$ in $O(1)$ space. Counting and radix sorts shine on bounded integers, while **bucket sort** spreads roughly uniform floats into buckets and sorts each locally for expected $O(n)$ time.

| Sort | Best | Average | Worst | Extra space | Stable? |
| --- | --- | --- | --- | --- | --- |
| Bubble (early exit) | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Yes |
| Selection | $O(n^2)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | No |
| Insertion | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Yes |
| Merge | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | Yes |
| Quick (random pivot) | $O(n \log n)$ | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ avg | No |
| Heap | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(1)$ | No |
| Counting | $O(n + k)$ | $O(n + k)$ | $O(n + k)$ | $O(n + k)$ | Yes |
| Radix (LSD) | $O(d(n + b))$ | $O(d(n + b))$ | $O(d(n + b))$ | $O(n + b)$ | Yes |

Python's `list.sort()` (in-place) and `sorted()` (returning a new list) are both stable and use **Timsort**, an adaptive hybrid of natural-run merge sort and insertion sort ($O(n)$ best case on sorted runs, $O(n \log n)$ worst case, $O(n)$ auxiliary space). Pass `key=` to extract sort keys cleanly rather than assuming Python uses quick sort.

Sources: [Python sorting](https://docs.python.org/3/howto/sorting.html), [Sorting visual references](https://visualgo.net/en/sorting).

## Practice problems

- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) · LeetCode · Easy
- [Sort List](https://leetcode.com/problems/sort-list/) · LeetCode · Medium
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) · LeetCode · Medium
