
### Bitwise operators and shifts
Bitwise **AND** (&), **OR** (|), **XOR** (^) and **NOT** (~) operate on individual bits. A left shift x << k multiplies a nonnegative x by 2ᵏ. Right shift divides by 2ᵏ with floor rounding. Signed two's-complement $w$-bit integers span $[-2^{w-1}, 2^{w-1} - 1]$. Python shifts negative integers arithmetically and models bitwise operations with unlimited sign extension. Thus ~x equals -x-1, not a fixed-width complement. For width w, mask with (1 << w)-1.

### Bit masks: set, clear, toggle and check
A **mask** selects bit positions. Count bit positions from zero, starting at the right. Require 0 ≤ i < w for fixed-width inputs. The following functions work on nonnegative integers.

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

### XOR properties
XOR is associative: grouping does not change the result. It is also commutative: operand order does not change the result. x ^ x = 0 and x ^ 0 = x. XORing all values finds the unique value when every other value occurs exactly twice. It does not solve arbitrary frequency patterns (for triples, count each bit modulo 3; for two unique values, split by any set bit of their combined XOR via `x & -x`). Prefix XOR answers range XOR queries because a prefix cancels itself.

```python
def single_number(values):
    result = 0
    for value in values:
        result ^= value
    return result

assert single_number([4, 1, 4]) == 1
```

### Counting set bits
Clearing the lowest set bit uses x & (x-1). Repeating this takes O(k) steps for k set bits and O(1) auxiliary space under the fixed-width model. Python x.bit_count() counts bits in abs(x). Apply an explicit width mask when you want a negative number's fixed-width representation.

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

A positive x is a power of two exactly when x & (x-1) == 0. The check that x is positive excludes zero. `x & -x` isolates the lowest set bit (used in Fenwick trees). Masks also represent small subsets. Enumerating all masks takes O(2ⁿ), before processing each subset; enumerating all submasks of every mask with `sub = (sub - 1) & mask` totals $O(3^n)$.

<!-- diagram:bits -->

Sources: [Bit manipulation](https://cp-algorithms.com/algebra/bit-manipulation.html), [Python integer operations](https://docs.python.org/3/library/stdtypes.html#bitwise-operations-on-integer-types).

### Practice problems: Bit manipulation

- [Number of 1 Bits](https://leetcode.com/problems/number-of-1-bits/) · LeetCode · Easy
- [Single Number](https://leetcode.com/problems/single-number/) · LeetCode · Easy
- [Bitwise AND of Numbers Range](https://leetcode.com/problems/bitwise-and-of-numbers-range/) · LeetCode · Medium
