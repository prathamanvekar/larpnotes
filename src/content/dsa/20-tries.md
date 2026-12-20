
### Trie structure and insertion
A **trie** stores keys along character paths. A terminal marker distinguishes a complete word from a prefix. Inserting or searching a word of length L takes expected O(L) with dictionary child maps. Space is O(S) nodes for total inserted characters S, with additional dictionary overhead (fixed arrays like `[None] * 26` trade extra unused pointers for faster array indexing on small alphabets). Shared prefixes reduce duplicated paths; **compressed tries (radix/Patricia trees)** merge single-child chains to shrink memory further.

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

### Prefix matching and autocomplete
To autocomplete, walk the prefix, then traverse descendants and emit words at terminal nodes. Cost includes the prefix and visited output subtree, not only O(L). Sorted output requires ordered child traversal or an additional sort. Limit result count or store ranking metadata when the application needs only a few suggestions. Deletion removes the terminal marker and prunes nodes only when no word still uses their path.

<!-- diagram:trie -->

### Bitwise tries
A **bitwise trie** stores fixed-width integer keys one bit per level. For maximum XOR with x, prefer the opposite bit when that child exists. The most significant differing bit contributes more than all lower bits combined. This makes the greedy choice safe. Insertion and querying take O(w) time for width w, with O(nw) worst-case space. Choose a width covering every nonnegative input, or explicitly define a signed representation.

Sources: [Trie references](https://opendatastructures.org/ods-python/), [Python dictionaries](https://docs.python.org/3/library/stdtypes.html#mapping-types-dict).

### Practice problems: Tries

- [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) · LeetCode · Medium
- [Design Add and Search Words Data Structure](https://leetcode.com/problems/design-add-and-search-words-data-structure/) · LeetCode · Medium
- [Word Search II](https://leetcode.com/problems/word-search-ii/) · LeetCode · Hard
