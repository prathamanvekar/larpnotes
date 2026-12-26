# Sliding window

## Fixed-size windows
A **sliding window** tracks state across a contiguous interval without recomputing from scratch. For a fixed window of size `k`, add the incoming element and subtract the outgoing one, cutting runtime from $O(nk)$ to $O(n)$ time and $O(1)$ space.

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

Note that `sum(a[:k])` allocates a temporary $O(k)$ slice in Python; summing over `range(k)` directly keeps auxiliary space strictly $O(1)$.

## Variable-size windows
A **variable-size window** expands its right edge and shrinks its left edge to restore a validity condition. In longest-unique-substring, whenever `s[right]` already appears in the set, pop characters from the left until the duplicate clears so the set always holds the exact current valid window. Because each character enters and leaves at most once, expected runtime is $O(n)$ with $O(k)$ space for $k$ distinct characters.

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
Reach for a sliding window when the answer is contiguous and advancing one endpoint predictably restores validity. With nonnegative numbers, growing a window never shrinks its sum and shrinking never grows it; negative numbers break that monotonicity (switch to prefix sums plus hashing instead). To count subarrays with *exact* $K$ distinct items (or exact sum with nonnegative integers), compute `at_most(K) - at_most(K - 1)`, since "at most K" is monotone while "exact K" is not. For sliding window maxima, pair the window with a monotonic deque to avoid rescanning all `k` elements.

Sources: [Sliding windows](https://usaco.guide/gold/sliding-window).

## Practice problems

- [Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/) · LeetCode · Medium
- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) · LeetCode · Medium
- [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/) · LeetCode · Hard
