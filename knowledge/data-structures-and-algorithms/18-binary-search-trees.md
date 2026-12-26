# Binary search trees

## BST properties and searching
A **binary search tree (BST)** requires every key in a node's left subtree to be smaller and every key in its right subtree to be larger (checking immediate children alone is not enough), making inorder traversal yield sorted order. These notes assume distinct keys unless duplicates are explicitly counted or assigned a side.

Both search and insertion follow a single root-to-leaf path in $O(h)$ time ($O(\log n)$ when balanced, degrading to $O(n)$ if sorted insertions build a chain); iterative search keeps auxiliary space $O(1)$.

## Insertion and deletion
Deleting a BST node splits into three cases: remove a leaf directly, or splice out a one-child node by promoting its child. For two children, copy the inorder successor's key and recursively delete that successor from the right subtree (keeping any associated payloads consistent). Time and recursive stack space are both $O(h)$.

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
Validate a BST by passing inherited open `(low, high)` bounds down the tree, since checking only parent-child pairs misses deeper violations. A node's **successor** is the smallest larger key (its right subtree's minimum, or the last ancestor where we branched left); its **predecessor** is symmetric (largest smaller key).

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

This helper reuses `TreeNode` above for finite numeric keys (use optional bounds for general comparable types) and runs in $O(n)$ time and $O(h)$ stack space. Storing subtree sizes augments a BST to answer $k$-th smallest (**order-statistic**) queries in $O(h)$.

## AVL trees and rotations
An **AVL tree** maintains each node's balance factor (`left_height - right_height`) in `{-1, 0, 1}` using $O(1)$ rotations that alter heights while preserving inorder order. **LL** fixes with a right rotation, **RR** with a left rotation, **LR** rotates the left child left then the root right, and **RL** does the symmetric pair. Updates and lookups stay guaranteed $O(\log n)$.


**Right rotation: left-left imbalance - selected execution states**

| Operation | State |
| --- | --- |
| Before: 3 has left child 2, which has left child 1. | node = {"node": 3} |
| After: 2 becomes root; 1 stays left, 3 becomes right. Inorder stays 1,2,3. | node = {"node": 2}; tree edges: 2 → 1, 2 → 3 |


## Red-black trees
A **red-black tree** keeps height $O(\log n)$ via coloring invariants restored with rotations and recoloring: no red node has a red child, null leaves are black, and every root-to-null path holds the same number of black nodes. Its balancing trade-off differs from AVL (neither wins on every workload). For disk-backed databases and filesystems, multiway **B-trees / B+ trees** widen node fan-out to minimize tree height and I/O. (Full implementation details live in optional reading.)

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
