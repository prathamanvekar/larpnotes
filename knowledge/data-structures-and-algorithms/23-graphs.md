# Graphs

## Terminology and representations
A **graph** pairs vertices ($V$) with edges ($E$) that may be directed or undirected and weighted or unweighted. Paths follow edges, cycles return to their starting vertex, and connectivity means maximal mutually reachable components (undirected) or explicitly weak vs strong connectivity (directed).

Choose the representation to match density: an **adjacency list** uses $O(V + E)$ space (storing undirected edges twice) with $O(\text{degree})$ neighbor scans, while an **adjacency matrix** uses $O(V^2)$ space with $O(1)$ edge lookup. Confirm upfront whether parallel edges or self-loops can appear, since they affect cycle checks.

## Breadth-first search
**BFS** explores vertices in increasing distance from the source using a FIFO queue; mark each vertex *when enqueuing* rather than when dequeuing so neighbors never push duplicates. Recording each node's parent on discovery reconstructs shortest unweighted paths by backtracking from destination to source.

BFS runs in $O(V + E)$ time and $O(V)$ space on adjacency lists ($O(V^2)$ on a matrix). Three high-yield variants build directly on it:

- **0-1 BFS** handles weights in `{0, 1}` in $O(V + E)$ with a deque (push weight-0 edges to the front, weight-1 to the back).
- **Bidirectional BFS** searches from both start and target to shrink the explored frontier dramatically.
- **Multi-source BFS** seeds the queue with all starting nodes at distance `0` (ideal for grid-spreading problems).

```python
from collections import deque

def bfs(graph, start):
    distance = [-1] * len(graph)
    distance[start] = 0
    queue = deque([start])
    while queue:
        u = queue.popleft()
        for v in graph[u]:
            if distance[v] == -1:
                distance[v] = distance[u] + 1
                queue.append(v)
    return distance

graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]
assert bfs(graph, 0) == [0, 1, 1, 2, -1]
```


**BFS layers - selected execution states**

| Operation | State |
| --- | --- |
| Next: distance = [-1] * len(graph) | graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]; start = 0 |
| Next: if distance[v] == -1: | graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]; start = 0; distance = [0, -1, -1, -1, -1]; queue = []; u = 0; v = 1 |
| Next: for v in graph[u]: | graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]; start = 0; distance = [0, 1, 1, -1, -1]; queue = [1, 2]; u = 0; v = 2 |
| Next: distance[v] = distance[u] + 1 | graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]; start = 0; distance = [0, 1, 1, -1, -1]; queue = [2]; u = 1; v = 3 |
| Next: for v in graph[u]: | graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]; start = 0; distance = [0, 1, 1, 2, -1]; queue = [3]; u = 2; v = 0 |
| Next: for v in graph[u]: | graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]; start = 0; distance = [0, 1, 1, 2, -1]; queue = []; u = 3; v = 1 |
| Complete. Result: [0, 1, 1, 2, -1] | graph = [[1, 2], [0, 3], [0, 3], [1, 2], []]; start = 0; distance = [0, 1, 1, 2, -1]; queue = []; u = 3; v = 2 |


## Depth-first search
**DFS** follows each branch to its end before backtracking, using recursion or an explicit stack with a `visited` set to avoid cycles in $O(V + E)$ time and $O(V)$ space. On deep graphs, an iterative stack safely avoids Python's recursion limit.

```python
def dfs(graph, start):
    seen, order, stack = {start}, [], [start]
    while stack:
        u = stack.pop()
        order.append(u)
        for v in reversed(graph[u]):
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return order

assert set(dfs(graph, 0)) == {0, 1, 2, 3}
```

Note that this simple vertex stack handles reachability; algorithms needing exact entry/exit timestamps should store `(node, neighbor_iter)` frames instead.

## Components and flood fill
Launching a traversal from each unvisited vertex finds all undirected components in $O(V + E)$ *total* time (not per vertex). **Flood fill** applies the same scan to a grid (worst-case $O(\text{rows} \cdot \text{cols})$ time and space), marking cells on discovery and remembering that 4-neighbor vs 8-neighbor moves define different components.

## Cycle detection
In a simple undirected graph, encountering any visited neighbor other than the DFS parent indicates a cycle (with parallel edges, track edge IDs so only the exact parent edge is skipped). In a directed graph, use **unseen / active / finished** colors: only an edge to an *active* vertex (a back edge) proves a cycle, not an edge to an already finished node. Both checks run in $O(V + E)$ time and $O(V)$ space.

## Bipartite graphs
A **bipartite graph** can be 2-colored so every edge connects opposite colors, which holds exactly when an undirected graph has no odd cycle. Run BFS or DFS across every component, coloring neighbors opposite to the current node and failing if any edge links identical colors ($O(V + E)$ time, $O(V)$ space).

Sources: [BFS](https://cp-algorithms.com/graph/breadth-first-search.html), [DFS](https://cp-algorithms.com/graph/depth-first-search.html), [Bipartite check](https://cp-algorithms.com/graph/bipartite-check.html).

## Practice problems

- [Number of Islands](https://leetcode.com/problems/number-of-islands/) · LeetCode · Medium
- [Clone Graph](https://leetcode.com/problems/clone-graph/) · LeetCode · Medium
- [Surrounded Regions](https://leetcode.com/problems/surrounded-regions/) · LeetCode · Medium
