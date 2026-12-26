# Tries

## Trie structure and insertion
A **trie** stores strings along character paths, marking complete words with a terminal flag so prefixes remain distinct from full words. With dictionary child maps, insert and search take expected $O(L)$ time for word length $L$ and $O(S)$ nodes for $S$ total characters (fixed arrays like `[None] * 26` swap unused pointers for faster indexing on small alphabets). Shared prefixes compress common paths, and **compressed tries (radix/Patricia trees)** collapse single-child chains to save even more memory.

```python
class Trie:
    END = object()

    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for char in word:
            node = node.setdefault(char, {})
        node[self.END] = True

    def walk(self, prefix):
        node = self.root
        for char in prefix:
            if char not in node:
                return None
            node = node[char]
        return node

    def search(self, word):
        node = self.walk(word)
        return node is not None and self.END in node

    def starts_with(self, prefix):
        return self.walk(prefix) is not None

t = Trie()
t.insert('cat')
t.insert('car')
assert t.starts_with('ca') and not t.search('ca') and t.search('cat')
```

## Prefix matching and autocomplete
To autocomplete, walk the prefix and DFS its descendant subtree to collect terminal words; total cost includes both the prefix and the visited subtree (not just $O(L)$), and sorted output needs ordered traversal or sorting. Cap output size or store ranking metadata when only top suggestions are needed. Deletion clears the terminal flag and prunes unused nodes only when no other word shares their path.


**Insert words, then search car - selected execution states**

| Operation | State |
| --- | --- |
| Next: self.root = {} | Initial state before local values are assigned. |
| Next: node = node.setdefault(char, {}) | word = "cat"; node = {}; char = "t"; root = {"c": {"a": {}}} |
| Next: node = node.setdefault(char, {}) | word = "car"; node = {"a": {"t": {"$terminal": true}}}; char = "a"; root = {"c": {"a": {"t": {"$terminal": true}}}} |
| Next: node = node.setdefault(char, {}) | word = "dog"; node = {"c": {"a": {"t": {"$terminal": true}, "r": {"$terminal": true}}}}; char = "d"; root = {"c": {"a": {"t": {"$terminal": true}, "r": {"$terminal": true}}}} |
| Next: node = self.walk(word) | word = "car"; root = {"c": {"a": {"t": {"$terminal": true}, "r": {"$terminal": true}}}, "d": {"o": {"g": {"$terminal": true}}}} |
| Next: for char in prefix: | prefix = "car"; node = {"t": {"$terminal": true}, "r": {"$terminal": true}}; char = "a"; root = {"c": {"a": {"t": {"$terminal": true}, "r": {"$terminal": true}}}, "d": {"o": {"g": {"$terminal": true}}}} |
| Complete. Result: True | word = "car"; node = {"$terminal": true}; root = {"c": {"a": {"t": {"$terminal": true}, "r": {"$terminal": true}}}, "d": {"o": {"g": {"$terminal": true}}}} |


## Bitwise tries
A **bitwise trie** stores fixed-width integers one bit per level from most significant to least significant. To maximize XOR with `x`, greedily choose the opposite bit branch whenever it exists, because the highest differing bit outweighs all lower bits combined. Both insert and query take $O(w)$ time for bit width $w$ and $O(nw)$ worst-case space (pick `w` wide enough for all nonnegative inputs, or define signed handling explicitly).

Sources: [Trie references](https://opendatastructures.org/ods-python/), [Python dictionaries](https://docs.python.org/3/library/stdtypes.html#mapping-types-dict).

## Practice problems

- [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) · LeetCode · Medium
- [Design Add and Search Words Data Structure](https://leetcode.com/problems/design-add-and-search-words-data-structure/) · LeetCode · Medium
- [Word Search II](https://leetcode.com/problems/word-search-ii/) · LeetCode · Hard
