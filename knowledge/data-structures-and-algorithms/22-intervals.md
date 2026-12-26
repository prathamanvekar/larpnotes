# Intervals

## Overlap conventions
Always clarify whether intervals are **closed** `[a, b]` or **half-open** `[a, b)`: closed `[1, 2]` and `[2, 3]` overlap at `2`, whereas half-open `[1, 2)` and `[2, 3)` do not. That convention dictates both overlap inequalities and equal-timestamp tie-breaking in sweep lines (also validate `start <= end` and decide how empty half-open intervals behave).

## Merging intervals
Sort intervals by start time, then either extend the last merged interval's end when the next start overlaps it or append a new disjoint interval. Because starts are sorted, no earlier merged interval can ever be affected. This runs in $O(n \log n)$ time with $O(n)$ output and sorting space (using closed intervals below).

```python
def merge_intervals(intervals):
    merged = []
    for start, end in sorted(intervals):
        if start > end:
            raise ValueError('invalid interval')
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged

assert merge_intervals([(1, 3), (2, 4), (7, 8)]) == [[1, 4], [7, 8]]
```

## Inserting intervals
When input intervals are already sorted and disjoint, insert in a single $O(n)$ pass (and $O(n)$ output space) without re-sorting: copy intervals ending before the new one, merge all overlapping ones into it, and copy the rest. (If the input is unsorted or overlapping, normalize it first.)

## Non-overlapping selections and meetings
Keep these two questions distinct: maximizing non-overlapping meetings in one room uses earliest-finish greedy (and minimum removals equals total minus that maximum), whereas minimizing total meeting rooms counts the peak number of *simultaneous* meetings.

## Sweep line
A **sweep line** splits intervals into sorted `(time, delta)` start/end events and tracks the running active count across coordinates in $O(n \log n)$ time and $O(n)$ space. For half-open meetings, process ends before starts at tied timestamps (Python sorts `(end, -1)` before `(start, 1)` naturally since `-1 < 1`; enforce that tie-breaker explicitly in other languages).

```python
def meeting_rooms(intervals):
    events = []
    for start, end in intervals:
        if start > end:
            raise ValueError('invalid interval')
        if start < end:
            events.extend([(start, 1), (end, -1)])
    active = best = 0
    for _, delta in sorted(events):
        active += delta
        best = max(best, active)
    return best

assert meeting_rooms([(0, 3), (1, 2), (3, 4)]) == 2
```


**Merge closed intervals - selected execution states**

| Operation | State |
| --- | --- |
| Next: merged = [] | intervals = [[1, 3], [2, 4], [7, 8]] |
| Next: if start > end: | intervals = [[1, 3], [2, 4], [7, 8]]; merged = []; start = 1; end = 3 |
| Next: for start, end in sorted(intervals): | intervals = [[1, 3], [2, 4], [7, 8]]; merged = [[1, 3]]; start = 1; end = 3 |
| Next: merged[-1][1] = max(merged[-1][1], end) | intervals = [[1, 3], [2, 4], [7, 8]]; merged = [[1, 3]]; start = 2; end = 4 |
| Next: if merged and start <= merged[-1][1]: | intervals = [[1, 3], [2, 4], [7, 8]]; merged = [[1, 4]]; start = 7; end = 8 |
| Next: return merged | intervals = [[1, 3], [2, 4], [7, 8]]; merged = [[1, 4], [7, 8]]; start = 7; end = 8 |
| Complete. Result: [[1, 4], [7, 8]] | intervals = [[1, 3], [2, 4], [7, 8]]; merged = [[1, 4], [7, 8]]; start = 7; end = 8 |


Sources: [Sweep line](https://usaco.guide/plat/sweep-line).

## Practice problems

- [Merge Intervals](https://leetcode.com/problems/merge-intervals/) · LeetCode · Medium
- [Insert Interval](https://leetcode.com/problems/insert-interval/) · LeetCode · Medium
- [Minimum Number of Arrows to Burst Balloons](https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/) · LeetCode · Medium
