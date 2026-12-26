# Strings

## String operations, palindromes and anagrams
A Python **string** is an immutable sequence of Unicode code points (so indexing gives a code point, not necessarily a full grapheme cluster). Because slicing, case changes, and concatenation allocate new strings, repeated `+=` in a loop can become quadratic; collect chunks in a list and combine them once with `''.join(parts)`.

A **palindrome** reads identically from both ends, verified with opposite pointers in $O(n)$ time and $O(1)$ space (clarify upfront whether case, punctuation, or Unicode normalization matter). Expanding around each center finds the longest palindromic substring in $O(n^2)$ time and $O(1)$ space, while **Manacher's algorithm** cuts that to $O(n)$. **Anagrams** share identical character frequencies, checked via `Counter(a) == Counter(b)` in expected $O(n + m)$ time and $O(k)$ space for $k$ distinct characters.

## Pattern matching and KMP
Naive matching checks a pattern of length $m$ at every position of text length $n$, taking $O(nm)$ worst-case time. **KMP** achieves $O(n + m)$ time and $O(m)$ space by precomputing a prefix table where `pi[i]` stores the longest proper prefix of `pattern[:i + 1]` that is also a suffix. On a mismatch at pattern index `j`, jump back to `pi[j - 1]` (not `j - 1`) so characters already matched never get re-compared.

```python
def prefix_function(pattern):
    pi = [0] * len(pattern)
    for i in range(1, len(pattern)):
        j = pi[i - 1]
        while j and pattern[i] != pattern[j]:
            j = pi[j - 1]
        if pattern[i] == pattern[j]:
            j += 1
        pi[i] = j
    return pi

def kmp(text, pattern):
    if not pattern:
        return list(range(len(text) + 1))
    pi = prefix_function(pattern)
    matches = []
    j = 0
    for i, char in enumerate(text):
        while j and char != pattern[j]:
            j = pi[j - 1]
        if char == pattern[j]:
            j += 1
        if j == len(pattern):
            matches.append(i - j + 1)
            j = pi[j - 1]
    return matches

assert kmp('ababa', 'aba') == [0, 2]
```

Because each fallback strictly decreases `j`, total fallback steps cannot exceed the increments of `j`, bounding total runtime to $O(n + m)$ with $O(m)$ table space (excluding returned match indices).


**Overlapping matches - selected execution states**

| Operation | State |
| --- | --- |
| Next: if not pattern: | text = "abababa"; pattern = "aba" |
| Next: while j and pattern[i] != pattern[j]: | pattern = "aba"; pi = [0, 0, 0]; i = 2; j = 0 |
| Next: if char == pattern[j]: | text = "abababa"; pattern = "aba"; pi = [0, 0, 1]; matches = []; j = 0; i = 0; char = "a" |
| Next: j += 1 | text = "abababa"; pattern = "aba"; pi = [0, 0, 1]; matches = []; j = 2; i = 2; char = "a" |
| Next: while j and char != pattern[j]: | text = "abababa"; pattern = "aba"; pi = [0, 0, 1]; matches = [0]; j = 2; i = 4; char = "a" |
| Next: for i, char in enumerate(text): | text = "abababa"; pattern = "aba"; pi = [0, 0, 1]; matches = [0, 2]; j = 2; i = 5; char = "b" |
| Complete. Result: [0, 2, 4] | text = "abababa"; pattern = "aba"; pi = [0, 0, 1]; matches = [0, 2, 4]; j = 1; i = 6; char = "a" |


## Rabin-Karp rolling hash
**Rabin-Karp** compares a rolling modular hash of each window against the pattern hash, updating in $O(1)$ by subtracting the outgoing character's weighted term, multiplying by `base`, and adding the incoming character. Because distinct strings can collide, always verify matching characters before reporting a hit. Expected time is $O(n + m)$ plus match verification (still $O(nm)$ worst case under adversarial collisions); adding a second hash lowers collision odds sharply without guaranteeing equality.

```python
def rabin_karp(text, pattern):
    n, m = len(text), len(pattern)
    if not m:
        return list(range(n + 1))
    if m > n:
        return []
    base, mod = 257, 1_000_000_007
    weight = pow(base, m - 1, mod)
    target = window = 0
    for i in range(m):
        target = (target * base + ord(pattern[i])) % mod
        window = (window * base + ord(text[i])) % mod
    matches = []
    for start in range(n - m + 1):
        if window == target and text[start:start + m] == pattern:
            matches.append(start)
        if start + m < n:
            window = ((window - ord(text[start]) * weight) * base
                      + ord(text[start + m])) % mod
    return matches

assert rabin_karp('ababa', 'aba') == [0, 2]
```

## Z-algorithm
The **Z-array** stores at each index `i` the length of the longest substring starting at `i` that matches a prefix of `s` (with `Z[0] = 0` by convention). By maintaining the rightmost matched Z-box `[left, right)`, the algorithm reuses earlier Z-values inside the box and compares characters only beyond `right`, achieving $O(n)$ time and $O(n)$ space. To search for a pattern, run it on `pattern + sentinel + text`, using a sentinel character absent from both strings.

```python
def z_function(s):
    z = [0] * len(s)
    left = right = 0
    for i in range(1, len(s)):
        if i < right:
            z[i] = min(right - i, z[i - left])
        while i + z[i] < len(s) and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > right:
            left, right = i, i + z[i]
    return z

assert z_function('aaaa') == [0, 3, 2, 1]
```


**Rolling hash - selected execution states**

| Operation | State |
| --- | --- |
| Next: n, m = len(text), len(pattern) | text = "ababa"; pattern = "aba" |
| Next: target = (target * base + ord(pattern[i])) % mod | text = "ababa"; pattern = "aba"; n = 5; m = 3; base = 257; mod = 1000000007; weight = 66049; target = 0; window = 0; i = 0 |
| Next: window = (window * base + ord(text[i])) % mod | text = "ababa"; pattern = "aba"; n = 5; m = 3; base = 257; mod = 1000000007; weight = 66049; target = 6432036; window = 25027; i = 2 |
| Next: window = ((window - ord(text[start]) * weight) * base | text = "ababa"; pattern = "aba"; n = 5; m = 3; base = 257; mod = 1000000007; weight = 66049; target = 6432036; window = 6432036; i = 2; matches = [0]; start = 0 |
| Next: if start + m < n: | text = "ababa"; pattern = "aba"; n = 5; m = 3; base = 257; mod = 1000000007; weight = 66049; target = 6432036; window = 6497829; i = 2; matches = [0]; start = 1 |
| Next: if window == target and text[start:start + m] == pattern: | text = "ababa"; pattern = "aba"; n = 5; m = 3; base = 257; mod = 1000000007; weight = 66049; target = 6432036; window = 6432036; i = 2; matches = [0]; start = 2 |
| Complete. Result: [0, 2] | text = "ababa"; pattern = "aba"; n = 5; m = 3; base = 257; mod = 1000000007; weight = 66049; target = 6432036; window = 6432036; i = 2; matches = [0, 2]; start = 2 |


Sources: [Prefix function](https://cp-algorithms.com/string/prefix-function.html), [Z-function](https://cp-algorithms.com/string/z-function.html), [Rabin-Karp](https://cp-algorithms.com/string/rabin-karp.html).

## Practice problems

- [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) · LeetCode · Easy
- [Valid Anagram](https://leetcode.com/problems/valid-anagram/) · LeetCode · Easy
- [Find the Index of the First Occurrence in a String](https://leetcode.com/problems/find-the-index-of-the-first-occurrence-in-a-string/) · LeetCode · Easy
- [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) · LeetCode · Medium
