# Advanced data structures

## Segment trees: construction and combination
A **segment tree** stores aggregates over a binary decomposition of array intervals, merging children with any associative operation (plus its identity value for empty ranges; commutativity is unnecessary as long as left/right combine order is preserved). Building bottom up takes $O(n)$ time and space, and both point updates and range queries touch $O(\log n)$ nodes. (The half-open implementation below supports point replacement without lazy range updates.)

```python
class SegmentTree:
    def __init__(self, values):
        self.n = len(values)
        self.tree = [0] * self.n + list(values)
        for i in range(self.n - 1, 0, -1):
            self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1]

    def update(self, index, value):
        if not 0 <= index < self.n:
            raise IndexError('invalid index')
        index += self.n
        self.tree[index] = value
        while index > 1:
            index //= 2
            self.tree[index] = self.tree[2 * index] + self.tree[2 * index + 1]

    def query(self, left, right):
        if not 0 <= left <= right <= self.n:
            raise IndexError('invalid range')
        left += self.n
        right += self.n
        result = 0
        while left < right:
            if left & 1:
                result += self.tree[left]
                left += 1
            if right & 1:
                right -= 1
                result += self.tree[right]
            left //= 2
            right //= 2
        return result

st = SegmentTree([2, 1, 4, 3])
assert st.query(1, 4) == 8
st.update(2, 7)
assert st.query(1, 4) == 11
```


**Build bottom-up sums - selected execution states**

| Operation | State |
| --- | --- |
| Next: self.n = len(values) | values = [2, 1, 4, 3] |
| Next: self.tree = [0] * self.n + list(values) | values = [2, 1, 4, 3] |
| Next: self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1] | values = [2, 1, 4, 3]; i = 3; tree = [0, 0, 0, 0, 2, 1, 4, 3] |
| Next: self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1] | values = [2, 1, 4, 3]; i = 2; tree = [0, 0, 0, 7, 2, 1, 4, 3] |
| Next: self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1] | values = [2, 1, 4, 3]; i = 1; tree = [0, 0, 3, 7, 2, 1, 4, 3] |
| Return None | values = [2, 1, 4, 3]; i = 1; tree = [0, 10, 3, 7, 2, 1, 4, 3] |
| Complete. Result: {'tree': [0, 10, 3, 7, 2, 1, 4, 3]} | values = [2, 1, 4, 3]; i = 1; tree = [0, 10, 3, 7, 2, 1, 4, 3] |


## Fenwick trees and low bits
A **Fenwick tree (Binary Indexed Tree)** uses 1-based indexing where each slot stores a partial sum whose length equals its lowest set bit (`i & -i`). Prefix queries jump backward by subtracting `i & -i`, and point additions jump forward by adding `i & -i`. Both run in $O(\log n)$ time with $O(n)$ space (repeated-add construction takes $O(n \log n)$, though a linear $O(n)$ build also exists).

```python
class Fenwick:
    def __init__(self, n):
        self.tree = [0] * (n + 1)

    def add(self, index, delta):
        if not 0 <= index < len(self.tree) - 1:
            raise IndexError('invalid index')
        i = index + 1
        while i < len(self.tree):
            self.tree[i] += delta
            i += i & -i

    def prefix(self, end):
        if not 0 <= end < len(self.tree):
            raise IndexError('invalid prefix boundary')
        total = 0
        while end:
            total += self.tree[end]
            end -= end & -end
        return total

fw = Fenwick(4)
for i, value in enumerate([2, 1, 4, 3]):
    fw.add(i, value)
assert fw.prefix(4) - fw.prefix(1) == 8
```

## Segment tree vs Fenwick tree
Fenwick trees are shorter and lighter for prefix sums and point additions (range sums subtract two prefixes, so general queries require an invertible operation and point assignment needs the old value). Segment trees handle any associative query without needing an inverse, including range minimum; adding **lazy propagation** defers range updates at internal nodes so both range updates and queries run in $O(\log n)$. For **static** arrays with idempotent operations (`min`, `max`, `gcd`), a **Sparse Table** builds in $O(n \log n)$ and answers queries in **$O(1)$** (no updates allowed).

| Structure | Build | Point update | Range query | Best suited for |
| --- | --- | --- | --- | --- |
| Sparse Table | $O(n \log n)$ | Not supported | $O(1)$ | Static idempotent queries (`min`, `max`, `gcd`) |
| Fenwick (BIT) | $O(n \log n)$ ($O(n)$ alt) | $O(\log n)$ | $O(\log n)$ | Compact prefix sums and invertible ops |
| Segment Tree | $O(n)$ | $O(\log n)$ | $O(\log n)$ | Dynamic general associative ops (range updates with lazy) |


**Point additions and prefix query - selected execution states**

| Operation | State |
| --- | --- |
| Next: self.tree = [0] * (n + 1) | n = 4 |
| Next: while i < len(self.tree): | index = 0; delta = 2; i = 4; tree = [0, 2, 2, 0, 0] |
| Next: self.tree[i] += delta | index = 1; delta = 1; i = 4; tree = [0, 2, 3, 0, 2] |
| Next: i += i & -i | index = 2; delta = 4; i = 4; tree = [0, 2, 3, 4, 7] |
| Next: if not 0 <= index < len(self.tree) - 1: | index = 2; delta = 3; tree = [0, 2, 3, 4, 10] |
| Next: total = 0 | end = 3; tree = [0, 2, 3, 7, 13] |
| Complete. Result: 10 | end = 0; total = 10; tree = [0, 2, 3, 7, 13] |


Sources: [Segment tree](https://cp-algorithms.com/data_structures/segment_tree.html), [Fenwick tree](https://cp-algorithms.com/data_structures/fenwick.html).

## Practice problems

- [Range Sum Query - Immutable](https://leetcode.com/problems/range-sum-query-immutable/) · LeetCode · Easy
- [Range Sum Query - Mutable](https://leetcode.com/problems/range-sum-query-mutable/) · LeetCode · Medium
- [Count of Smaller Numbers After Self](https://leetcode.com/problems/count-of-smaller-numbers-after-self/) · LeetCode · Hard
