# Greedy algorithms

## Greedy choice and optimal substructure
A **greedy algorithm** commits to a locally preferred choice without exploring every future alternative. A correct greedy rule needs a proof, usually an exchange argument or a safe-cut argument. **Optimal substructure** means an optimal solution contains optimal solutions to its remaining subproblems. That property alone does not make a greedy choice safe; dynamic programming also uses it.

## Activity selection
For the maximum number of nonoverlapping activities, choose the earliest finishing activity first. Any optimal schedule's first activity can be replaced by this one without reducing room for later activities. Repeat on the remaining interval. Sorting takes O(n log n), then scanning O(n). The returned list uses O(n) space. Here activities use half-open intervals, so touching endpoints do not overlap.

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
When fractions of an item are allowed, take items by decreasing value/weight ratio. Exchanging a lower-ratio fraction for a higher-ratio fraction cannot reduce value. Stop when capacity is filled. With positive weights, sorting costs O(n log n), followed by O(n) work. This fails for 0/1 knapsack because splitting an item is forbidden.

## Huffman coding
**Huffman coding** repeatedly combines the two least frequent symbols into a parent weighted by their sum. A min-heap finds those weights. Assign 0 and 1 to child edges; root-to-leaf paths form prefix-free codes. The merge rule minimizes weighted code length for the given frequencies. Construction takes O(k log k) time and O(k) space for k symbols. Handle a one-symbol alphabet with an explicit code convention.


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
Taking the largest coin first fails for denominations {1,3,4} and amount 6: 4+1+1 uses three coins, while 3+3 uses two. Taking the largest immediate stock gain can also overlook future choices. Other standard greedy patterns (such as **job sequencing with deadlines**, placing highest-profit jobs into the latest free slot) likewise rely on exchange arguments. Test small counterexamples before trusting a plausible rule. Use DP when decisions interact through reusable states and no safe greedy rule is established.

Sources: [Greedy algorithms](https://cp-algorithms.com/schedules/schedule-with-completion-duration.html), [Huffman reference](https://opendatastructures.org/ods-python/).

## Practice problems

- [Jump Game](https://leetcode.com/problems/jump-game/) · LeetCode · Medium
- [Gas Station](https://leetcode.com/problems/gas-station/) · LeetCode · Medium
- [Candy](https://leetcode.com/problems/candy/) · LeetCode · Hard
