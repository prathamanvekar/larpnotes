# Backtracking

## Choices, constraints and undo
**Backtracking** explores a decision tree and abandons choices that cannot lead to a valid answer. Choose, recurse, then undo. Undo must restore the state expected by the next branch. Copy a mutable path when saving an answer; appending the path itself would save repeated references to one object.

## Subsets and combinations
For subsets, each item is either included or excluded. There are 2ⁿ outputs, and copying them takes O(n2ⁿ) total time and output space. The active path and recursion need O(n) auxiliary space. Combinations choose k items; prune when too few unused items remain. When duplicates exist, sort first and skip `i > start` where `nums[i] == nums[i - 1]` at the same recursion level to prevent duplicate outputs. Their output size is binomial(n,k), with O(k) work per copied result.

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
A permutation orders all selected elements. Track used positions or exchange a candidate into the current position, then undo the exchange. There are n! permutations of distinct items. Copying full answers requires O(n·n!) time and output space, with O(n) auxiliary depth. For repeated values, skip equivalent choices at the same depth to avoid duplicate answers.

## N-Queens
Place one queen in each row. Track occupied columns and diagonals row-col and row+col. Each new queen must avoid all three sets. Pruning removes invalid partial boards before deeper search. A loose permutation-search bound is O(n·n!), including candidate checks; actual work depends on pruning. The active state takes O(n), excluding output.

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
Sudoku assigns a digit to an empty cell while respecting row, column and box constraints. Maintain used-digit sets or masks. Select a cell, try each legal digit, recurse and restore the cell and sets after failure. Choosing the cell with the fewest candidates often prunes more branches. Validate the initial board first. With E empty cells, O(9ᴱ) is a loose search bound, and active depth is O(E). A fixed 9×9 board hides that growth, so name the parameter when discussing complexity.

Sources: [Backtracking examples](https://www.cs.cornell.edu/courses/cs2110/2018sp/online/recursion/backtrack.html).

## Practice problems

- [Combinations](https://leetcode.com/problems/combinations/) · LeetCode · Medium
- [Permutations](https://leetcode.com/problems/permutations/) · LeetCode · Medium
- [Combination Sum](https://leetcode.com/problems/combination-sum/) · LeetCode · Medium
- [N-Queens II](https://leetcode.com/problems/n-queens-ii/) · LeetCode · Hard
- [Valid Sudoku](https://leetcode.com/problems/valid-sudoku/) · LeetCode · Medium
