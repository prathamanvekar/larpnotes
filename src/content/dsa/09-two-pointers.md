
### Opposite-direction pointers
The **two-pointer technique** uses two positions in a sequence to narrow the search without checking every pair. On a sorted array, comparing the sum at opposite ends can discard one endpoint safely. If the sum is below the target, moving the right endpoint left cannot increase it enough. Move the left endpoint right instead. This takes O(n) time and O(1) space, excluding sorting.

```python
def sorted_pair(a, target):
    left, right = 0, len(a) - 1
    while left < right:
        total = a[left] + a[right]
        if total == target:
            return left, right
        if total < target:
            left += 1
        else:
            right -= 1
    return None

assert sorted_pair([1, 2, 4, 7], 6) == (1, 2)
```

The input must be sorted for this method. This movement rule requires sorted input. It is not valid for an arbitrary unsorted array. Preserve original indices if the problem requires them. For `3Sum` or `4Sum`, sort first and skip adjacent duplicate values after finding a match so unique tuples are emitted without an extra set.

### Same-direction pointers
A read pointer scans input while a write pointer maintains a valid output prefix. This supports compaction, duplicate removal in sorted data and partitioning. Each pointer advances at most n times, giving O(n) time and O(1) space.

```python
def compact_nonzero(a):
    write = 0
    for read in range(len(a)):
        if a[read] != 0:
            a[write] = a[read]
            write += 1
    for i in range(write, len(a)):
        a[i] = 0
    return write

a = [0, 2, 0, 3]
assert compact_nonzero(a) == 2 and a == [2, 3, 0, 0]
```

<!-- diagram:two-pointers -->

### Fast and slow pointers
Fast and slow pointers move at different rates through a sequence. They find a linked list's middle or detect a cycle without a visited set. The linked-list chapter derives Floyd's algorithm and its cycle-entry phase. A sliding window is another same-direction pattern, but it also maintains a condition over the entire interval.

Sources: [Two pointers](https://usaco.guide/silver/two-pointers).

### Practice problems: Two pointers

- [Is Subsequence](https://leetcode.com/problems/is-subsequence/) · LeetCode · Easy
- [Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · LeetCode · Medium
- [3Sum](https://leetcode.com/problems/3sum/) · LeetCode · Medium
