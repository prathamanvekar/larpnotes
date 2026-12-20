
### Terminology and representations
A **graph** has vertices and edges. Edges can be directed or undirected, weighted or unweighted. A path follows edges. A cycle returns to its start. A connected component is a maximal mutually connected region in an undirected graph. A directed graph can require weak or strong connectivity. Specify which.

An **adjacency list** stores each vertex's neighbors in O(V+E) space and supports O(degree) neighbor scans. An **adjacency matrix** uses O(V²) space and O(1) edge lookup. An undirected adjacency list stores each edge twice. Parallel edges and self-loops can affect cycle detection and must match the problem's assumptions.

### Breadth-first search
**BFS** uses a FIFO queue to visit vertices in order of increasing distance from the source. Mark each vertex when you add it to the queue. Otherwise, two neighbors can add the same vertex before you remove it.

In an unweighted graph, the first discovery gives the fewest edges. To recover the path, record the parent at first discovery. Follow the parents from the destination to the source and reverse the result. With adjacency lists, BFS takes O(V+E) time and O(V) extra space. Scanning a full adjacency matrix takes O(V²) time in the worst case. For graphs with edge weights in `{0, 1}`, **0-1 BFS** uses a deque (pushing weight-0 neighbors to the front and weight-1 neighbors to the back) in $O(V + E)$. For known start and target pairs, **bidirectional BFS** expands from both ends to cut the explored frontier dramatically. **Multi-source BFS** seeds the queue with all starting nodes at distance 0 (such as grid spreading problems).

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

<!-- diagram:graph-bfs -->

### Depth-first search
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

### Components and flood fill
Start a traversal from each unvisited vertex to enumerate undirected components. Total work remains O(V+E), not that amount per vertex. **Flood fill** treats grid cells as vertices with allowed neighbor moves. Mark on discovery and check boundaries. Four-neighbor and eight-neighbor connectivity give different components. A grid fill takes O(rows·cols) worst-case time and space.

### Cycle detection
In a simple undirected graph, a visited neighbor other than the DFS parent implies a cycle. With parallel edges, track edge IDs so that only the exact parent edge is ignored. In a directed graph, use unseen/active/finished colors. An edge to an active vertex is a back edge and proves a cycle. An edge to any visited vertex does not. Both tests take O(V+E) time and O(V) state.

### Bipartite graphs
A **bipartite graph** permits two vertex colors with every edge joining opposite colors. BFS or DFS assigns the opposite color to each uncolored neighbor. An edge whose endpoints share a color proves failure. Restart in every component. An undirected graph is bipartite exactly when it has no odd cycle. Time is O(V+E), space O(V).

Sources: [BFS](https://cp-algorithms.com/graph/breadth-first-search.html), [DFS](https://cp-algorithms.com/graph/depth-first-search.html), [Bipartite check](https://cp-algorithms.com/graph/bipartite-check.html).

### Practice problems: Graphs

- [Number of Islands](https://leetcode.com/problems/number-of-islands/) · LeetCode · Medium
- [Clone Graph](https://leetcode.com/problems/clone-graph/) · LeetCode · Medium
- [Surrounded Regions](https://leetcode.com/problems/surrounded-regions/) · LeetCode · Medium
