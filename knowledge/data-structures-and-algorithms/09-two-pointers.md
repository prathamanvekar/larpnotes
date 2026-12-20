# Two pointers

## Opposite-direction pointers
**Two pointers** maintains two positions whose movement follows a useful invariant. On a sorted array, comparing the sum at opposite ends can discard one endpoint safely. A sum below the target cannot be fixed by moving the right endpoint left. Move the left endpoint right instead. This takes O(n) time and O(1) space, excluding sorting.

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

The sorting requirement matters. This direction rule is invalid on arbitrary unsorted input. Preserve original indices if the problem requires them. For `3Sum` or `4Sum`, sort first and skip adjacent duplicate values after recording a match so unique tuples emerge without an extra set.

## Same-direction pointers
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


**Opposite endpoints - selected execution states**

| Operation | State |
| --- | --- |
| Next: left, right = 0, len(a) - 1 | a = [1, 2, 4, 7]; target = 6 |
| Next: total = a[left] + a[right] | a = [1, 2, 4, 7]; target = 6; left = 0; right = 3 |
| Next: right -= 1 | a = [1, 2, 4, 7]; target = 6; left = 0; right = 3; total = 8 |
| Next: if total == target: | a = [1, 2, 4, 7]; target = 6; left = 0; right = 2; total = 5 |
| Next: while left < right: | a = [1, 2, 4, 7]; target = 6; left = 1; right = 2; total = 5 |
| Next: return left, right | a = [1, 2, 4, 7]; target = 6; left = 1; right = 2; total = 6 |
| Complete. Result: [1, 2] | a = [1, 2, 4, 7]; target = 6; left = 1; right = 2; total = 6 |


## Fast and slow pointers
Fast and slow pointers move at different rates through a sequence. They find a linked list's middle or detect a cycle without a visited set. The linked-list chapter derives Floyd's algorithm and its cycle-entry phase. A sliding window is another same-direction pattern, but it also maintains a condition over the entire interval.

Sources: [Two pointers](https://usaco.guide/silver/two-pointers).

## Practice problems

- [Is Subsequence](https://leetcode.com/problems/is-subsequence/) · LeetCode · Easy
- [Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · LeetCode · Medium
- [3Sum](https://leetcode.com/problems/3sum/) · LeetCode · Medium
