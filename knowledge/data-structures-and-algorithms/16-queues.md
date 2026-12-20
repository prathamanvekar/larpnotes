# Queues

## FIFO and deques
A **queue** removes the earliest added item first: first in, first out. collections.deque supports append and popleft in O(1) time. list.pop(0) takes O(n), because the remaining references shift. A **deque** supports both ends, but access in its middle is O(n). It is not a replacement for an indexed array. Two stacks simulate a FIFO queue in **amortized $O(1)$** per operation: push onto `in_stack`, and move all elements to `out_stack` only when `out_stack` is empty so each item transfers at most once.

## Circular queues
A **circular queue** stores a fixed-capacity array with a head and size. The next insertion position is (head+size)%capacity. Increment head modulo capacity when removing. Tracking size distinguishes full from empty without wasting a slot. Each operation takes O(1); storage is O(capacity). Reject nonpositive capacity and define what happens on overflow.

```python
class CircularQueue:
    def __init__(self, capacity):
        if capacity <= 0:
            raise ValueError('positive capacity required')
        self.data = [None] * capacity
        self.head = self.size = 0

    def push(self, value):
        if self.size == len(self.data):
            raise OverflowError('queue full')
        self.data[(self.head + self.size) % len(self.data)] = value
        self.size += 1

    def pop(self):
        if not self.size:
            raise IndexError('queue empty')
        value = self.data[self.head]
        self.data[self.head] = None
        self.head = (self.head + 1) % len(self.data)
        self.size -= 1
        return value

q = CircularQueue(2)
q.push(4)
q.push(5)
assert q.pop() == 4
q.push(6)
assert q.pop() == 5 and q.pop() == 6
```

## Monotonic queues and window maxima
A **monotonic deque** keeps only candidates that can still become a window maximum. Expire old indices from the front. Remove smaller or equal values from the back before appending the new index. A newer equal value survives longer, so the older one is unnecessary. The front gives the maximum.

```python
from collections import deque

def window_max(a, k):
    if not 1 <= k <= len(a):
        raise ValueError('invalid window size')
    q, out = deque(), []
    for i, value in enumerate(a):
        while q and q[0] <= i - k:
            q.popleft()
        while q and a[q[-1]] <= value:
            q.pop()
        q.append(i)
        if i >= k - 1:
            out.append(a[q[0]])
    return out

assert window_max([1, 3, -1, -3, 5], 3) == [3, 3, 5]
```

Each index enters and leaves once. Time is O(n), auxiliary space O(k), plus O(n-k+1) output. This differs from a heap that may retain stale entries unless they are removed carefully.


**Expire and discard candidates - selected execution states**

| Operation | State |
| --- | --- |
| Next: if not 1 <= k <= len(a): | a = [1, 3, -1, -3, 5]; k = 3 |
| Next: for i, value in enumerate(a): | a = [1, 3, -1, -3, 5]; k = 3; q = [0]; out = []; i = 0; value = 1 |
| Next: for i, value in enumerate(a): | a = [1, 3, -1, -3, 5]; k = 3; q = [1]; out = []; i = 1; value = 3 |
| Next: while q and q[0] <= i - k: | a = [1, 3, -1, -3, 5]; k = 3; q = [1, 2]; out = [3]; i = 3; value = -3 |
| Next: q.popleft() | a = [1, 3, -1, -3, 5]; k = 3; q = [1, 2, 3]; out = [3, 3]; i = 4; value = 5 |
| Next: q.append(i) | a = [1, 3, -1, -3, 5]; k = 3; q = []; out = [3, 3]; i = 4; value = 5 |
| Complete. Result: [3, 3, 5] | a = [1, 3, -1, -3, 5]; k = 3; q = [4]; out = [3, 3, 5]; i = 4; value = 5 |


Sources: [Python deque](https://docs.python.org/3/library/collections.html#collections.deque), [Minimum queue](https://cp-algorithms.com/data_structures/stack_queue_modification.html).

## Practice problems

- [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) · LeetCode · Medium
- [Snakes and Ladders](https://leetcode.com/problems/snakes-and-ladders/) · LeetCode · Medium
- [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) · LeetCode · Hard
