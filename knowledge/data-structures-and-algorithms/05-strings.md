# Strings

## String operations, palindromes and anagrams
A Python **string** is an immutable sequence of Unicode code points. Indexing accesses a code point, not necessarily a user-perceived character. Slicing and case conversion create new strings. Repeated concatenation can copy an increasingly large prefix; build pieces in a list and use ''.join(parts).

A **palindrome** reads the same in both directions. Compare opposite positions in O(n) time and O(1) space. Decide whether case, punctuation and Unicode normalization matter before comparing. Expanding around each center finds the longest palindromic substring in $O(n^2)$ time and $O(1)$ space; **Manacher's algorithm** brings that down to $O(n)$. **Anagrams** have the same character counts. Counter(a)==Counter(b) takes expected O(n+m) time and O(k) space for k distinct characters.

## Pattern matching and KMP
Naive matching tests a pattern of length m at each text position, taking O(nm) worst-case time. **KMP** uses a prefix table to avoid comparing known matches again. pi[i] is the length of the longest proper prefix of pattern[:i+1] that is also its suffix. After a mismatch, fall back to pi[j-1], not j-1.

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

Fallbacks undo previous advances, giving O(n+m) total time. Prefix storage is O(m), excluding returned matches.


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
**Rabin-Karp** compares window hashes before checking characters. Remove the outgoing character's weighted contribution, shift the hash and add the incoming character. Modular hashes can collide. Verify characters to guarantee correctness. With a suitable hash, expected work is O(n+m) plus reported-match verification. Worst-case verification can take O(nm). A second hash reduces collision probability but does not prove equality.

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
The **Z-array** stores the prefix-match length starting at each position. Maintain a matched interval [left,right). Reuse an earlier Z value inside this interval, then compare only beyond its known end. This gives O(n) time and O(n) output space. Here Z[0]=0 by convention. For pattern matching, process pattern + separator + text, using a separator absent from both inputs.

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
