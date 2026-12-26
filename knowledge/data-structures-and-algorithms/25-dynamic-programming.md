# Dynamic programming

## States, transitions and base cases
**Dynamic programming (DP)** reuses solutions to overlapping subproblems whenever optimal substructure applies. Before coding, define five pieces explicitly: state meaning, legal transitions, base cases, evaluation order, and where the final answer lives. Total time equals reachable states times work per state (including any loop inside a transition).

## Memoization and tabulation
**Memoization** (top-down) caches recursive calls on demand, whereas **tabulation** (bottom-up) fills states iteratively in dependency order. Both solve the same subproblems, though memoization consumes recursion depth and requires hashable keys (never mutate cached inputs); tabulation avoids Python's recursion limit and makes space optimization clearer.

## One-dimensional DP and space optimization
In nonadjacent maximum sum, define `dp[i]` as the best sum over the first `i` items: either skip item `i` (`dp[i - 1]`) or take it (`dp[i - 2] + a[i]`). Allowing an empty choice returns `0` on all-negative arrays. Because each step reads only the previous two states, time is $O(n)$ and space shrinks to $O(1)$.

```python
def nonadjacent(a):
    previous = current = 0
    for value in a:
        previous, current = current, max(current, previous + value)
    return current

assert nonadjacent([2, 7, 9, 3, 1]) == 12
```

Only overwrite prior states once later steps no longer need them; if you must reconstruct the chosen items, keep parent pointers or the full table instead.

## Two-dimensional and grid DP
When movement is restricted to right and down, paths reaching `(row, col)` equal the sum of paths from above and left (with obstacles set to `0`), giving $O(rc)$ time and $O(c)$ space with one rolling row. Other move directions can introduce cycles that break simple row-by-row order.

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
Each item can be picked at most once. Letting `dp[c]` hold the best value for capacity at most `c`, sweep `c` **downward** so each item never reuses a state updated by itself in the same round. For $n$ items and integer capacity $W$, time is $O(nW)$ and space is $O(W)$ (pseudo-polynomial, since $W$ takes only $O(\log W)$ bits to encode).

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
When items can be reused, sweep capacities **upward** so `dp[c - weight]` may already include the current item (positive weights ensure forward progress), still in $O(nW)$ time and $O(W)$ space. In coin-change counting, loop order changes semantics: looping over **coins outside** counts **combinations** (order ignored), whereas looping over **amounts outside** counts **permutations** (order matters).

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
**LIS** asks for the longest strictly increasing (not necessarily contiguous) subsequence. Basic `dp[i]` checks every earlier smaller element in $O(n^2)$ time and $O(n)$ space. Patience sorting's `tails` array tracks the smallest possible ending value for each length, keeping extension room maximal: `bisect_left` enforces strictly increasing order (use `bisect_right` for nondecreasing).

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

This runs in $O(n \log n)$ time and $O(n)$ space; note that `tails` itself is not necessarily a valid LIS, so store predecessor indices if you need to reconstruct one.

## Longest Common Subsequence
**LCS** finds the longest sequence appearing in both strings in order (and a string's **Longest Palindromic Subsequence** equals `LCS(s, reversed(s))`). Matching last characters extend `dp[i - 1][j - 1]` by 1, while mismatches take `max(dp[i - 1][j], dp[i][j - 1])` with empty prefixes set to `0`, running in $O(nm)$ time and space (reducible to one row by saving the old diagonal).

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
**Levenshtein edit distance** counts the minimum insertions, deletions, and substitutions transforming one string into another: equal characters copy the diagonal, while unequal characters add `1` to the minimum of left, above, and diagonal predecessors (with base row/column equal to prefix lengths). Runtime is $O(nm)$, reducible to $O(\min(n, m))$ space when only the count is needed.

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
**Partition DP** optimizes over split points inside a range, solving shorter intervals before longer ones. In matrix-chain multiplication, `dp[left][right]` tests every split `k` to add both subchain costs plus the final multiply, taking $O(n^2)$ intervals × $O(n)$ splits = $O(n^3)$ time and $O(n^2)$ space (greedily picking the smallest adjacent pair fails here).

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
Stock problems model day, holding state, and any transaction limit, fee, or cooldown explicitly. With unlimited fee-free transactions, track `cash` (best profit without a share) and `hold` (best profit while holding one), updating both from the prior day in $O(n)$ time and $O(1)$ space (fees, cooldowns, or caps modify those transitions directly). The same state-design approach scales to **DP on trees** (combining child subtrees bottom up), **bitmask DP** (encoding visited subsets, like TSP in $O(n^2 2^n)$), and **digit DP** (counting integers up to $N$ under digit constraints).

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
