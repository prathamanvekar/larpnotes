# Stacks

## LIFO and stack operations
A **stack** follows **last in, first out (LIFO)** order. Python lists support amortized $O(1)$ `append`, $O(1)$ `pop`, and $O(1)$ peek via `stack[-1]` (check nonemptiness first), using $O(n)$ space for $n$ items.

## Balanced parentheses
Push opening brackets and require every closing bracket to match the **most recent** unmatched opener, confirming the stack is empty at the end. This runs in $O(n)$ time and worst-case $O(n)$ space.

```python
def balanced(s):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for char in s:
        if char in '([{':
            stack.append(char)
        elif char in pairs:
            if not stack or stack.pop() != pairs[char]:
                return False
    return not stack

assert balanced('([])') and not balanced('([)]')
```

## Expression evaluation
In postfix (RPN) evaluation, push operands and let each operator pop the *right* operand first, then the *left*, pushing the result back while rejecting missing or leftover operands. Infix expressions also handle precedence, associativity, and parentheses via an operator stack (Dijkstra's **shunting-yard** algorithm converts infix to postfix). Both process each token in $O(1)$ for $O(n)$ time and space; remember Python's `//` floors downward, so code truncation toward zero explicitly when required. A **Min Stack** supports $O(1)$ `getMin()` by storing the running minimum alongside each pushed value.

## Monotonic stacks and next elements
A **monotonic stack** maintains indices ordered by their array values. For "next strictly greater," each larger incoming value pops and resolves every smaller index still waiting on top (equal values stay on the stack; flip the comparison or equality to handle smaller or greater-or-equal variants). Because every index is pushed and popped at most once, total time and space are both $O(n)$.

```python
def next_greater(a):
    result = [-1] * len(a)
    stack = []
    for i, value in enumerate(a):
        while stack and a[stack[-1]] < value:
            result[stack.pop()] = i
        stack.append(i)
    return result

assert next_greater([2, 1, 2, 4]) == [3, 2, 3, -1]
```


**Balanced brackets - selected execution states**

| Operation | State |
| --- | --- |
| Next: stack = [] | s = "([])" |
| Next: if char in '([{': | s = "([])"; stack = []; pairs = {")": "(", "]": "[", "}": "{"}; char = "(" |
| Next: if char in '([{': | s = "([])"; stack = ["("]; pairs = {")": "(", "]": "[", "}": "{"}; char = "[" |
| Next: elif char in pairs: | s = "([])"; stack = ["(", "["]; pairs = {")": "(", "]": "[", "}": "{"}; char = "]" |
| Next: if char in '([{': | s = "([])"; stack = ["("]; pairs = {")": "(", "]": "[", "}": "{"}; char = ")" |
| Next: for char in s: | s = "([])"; stack = []; pairs = {")": "(", "]": "[", "}": "{"}; char = ")" |
| Complete. Result: True | s = "([])"; stack = []; pairs = {")": "(", "]": "[", "}": "{"}; char = ")" |


The stack and result store **indices** rather than values so duplicate values stay distinguishable, leaving `-1` for unresolved entries. A classic extension is **Largest Rectangle in Histogram**, which finds each bar's nearest smaller neighbors on both sides in $O(n)$.

Sources: [Python stacks](https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks), [Monotonic structures](https://cp-algorithms.com/data_structures/stack_queue_modification.html).

## Practice problems

- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) · LeetCode · Easy
- [Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/) · LeetCode · Medium
- [Basic Calculator](https://leetcode.com/problems/basic-calculator/) · LeetCode · Hard
