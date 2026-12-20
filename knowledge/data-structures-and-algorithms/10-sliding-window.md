# Sliding window

## Fixed-size windows
A **sliding window** maintains information about a contiguous interval. For a fixed window, add the incoming element and remove the outgoing element. Recomputing every sum takes O(nk); incremental updates take O(n) time and O(1) space.

```python
def max_window_sum(a, k):
    if not 1 <= k <= len(a):
        raise ValueError('require 1 <= k <= len(a)')
    total = sum(a[:k])
    best = total
    for right in range(k, len(a)):
        total += a[right] - a[right - k]
        best = max(best, total)
    return best

assert max_window_sum([2, 1, 5, 1, 3], 3) == 9
```

The initial slice costs O(k) temporary space in this Python version. Summing a[i] for i in range(k) avoids that allocation and gives O(1) auxiliary space.

## Variable-size windows
A variable window expands and shrinks according to a condition. For the longest substring without repeated characters, extend right, then remove left-side characters until the duplicate disappears. The set always represents exactly the current valid window. Each character enters and leaves at most once, so expected time is O(n), with O(k) space for k distinct characters.

```python
def longest_unique(s):
    present = set()
    left = best = 0
    for right, char in enumerate(s):
        while char in present:
            present.remove(s[left])
            left += 1
        present.add(char)
        best = max(best, right - left + 1)
    return best

assert longest_unique('abba') == 2 and longest_unique('') == 0
```


**Fixed window sum - selected execution states**

| Operation | State |
| --- | --- |
| Next: if not 1 <= k <= len(a): | a = [2, 1, 5, 1, 3]; k = 3 |
| Next: best = total | a = [2, 1, 5, 1, 3]; k = 3; total = 8 |
| Next: total += a[right] - a[right - k] | a = [2, 1, 5, 1, 3]; k = 3; total = 8; best = 8; right = 3 |
| Next: for right in range(k, len(a)): | a = [2, 1, 5, 1, 3]; k = 3; total = 7; best = 8; right = 3 |
| Next: best = max(best, total) | a = [2, 1, 5, 1, 3]; k = 3; total = 9; best = 8; right = 4 |
| Next: return best | a = [2, 1, 5, 1, 3]; k = 3; total = 9; best = 9; right = 4 |
| Complete. Result: 9 | a = [2, 1, 5, 1, 3]; k = 3; total = 9; best = 9; right = 4 |


## Recognizing valid window conditions
Use a window when the answer is contiguous and pointer movement can repair or extend a maintained condition. Positive-number sums support shrinking a window to find a minimum length reaching a target. Negative values break that simple monotonicity: adding can decrease a sum and removing can increase it. Use prefix sums with hashing or an ordered structure when that problem requires it. To count subarrays with **exact** $K$ distinct values (or an exact sum with nonnegative integers), compute `at_most(K) - at_most(K - 1)` because "at most K" is monotone whereas "exact K" is not. For window maxima, a monotonic deque avoids rescanning all k values.

Sources: [Sliding windows](https://usaco.guide/gold/sliding-window).

## Practice problems

- [Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/) · LeetCode · Medium
- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) · LeetCode · Medium
- [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/) · LeetCode · Hard
