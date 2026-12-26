# Bit manipulation

## Bitwise operators and shifts
Bitwise **AND** (`&`), **OR** (`|`), **XOR** (`^`), and **NOT** (`~`) act on individual bits. Shifting left (`x << k`) multiplies a nonnegative `x` by $2^k$, while shifting right (`x >> k`) divides by $2^k$ with floor rounding. Signed two's-complement $w$-bit integers span $[-2^{w-1}, 2^{w-1} - 1]$; because Python uses arbitrary-width arithmetic sign extension on negative integers, `~x` equals `-x - 1`, so apply an explicit `(1 << w) - 1` mask whenever simulating fixed-width values.

## Bit masks: set, clear, toggle and check
A **bit mask** isolates or modifies chosen bit positions, indexed from `0` on the right (`0 <= i < w` for fixed-width inputs). The helpers below target nonnegative integers.

```python
def set_bit(x, i):
    return x | (1 << i)

def clear_bit(x, i):
    return x & ~(1 << i)

def toggle_bit(x, i):
    return x ^ (1 << i)

def check_bit(x, i):
    return bool(x & (1 << i))

assert set_bit(8, 1) == 10 and clear_bit(10, 1) == 8
assert toggle_bit(10, 1) == 8 and check_bit(10, 3)
```


**Clear the lowest set bit - selected execution states**

| Operation | State |
| --- | --- |
| Next: if x < 0: | x = 13 |
| Next: while x: | x = 13; count = 0 |
| Next: while x: | x = 12; count = 1 |
| Next: count += 1 | x = 8; count = 1 |
| Next: count += 1 | x = 0; count = 2 |
| Next: return count | x = 0; count = 3 |
| Complete. Result: 3 | x = 0; count = 3 |


## XOR properties
Because XOR is associative and commutative with $x \oplus x = 0$ and $x \oplus 0 = x$, XORing an array cancels every paired value and leaves the unique element when all others appear exactly twice. Different multiplicities need variations: for triples, sum each bit position modulo 3; for two unique values, partition elements by any set bit of their combined XOR (such as `x & -x`). The same self-cancellation lets prefix XOR answer range XOR queries in $O(1)$.

```python
def single_number(values):
    result = 0
    for value in values:
        result ^= value
    return result

assert single_number([4, 1, 4]) == 1
```

## Counting set bits
Brian Kernighan's trick `x & (x - 1)` clears the lowest set bit, counting $k$ set bits in $O(k)$ steps and $O(1)$ space under the fixed-width model. In Python, `x.bit_count()` counts set bits in `abs(x)`, so mask negative numbers explicitly when simulating a fixed width.

```python
def count_bits(x):
    if x < 0:
        raise ValueError('require nonnegative x')
    count = 0
    while x:
        x &= x - 1
        count += 1
    return count

assert count_bits(13) == 3 and count_bits(0) == 0
```

A positive integer `x` is a power of two exactly when `x & (x - 1) == 0` (the positivity check excludes `0`), and `x & -x` isolates the lowest set bit (used in Fenwick trees). Bitmasks also encode small subsets compactly: iterating all masks takes $O(2^n)$, while iterating every submask of every mask with `sub = (sub - 1) & mask` visits $3^n$ pairs in total.

Sources: [Bit manipulation](https://cp-algorithms.com/algebra/bit-manipulation.html), [Python integer operations](https://docs.python.org/3/library/stdtypes.html#bitwise-operations-on-integer-types).

## Practice problems

- [Number of 1 Bits](https://leetcode.com/problems/number-of-1-bits/) · LeetCode · Easy
- [Single Number](https://leetcode.com/problems/single-number/) · LeetCode · Easy
- [Bitwise AND of Numbers Range](https://leetcode.com/problems/bitwise-and-of-numbers-range/) · LeetCode · Medium
