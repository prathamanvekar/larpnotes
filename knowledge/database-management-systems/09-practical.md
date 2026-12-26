# Practical database concepts

## SQL vs NoSQL and document databases
**SQL** is the query language behind relational databases, whereas **NoSQL** covers four broad non-relational models: **document** (JSON-like aggregates for catalogs or profiles), **key-value** (low-latency caches and sessions), **wide-column** (high-write time-series or event logs keyed by partition), and **graph** (relationship-heavy traversals like social or fraud networks).

Pick based on access patterns, relationships, consistency needs, and operational maturity rather than hype: relational databases handle JSON and scale horizontally too, and some NoSQL systems offer multi-record ACID transactions. Schema flexibility still leaves your application responsible for validation.

## OLTP vs OLAP
**OLTP** powers everyday operational traffic (like placing an order) using short, targeted reads and writes, typically backed by row-oriented storage. **OLAP** powers analytical scans and aggregations (like monthly revenue by region), typically backed by column-oriented storage.

## Vertical vs horizontal scaling
**Vertical scaling** adds CPU, RAM, or disk to one machine; **horizontal scaling** spreads data and load across multiple machines, trading lower per-node limits for extra coordination, routing, and failure-handling complexity. Horizontal scaling is not exclusive to NoSQL, and adding servers rarely rescues a poorly written query.

## Replication vs sharding
**Replication** copies the *same* data across nodes for high availability, recovery, or read scale (using leader-follower, multi-leader, or leaderless setups). **Synchronous** replication waits for follower acknowledgment (stronger safety, higher write latency), while **asynchronous** replication acknowledges sooner at the risk of losing recent commits on leader failover and **read-your-own-writes** lag on followers.

**Sharding** splits *different* subsets of data across nodes via **range**, **hash** (often **consistent hashing** to minimize reshuffling when nodes change), or **directory** partitioning. Plan ahead for cross-shard joins and **hot shards** (skewed keys like celebrity accounts). Production systems routinely shard *and* replicate every shard.

## CAP theorem
During a **network partition**, a distributed store cannot guarantee both linearizable **consistency** (one up-to-date ordering across nodes, distinct from ACID validity rules) and **availability** (every non-failing node answers without waiting for the partition to heal). Contrast **linearizable/strong consistency** with **eventual consistency**, where replicas converge asynchronously after writes stop.

Rather than "pick any two," CAP says a partition forces a choice between C and A. **PACELC** finishes the thought for healthy operation: if **P**artition, trade **A**vailability vs **C**onsistency; **E**lse, trade **L**atency vs **C**onsistency.

## Connection pooling
A **connection pool** reuses a bounded set of open database connections to cut setup overhead and protect the server from connection storms. Always finish transactions and reset session state before returning a connection. Common modes include **session pooling** and **transaction pooling** (returning connections after each transaction saves slots, though `SET` state, temporary tables, and prepared statements need extra care). Size the pool to balance queueing (too small) against CPU/memory contention (too large).

<details><summary>Interview recap</summary><p>Trace a join, including unmatched rows. Explain how COUNT and NOT IN handle NULL. Find a candidate key using closure. Explain the difference between 3NF and BCNF. Identify a cycle in a precedence graph. Describe each isolation anomaly. Explain why an index helps a particular query. Name the database engine when behavior is implementation-dependent.</p></details>

Sources: [SQL/JSON](https://www.postgresql.org/docs/15/datatype-json.html), [Replication](https://www.postgresql.org/docs/15/high-availability.html), [CAP](https://www.ibm.com/think/topics/cap-theorem), [Document database transactions](https://www.mongodb.com/docs/manual/core/transactions/).
