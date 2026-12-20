# Mathematics

## Logarithms, exponents and factorials
A **logarithm** counts how often a quantity can be divided by a fixed factor. Binary search halves its interval, giving logarithmic work. Logarithm bases differ by a constant factor in asymptotic bounds. Powers grow faster than logarithms. Factorial n! counts arrangements of n distinct items and grows faster than cⁿ for fixed c.

**Binary exponentiation** squares the base and processes exponent bits. It needs O(log e) multiplications for exponent e ≥ 0. Python's pow(a,e,m) performs modular exponentiation without constructing a huge intermediate power.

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
The **greatest common divisor** is the largest positive common divisor. Euclid uses gcd(a,b) = gcd(b,a mod b). Each remainder reduces the problem. It takes O(log min(|a|,|b|)) remainder steps for nonzero inputs and O(1) auxiliary space. gcd(0,0) is conventionally 0.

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

Python supplies math.gcd and math.lcm. Divide before multiplying in fixed-width languages to reduce overflow risk. The **extended Euclidean algorithm** also computes integers $x, y$ satisfying $ax + by = \gcd(a, b)$, yielding modular inverses for any coprime modulus rather than only primes.

## Prime numbers and primality testing
A **prime** is an integer greater than 1 with exactly two positive divisors. A composite number has a factor at most its square root. Trial division therefore takes O(√n) time and O(1) space.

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
A **sieve** finds all primes up to N. Mark multiples of each surviving prime. Start at p² because smaller multiples already have smaller prime factors. Time is O(N log log N), with O(N) space.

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


For large ranges $[L, R]$ where $R$ exceeds what fits in an $O(R)$ array while $R - L$ is small, a **segmented sieve** generates base primes up to $\sqrt{R}$ and marks multiples only inside $[L, R]$.

## Modular arithmetic
For positive m, Python x % m returns a value in [0,m). Reduce after addition, subtraction and multiplication. Modular division requires an inverse, not ordinary integer division. An inverse exists exactly when gcd(a,m)=1. Python pow(a,-1,m) computes it or raises ValueError. Fermat's a^(p-2) inverse formula requires a prime modulus p and a not divisible by p.

## Permutations, combinations and counting
The product rule multiplies independent stage counts. The sum rule adds disjoint alternatives. **Permutations** choose ordered selections: n!/(n-r)!. **Combinations** ignore order: n!/(r!(n-r)!). A set of n items has 2ⁿ subsets, including the empty subset. Repeated items require adjustment; n! overcounts equal items.

Use math.perm(n,r) and math.comb(n,r) for exact integer counts. Factorial tables plus inverse factorials help repeated queries modulo a prime, but require valid inverses. Do not apply that method across factorials divisible by the modulus. For prime $p$, **Legendre's formula** gives the exponent of $p$ in $n!$ as $\sum_{k \ge 1} \lfloor n / p^k \rfloor$ (choosing $p = 5$ counts trailing zeroes of $n!$).

Sources: [Euclid](https://cp-algorithms.com/algebra/euclid-algorithm.html), [Sieve](https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html), [Python mathematics](https://docs.python.org/3/library/math.html).

## Practice problems

- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) · LeetCode · Easy
- [Factorial Trailing Zeroes](https://leetcode.com/problems/factorial-trailing-zeroes/) · LeetCode · Medium
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) · LeetCode · Medium
