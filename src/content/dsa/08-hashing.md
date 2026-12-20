
### Hash maps, sets and hash functions
A **hash map** stores key-value pairs. A **hash set** stores unique keys. A hash function maps a key to a hash value. A table maps that hash to a bucket. Equal keys must have equal hashes, but equal hashes do not prove key equality. Tables compare keys when necessary.

Python dict and set require hashable keys. Immutable tuples are hashable only when their elements are hashable. Lists and dictionaries are not hashable. Do not mutate fields used by a custom key's hash or equality while it is stored.

### Collisions and separate chaining
A **collision** occurs when different keys map to the same bucket. **Separate chaining** stores a collection in each bucket. With a well-distributed hash and controlled load, operations take expected O(1). A chain containing all n keys gives O(n) worst-case search. Total storage is O(n+b) for b buckets.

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

### Open addressing and linear probing
**Open addressing** stores keys in the table itself. **Linear probing** checks successive slots after a collision, wrapping at the end. Search stops at a truly empty slot. Deletion needs a tombstone or repair. Replacing a removed key with an empty slot can hide later keys. Linear probing can cause **primary clustering** (long contiguous runs); **quadratic probing** reduces primary clustering but faces secondary clustering, and **double hashing** spreads probe sequences with a second hash. Keep spare slots and limit the load factor. In C++ or Java, `%` can yield negative indices, so normalize before indexing.

This teaching set accepts integer keys and uses key % capacity. It keeps load at most one half and has no deletion operation. The membership and insertion scans have expected constant cost with well-distributed keys, but O(n) worst-case cost. Resizing rehashes keys because their slot depends on capacity. It is not Python's dict implementation.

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

### Load factor and resizing
The **load factor** is stored items divided by bucket count. Growing and rehashing costs O(n), but geometric growth spreads this cost across updates. Hash-table updates are expected amortized O(1) under suitable assumptions. These expected bounds do not guarantee the worst-case cost. Python uses its own open-addressed dictionary design (preserving insertion order since Python 3.7 and randomizing string hashes per process to defend against hash-collision attacks). This chapter's linear-probing model is not a specification of CPython internals.

<!-- diagram:hashing -->

### Frequency counting and grouping
Frequency tables convert repeated searches into expected constant-time updates. Two Sum stores earlier values. Frequency counting stores multiplicities. Use a set when only presence matters. Counter and defaultdict are standard-library tools, not different asymptotic data structures.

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

Two Sum takes expected O(n) time and O(n) space. Check before insertion to avoid using the same index twice. For untrusted inputs, consider collision behavior and memory limits rather than assuming constant time unconditionally.

Sources: [Python mappings](https://docs.python.org/3/library/stdtypes.html#mapping-types-dict), [Counter and defaultdict](https://docs.python.org/3/library/collections.html).

### Practice problems: Hashing

- [Two Sum](https://leetcode.com/problems/two-sum/) · LeetCode · Easy
- [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) · LeetCode · Easy
- [Group Anagrams](https://leetcode.com/problems/group-anagrams/) · LeetCode · Medium
- [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) · LeetCode · Medium
