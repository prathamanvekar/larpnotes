# Binary search trees

## BST properties and searching
A **binary search tree (BST)** places smaller keys in the left subtree and larger keys in the right subtree. These notes require distinct keys. If duplicates are allowed, define their placement or store a count. The condition applies to entire subtrees, not only immediate children. Inorder traversal gives sorted order.

Search follows one child after comparing the current key. Insertion follows the same path and attaches a leaf. Both take O(h) time for height h. A balanced tree gives O(log n); a sorted insertion sequence can create a chain and O(n) worst-case operations. Iterative search uses O(1) auxiliary space.

## Insertion and deletion
Deletion has three cases. A leaf can be removed. A node with one child is replaced by that child. For two children, copy the inorder successor's key and delete that successor from the right subtree. References and additional payload must be handled consistently. Time is O(h), with O(h) recursive stack space.

```python
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right

def bst_insert(root, value):
    if root is None:
        return TreeNode(value)
    if value < root.value:
        root.left = bst_insert(root.left, value)
    elif value > root.value:
        root.right = bst_insert(root.right, value)
    return root

def bst_search(root, value):
    while root and root.value != value:
        root = root.left if value < root.value else root.right
    return root

def bst_delete(root, value):
    if root is None:
        return None
    if value < root.value:
        root.left = bst_delete(root.left, value)
    elif value > root.value:
        root.right = bst_delete(root.right, value)
    elif root.left is None:
        return root.right
    elif root.right is None:
        return root.left
    else:
        successor = root.right
        while successor.left:
            successor = successor.left
        root.value = successor.value
        root.right = bst_delete(root.right, successor.value)
    return root

root = None
for value in [4, 2, 6, 1, 3, 5, 7]:
    root = bst_insert(root, value)
root = bst_delete(root, 2)
assert bst_search(root, 2) is None and bst_search(root, 3) is not None
```

## Validation, predecessor and successor
Validate a BST with inherited open bounds. Checking only parent-child comparisons misses distant violations. A node's **successor** is the smallest larger key; its **predecessor** is the largest smaller key. For a node with a right subtree, the successor is its right subtree's minimum. Otherwise, follow ancestors while keeping the last larger candidate.

```python
def valid_bst(root):
    def check(node, low, high):
        if node is None:
            return True
        if not low < node.value < high:
            return False
        return (check(node.left, low, node.value)
                and check(node.right, node.value, high))
    return check(root, float('-inf'), float('inf'))
```

This function uses the TreeNode class defined above and assumes numeric finite keys. General comparable keys can use optional bounds instead of numeric infinities. Validation takes O(n) time and O(h) stack. Augmenting each node with its subtree size lets a BST answer $k$-th smallest (**order-statistic**) queries in $O(h)$.

## AVL trees and rotations
An **AVL tree** keeps each node's height difference in {-1,0,1}. Update heights after insertion or deletion. A right rotation fixes a left-left imbalance; a left rotation fixes right-right. Left-right first rotates the left child left, then the root right. Right-left does the symmetric pair. Rotations preserve inorder order while changing height. Each rotation is O(1); balanced search and updates are O(log n).


**Right rotation: left-left imbalance - selected execution states**

| Operation | State |
| --- | --- |
| Before: 3 has left child 2, which has left child 1. | node = {"node": 3} |
| After: 2 becomes root; 1 stays left, 3 becomes right. Inorder stays 1,2,3. | node = {"node": 2}; tree edges: 2 → 1, 2 → 3 |


## Red-black trees
A **red-black tree** uses colors and black-height rules to bound height by O(log n). No red node has a red child, and all paths to descendant null leaves have equal black height. Null leaves are black. Rotations and recoloring restore these invariants after changes. Compared with AVL trees, balancing rules differ; neither is universally faster for every workload. (For disk-backed databases and filesystems, multiway balanced **B-trees / B+ trees** increase node fan-out to reduce height and I/O.) Detailed implementation is linked only in optional reading.

**BST search for 5 - selected execution states**

| Operation | State |
| --- | --- |
| Next: while root and root.value != value: | root = {"node": 4, "next": null}; value = 5; active = 0; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Next: while root and root.value != value: | root = {"node": 5, "next": null}; value = 5; active = 5; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Complete. Result: {'node': 5, 'next': None} | root = {"node": 5, "next": null}; value = 5; active = 5; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |

**Insert a new leaf 8 - selected execution states**

| Operation | State |
| --- | --- |
| Next: if root is None: | root = {"node": 4, "next": null}; value = 8; active = 0; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Next: if root is None: | root = null; value = 8; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Complete. Result: {'node': 4, 'next': None} | root = {"node": 4, "next": null}; value = 8; active = 0; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7, 7 → 8 |

**Delete leaf 1 - selected execution states**

| Operation | State |
| --- | --- |
| Next: if root is None: | root = {"node": 4, "next": null}; value = 1; active = 0; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Next: elif value > root.value: | root = {"node": 1, "next": null}; value = 1; active = 3; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Complete. Result: {'node': 4, 'next': None} | root = {"node": 4, "next": null}; value = 1; active = 0; tree edges: 4 → 2, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |

**Delete a node with two children - selected execution states**

| Operation | State |
| --- | --- |
| Next: if root is None: | root = {"node": 4, "next": null}; value = 2; active = 0; tree edges: 4 → 2, 2 → 1, 2 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Next: root.right = bst_delete(root.right, successor.value) | root = {"node": 3, "next": null}; value = 2; successor = {"node": 3, "next": null}; active = 1; tree edges: 4 → 3, 3 → 1, 3 → 3, 4 → 6, 6 → 5, 6 → 7 |
| Complete. Result: {'node': 4, 'next': None} | root = {"node": 4, "next": null}; value = 2; active = 0; tree edges: 4 → 3, 3 → 1, 4 → 6, 6 → 5, 6 → 7 |

Sources: [Balanced search trees](https://opendatastructures.org/ods-python/), [BST visual references](https://visualgo.net/en/bst).

## Practice problems

- [Minimum Absolute Difference in BST](https://leetcode.com/problems/minimum-absolute-difference-in-bst/) · LeetCode · Easy
- [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) · LeetCode · Medium
- [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) · LeetCode · Medium
