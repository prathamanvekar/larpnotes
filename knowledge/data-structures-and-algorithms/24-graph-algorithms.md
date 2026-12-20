# Graph algorithms

## Topological sorting: DFS and Kahn
A **topological order** places each directed edge's source before its destination. It exists exactly for directed acyclic graphs. DFS produces an order by reversing finish order, provided active-state checks detect cycles. Time is O(V+E), with O(V) state and stack.

**Kahn's algorithm** repeatedly removes an indegree-zero vertex and decreases its neighbors' indegrees. No incoming dependency remains when a vertex is selected. If fewer than V vertices are removed, a cycle exists. Multiple valid orders are possible.

```python
from collections import deque

def topological(graph):
    degree = [0] * len(graph)
    for neighbors in graph:
        for v in neighbors:
            degree[v] += 1
    queue = deque(i for i, d in enumerate(degree) if d == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in graph[u]:
            degree[v] -= 1
            if degree[v] == 0:
                queue.append(v)
    return order if len(order) == len(graph) else None

assert topological([[1, 2], [3], [3], []]) == [0, 1, 2, 3]
assert topological([[1], [0]]) is None
```

## Relaxation and Dijkstra
**Relaxation** replaces dist[v] when dist[u]+weight is smaller. **Dijkstra** repeatedly finalizes the smallest tentative distance. Nonnegative weights ensure no later path can improve it. Negative edges invalidate this argument, even without a negative cycle.

```python
import heapq

def dijkstra(graph, start):
    if any(w < 0 for row in graph for _, w in row):
        raise ValueError('Dijkstra requires nonnegative weights')
    distance = [float('inf')] * len(graph)
    distance[start] = 0
    heap = [(0, start)]
    while heap:
        current, u = heapq.heappop(heap)
        if current != distance[u]:
            continue
        for v, weight in graph[u]:
            candidate = current + weight
            if candidate < distance[v]:
                distance[v] = candidate
                heapq.heappush(heap, (candidate, v))
    return distance

assert dijkstra([[(1, 4), (2, 1)], [], [(1, 2)]], 0) == [0, 3, 1]
```

Lazy heap entries require stale-distance checks. With a simple graph, time is O((V+E) log V). More generally, the lazy heap bound is O(V+E log(E+1)), with O(V+E) extra storage. Unreachable distances remain infinity.


**Dijkstra relaxation - selected execution states**

| Operation | State |
| --- | --- |
| Next: if any(w < 0 for row in graph for _, w in row): | graph = [[[1, 4], [2, 1]], [], [[1, 2]]]; start = 0 |
| Next: if current != distance[u]: | graph = [[[1, 4], [2, 1]], [], [[1, 2]]]; start = 0; distance = [0, "inf", "inf"]; heap = []; current = 0; u = 0 |
| Next: candidate = current + weight | graph = [[[1, 4], [2, 1]], [], [[1, 2]]]; start = 0; distance = [0, 4, "inf"]; heap = [[4, 1]]; current = 0; u = 0; v = 2; weight = 1; candidate = 4 |
| Next: current, u = heapq.heappop(heap) | graph = [[[1, 4], [2, 1]], [], [[1, 2]]]; start = 0; distance = [0, 4, 1]; heap = [[1, 2], [4, 1]]; current = 0; u = 0; v = 2; weight = 1; candidate = 1 |
| Next: for v, weight in graph[u]: | graph = [[[1, 4], [2, 1]], [], [[1, 2]]]; start = 0; distance = [0, 3, 1]; heap = [[3, 1], [4, 1]]; current = 1; u = 2; v = 1; weight = 2; candidate = 3 |
| Next: current, u = heapq.heappop(heap) | graph = [[[1, 4], [2, 1]], [], [[1, 2]]]; start = 0; distance = [0, 3, 1]; heap = [[4, 1]]; current = 3; u = 1; v = 1; weight = 2; candidate = 3 |
| Complete. Result: [0, 3, 1] | graph = [[[1, 4], [2, 1]], [], [[1, 2]]]; start = 0; distance = [0, 3, 1]; heap = []; current = 4; u = 1; v = 1; weight = 2; candidate = 3 |


