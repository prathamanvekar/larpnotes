# Greedy algorithms

## Greedy choice and optimal substructure
A **greedy algorithm** commits to a locally optimal choice at each step without backtracking, relying on a proof (usually an exchange or safe-cut argument) that this choice belongs to some global optimum. **Optimal substructure** (an optimal answer contains optimal subproblem answers) is necessary too, though alone it does not justify greedy, since DP also shares that property.

## Activity selection
To fit the maximum number of non-overlapping activities, always pick the one that **finishes earliest**, leaving the most room for later activities (an exchange argument shows replacing any optimal schedule's first activity with this one never hurts). With half-open intervals (touching endpoints allowed), sorting takes $O(n \log n)$ and the scan takes $O(n)$ with $O(n)$ output space.

```python
def activities(intervals):
    chosen = []
    end = float('-inf')
    for start, finish in sorted(intervals, key=lambda pair: pair[1]):
        if start >= end:
            chosen.append((start, finish))
            end = finish
    return chosen

assert activities([(0, 3), (1, 2), (2, 4), (3, 5)]) == [(1, 2), (2, 4)]
```

## Fractional knapsack
When items can be split, pick them in decreasing **value/weight** order until capacity fills (exchanging a lower-ratio fraction for a higher-ratio one can only raise value), taking $O(n \log n)$ to sort and $O(n)$ to fill. This greedy rule fails for 0/1 knapsack because items cannot be split.

## Huffman coding
**Huffman coding** builds an optimal prefix-free code by repeatedly merging the two lowest-frequency symbols in a min-heap into a parent holding their summed weight, labeling child edges `0` and `1` so root-to-leaf paths minimize weighted code length. Construction takes $O(k \log k)$ time and $O(k)$ space for $k$ symbols (define a special convention for a one-symbol alphabet).


**Earliest-finish activity selection - selected execution states**

| Operation | State |
| --- | --- |
| Next: chosen = [] | intervals = [[0, 3], [1, 2], [2, 4], [3, 5]] |
| Next: if start >= end: | intervals = [[0, 3], [1, 2], [2, 4], [3, 5]]; chosen = []; end = "-inf"; start = 1; finish = 2 |
| Next: for start, finish in sorted(intervals, key=lambda pair: pair[1]): | intervals = [[0, 3], [1, 2], [2, 4], [3, 5]]; chosen = [[1, 2]]; end = 2; start = 1; finish = 2 |
| Next: if start >= end: | intervals = [[0, 3], [1, 2], [2, 4], [3, 5]]; chosen = [[1, 2]]; end = 2; start = 2; finish = 4 |
| Next: for start, finish in sorted(intervals, key=lambda pair: pair[1]): | intervals = [[0, 3], [1, 2], [2, 4], [3, 5]]; chosen = [[1, 2], [2, 4]]; end = 4; start = 2; finish = 4 |
| Next: return chosen | intervals = [[0, 3], [1, 2], [2, 4], [3, 5]]; chosen = [[1, 2], [2, 4]]; end = 4; start = 3; finish = 5 |
| Complete. Result: [[1, 2], [2, 4]] | intervals = [[0, 3], [1, 2], [2, 4], [3, 5]]; chosen = [[1, 2], [2, 4]]; end = 4; start = 3; finish = 5 |


## Recognizing failure
Always test small counterexamples before trusting a greedy rule: largest-coin-first fails on `{1, 3, 4}` for target `6` (`4 + 1 + 1` takes three coins, while `3 + 3` takes two), and chasing the biggest single stock jump misses multi-step gains. Classic greedy problems such as **job sequencing with deadlines** (assigning highest-profit jobs to the latest free slot) succeed only because of an exchange argument. When choices interact across reusable states without one, switch to DP.

Sources: [Greedy algorithms](https://cp-algorithms.com/schedules/schedule-with-completion-duration.html), [Huffman reference](https://opendatastructures.org/ods-python/).

## Practice problems

- [Jump Game](https://leetcode.com/problems/jump-game/) · LeetCode · Medium
- [Gas Station](https://leetcode.com/problems/gas-station/) · LeetCode · Medium
- [Candy](https://leetcode.com/problems/candy/) · LeetCode · Hard
