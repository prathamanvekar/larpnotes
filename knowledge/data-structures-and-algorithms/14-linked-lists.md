# Linked lists

## Singly, doubly and circular lists
A **singly linked list** stores a value and next reference per node. A **doubly linked list** also stores prev, supporting backward traversal and O(1) removal when the node is known. A **circular list** links its last node back to the first. Traversal must stop after returning to its starting node, not only at None.

Locating an index or value takes O(n). Inserting after a known node takes O(1). Removing a singly linked node normally requires its predecessor; finding it can take O(n). Maintaining a tail permits O(1) append. Unlike a Python list, linked nodes do not support O(1) indexed access and carry reference overhead.

## Reversal and pointer reassignment
Save the next reference before overwriting it. Then link the current node to the reversed prefix. Each iteration preserves all remaining nodes. Time is O(n), auxiliary space O(1).

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def reverse_list(head):
    previous = None
    current = head
    while current:
        following = current.next
        current.next = previous
        previous, current = current, following
    return previous

head = Node(1, Node(2, Node(3)))
head = reverse_list(head)
assert head.value == 3 and head.next.next.value == 1
```


**Reverse links - selected execution states**

| Operation | State |
| --- | --- |
| Next: previous = None | head = {"node": 1, "next": 2}; next links: 1 → 2, 2 → 3, 3 → null |
| Next: following = current.next | head = {"node": 1, "next": 2}; previous = null; current = {"node": 1, "next": 2}; next links: 1 → 2, 2 → 3, 3 → null |
| Next: while current: | head = {"node": 1, "next": null}; previous = {"node": 1, "next": null}; current = {"node": 2, "next": 3}; following = {"node": 2, "next": 3}; next links: 1 → null, 2 → 3, 3 → null |
| Next: previous, current = current, following | head = {"node": 1, "next": null}; previous = {"node": 1, "next": null}; current = {"node": 2, "next": 1}; following = {"node": 3, "next": null}; next links: 1 → null, 2 → 1, 3 → null |
| Next: current.next = previous | head = {"node": 1, "next": null}; previous = {"node": 2, "next": 1}; current = {"node": 3, "next": null}; following = null; next links: 1 → null, 2 → 1, 3 → null |
| Next: return previous | head = {"node": 1, "next": null}; previous = {"node": 3, "next": 2}; current = null; following = null; next links: 1 → null, 2 → 1, 3 → 2 |
| Complete. Result: {'node': 3, 'next': 2} | head = {"node": 1, "next": null}; previous = {"node": 3, "next": 2}; current = null; following = null; next links: 1 → null, 2 → 1, 3 → 2 |


## Merging sorted lists
Keep a dummy head and output tail. Repeatedly attach the smaller current node, then advance that input and the tail. Finally attach the remaining suffix. Reusing nodes takes O(n+m) time and O(1) extra space. This mutates input links, so do not use it when the caller requires unchanged independent lists.

```python
def merge_lists(a, b):
    dummy = tail = Node(None)
    while a and b:
        if a.value <= b.value:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next

assert merge_lists(Node(1, Node(3)), Node(2)).next.value == 2
```

## Middle node and Floyd cycle detection
Move slow one link and fast two links. On an acyclic list, slow reaches the middle when fast reaches the end. With an even length, the usual loop returns the second middle.

**Floyd's algorithm** detects a cycle when these references meet. Inside a cycle, their relative position advances one step each iteration. A meeting therefore occurs within one cycle length. Reset one reference to head and move both one step; their next meeting is the cycle entry: if the entry lies distance $a$ from head, the meeting lies $b$ past entry, and the cycle has length $C$, then $2(a + b) = a + b + kC$ yields $a = kC - b$, so advancing $a$ steps from both points meets at entry. Time is O(n), auxiliary space O(1). Compare node identity, not equal values. Combining a **doubly linked list** with a hash map (key → node) also implements an **LRU cache** with $O(1)$ `get` and `put`.

```python
def cycle_entry(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            entry = head
            while entry is not slow:
                entry, slow = entry.next, slow.next
            return entry
    return None

a, b, c = Node(1), Node(2), Node(3)
a.next, b.next, c.next = b, c, b
assert cycle_entry(a) is b and cycle_entry(None) is None
```

Sources: [Floyd cycle detection](https://cp-algorithms.com/others/tortoise_and_hare.html).

## Practice problems

- [Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) · LeetCode · Easy
- [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) · LeetCode · Easy
- [Reverse Linked List II](https://leetcode.com/problems/reverse-linked-list-ii/) · LeetCode · Medium
- [Reverse Nodes in k-Group](https://leetcode.com/problems/reverse-nodes-in-k-group/) · LeetCode · Hard
