# Linked lists

## Singly, doubly and circular lists
A **singly linked list** stores a value and `next` pointer per node, while a **doubly linked list** adds `prev` for backward walks and $O(1)$ removal given the node itself. A **circular list** points its tail back to the head, so traversals must stop upon returning to the start rather than only at `None`.

Unlike Python lists, linked lists lack $O(1)$ random indexing and carry per-node pointer overhead. Lookup takes $O(n)$, inserting after a known node takes $O(1)$, appending takes $O(1)$ with a tail pointer, and deleting a singly linked node usually requires finding its predecessor in $O(n)$.

## Reversal and pointer reassignment
To reverse a list in $O(n)$ time and $O(1)$ space, save `current.next` before redirecting it to `previous`, keeping every remaining node reachable after each iteration.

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
Use a dummy head and `tail` pointer to attach the smaller current node from either list in $O(n + m)$ time and $O(1)$ extra space, then link whichever suffix remains. Because this reuses existing nodes, it mutates the input lists.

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
Advancing `slow` by one step and `fast` by two steps lands `slow` at the middle of an acyclic list once `fast` reaches the end (returning the second middle for even lengths).

If a cycle exists, **Floyd's algorithm** guarantees the pointers meet inside it within one cycle length because `fast` closes the gap by one node per iteration. To locate the cycle entry in $O(n)$ time and $O(1)$ space, reset one pointer to `head` and walk both one step at a time until they meet again. If the entry sits distance $a$ from `head`, the meeting sits $b$ past entry, and the cycle length is $C$, then $2(a + b) = a + b + kC$ rearranges to $a = kC - b$, so both pointers arrive at the entry together. Always compare node identity (`is`), never node values. Pairing a **doubly linked list** with a hash map (`key → node`) also builds an **LRU cache** with $O(1)$ `get` and `put`.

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
