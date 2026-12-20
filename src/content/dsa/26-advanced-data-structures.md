
### Segment trees: construction and combination
A **segment tree** stores an aggregate for each interval in a binary decomposition. A node combines its two children with an associative operation, such as sum or minimum. The operation's identity value represents an empty interval. The operation does not have to be commutative. However, the query must combine results in the correct order.

Building bottom-up takes O(n) time and O(n) space. A point update changes O(log n) ancestors. A range query combines O(log n) boundary nodes. This implementation uses half-open ranges and point replacement. It does not implement lazy range updates.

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

<!-- diagram:segment-tree -->

### Fenwick trees and low bits
A **Fenwick tree**, or Binary Indexed Tree, stores sums over ranges whose lengths equal the index's lowest set bit. Internal indices are one-based. For a prefix query, subtract i & -i to move to an earlier disjoint range. For a point addition, add i & -i to visit containing ranges. Both operations take O(log n), with O(n) storage. Repeated-add construction takes O(n log n). Specialized linear construction also exists.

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

<!-- diagram:fenwick -->

### Segment tree vs Fenwick tree
Fenwick trees are compact and simple for prefix sums and point additions. A range sum subtracts two prefixes. Converting a point assignment to an addition requires its old value. General range queries need an invertible operation for prefix subtraction. A segment tree supports a wider range of associative operations, including range minimum, without such an inverse. **Lazy propagation** defers range updates at internal nodes and pushes them down only when accessed, keeping both range updates and range queries $O(\log n)$ (outside this implementation's contract). For **static** arrays with idempotent operations (`min`, `max`, `gcd`), a **Sparse Table** builds in $O(n \log n)$ and answers range queries in **$O(1)$** with no updates allowed.

| Structure | Build | Point update | Range query | Best suited for |
| --- | --- | --- | --- | --- |
| Sparse Table | $O(n \log n)$ | Not supported | $O(1)$ | Static idempotent queries (`min`, `max`, `gcd`) |
| Fenwick (BIT) | $O(n \log n)$ ($O(n)$ alt) | $O(\log n)$ | $O(\log n)$ | Compact prefix sums and invertible ops |
| Segment Tree | $O(n)$ | $O(\log n)$ | $O(\log n)$ | Dynamic general associative ops (range updates with lazy) |

Sources: [Segment tree](https://cp-algorithms.com/data_structures/segment_tree.html), [Fenwick tree](https://cp-algorithms.com/data_structures/fenwick.html).

### Practice problems: Advanced data structures

- [Range Sum Query - Immutable](https://leetcode.com/problems/range-sum-query-immutable/) · LeetCode · Easy
- [Range Sum Query - Mutable](https://leetcode.com/problems/range-sum-query-mutable/) · LeetCode · Medium
- [Count of Smaller Numbers After Self](https://leetcode.com/problems/count-of-smaller-numbers-after-self/) · LeetCode · Hard
