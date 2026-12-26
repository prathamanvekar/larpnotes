# Graph algorithms

## Topological sorting: DFS and Kahn
A **topological order** places every directed edge's source before its destination and exists if and only if the graph is a DAG. **DFS** produces one by reversing finish order (while checking active nodes for cycles), taking $O(V + E)$ time and $O(V)$ state.

**Kahn's algorithm** repeatedly pops a zero-indegree vertex (one with no remaining dependencies) and decrements its neighbors' indegrees; outputting fewer than $V$ vertices proves a cycle exists. Multiple valid orders may exist.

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
**Relaxation** updates `dist[v]` whenever `dist[u] + weight` improves it. **Dijkstra** greedily settles the unvisited vertex with smallest tentative distance, which is final only when all edge weights are nonnegative (even a single negative edge can break it, without needing a negative cycle).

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

With lazy heap entries, skip popped pairs whose distance is stale (`current != distance[u]`). Complexity is $O((V + E) \log V)$ on simple graphs (more generally $O(V + E \log(E + 1))$ with $O(V + E)$ space), and unreachable vertices remain at infinity.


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
**Bellman-Ford** relaxes every edge across up to $V - 1$ passes (the maximum edges in any simple path) in $O(VE)$ time and $O(V)$ space beyond the edge list. If one extra pass still relaxes an edge, a negative cycle is reachable from the source and drives those distances arbitrarily low (unreachable negative cycles do not affect that source).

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
**Floyd-Warshall** computes all-pairs shortest paths in $O(V^3)$ time and $O(V^2)$ space by allowing intermediate vertices `0..k` one at a time. Keep `k` as the **outer loop**, initialize the diagonal to `0` (missing edges to `INF`, parallel edges to their minimum), and relax `dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])`. Any negative diagonal entry signals a negative cycle, leaving paths passing through it unbounded below.

In fixed-width languages like C++ or Java, guard `dist[i][k] < INF and dist[k][j] < INF` before adding to avoid overflow. For sparse graphs with negative edges, **Johnson's algorithm** reweights via Bellman-Ford and runs Dijkstra from each vertex in $O(V^2 \log V + VE)$.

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
A **minimum spanning tree (MST)** connects all vertices of a connected undirected weighted graph (negative weights allowed) with $V - 1$ edges and minimum *total* weight (not shortest individual paths from one source; disconnected graphs yield a minimum spanning forest). **Prim's algorithm** repeatedly adds the lightest edge leaving the current tree (guaranteed safe by the cut property). It runs in $O(E \log E)$ with a lazy heap and $O(V + E)$ space (or $O(V^2)$ on a dense matrix); restart from unvisited vertices to cover a forest.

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
**DSU (Union-Find)** tracks disjoint sets using `find` (returning a component representative) and `union` (merging two components). Combining **path compression** (implemented iteratively below as path halving) with **union by size** gives amortized $O(\alpha(V))$ per operation in $O(V)$ space, where the inverse Ackermann function satisfies $\alpha(V) \le 4$ for all practical inputs. The representative simply labels the component and need not hold special domain meaning.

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
**Kruskal's algorithm** sorts edges by ascending weight and greedily adds each edge that connects two distinct DSU components (skipping cycle-forming edges, justified by the cut property). Sorting takes $O(E \log E)$ and DSU work adds $O(E\,\alpha(V))$.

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

Disconnected graphs return a forest (a nonempty graph forms a single spanning tree only if exactly $V - 1$ edges are accepted). In practice, **Kruskal** fits sparse graphs or edge lists well, while **Prim** suits dense graphs.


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
A **strongly connected component (SCC)** is a maximal directed subgraph where every vertex reaches every other, and contracting SCCs yields a DAG. **Kosaraju's algorithm** runs DFS to record finish order, then explores the reversed graph in reverse finish order in $O(V + E)$ time and space (each second-pass DFS yields one SCC). **Tarjan's algorithm** finds SCCs in one DFS pass using discovery (`disc`) and lowest-reachable (`low`) timestamps; that same `disc`/`low` template detects undirected **bridges** (`low[v] > disc[u]`) and **articulation points** (`low[v] >= disc[u]` for non-root nodes).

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
