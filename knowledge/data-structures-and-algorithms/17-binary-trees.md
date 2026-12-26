# Binary trees

## Tree terminology and binary-tree types
A **tree** is a connected acyclic graph; a rooted tree assigns every node except the root a parent, with **leaves** having no children. In binary trees (at most 2 children per node), distinguish **full** (0 or 2 children per node), **complete** (every level filled except possibly the last, packed left to right), and **perfect** (every level completely filled).

**Depth** counts edges from the root, while **height** counts edges on the longest downward path (these notes assign height `-1` to an empty tree and `0` to a leaf). Any $n$-node tree has $n - 1$ edges, a binary tree of height $h$ holds at most $2^{h+1} - 1$ nodes, and a degenerate chain reaches height $n - 1$.

## Preorder, inorder and postorder
Depth-first traversals visit nodes in three orders: **preorder** (root, left, right), **inorder** (left, root, right), and **postorder** (left, right, root). All three run in $O(n)$ time with $O(h)$ recursive stack space (not necessarily $O(\log n)$ on skewed trees) plus $O(n)$ output. Use an explicit stack to avoid Python's recursion limit, or **Morris traversal** (temporary leaf-to-successor threads) for $O(n)$ time and $O(1)$ auxiliary space.

```python
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right

def traversal(root, order='inorder'):
    result = []
    def visit(node):
        if node is None:
            return
        if order == 'preorder':
            result.append(node.value)
        visit(node.left)
        if order == 'inorder':
            result.append(node.value)
        visit(node.right)
        if order == 'postorder':
            result.append(node.value)
    if order not in ('preorder', 'inorder', 'postorder'):
        raise ValueError('unknown traversal')
    visit(root)
    return result

root = TreeNode(2, TreeNode(1), TreeNode(3))
assert traversal(root) == [1, 2, 3]
```

## Level-order traversal
**Level-order traversal** runs BFS with a `collections.deque` (never `list.pop(0)`), snapshotting queue length per round to group each level cleanly in $O(n)$ time and $O(w)$ queue space (where $w$ is maximum tree width). Recording each node's horizontal column extends this pattern to **vertical order** and **top/bottom/left/right views**.


**Preorder - selected execution states**

| Operation | State |
| --- | --- |
| Next: result = [] | root = {"node": 4, "next": null}; order = "preorder" |
| Next: result.append(node.value) | node = {"node": 1, "next": null}; order = "preorder"; result = [4, 2] |
| Next: if order == 'preorder': | node = {"node": 3, "next": null}; order = "preorder"; result = [4, 2, 1] |
| Return None | node = {"node": 2, "next": null}; order = "preorder"; result = [4, 2, 1, 3] |
| Next: visit(node.right) | node = {"node": 5, "next": null}; order = "preorder"; result = [4, 2, 1, 3, 6, 5] |
| Return None | node = null; order = "preorder"; result = [4, 2, 1, 3, 6, 5, 7] |
| Complete. Result: [4, 2, 1, 3, 6, 5, 7] | root = {"node": 4, "next": null}; order = "preorder"; result = [4, 2, 1, 3, 6, 5, 7] |


## Height, diameter and balance
A tree's **diameter** is the longest path in edges between any two nodes. Computing subtree heights bottom up lets each node update the best path passing through it (`left_height + right_height + 2`) in a single $O(n)$ pass with $O(h)$ stack space.

```python
def diameter(root):
    best = 0
    def height(node):
        nonlocal best
        if node is None:
            return -1
        left, right = height(node.left), height(node.right)
        best = max(best, left + right + 2)
        return 1 + max(left, right)
    height(root)
    return best

assert diameter(root) == 2 and diameter(None) == 0
```

A tree is **height-balanced** only if *every* node's left and right subtree heights differ by at most 1 (checking the root alone is not enough). Propagating a failure sentinel bottom up checks balance in $O(n)$ instead of recomputing heights repeatedly in $O(n^2)$.

## Lowest Common Ancestor
The **lowest common ancestor (LCA)** is the deepest node that is an ancestor of both targets (counting a node as its own ancestor). In a general binary tree, recurse into both subtrees: if both return a target, the current node is the LCA; otherwise bubble up whichever side is non-null. This takes $O(n)$ time and $O(h)$ stack (and assumes both targets exist unless verified separately); BSTs can use key comparisons instead.

## Tree construction
With distinct node values, **preorder** gives the root and **inorder** splits its left and right subtrees. Caching inorder indices in a hash map and passing index bounds with a preorder cursor reconstructs the tree in $O(n)$ time and space. **Inorder + postorder** also determines the tree uniquely, whereas **preorder** alone cannot, and **preorder + postorder** is unambiguous only when the tree is **full** (every node has 0 or 2 children). Duplicate values require extra identity information.

Sources: [Tree traversal visual references](https://visualgo.net/en/bst), [Python deque](https://docs.python.org/3/library/collections.html#collections.deque).

## Practice problems

- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) · LeetCode · Easy
- [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) · LeetCode · Medium
- [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) · LeetCode · Medium
- [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/) · LeetCode · Medium
- [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/) · LeetCode · Hard
