
### Logarithms, exponents and factorials
The **logarithm** of a number is the exponent needed to produce it from a given base. For example, log₂ 8 = 3 because 2³ = 8. Binary search halves its interval, giving logarithmic work. Logarithm bases differ by a constant factor in asymptotic bounds. Any positive power of n grows faster than log n. Factorial n! counts arrangements of n distinct items and grows faster than cⁿ for fixed positive c.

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

### GCD and LCM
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

Python supplies math.gcd and math.lcm. Divide before multiplying in fixed-width languages to reduce overflow risk. The **extended Euclidean algorithm** additionally finds integers $x, y$ satisfying $ax + by = \gcd(a, b)$, which yields modular inverses for any coprime modulus (not just primes).

### Prime numbers and primality testing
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

### Sieve of Eratosthenes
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

<!-- diagram:sieve -->

For large intervals $[L, R]$ where $R$ is too big for an $O(R)$ array but $R - L$ is small, a **segmented sieve** sieves base primes up to $\sqrt{R}$ and marks only multiples inside $[L, R]$.

### Modular arithmetic
For positive $m$, Python returns a remainder in $[0,m)$. Reduce the result after addition, subtraction or multiplication.

To divide by $a$ modulo $m$, multiply by its modular inverse. Ordinary integer division gives a different result. The inverse exists exactly when $\gcd(a,m)=1$. Python's <code>pow(a, -1, m)</code> returns the inverse or raises <code>ValueError</code>.

For a prime modulus $p$, Fermat's theorem gives $a^{-1} \equiv a^{p-2} \pmod p$ when $p$ does not divide $a$. For example, $3^{-1} \equiv 5 \pmod 7$ because $3 \times 5 = 15$ leaves remainder 1.

### Permutations, combinations and counting
The product rule multiplies the number of choices at each independent stage. The sum rule adds the counts for alternatives that do not overlap. **Permutations** choose ordered selections: n!/(n-r)!. **Combinations** ignore order: n!/(r!(n-r)!). A set of n items has 2ⁿ subsets, including the empty subset. Repeated items require adjustment. N! overcounts equal items.

Use math.perm(n,r) and math.comb(n,r) for exact integer counts. Factorial tables plus inverse factorials help repeated queries modulo a prime, but require valid inverses. Do not apply that method across factorials divisible by the modulus. For prime $p$, **Legendre's formula** counts the exponent of $p$ in $n!$ as $\sum_{k \ge 1} \lfloor n / p^k \rfloor$ (with $p = 5$, this directly counts trailing zeroes of $n!$).

Sources: [Euclid](https://cp-algorithms.com/algebra/euclid-algorithm.html), [Sieve](https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html), [Python mathematics](https://docs.python.org/3/library/math.html).

### Practice problems: Mathematics

- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) · LeetCode · Easy
- [Factorial Trailing Zeroes](https://leetcode.com/problems/factorial-trailing-zeroes/) · LeetCode · Medium
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) · LeetCode · Medium
