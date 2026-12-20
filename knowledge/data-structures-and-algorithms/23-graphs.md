# Graphs

## Terminology and representations
A **graph** has vertices and edges. Edges can be directed or undirected, weighted or unweighted. A path follows edges; a cycle returns to its start. A connected component is a maximal mutually connected region in an undirected graph. A directed graph can require weak or strong connectivity; specify which.

An **adjacency list** stores each vertex's neighbors in O(V+E) space and supports O(degree) neighbor scans. An **adjacency matrix** uses O(V²) space and O(1) edge lookup. An undirected adjacency list stores each edge twice. Parallel edges and self-loops can affect cycle detection and must match the problem's assumptions.

## Breadth-first search
**BFS** explores increasing edge distance using a FIFO queue. Mark vertices when enqueuing, not when removing them, to avoid repeated queue entries. In an unweighted graph, first discovery gives shortest-path distance: all shorter layers have already been explored. Time is O(V+E), space O(V), excluding the graph. When edge weights are in `{0, 1}`, **0-1 BFS** uses a deque (pushing weight-0 neighbors to the front and weight-1 neighbors to the back) in $O(V + E)$. For known start and target vertices, **bidirectional BFS** expands from both ends to shrink the explored frontier. **Multi-source BFS** initializes the queue with all starting nodes at distance 0 (as in grid spreading problems).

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
**DFS** follows a branch before returning to unexplored neighbors. Use recursion or an explicit stack. A visited set prevents cycles. Time is O(V+E), auxiliary space O(V). A long chain can exceed Python's recursion limit, so iterative traversal is safer when depth can be large.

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

This is a valid reachability traversal. When algorithms need exact recursive entry/exit events, use stack frames with a neighbor iterator, not just this vertex stack.

## Components and flood fill
Start a traversal from each unvisited vertex to enumerate undirected components. Total work remains O(V+E), not that amount per vertex. **Flood fill** treats grid cells as vertices with allowed neighbor moves. Mark on discovery and check boundaries. Four-neighbor and eight-neighbor connectivity give different components. A grid fill takes O(rows·cols) worst-case time and space.

## Cycle detection
In a simple undirected graph, a visited neighbor other than the DFS parent implies a cycle. With parallel edges, track edge IDs so that only the exact parent edge is ignored. In a directed graph, use unseen/active/finished colors. An edge to an active vertex is a back edge and proves a cycle; an edge to any visited vertex does not. Both tests take O(V+E) time and O(V) state.

## Bipartite graphs
A **bipartite graph** permits two vertex colors with every edge joining opposite colors. BFS or DFS assigns the opposite color to each uncolored neighbor. An edge whose endpoints share a color proves failure. Restart in every component. An undirected graph is bipartite exactly when it has no odd cycle. Time is O(V+E), space O(V).

Sources: [BFS](https://cp-algorithms.com/graph/breadth-first-search.html), [DFS](https://cp-algorithms.com/graph/depth-first-search.html), [Bipartite check](https://cp-algorithms.com/graph/bipartite-check.html).

## Practice problems

- [Number of Islands](https://leetcode.com/problems/number-of-islands/) · LeetCode · Medium
- [Clone Graph](https://leetcode.com/problems/clone-graph/) · LeetCode · Medium
- [Surrounded Regions](https://leetcode.com/problems/surrounded-regions/) · LeetCode · Medium
