# Dynamic programming

## States, transitions and base cases
**Dynamic programming (DP)** reuses answers to overlapping subproblems. Optimal substructure lets a larger optimal answer use appropriate smaller optimal answers. Define precisely what one state means before writing a recurrence. Specify legal transitions, base cases, evaluation order and the final answer. Time is usually reachable states multiplied by work per state, including loops inside transitions.

## Memoization and tabulation
**Memoization** caches recursive results on demand. **Tabulation** computes them in a dependency order. Both can evaluate the same states. Memoization still uses recursion depth and requires hashable cache keys. Do not mutate inputs while cached results depend on them. Tabulation often avoids Python recursion limits and makes space reduction clearer.

## One-dimensional DP and space optimization
For nonadjacent maximum sum, let dp[i] be the best sum from the first i values. Either skip the final value or take it after dp[i-2]. These examples allow an empty selection, so all-negative input returns zero. Time is O(n), and only two earlier states are needed: O(1) space.

```python
def nonadjacent(a):
    previous = current = 0
    for value in a:
        previous, current = current, max(current, previous + value)
    return current

assert nonadjacent([2, 7, 9, 3, 1]) == 12
```

Space optimization is safe only when overwritten states are no longer needed. It can lose information required for reconstruction; keep parents or a full table when the actual chosen items are required.

## Two-dimensional and grid DP
A grid state can represent paths reaching (row,col) using only right and down moves. Add answers from above and left. Obstacles set a cell to zero. For r×c cells, time is O(rc); one rolling row uses O(c) space. Other movement rules can create cycles and invalidate this dependency order.

```python
def grid_paths(blocked):
    if not blocked or not blocked[0]:
        return 0
    dp = [0] * len(blocked[0])
    dp[0] = 1
    for row in blocked:
        for col, obstacle in enumerate(row):
            if obstacle:
                dp[col] = 0
            elif col:
                dp[col] += dp[col - 1]
    return dp[-1]

assert grid_paths([[0, 0, 0], [0, 1, 0], [0, 0, 0]]) == 2
```

## 0/1 knapsack
Each item can be used once. Let dp[c] be maximum value with capacity at most c. Process capacities downward so the current item cannot use a state already updated with itself. For n items and integer capacity W, time is O(nW), space O(W). This is pseudo-polynomial: W's binary encoding needs only O(log W) bits.

```python
def knapsack(items, capacity):
    dp = [0] * (capacity + 1)
    for weight, value in items:
        if weight <= 0:
            raise ValueError('positive weights required')
        for c in range(capacity, weight - 1, -1):
            dp[c] = max(dp[c], dp[c - weight] + value)
    return dp[capacity]

assert knapsack([(2, 3), (3, 4), (4, 5)], 5) == 7
```

## Unbounded knapsack
Items can be reused. Iterate capacities upward so dp[c-weight] may already contain the current item. Positive weights ensure progress. Time is O(nW), space O(W). For coin-change counting, loop order also decides whether different orders of the same coins count separately: iterating **coins in the outer loop** counts **combinations** (order ignored), whereas iterating **amounts in the outer loop** counts **permutations** (order matters). Define whether you count combinations, permutations or a minimum before selecting a recurrence.

```python
def unbounded_knapsack(items, capacity):
    dp = [0] * (capacity + 1)
    for weight, value in items:
        if weight <= 0:
            raise ValueError('positive weights required')
        for c in range(weight, capacity + 1):
            dp[c] = max(dp[c], dp[c - weight] + value)
    return dp[capacity]

assert unbounded_knapsack([(2, 3), (3, 4)], 4) == 6
```

## Longest Increasing Subsequence
An **LIS** is a longest strictly increasing subsequence, not necessarily contiguous. A simple dp[i] extends the best earlier smaller value: O(n²) time and O(n) space. The tails method stores the smallest possible ending value for each length. Replacing a tail preserves future extension opportunities. bisect_left enforces strictly increasing order; bisect_right gives a nondecreasing variant.

```python
from bisect import bisect_left

def lis_length(a):
    tails = []
    for value in a:
        pos = bisect_left(tails, value)
        if pos == len(tails):
            tails.append(value)
        else:
            tails[pos] = value
    return len(tails)

assert lis_length([10, 9, 2, 5, 3, 7, 101, 18]) == 4
```

Time is O(n log n), space O(n). The tails array is not necessarily an actual LIS; reconstruction needs predecessor indices.

## Longest Common Subsequence
**LCS** finds the longest sequence occurring in both strings in order. (The **Longest Palindromic Subsequence** of `s` equals `LCS(s, reversed(s))`.) For prefixes of lengths i,j, matching final characters extend dp[i-1][j-1]. Otherwise take max(dp[i-1][j],dp[i][j-1]). Empty prefixes have length zero. Time is O(nm), space O(nm), reducible to one row with careful diagonal preservation.

