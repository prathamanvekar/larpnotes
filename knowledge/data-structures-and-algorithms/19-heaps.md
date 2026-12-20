# Heaps

## Min-heaps, max-heaps and array representation
A **binary heap** is a complete binary tree with a local order rule. A min-heap's parent is no greater than its children. A max-heap reverses that rule. The root is extreme, but the rest of the array is not sorted.

For zero-based index i, children are 2i+1 and 2i+2; the parent is (i-1)//2. Completeness allows compact array storage with O(n) total space.

## Heapify, insertion and removal
Insertion appends and sifts upward. Removal replaces the root with the final item and sifts downward toward the smaller child in a min-heap. Both take O(log n) worst-case time. Reading the root is O(1). Bottom-up **heapify** sifts internal nodes in reverse order. Most nodes lie near the leaves, so the weighted work forms a geometric sum ($\sum_{h=0}^{\lfloor \log_2 n \rfloor} \lceil n / 2^{h+1} \rceil \cdot h = O(n)$), making total construction $O(n)$.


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
A **priority queue** removes by priority rather than arrival time. heapq implements a min-heap over a list. Store (-priority,value) for a max-priority convention. A counter breaks ties when payloads are not mutually comparable. Arbitrary deletion or priority changes usually require an index map or lazy stale-entry checks.

## Top-K elements
Keep a min-heap of the largest k values seen. Its root is the smallest retained value. Discard a new value no larger than that root. This takes O(n log k) time for k≥2 (O(n) for k=1) and O(k) space. Sorting the retained output costs another O(k log k). Heaps fit streaming inputs and merging $k$ sorted lists in $O(N \log k)$; on a static array in memory, **Quickselect** finds the $k$-th element in $O(n)$ expected time.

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
Maintain a max-heap for the lower half and a min-heap for the upper half. Keep their sizes equal or let the lower half have one extra item. Also keep every lower value no greater than every upper value. The median is the lower root for odd size, or the mean of both roots for even size. Each insertion takes O(log n), each query O(1), total storage O(n).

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