## Bellman-Ford
**Bellman-Ford** relaxes every edge for up to V-1 passes. A shortest simple path has at most V-1 edges. One additional improving pass detects a negative cycle reachable from the source. Such a cycle makes some shortest distances unbounded below. Unreachable negative cycles do not affect that source's result. Time is O(VE), space O(V), excluding edges.

```python
def bellman_ford(n, edges, start):
    dist = [float('inf')] * n
    dist[start] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, weight in edges:
            if dist[u] != float('inf') and dist[u] + weight < dist[v]:
                dist[v] = dist[u] + weight
                changed = True
        if not changed:
            break
    negative = any(dist[u] != float('inf') and dist[u] + w < dist[v]
                   for u, v, w in edges)
    return dist, negative

assert bellman_ford(3, [(0, 1, 4), (1, 2, -2)], 0) == ([0, 4, 2], False)
```

## Floyd-Warshall
**Floyd-Warshall** computes all-pairs shortest distances. After processing intermediate vertex k, each entry permits only vertices 0..k internally. The transition is dist[i][j]=min(dist[i][j],dist[i][k]+dist[k][j]). Keep k as the outer loop. Initialize the diagonal to zero, missing edges to infinity, and parallel edges to their minimum. Time is O(V³), space O(V²). A negative diagonal indicates a negative cycle; pairs that can reach and leave that cycle have no finite shortest distance. (In fixed-width languages such as C++ or Java, guard `dist[i][k] < INF and dist[k][j] < INF` before adding to avoid infinity overflow.) For sparse graphs with negative edges, **Johnson's algorithm** reweights edges via Bellman-Ford and runs Dijkstra from each vertex in $O(V^2 \log V + VE)$.

```python
def floyd_warshall(n, edges):
    dist = [[float('inf')] * n for _ in range(n)]
    for i in range(n):
        dist[i][i] = 0
    for u, v, weight in edges:
        dist[u][v] = min(dist[u][v], weight)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])
    return dist

assert floyd_warshall(3, [(0, 1, 4), (1, 2, -2)])[0][2] == 2
```

## Minimum spanning trees and Prim
A **minimum spanning tree (MST)** connects all vertices of a weighted undirected connected graph with minimum total weight and V-1 edges. It does not minimize every source-to-vertex path. A disconnected graph instead has a minimum spanning forest. Negative weights are allowed.

**Prim's algorithm** grows a tree using the lightest edge crossing from selected to unselected vertices. The cut property makes such an edge safe. A lazy heap implementation takes O(E log E) time and O(V+E) storage. Restart from unvisited vertices for a forest. A dense matrix implementation takes O(V²).

```python
def prim_forest(graph):
    seen, chosen, total = set(), [], 0
    for start in range(len(graph)):
        if start in seen:
            continue
        heap = [(0, start, -1)]
        while heap:
            weight, u, parent = heapq.heappop(heap)
            if u in seen:
                continue
            seen.add(u)
            total += weight
            if parent != -1:
                chosen.append((parent, u, weight))
            for v, cost in graph[u]:
                if v not in seen:
                    heapq.heappush(heap, (cost, v, u))
    return total, chosen

assert prim_forest([[(1, 4), (2, 1)], [(0, 4), (2, 2)],
                    [(0, 1), (1, 2)]])[0] == 3
```

## Disjoint Set Union
**DSU** tracks a partition into disjoint components. find returns a representative. union merges representatives. Path compression (shown iteratively below as **path halving**) shortens future paths; union by size attaches the smaller tree. Together they give $O(\alpha(V))$ amortized time per operation, where the inverse Ackermann function $\alpha(V) \le 4$ for all practical inputs, with O(V) space. A representative is not necessarily a semantic leader.

```python
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        while x != self.parent[x]:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        return True
```

## Kruskal
**Kruskal's algorithm** processes edges from smallest weight upward, accepting only edges that join different DSU components. Rejected edges would form a cycle. Each accepted lightest crossing edge is safe by the cut property. Sorting costs O(E log E); DSU work adds O(E α(V)).

```python
def kruskal(n, edges):
    dsu = DSU(n)
    chosen, total = [], 0
    for weight, u, v in sorted(edges):
        if dsu.union(u, v):
            chosen.append((u, v, weight))
            total += weight
    return total, chosen

assert kruskal(3, [(4, 0, 1), (1, 0, 2), (2, 2, 1)])[0] == 3
```

