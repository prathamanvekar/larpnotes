
### Stability, in-place work and comparison costs
A **stable sort** keeps equal keys in their original relative order. This matters when sorting records by several fields. An **in-place sort** uses constant extra data storage. However, recursive calls can still require stack space. Comparison sorting needs Ω(n log n) comparisons in its general worst case. Counting and radix sorts use additional assumptions about keys.

### Bubble sort
**Bubble sort** exchanges neighboring elements when they are in the wrong order. Each pass places the largest remaining value at the end. It is stable when equal keys are not exchanged. An early-exit check gives O(n) best-case time. Average and worst cases take O(n²). Space is O(1).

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

### Selection sort
**Selection sort** selects the smallest remaining value and exchanges it into the next output position. It uses O(n²) comparisons in all cases and O(1) space. The usual exchange implementation is unstable, but uses only O(n) swaps.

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

### Insertion sort
**Insertion sort** inserts each item into a sorted prefix by shifting larger items. Insertion sort is useful for small or nearly sorted arrays. Best-case time is O(n). Average and worst cases take O(n²). Space is O(1). Shifting only strictly larger keys makes it stable.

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

### Merge sort
**Merge sort** sorts two halves, then merges them using two pointers. Each recursion level processes O(n) elements. There are O(log n) levels. Time is O(n log n) in all cases. This implementation needs O(n) peak extra storage, plus O(log n) stack depth. When values are equal, take the left value first. This keeps the sort stable.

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

### Quick sort
**Quick sort** partitions around a pivot, then sorts the two sides. Partitioning puts the pivot in a position consistent with the final order. For distinct keys, random pivot selection gives expected O(n log n) time. Worst-case time remains O(n²). With all-equal keys, this two-way partition always takes Θ(n²), regardless of pivot randomness. This Lomuto implementation is unstable. Its expected recursion space is O(log n), with O(n) worst-case depth. Many equal values can produce bad partitions. **Dutch National Flag** (three-way) partitioning splits elements into `< pivot`, `== pivot` and `> pivot` so equal keys are grouped once and never recursed on. For finding just the $k$-th smallest/largest element, **Quickselect** recurses into only one side: expected $O(n)$ time, worst-case $O(n^2)$.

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

### Heap sort
**Heap sort** builds a max-heap, then repeatedly moves its root to the output end. Restoring the reduced heap takes O(log n) per removal. Bottom-up construction takes O(n) time. It does not require O(n log n) time. Total time is O(n log n) in all cases, with O(1) extra space for iterative sifting. It is unstable.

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

### Counting sort
**Counting sort** counts each integer key in a bounded range. Prefix counts determine output positions that preserve the order of equal keys. For n keys in [0,k], time and extra space are O(n+k). Counting sort is unsuitable when the key range is too large. This stable implementation traverses input backward while consuming end positions.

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

### Radix sort
**LSD radix sort** stably sorts by each digit, starting with the least significant digit. A stable digit sort keeps the order established by earlier digit sorts. For d digits in base b, time is O(d(n+b)) and extra space O(n+b). This version accepts nonnegative integers. Signed values need separate handling.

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

### Practical comparison and Python sorting
Bubble, selection and insertion sorts are mainly useful for learning or small inputs. Merge sort guarantees predictable time and stability. Quick sort can be fast but needs a pivot and stack strategy. Heap sort bounds time without a linear buffer. Counting and radix sorts exploit restricted keys. **Bucket sort** distributes roughly uniform floats into buckets and sorts each locally for expected $O(n)$ time.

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

Python list.sort() mutates and sorted() returns a new list. Both are stable and use **Timsort**, an adaptive merge-based algorithm combining natural-run merging with insertion sort. Worst-case time is O(n log n), best case O(n) on suitable runs, and worst-case auxiliary space O(n). Use key= to sort records without writing a comparator. Do not assume Python's built-in sort is quick sort.

<!-- diagram:sorting -->

Sources: [Python sorting](https://docs.python.org/3/howto/sorting.html), [Sorting visual references](https://visualgo.net/en/sorting).

### Practice problems: Sorting

- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) · LeetCode · Easy
- [Sort List](https://leetcode.com/problems/sort-list/) · LeetCode · Medium
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) · LeetCode · Medium
