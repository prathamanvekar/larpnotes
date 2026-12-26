# Heaps

## Min-heaps, max-heaps and array representation
A **binary heap** is a complete binary tree maintaining a local order rule: in a **min-heap** every parent is no greater than its children (a **max-heap** reverses that). That puts the extreme value at the root without keeping the rest of the array sorted. Because the tree is complete, an array stores it compactly in $O(n)$ space: for 0-based index `i`, children live at `2i + 1` and `2i + 2`, and the parent lives at `(i - 1) // 2`.

## Heapify, insertion and removal
Insertion appends at the end and sifts upward, while removal moves the last item to the root and sifts downward (toward the smaller child in a min-heap); both take worst-case $O(\log n)$, and peeking the root takes $O(1)$. Bottom-up **heapify** sifts internal nodes in reverse order: because most nodes lie near the leaves, the weighted heights sum geometrically ($\sum_{h=0}^{\lfloor \log_2 n \rfloor} \lceil n / 2^{h+1} \rceil \cdot h = O(n)$), building the heap in **$O(n)$** time.


**Heap construction and extraction - selected execution states**

| Operation | State |
| --- | --- |
| Next: def sift(root, end): | a = [5, 1, 4, 2, 3] |
| Next: while 2 * root + 1 < end: | root = 4; end = 5; child = 4; a = [5, 3, 4, 2, 1] |
| Next: for i in range(len(a) // 2 - 1, -1, -1): | a = [5, 3, 4, 2, 1]; i = 0 |
| Next: while 2 * root + 1 < end: | root = 2; end = 4; child = 2; a = [4, 3, 1, 2, 5] |
| Next: while 2 * root + 1 < end: | root = 1; end = 3; child = 1; a = [3, 2, 1, 4, 5] |
| Next: while 2 * root + 1 < end: | root = 1; end = 2; child = 1; a = [2, 1, 3, 4, 5] |
| Complete. Result: [1, 2, 3, 4, 5] | a = [1, 2, 3, 4, 5]; i = 0; end = 1 |


## Python priority queues
A **priority queue** removes items by priority rather than arrival order. Python's `heapq` implements a min-heap over a list: negate priorities as `(-priority, value)` for max-priority order, and add a tie-breaking counter when payloads are not comparable. Arbitrary deletions or priority updates typically need an index map or lazy stale-entry checks.

## Top-K elements
Maintain a **min-heap** of the $k$ largest values seen so far, discarding any incoming item no larger than the root (the smallest retained value). This takes $O(n \log k)$ time for $k \ge 2$ ($O(n)$ for $k = 1$) and $O(k)$ space, plus $O(k \log k)$ to sort the final result. Heaps excel on streaming inputs and merging $k$ sorted lists in $O(N \log k)$, whereas for a static array in memory **Quickselect** finds the $k$-th item in expected $O(n)$.

```python
import heapq

def top_k(a, k):
    if not 0 <= k <= len(a):
        raise ValueError('invalid k')
    if k == 0:
        return []
    heap = []
    for value in a:
        if len(heap) < k:
            heapq.heappush(heap, value)
        elif value > heap[0]:
            heapq.heapreplace(heap, value)
    return sorted(heap, reverse=True)

assert top_k([5, 1, 7, 7, 2], 3) == [7, 7, 5]
```

## Running median
Split incoming values across a **max-heap** for the lower half and a **min-heap** for the upper half, keeping every lower value $\le$ every upper value and balancing their sizes so `lower` holds either the same count or one extra element. The median is `-lower[0]` when odd or the mean of both roots when even, giving $O(\log n)$ insertion, $O(1)$ query, and $O(n)$ total space.

```python
def running_medians(values):
    lower, upper, out = [], [], []
    for value in values:
        heapq.heappush(lower, -value)
        heapq.heappush(upper, -heapq.heappop(lower))
        if len(upper) > len(lower):
            heapq.heappush(lower, -heapq.heappop(upper))
        if len(lower) > len(upper):
            out.append(-lower[0])
        else:
            out.append((-lower[0] + upper[0]) / 2)
    return out

assert running_medians([5, 1, 8, 2]) == [5, 3, 5, 3.5]
```

Sources: [Python heapq](https://docs.python.org/3/library/heapq.html), [Heap visual references](https://visualgo.net/en/heap).

## Practice problems

- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) · LeetCode · Medium
- [Find K Pairs with Smallest Sums](https://leetcode.com/problems/find-k-pairs-with-smallest-sums/) · LeetCode · Medium
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) · LeetCode · Hard
