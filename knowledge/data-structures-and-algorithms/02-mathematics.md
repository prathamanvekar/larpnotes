# Mathematics

## Logarithms, exponents and factorials
The **logarithm** $\log_b x$ is the exponent needed to produce $x$ from base $b$ (for example, $\log_2 8 = 3$ because $2^3 = 8$). Algorithms that repeatedly halve the search space, like binary search, run in logarithmic time; different log bases differ only by a constant factor asymptotically. Any positive power of $n$ grows faster than $\log n$, while factorial $n!$ (the count of permutations of $n$ distinct items) grows faster than any exponential $c^n$.

**Binary exponentiation** squares the base while scanning the exponent's bits, taking $O(\log e)$ multiplications for $e \ge 0$. In Python, `pow(a, e, m)` computes modular powers directly without building huge intermediate integers.

```python
def power_mod(a, e, mod):
    if e < 0 or mod <= 0:
        raise ValueError('require e >= 0 and mod > 0')
    result = 1 % mod
    a %= mod
    while e:
        if e & 1:
            result = result * a % mod
        a = a * a % mod
        e >>= 1
    return result

assert power_mod(3, 5, 7) == pow(3, 5, 7) == 5
```

## GCD and LCM
The **greatest common divisor (GCD)** is the largest positive integer dividing both inputs (with $\gcd(0,0) = 0$ by convention). Euclid's algorithm uses $\gcd(a, b) = \gcd(b, a \bmod b)$ so each remainder shrinks the pair, finishing in $O(\log \min(|a|, |b|))$ steps and $O(1)$ space for nonzero inputs.

```python
def gcd(a, b):
    a, b = abs(a), abs(b)
    while b:
        a, b = b, a % b
    return a

def lcm(a, b):
    return 0 if not a or not b else abs(a // gcd(a, b) * b)

assert gcd(48, 18) == 6 and lcm(12, 18) == 36
```

Python provides `math.gcd` and `math.lcm` out of the box; in fixed-width languages, divide before multiplying in LCM to avoid overflow. The **extended Euclidean algorithm** also returns integers $x, y$ satisfying $ax + by = \gcd(a, b)$, which yields modular inverses for any coprime modulus (not just primes).

## Prime numbers and primality testing
A **prime** is an integer greater than 1 with exactly two positive divisors (`1` and itself). Because any composite number must have a factor at most $\sqrt{n}$, trial division runs in $O(\sqrt{n})$ time and $O(1)$ space.

```python
def is_prime(n):
    if n < 2:
        return False
    d = 2
    while d * d <= n:
        if n % d == 0:
            return False
        d += 1
    return True

assert is_prime(29) and not is_prime(1) and not is_prime(49)
```

## Sieve of Eratosthenes
The **Sieve of Eratosthenes** finds all primes up to $N$ in $O(N \log \log N)$ time and $O(N)$ space by marking multiples of each surviving prime $p$. Starting each inner loop at $p^2$ skips smaller multiples that were already crossed out by smaller prime factors.

```python
def sieve(n):
    if n < 2:
        return []
    prime = [True] * (n + 1)
    prime[0] = prime[1] = False
    p = 2
    while p * p <= n:
        if prime[p]:
            for multiple in range(p * p, n + 1, p):
                prime[multiple] = False
        p += 1
    return [i for i in range(2, n + 1) if prime[i]]

assert sieve(10) == [2, 3, 5, 7]
```


**Sieve up to 16 - selected execution states**

| Operation | State |
| --- | --- |
| Next: if n < 2: | n = 16 |
| Next: prime[multiple] = False | n = 16; prime = [false, false, true, true, false, true, true, true, true, true, true, true, true, true, true, true, true]; p = 2; multiple = 6 |
| Next: for multiple in range(p * p, n + 1, p): | n = 16; prime = [false, false, true, true, false, true, false, true, false, true, false, true, false, true, false, true, true]; p = 2; multiple = 14 |
| Next: prime[multiple] = False | n = 16; prime = [false, false, true, true, false, true, false, true, false, false, false, true, false, true, false, true, false]; p = 3; multiple = 12 |
| Next: return [i for i in range(2, n + 1) if prime[i]] | n = 16; prime = [false, false, true, true, false, true, false, true, false, false, false, true, false, true, false, false, false]; p = 5; multiple = 15 |
| Next: return [i for i in range(2, n + 1) if prime[i]] | n = 16; prime = [false, false, true, true, false, true, false, true, false, false, false, true, false, true, false, false, false]; p = 5; multiple = 15; i = 10 |
| Complete. Result: [2, 3, 5, 7, 11, 13] | n = 16; prime = [false, false, true, true, false, true, false, true, false, false, false, true, false, true, false, false, false]; p = 5; multiple = 15 |


For large intervals $[L, R]$ where $R$ is too big for an $O(R)$ array but $R - L$ is small, a **segmented sieve** sieves base primes up to $\sqrt{R}$ and marks only multiples inside $[L, R]$.

## Modular arithmetic
For positive modulus $m$, Python's `%` returns a remainder in $[0, m)$; reduce after addition, subtraction, and multiplication to keep values bounded.

Because ordinary integer division does not commute with `%`, divide by $a$ modulo $m$ by multiplying with its **modular inverse** $a^{-1}$, which exists exactly when $\gcd(a, m) = 1$. Python's `pow(a, -1, m)` computes it directly (raising `ValueError` if none exists). For a prime modulus $p$ that does not divide $a$, Fermat's little theorem gives $a^{-1} \equiv a^{p-2} \pmod p$ (for instance, $3^{-1} \equiv 5 \pmod 7$ because $3 \times 5 = 15 \equiv 1$).

## Permutations, combinations and counting
The **product rule** multiplies choices across independent stages, while the **sum rule** adds counts across mutually exclusive alternatives. **Permutations** count ordered selections as $\frac{n!}{(n-r)!}$, **combinations** ignore order as $\frac{n!}{r!(n-r)!}$, and an $n$-element set has $2^n$ subsets (including the empty set); when elements repeat, divide out duplicate arrangements so $n!$ does not overcount.

Use `math.perm(n, r)` and `math.comb(n, r)` for exact integer counts. Precomputing factorials and inverse factorials speeds up repeated queries modulo a prime, provided no factorial in the range is divisible by the modulus. For prime $p$, **Legendre's formula** counts the exponent of $p$ in $n!$ as $\sum_{k \ge 1} \lfloor n / p^k \rfloor$ (with $p = 5$, this directly counts trailing zeroes of $n!$).

Sources: [Euclid](https://cp-algorithms.com/algebra/euclid-algorithm.html), [Sieve](https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html), [Python mathematics](https://docs.python.org/3/library/math.html).

## Practice problems

- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) · LeetCode · Easy
- [Factorial Trailing Zeroes](https://leetcode.com/problems/factorial-trailing-zeroes/) · LeetCode · Medium
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) · LeetCode · Medium
