# Binary trees

## Tree terminology and binary-tree types
A **tree** is a connected acyclic graph. A rooted tree assigns a parent to every node except the root. A leaf has no children. A binary tree has at most two children per node. A full binary tree has zero or two children per node. A complete tree fills every level except possibly the last, which fills left to right. A perfect tree fills every level.

**Depth** counts edges from the root. **Height** counts edges on the longest downward path. These notes give an empty tree height -1 and a leaf height 0. A tree with n nodes has n-1 edges. A binary tree of height h has at most 2^(h+1)-1 nodes. A chain has height n-1.

## Preorder, inorder and postorder
**Preorder** visits root, left, right. **Inorder** visits left, root, right. **Postorder** visits left, right, root. Each visits n nodes in O(n) time. Recursive auxiliary space is O(h), not always O(log n). Iterative traversals use an explicit stack to prevent recursion-limit errors, and **Morris traversal** creates temporary leaf-to-successor threads for $O(n)$ time with $O(1)$ auxiliary space. The returned traversal takes O(n) space.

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
**Level order** uses BFS with a queue. Process the current queue length to collect exactly one level. Time is O(n), auxiliary queue space O(w) for maximum width w. Recording each node's horizontal column during level order yields **vertical order** and **top/bottom/left/right views**. Use deque.popleft rather than list.pop(0).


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
A tree's **diameter** is the maximum number of edges on a path between any two nodes. At a node, a path through both subtrees has left_height+right_height+2 edges. A height computation can update the diameter in the same pass: O(n) time and O(h) stack.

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

A **height-balanced tree** has subtree heights differing by at most one at every node. Checking only the root is insufficient. Compute heights bottom-up and propagate a failure marker. This takes O(n), unlike repeatedly recomputing subtree heights, which can take O(n²).

## Lowest Common Ancestor
The **LCA** is the deepest node that is an ancestor of both targets. A node counts as its own ancestor. In a general binary tree, recurse into both children. If both return a target, the current node is the LCA. Otherwise propagate the nonempty result. This takes O(n) time and O(h) stack. The simple pattern assumes both target nodes exist; verify presence separately when required. A BST can instead use ordered comparisons.

## Tree construction
For distinct values, preorder supplies the root and inorder splits its left and right subtrees. An index map avoids repeated searches. Build with index ranges and a preorder cursor for O(n) time and O(n) map/stack space. Duplicate values need additional identity information. Preorder alone does not uniquely determine an arbitrary binary tree; inorder plus postorder also reconstructs uniquely for distinct values, while preorder plus postorder is insufficient in general unless the tree is **full** (every node has 0 or 2 children).

Sources: [Tree traversal visual references](https://visualgo.net/en/bst), [Python deque](https://docs.python.org/3/library/collections.html#collections.deque).

## Practice problems

- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) · LeetCode · Easy
- [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) · LeetCode · Medium
- [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) · LeetCode · Medium
- [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/) · LeetCode · Medium
- [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/) · LeetCode · Hard
