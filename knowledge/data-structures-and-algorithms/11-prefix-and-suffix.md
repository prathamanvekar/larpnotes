# Prefix and suffix

## Prefix sums and range queries
A **prefix sum** stores the sum before each boundary. With pref[0]=0, the half-open range [left,right) sums to pref[right]-pref[left]. Construction takes O(n) time and O(n) space. Each static query takes O(1). For **subarrays summing to K** (even with negative values), count prior prefix sums equal to `current - k` using a hash map initialized with `{0: 1}`. In 2D, build `pref[r][c]` for `[0,r) × [0,c)` and compute rectangle `[r1,r2) × [c1,c2)` by inclusion-exclusion: `pref[r2][c2] - pref[r1][c2] - pref[r2][c1] + pref[r1][c1]`. A point update changes many later prefix values, so this structure suits mostly unchanged data.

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
A **suffix sum** stores the sum from each index to the end. Build right to left with suffix[n]=0. It takes O(n) time and space. Prefix and suffix products solve product-except-self without division, including zero values. A rolling suffix can reduce extra storage when the output array holds prefixes.

## Difference arrays
A **difference array** records changes between adjacent values. To add delta to every element in [left,right), add delta at left and subtract it at right. A prefix scan reconstructs values. For q offline range additions, total time is O(n+q), with O(n) space. This does not immediately answer arbitrary interleaved online queries.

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
Use prefix XOR instead of addition for bitwise range XOR. Since x^x=0, pref[right]^pref[left] cancels the earlier prefix. It also takes O(n) preprocessing and O(1) per static query. Prefix minima cannot answer arbitrary range minima by subtraction because minimum has no inverse.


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
