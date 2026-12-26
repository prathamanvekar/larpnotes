# Prefix and suffix

## Prefix sums and range queries
A **prefix sum** array stores cumulative totals before each index: setting `pref[0] = 0` makes any half-open range `[left, right)` sum to `pref[right] - pref[left]` in $O(1)$ after $O(n)$ preprocessing and space. To count **subarrays summing to K** (even with negative values), count prior prefix sums equal to `current - k` in a hash map initialized with `{0: 1}`. In 2D, store `pref[r][c]` for `[0, r) × [0, c)` and query any rectangle `[r1, r2) × [c1, c2)` by inclusion-exclusion: `pref[r2][c2] - pref[r1][c2] - pref[r2][c1] + pref[r1][c1]`. Because a single point update invalidates all later prefixes, plain prefix sums best fit static data.

```python
def prefix_sums(a):
    pref = [0]
    for value in a:
        pref.append(pref[-1] + value)
    return pref

pref = prefix_sums([2, -1, 4, 3])
assert pref == [0, 2, 1, 5, 8]
assert pref[4] - pref[1] == 6
```

## Suffix sums
A **suffix sum** mirrors a prefix sum from right to left (with `suffix[n] = 0`), also taking $O(n)$ time and space. Combining prefix and suffix products solves "product of array except self" cleanly without division, even when zeroes are present (and a single rolling suffix variable keeps extra space $O(1)$ beyond the output array).

## Difference arrays
A **difference array** encodes adjacent changes so an entire range addition on `[left, right)` takes $O(1)$: add `delta` at `left` and subtract `delta` at `right`. A single prefix scan at the end reconstructs the final array, handling $q$ offline range updates in $O(n + q)$ time and $O(n)$ space (though it does not answer arbitrary interleaved online queries directly).

```python
def range_additions(n, updates):
    diff = [0] * (n + 1)
    for left, right, delta in updates:
        if not 0 <= left <= right <= n:
            raise ValueError('invalid half-open range')
        diff[left] += delta
        diff[right] -= delta
    result = []
    running = 0
    for i in range(n):
        running += diff[i]
        result.append(running)
    return result

assert range_additions(4, [(1, 4, 2), (2, 3, 1)]) == [0, 2, 3, 2]
```

## Prefix XOR
Replacing addition with XOR answers static range XOR queries in $O(1)$ after $O(n)$ preprocessing because `x ^ x == 0` cancels the earlier prefix (`pref[right] ^ pref[left]`). Note that this cancellation trick requires an inverse operation, so prefix minima cannot answer arbitrary range-minimum queries.


**Build prefix sums - selected execution states**

| Operation | State |
| --- | --- |
| Next: pref = [0] | a = [2, -1, 4, 3] |
| Next: pref.append(pref[-1] + value) | a = [2, -1, 4, 3]; pref = [0]; value = 2 |
| Next: pref.append(pref[-1] + value) | a = [2, -1, 4, 3]; pref = [0, 2]; value = -1 |
| Next: pref.append(pref[-1] + value) | a = [2, -1, 4, 3]; pref = [0, 2, 1]; value = 4 |
| Next: pref.append(pref[-1] + value) | a = [2, -1, 4, 3]; pref = [0, 2, 1, 5]; value = 3 |
| Next: return pref | a = [2, -1, 4, 3]; pref = [0, 2, 1, 5, 8]; value = 3 |
| Complete. Result: [0, 2, 1, 5, 8] | a = [2, -1, 4, 3]; pref = [0, 2, 1, 5, 8]; value = 3 |


Sources: [Prefix sums](https://usaco.guide/silver/prefix-sums).

## Practice problems

- [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) · LeetCode · Medium
- [Summary Ranges](https://leetcode.com/problems/summary-ranges/) · LeetCode · Easy
- [Range Sum Query - Immutable](https://leetcode.com/problems/range-sum-query-immutable/) · LeetCode · Easy
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) · LeetCode · Medium
