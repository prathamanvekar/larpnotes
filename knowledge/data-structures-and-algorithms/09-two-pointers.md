# Two pointers

## Opposite-direction pointers
The **two-pointer technique** moves two indices through a sequence to avoid checking every pair. On a **sorted** array, if `a[left] + a[right]` is below `target`, shifting `right` left could only shrink the sum further, so advance `left` instead (and vice versa if the sum is too large). This finds a pair in $O(n)$ time and $O(1)$ space, excluding any sorting step.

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

Because this elimination rule depends on monotonicity, it requires sorted input and fails on arbitrary unsorted arrays (track original indices separately if a problem asks for them). In `3Sum` or `4Sum`, sort first and skip adjacent duplicate values after each match so unique tuples are produced without an extra set.

## Same-direction pointers
A **read pointer** scans the input while a **write pointer** extends the valid output prefix, handling in-place compaction, sorted deduplication, and partitioning. Because each pointer advances at most $n$ times, total work is $O(n)$ with $O(1)$ space.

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
**Fast and slow pointers** advance at different speeds (commonly 2 steps vs 1 step) to find a linked list's middle or detect cycles without a visited set; the linked-list chapter derives Floyd's algorithm and its cycle-entry phase. (A sliding window is another same-direction pattern, distinguished by maintaining a validity invariant across the entire active interval.)

Sources: [Two pointers](https://usaco.guide/silver/two-pointers).

## Practice problems

- [Is Subsequence](https://leetcode.com/problems/is-subsequence/) · LeetCode · Easy
- [Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · LeetCode · Medium
- [3Sum](https://leetcode.com/problems/3sum/) · LeetCode · Medium
