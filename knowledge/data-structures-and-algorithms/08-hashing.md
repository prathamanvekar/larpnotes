# Hashing

## Hash maps, sets and hash functions
A **hash map** stores key-value pairs and a **hash set** stores unique keys. A hash function maps each key to an integer bucket index; equal keys *must* produce equal hashes, though equal hashes can collide, so the table compares keys directly when needed.

Python's `dict` and `set` accept only hashable keys. Tuples are hashable only when every element is hashable, lists and dicts are never hashable, and you must not mutate any field used by a custom key's `__hash__` or `__eq__` while it lives in the table.

## Collisions and separate chaining
A **collision** happens when two distinct keys map to the same bucket. **Separate chaining** keeps a small list or collection inside each bucket, giving expected $O(1)$ operations under a good hash and bounded load factor. Worst-case search degrades to $O(n)$ if all keys collide into one bucket, with $O(n + b)$ storage for $b$ buckets.

```python
def chained_buckets(keys, capacity=4):
    buckets = [[] for _ in range(capacity)]
    for key in keys:
        bucket = key % capacity
        if key not in buckets[bucket]:
            buckets[bucket].append(key)
    return buckets

assert chained_buckets([1, 5, 9])[1] == [1, 5, 9]
```

## Open addressing and linear probing
**Open addressing** stores every entry directly inside the table array. On a collision, **linear probing** scans forward slot by slot (wrapping around) until finding the key or a truly empty slot; deletion cannot simply clear a slot to empty without breaking later probes, so it requires a tombstone or re-insertion repair. Linear probing suffers from **primary clustering** (long occupied runs), whereas **quadratic probing** avoids primary clustering (still leaving secondary clustering) and **double hashing** spreads probe steps with a second hash. Keep spare capacity to cap the load factor, and normalize `%` results in C++ or Java so negative hashes never index out of bounds.

The minimal teaching set below accepts integer keys, keeps load at most `0.5`, omits deletion, and rehashes when resizing because slot indices depend on capacity. Operations are expected $O(1)$ and worst-case $O(n)$. (This is a learning model, not CPython's `dict` internals.)

```python
class LinearSet:
    def __init__(self):
        self.table = [None] * 4
        self.used = 0

    def add(self, key):
        if key in self:
            return
        if (self.used + 1) * 2 > len(self.table):
            old = self.table
            self.table = [None] * (2 * len(old))
            self.used = 0
            for saved in old:
                if saved is not None:
                    self.add(saved)
        index = key % len(self.table)
        while self.table[index] is not None:
            index = (index + 1) % len(self.table)
        self.table[index] = key
        self.used += 1

    def __contains__(self, key):
        index = key % len(self.table)
        while self.table[index] is not None:
            if self.table[index] == key:
                return True
            index = (index + 1) % len(self.table)
        return False

table = LinearSet()
for key in [1, 5, 9]:
    table.add(key)
assert 9 in table and 2 not in table and len(table.table) == 8
```

## Load factor and resizing
The **load factor** is stored items divided by bucket count. Growing and rehashing costs $O(n)$, yet geometric resizing spreads that work so updates remain expected $O(1)$ amortized (never guaranteed worst-case $O(1)$). CPython's `dict` uses its own open-addressed design that preserves insertion order (since Python 3.7) and randomizes string hashes per process to defend against hash-collision attacks.


**Two Sum: earlier keys - selected execution states**

| Operation | State |
| --- | --- |
| Next: seen = {} | a = [2, 7, 11, 15]; target = 9 |
| Next: for i, value in enumerate(a): | a = [2, 7, 11, 15]; target = 9; seen = {} |
| Next: if other in seen: | a = [2, 7, 11, 15]; target = 9; seen = {}; i = 0; value = 2; other = 7 |
| Next: for i, value in enumerate(a): | a = [2, 7, 11, 15]; target = 9; seen = {"2": 0}; i = 0; value = 2; other = 7 |
| Next: if other in seen: | a = [2, 7, 11, 15]; target = 9; seen = {"2": 0}; i = 1; value = 7; other = 2 |
| Return [0, 1] | a = [2, 7, 11, 15]; target = 9; seen = {"2": 0}; i = 1; value = 7; other = 2 |
| Complete. Result: [0, 1] | a = [2, 7, 11, 15]; target = 9; seen = {"2": 0}; i = 1; value = 7; other = 2 |


## Frequency counting and grouping
Hash tables turn repeated linear scans into expected $O(1)$ lookups. Use a **set** for presence checks, a **dict** to map values to earlier indices (as in Two Sum) or group items, and **`Counter`** to track multiplicities (`Counter` and `defaultdict` share the same asymptotic profile).

```python
from collections import Counter, defaultdict

def two_sum(a, target):
    seen = {}
    for i, value in enumerate(a):
        other = target - value
        if other in seen:
            return seen[other], i
        seen[value] = i
    return None

def groups_by_first(words):
    groups = defaultdict(list)
    for word in words:
        groups[word[:1]].append(word)
    return dict(groups)

assert two_sum([3, 3], 6) == (0, 1)
assert Counter('abaca')['a'] == 3
assert groups_by_first(['ant', 'ape', 'bee'])['a'] == ['ant', 'ape']
```

Two Sum runs in expected $O(n)$ time and $O(n)$ space; always check for the complement before inserting the current value so you never pair an index with itself. On untrusted inputs, keep worst-case hash collisions and memory growth in mind.

**Separate chaining: 1,5,9 collide - selected execution states**

| Operation | State |
| --- | --- |
| Next: buckets = [[] for _ in range(capacity)] | keys = [1, 5, 9]; capacity = 4 |
| Next: buckets[bucket].append(key) | keys = [1, 5, 9]; capacity = 4; buckets = [[], [1], [], []]; key = 5; bucket = 1 |
| Complete. Result: [[], [1, 5, 9], [], []] | keys = [1, 5, 9]; capacity = 4; buckets = [[], [1, 5, 9], [], []]; key = 9; bucket = 1 |

**Linear probing and doubling capacity - selected execution states**

| Operation | State |
| --- | --- |
| Next: self.table = [None] * 4 | Initial state before local values are assigned. |
| Next: for saved in old: | key = 9; old = [null, 1, 5, null]; saved = null; table = [null, null, null, null, null, null, null, null]; used = 0 |
| Complete. Result: True | key = 9; index = 2; table = [null, 1, 9, null, null, 5, null, null]; used = 3 |

Sources: [Python mappings](https://docs.python.org/3/library/stdtypes.html#mapping-types-dict), [Counter and defaultdict](https://docs.python.org/3/library/collections.html).

## Practice problems

- [Two Sum](https://leetcode.com/problems/two-sum/) · LeetCode · Easy
- [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) · LeetCode · Easy
- [Group Anagrams](https://leetcode.com/problems/group-anagrams/) · LeetCode · Medium
- [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) · LeetCode · Medium
