# Backtracking

## Choices, constraints and undo
**Backtracking** explores a decision tree using the **choose, recurse, undo** pattern, pruning any branch that cannot yield a valid solution. Always undo mutations cleanly before exploring the next sibling branch, and copy any mutable `path` when recording an answer (appending `path` itself saves repeated references to the same list).

## Subsets and combinations
Generating all **subsets** branches include/exclude on each element, producing $2^n$ outputs in $O(n \cdot 2^n)$ total time and output space with $O(n)$ auxiliary depth. **Combinations** pick $k$ items (output count $\binom{n}{k}$, costing $O(k)$ per copy) and prune whenever too few candidates remain to reach $k$. If the input contains duplicates, sort it first and skip `i > start` when `nums[i] == nums[i - 1]` so identical choices are not repeated at the same recursion level.

```python
def combinations(n, k):
    result, path = [], []
    def search(start):
        if len(path) == k:
            result.append(path.copy())
            return
        needed = k - len(path)
        for value in range(start, n - needed + 2):
            path.append(value)
            search(value + 1)
            path.pop()
    if 0 <= k <= n:
        search(1)
    return result

assert combinations(3, 2) == [[1, 2], [1, 3], [2, 3]]
```

## Permutations
**Permutations** arrange all elements in order by tracking used indices (or swapping a candidate into the current slot and swapping back). Distinct inputs yield $n!$ permutations in $O(n \cdot n!)$ total copy time and output space with $O(n)$ auxiliary depth; for duplicate values, skip equivalent choices at the same recursion depth.

## N-Queens
Place one queen per row while tracking occupied columns (`col`), main diagonals (`row - col`), and anti-diagonals (`row + col`) so conflicts are rejected immediately in $O(1)$ before recursing. Auxiliary state takes $O(n)$ space, and although unpruned search has a loose $O(n \cdot n!)$ bound, constraint pruning cuts the explored tree sharply.

```python
def n_queens(n):
    solutions, path = [], []
    cols, down, up = set(), set(), set()
    def place(row):
        if row == n:
            solutions.append(path.copy())
            return
        for col in range(n):
            if col in cols or row - col in down or row + col in up:
                continue
            cols.add(col)
            down.add(row - col)
            up.add(row + col)
            path.append(col)
            place(row + 1)
            path.pop()
            cols.remove(col)
            down.remove(row - col)
            up.remove(row + col)
    if n >= 0:
        place(0)
    return solutions

assert len(n_queens(4)) == 2 and n_queens(2) == []
```


**Choose and undo combinations - selected execution states**

| Operation | State |
| --- | --- |
| Next: result, path = [], [] | n = 4; k = 2 |
| Next: search(value + 1) | start = 2; needed = 1; value = 2; k = 2; n = 4; path = [1, 2]; result = [] |
| Next: for value in range(start, n - needed + 2): | start = 2; needed = 1; value = 3; k = 2; n = 4; path = [1]; result = [[1, 2], [1, 3]] |
| Next: if len(path) == k: | start = 3; k = 2; n = 4; path = [2]; result = [[1, 2], [1, 3], [1, 4]] |
| Next: result.append(path.copy()) | start = 5; k = 2; n = 4; path = [2, 4]; result = [[1, 2], [1, 3], [1, 4], [2, 3]] |
| Next: search(value + 1) | start = 4; needed = 1; value = 4; k = 2; n = 4; path = [3, 4]; result = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4]] |
| Complete. Result: [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] | n = 4; k = 2; path = []; result = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] |


## Sudoku and pruning
Sudoku fills each empty cell while maintaining used-digit sets or bitmasks per row, column, and 3×3 box; validate the initial board first, undo failed placements, and prefer branching on the cell with the fewest legal candidates to maximize pruning. With $E$ empty cells, $O(9^E)$ is a loose upper bound with $O(E)$ recursion depth (always name the parameter $E$, since fixing the board at 9×9 hides growth).

Sources: [Backtracking examples](https://www.cs.cornell.edu/courses/cs2110/2018sp/online/recursion/backtrack.html).

## Practice problems

- [Combinations](https://leetcode.com/problems/combinations/) · LeetCode · Medium
- [Permutations](https://leetcode.com/problems/permutations/) · LeetCode · Medium
- [Combination Sum](https://leetcode.com/problems/combination-sum/) · LeetCode · Medium
- [N-Queens II](https://leetcode.com/problems/n-queens-ii/) · LeetCode · Hard
- [Valid Sudoku](https://leetcode.com/problems/valid-sudoku/) · LeetCode · Medium