```python
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = 1 + dp[i - 1][j - 1]
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[-1][-1]

assert lcs('abcde', 'ace') == 3
```


**LCS prefix dependencies - selected execution states**

| Operation | State |
| --- | --- |
| Next: dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)] | a = "abc"; b = "ac" |
| Next: dp[i][j] = 1 + dp[i - 1][j - 1] | a = "abc"; b = "ac"; dp = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; i = 1; j = 1 |
| Next: for i in range(1, len(a) + 1): | a = "abc"; b = "ac"; dp = [[0, 0, 0], [0, 1, 1], [0, 0, 0], [0, 0, 0]]; i = 1; j = 2 |
| Next: if a[i - 1] == b[j - 1]: | a = "abc"; b = "ac"; dp = [[0, 0, 0], [0, 1, 1], [0, 1, 0], [0, 0, 0]]; i = 2; j = 2 |
| Next: if a[i - 1] == b[j - 1]: | a = "abc"; b = "ac"; dp = [[0, 0, 0], [0, 1, 1], [0, 1, 1], [0, 0, 0]]; i = 3; j = 1 |
| Next: for j in range(1, len(b) + 1): | a = "abc"; b = "ac"; dp = [[0, 0, 0], [0, 1, 1], [0, 1, 1], [0, 1, 2]]; i = 3; j = 2 |
| Complete. Result: 2 | a = "abc"; b = "ac"; dp = [[0, 0, 0], [0, 1, 1], [0, 1, 1], [0, 1, 2]]; i = 3; j = 2 |


## Edit distance
**Levenshtein edit distance** counts minimum insertions, deletions and substitutions. For unequal final characters, add one to the minimum of left, above and diagonal predecessor states. Equal characters copy the diagonal. Base row and column equal prefix lengths. Time is O(nm), space O(nm), reducible to O(min(n,m)) when only distance is required.

```python
def edit_distance(a, b):
    previous = list(range(len(b) + 1))
    for i, char in enumerate(a, 1):
        current = [i] + [0] * len(b)
        for j, other in enumerate(b, 1):
            current[j] = previous[j - 1] if char == other else 1 + min(
                current[j - 1], previous[j], previous[j - 1])
        previous = current
    return previous[-1]

assert edit_distance('horse', 'ros') == 3
```

## Partition DP
**Partition DP** tries boundaries or final decisions inside a range. In matrix-chain multiplication, dp[left][right] tries each split and adds the two subchain costs plus the final multiplication cost. For n matrices, O(n²) intervals times O(n) splits gives O(n³) time and O(n²) space. Evaluate shorter intervals first. The dimensions determine multiplication cost; multiplying the smallest adjacent pair first is not generally safe.

```python
def matrix_chain(dims):
    n = len(dims) - 1
    if n <= 0:
        return 0
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for left in range(n - length + 1):
            right = left + length - 1
            dp[left][right] = min(
                dp[left][split] + dp[split + 1][right]
                + dims[left] * dims[split + 1] * dims[right + 1]
                for split in range(left, right))
    return dp[0][-1]

assert matrix_chain([10, 30, 5, 60]) == 4500
```

## Stock-based DP
Stock problems need states for day, holding status and any remaining transaction limit, fee or cooldown. For unlimited transactions without fees, cash is best profit without a share; hold is best profit while holding one. Update both from the previous day's states. Each day costs O(1), giving O(n) time and O(1) space. A fee, cooldown or transaction bound changes transitions; it cannot simply be ignored. Other common interview DP families follow the same state-design approach: **DP on trees** (combining child subtrees bottom-up), **bitmask DP** (encoding visited subsets, e.g. TSP in $O(n^2 2^n)$), and **digit DP** (counting integers up to $N$ under digit constraints).

```python
def stock_profit(prices):
    cash, hold = 0, float('-inf')
    for price in prices:
        cash, hold = max(cash, hold + price), max(hold, cash - price)
    return cash

assert stock_profit([7, 1, 5, 3, 6, 4]) == 7
```

Sources: [DP introduction](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html), [Knapsack](https://cp-algorithms.com/dynamic_programming/knapsack.html), [LIS](https://cp-algorithms.com/sequences/longest_increasing_subsequence.html).

## Practice problems

- [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) · LeetCode · Easy
- [House Robber](https://leetcode.com/problems/house-robber/) · LeetCode · Medium
- [Coin Change](https://leetcode.com/problems/coin-change/) · LeetCode · Medium
- [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) · LeetCode · Medium
- [Unique Paths II](https://leetcode.com/problems/unique-paths-ii/) · LeetCode · Medium
- [Edit Distance](https://leetcode.com/problems/edit-distance/) · LeetCode · Medium
- [Best Time to Buy and Sell Stock IV](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-iv/) · LeetCode · Hard