This returns a forest if disconnected. A nonempty graph has a spanning tree only if exactly V-1 edges were accepted. In practice, **Kruskal** works best on sparse graphs or edge lists, whereas **Prim** fits dense graphs.


**Kruskal: accept only component joins - selected execution states**

| Operation | State |
| --- | --- |
| Next: dsu = DSU(n) | n = 3; edges = [[4, 0, 1], [1, 0, 2], [2, 2, 1]] |
| Return 0 | x = 0; parent = [0, 1, 2]; size = [1, 1, 1] |
| Next: chosen.append((u, v, weight)) | n = 3; edges = [[4, 0, 1], [1, 0, 2], [2, 2, 1]]; dsu = {"parent": [0, 1, 0]}; chosen = []; total = 0; weight = 1; u = 0; v = 2 |
| Return 0 | x = 0; parent = [0, 1, 0]; size = [2, 1, 1] |
| Next: chosen.append((u, v, weight)) | n = 3; edges = [[4, 0, 1], [1, 0, 2], [2, 2, 1]]; dsu = {"parent": [0, 0, 0]}; chosen = [[0, 2, 1]]; total = 1; weight = 2; u = 2; v = 1 |
| Next: x = self.parent[x] | x = 1; parent = [0, 0, 0]; size = [3, 1, 1] |
| Complete. Result: [3, [[0, 2, 1], [2, 1, 2]]] | n = 3; edges = [[4, 0, 1], [1, 0, 2], [2, 2, 1]]; dsu = {"parent": [0, 0, 0]}; chosen = [[0, 2, 1], [2, 1, 2]]; total = 3; weight = 4; u = 0; v = 1 |


## Strongly connected components
An **SCC** is a maximal set of directed vertices that can all reach one another. Kosaraju first records DFS finish order, then traverses the reversed graph in reverse finish order. Each second-pass traversal yields one SCC. Time and storage are O(V+E). Contracting SCCs produces a DAG. **Tarjan's algorithm** detects SCCs in a single DFS pass using discovery (`disc`) and lowest-reachable (`low`) timestamps; that same `disc`/`low` framework finds undirected **bridges** (`low[v] > disc[u]`) and **articulation points** (`low[v] >= disc[u]` for non-root nodes). This differs from undirected components and from finding a single directed cycle.

Sources: [Topological sorting](https://cp-algorithms.com/graph/topological-sort.html), [Dijkstra](https://cp-algorithms.com/graph/dijkstra.html), [Bellman-Ford](https://cp-algorithms.com/graph/bellman_ford.html), [Floyd-Warshall](https://cp-algorithms.com/graph/all-pair-shortest-path-floyd-warshall.html), [MST](https://cp-algorithms.com/graph/mst_kruskal_with_dsu.html), [SCC](https://cp-algorithms.com/graph/strongly-connected-components.html).

```python
def strongly_connected(graph):
    reverse = [[] for _ in graph]
    for u, neighbors in enumerate(graph):
        for v in neighbors:
            reverse[v].append(u)
    seen, finish = set(), []
    for start in range(len(graph)):
        if start in seen:
            continue
        seen.add(start)
        stack = [(start, iter(graph[start]))]
        while stack:
            u, neighbors = stack[-1]
            v = next(neighbors, None)
            if v is None:
                finish.append(u)
                stack.pop()
            elif v not in seen:
                seen.add(v)
                stack.append((v, iter(graph[v])))
    seen, components = set(), []
    for start in reversed(finish):
        if start in seen:
            continue
        component, stack = [], [start]
        seen.add(start)
        while stack:
            u = stack.pop()
            component.append(u)
            for v in reverse[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        components.append(component)
    return components

assert sorted(map(sorted, strongly_connected([[1], [0, 2], []]))) == [[0, 1], [2]]
```

## Practice problems

- [Course Schedule](https://leetcode.com/problems/course-schedule/) · LeetCode · Medium
- [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) · LeetCode · Medium
- [Network Delay Time](https://leetcode.com/problems/network-delay-time/) · LeetCode · Medium
- [Min Cost to Connect All Points](https://leetcode.com/problems/min-cost-to-connect-all-points/) · LeetCode · Medium
