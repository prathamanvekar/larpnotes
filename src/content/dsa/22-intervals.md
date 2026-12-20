
### Overlap conventions
An **interval** represents a range. State whether endpoints are closed [a,b] or half-open [a,b). Closed [1,2] and [2,3] overlap at 2. Half-open [1,2) and [2,3) do not. This choice changes comparisons and the order of equal-coordinate sweep events. Validate start≤end. Empty half-open intervals need separate handling.

### Merging intervals
Sort by start. Maintain merged disjoint intervals. If the next start lies inside the final merged interval, extend its end. Otherwise append a new interval. Earlier intervals cannot be affected because starts are ordered. Time is O(n log n), with O(n) output and sorting storage in Python. This implementation uses closed intervals.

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

### Inserting intervals
For sorted, disjoint input, copy intervals before the new one, merge its overlaps, then copy intervals after it. This takes O(n) time and O(n) output space. It does not need to sort again. If input is unsorted or already overlapping, restore those preconditions first.

### Non-overlapping selections and meetings
To retain the maximum number of non-overlapping meetings in one room, use earliest finish time as in activity selection. Minimum removals equal total count minus that maximum. To find the number of rooms, count maximum simultaneous meetings instead. These are different problems.

### Sweep line
A **sweep line** processes sorted start and end events. Track the active count between coordinates. For half-open meetings, process ends before starts at equal times (Python tuple sorting handles `(end, -1)` before `(start, 1)` automatically because `-1 < 1`; enforce this explicitly in other languages). Sorting gives O(n log n) time and O(n) event storage.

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

<!-- diagram:intervals -->

Sources: [Sweep line](https://usaco.guide/plat/sweep-line).

### Practice problems: Intervals

- [Merge Intervals](https://leetcode.com/problems/merge-intervals/) · LeetCode · Medium
- [Insert Interval](https://leetcode.com/problems/insert-interval/) · LeetCode · Medium
- [Minimum Number of Arrows to Burst Balloons](https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/) · LeetCode · Medium
