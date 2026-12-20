# Stacks

## LIFO and stack operations
A **stack** removes the most recently added item first: last in, first out. Use list.append and list.pop for amortized O(1) push and O(1) end removal. Read stack[-1] to peek after checking that the stack is nonempty. Storing n items takes O(n) space.

## Balanced parentheses
Push opening brackets. Each closing bracket must match the latest opening bracket, not any earlier bracket. At the end, the stack must be empty. This invariant gives O(n) time and O(n) worst-case space.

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
For postfix expressions, push operands. An operator pops the right operand first, then the left, and pushes the result. Infix evaluation also needs precedence, associativity and parentheses handling, usually through an operator stack (Dijkstra's **shunting-yard** algorithm translates infix to postfix). A **Min Stack** provides $O(1)$ `getMin()` by storing the running minimum beside each pushed item. Evaluate each token a constant number of times for O(n) time and O(n) space. Reject missing operands and extra final operands. Python // rounds down; implement truncation toward zero explicitly when the problem requires it.

## Monotonic stacks and next elements
A **monotonic stack** keeps candidates ordered by value. For next strictly greater elements, a new larger value resolves smaller values on the stack. Each index is pushed and popped at most once, giving O(n) time and O(n) space. Equal values remain unresolved for strictly greater queries. Reverse the comparison for next smaller; change equality handling for greater-or-equal variants.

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


The result contains indices, not values. This avoids ambiguity when values repeat. Unresolved indices keep -1. A classic extension is **Largest Rectangle in Histogram**, finding each bar's nearest smaller bars on both sides in $O(n)$.

Sources: [Python stacks](https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks), [Monotonic structures](https://cp-algorithms.com/data_structures/stack_queue_modification.html).

## Practice problems

- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) · LeetCode · Easy
- [Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/) · LeetCode · Medium
- [Basic Calculator](https://leetcode.com/problems/basic-calculator/) · LeetCode · Hard
