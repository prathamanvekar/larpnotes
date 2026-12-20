# Practical database concepts

## SQL vs NoSQL and document databases
**SQL** is a query language commonly used with relational databases. **NoSQL** broadly covers four models: **document** (JSON-like aggregates for catalogs/profiles), **key-value** (low-latency caches/sessions), **wide-column** (high-write time-series/event logs by partition key) and **graph** (relationship-heavy traversals such as social or fraud networks). Relational design represents facts through relations and constraints.

Choose from access patterns, relationships, consistency needs and operations. Relational databases can store JSON and scale horizontally; some NoSQL databases support multi-record ACID transactions. Flexible document structure does not remove application schema/validation responsibilities.

## OLTP vs OLAP
**OLTP** serves operational transactions such as placing orders, often with short selective reads/writes. **OLAP** supports analytical scans and aggregates such as monthly sales by region. Row-oriented operational and column-oriented analytical stores are common choices, not rigid definitions.

## Vertical vs horizontal scaling
**Vertical scaling** adds resources to one machine. **Horizontal scaling** adds machines and distributes work/data. Distribution introduces coordination, routing and failure-handling costs. It is not exclusive to NoSQL or an automatic cure for inefficient queries.

## Replication vs sharding
**Replication** keeps copies for availability, recovery or read capacity (commonly leader-follower, multi-leader or leaderless). **Synchronous** replication waits for follower acknowledgment (lower lag, higher write latency); **asynchronous** replication responds sooner but risks losing recent commits on leader failure and **read-your-own-writes** lag on followers. **Sharding** divides different data across nodes using **range**, **hash** (often **consistent hashing** to limit data movement when nodes change) or **directory** partitioning. Cross-shard joins and **hot shards** (skewed keys such as celebrity accounts) need planning. A system can both shard and replicate each shard.

## CAP theorem
During a **network partition**, a distributed system cannot guarantee both linearizable **consistency** (a single up-to-date ordering, distinct from ACID validity rules) and **availability** (every non-failing node responds without waiting indefinitely for the partition to heal). Contrast **strong/linearizable** consistency with **eventual consistency**, where replicas converge asynchronously after writes stop.

CAP is not simply "pick any two" unrelated features: a partition forces a choice between consistency and availability. **PACELC** extends CAP to normal operation: if **P**artition, trade **A**vailability vs **C**onsistency; **E**lse, trade **L**atency vs **C**onsistency.

## Connection pooling
A **connection pool** reuses a bounded set of established connections, reducing setup costs and limiting server pressure. Requests borrow and promptly return connections; transactions/session state need appropriate completion/reset before reuse. Pools use modes such as **session pooling** or **transaction pooling** (returning the connection after each transaction, which saves slots but requires care with session `SET` state, temporary tables and prepared statements). Sizing balances queueing (too small) against CPU/memory contention (too large). A pool does not make one connection run unlimited independent transactions simultaneously or fix slow queries by itself.

<details><summary>Interview recap</summary><p>Trace a join including unmatched rows, explain NULL in COUNT and NOT IN, find a candidate key by closure, distinguish 3NF/BCNF, identify a precedence-graph cycle, describe each isolation anomaly, and justify an index for a particular query. Name the database engine when behavior is implementation-dependent.</p></details>

Sources: [SQL/JSON](https://www.postgresql.org/docs/15/datatype-json.html), [Replication](https://www.postgresql.org/docs/15/high-availability.html), [CAP](https://www.ibm.com/think/topics/cap-theorem), [Document database transactions](https://www.mongodb.com/docs/manual/core/transactions/).
