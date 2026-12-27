# Practical database concepts

## SQL vs NoSQL and document databases
**SQL** is the query language behind relational databases, whereas **NoSQL** covers four broad non-relational models: **document** (JSON-like aggregates for catalogs or profiles), **key-value** (low-latency caches and sessions), **wide-column** (high-write time-series or event logs keyed by partition), and **graph** (relationship-heavy traversals like social or fraud networks).

Pick based on access patterns, relationships, consistency needs, and operational maturity rather than hype: relational databases handle JSON and scale horizontally too, and some NoSQL systems offer multi-record ACID transactions. Schema flexibility still leaves your application responsible for validation.

## OLTP vs OLAP
**OLTP (Online Transaction Processing)** powers everyday operational traffic (like placing an order) using short, targeted reads and writes, typically backed by row-oriented storage. **OLAP (Online Analytical Processing)** powers analytical scans and aggregations (like monthly revenue by region), typically backed by column-oriented storage.

## Vertical vs horizontal scaling
**Vertical scaling** adds CPU, RAM, or disk to one machine; **horizontal scaling** spreads data and load across multiple machines, trading lower per-node limits for extra coordination, routing, and failure-handling complexity. Horizontal scaling is not exclusive to NoSQL, and adding servers rarely rescues a poorly written query.

## Replication vs sharding
**Replication** copies the *same* data across nodes for high availability, recovery, or read scale (using leader-follower, multi-leader, or leaderless setups). **Synchronous** replication waits for follower acknowledgment (stronger safety, higher write latency), while **asynchronous** replication acknowledges sooner at the risk of losing recent commits on leader failover and **read-your-own-writes** lag on followers.

**Sharding** splits *different* subsets of data across nodes via **range**, **hash** (often **consistent hashing** to minimize reshuffling when nodes change), or **directory** partitioning. Plan ahead for cross-shard joins and **hot shards** (skewed keys like celebrity accounts). Production systems routinely shard *and* replicate every shard.

## CAP theorem
**CAP** stands for **Consistency (C)** (every read sees the latest write, distinct from ACID validity rules), **Availability (A)** (every working node replies without waiting), and **Partition tolerance (P)** (the system keeps running when a network split drops links between nodes). Because real networks fail, **P** is unavoidable: during a partition, you must choose either **C** (wait or reject rather than serve stale data) or **A** (reply immediately, risking stale data). Compare **strong (linearizable) consistency** with **eventual consistency**, where replicas catch up asynchronously after writes stop.

**PACELC** extends CAP to healthy operation too: if **P**artition, trade **A**vailability vs **C**onsistency; **E**lse, trade **L**atency vs **C**onsistency.

## Connection pooling
A **connection pool** reuses a bounded set of open database connections to cut setup overhead and protect the server from connection storms. Always finish transactions and reset session state before returning a connection. Common modes include **session pooling** and **transaction pooling** (returning connections after each transaction saves slots, though `SET` state, temporary tables, and prepared statements need extra care). Size the pool to balance queueing (too small) against CPU/memory contention (too large).

<details><summary>Interview recap: quick self-check</summary><ul><li><strong>Joins &amp; NULL:</strong> Trace <code>LEFT</code>/<code>FULL</code> joins keeping unmatched rows; explain why <code>COUNT(*)</code> differs from <code>COUNT(col)</code> and why <code>NOT IN</code> returns zero rows when the subquery contains <code>NULL</code>.</li><li><strong>Keys &amp; normalization:</strong> Use attribute closure (<code>X<sup>+</sup></code>) to find candidate keys, and contrast <strong>3NF</strong> (super key or prime RHS) with <strong>BCNF</strong> (super key always; may lose dependency preservation).</li><li><strong>Transactions &amp; isolation:</strong> Spot a cycle in a precedence graph and distinguish dirty reads, non-repeatable reads, phantom reads, and write skew.</li><li><strong>Indexes &amp; engine quirks:</strong> Explain leftmost-prefix order, selectivity, and B+ tree range scans, and name the engine whenever behavior differs (PostgreSQL vs MySQL InnoDB vs SQL Server).</li></ul></details>

Sources: [SQL/JSON](https://www.postgresql.org/docs/15/datatype-json.html), [Replication](https://www.postgresql.org/docs/15/high-availability.html), [CAP](https://www.ibm.com/think/topics/cap-theorem), [Document database transactions](https://www.mongodb.com/docs/manual/core/transactions/).
