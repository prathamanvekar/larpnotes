# Practical database concepts

## SQL vs NoSQL and document databases
**SQL** is a query language commonly used with relational databases. **NoSQL** broadly describes document, key-value, graph and wide-column models. A **document database** groups nested fields/arrays into documents; relational design represents facts through relations and constraints.

Choose from access patterns, relationships, consistency needs and operations. Relational databases can store JSON and scale horizontally; some NoSQL databases support multi-record ACID transactions. Flexible document structure does not remove application schema/validation responsibilities.

## OLTP vs OLAP
**OLTP** serves operational transactions such as placing orders, often with short selective reads/writes. **OLAP** supports analytical scans and aggregates such as monthly sales by region. Row-oriented operational and column-oriented analytical stores are common choices, not rigid definitions.

## Vertical vs horizontal scaling
**Vertical scaling** adds resources to one machine. **Horizontal scaling** adds machines and distributes work/data. Distribution introduces coordination, routing and failure-handling costs. It is not exclusive to NoSQL or an automatic cure for inefficient queries.

## Replication vs sharding
**Replication** keeps copies for availability, recovery or read capacity; lag and failover policy affect what reads observe. **Sharding** divides different data across nodes, such as customer-ID partitions. Cross-shard work and uneven load need planning. A system can both shard and replicate each shard.

## CAP theorem
During a **network partition**, a distributed system cannot guarantee both linearizable **consistency** and **availability** for every request as CAP defines them. Consistency means a single up-to-date ordering, not ACID validity rules. Availability means requests to non-failing nodes receive responses without waiting indefinitely for the partition to heal.

CAP is not simply "pick any two" unrelated features. A partition forces a choice: reject/delay some operations to preserve a consistent view, or permit responses that can diverge. Outside partitions, latency and other trade-offs still exist.

## Connection pooling
A **connection pool** reuses a bounded set of established connections. It reduces setup costs and limits server pressure. Requests borrow and promptly return connections; transactions/session state need appropriate completion/reset before reuse. A pool does not make one connection run unlimited independent transactions simultaneously or fix slow queries by itself.

<details><summary>Interview recap</summary><p>Trace a join including unmatched rows, explain NULL in COUNT and NOT IN, find a candidate key by closure, distinguish 3NF/BCNF, identify a precedence-graph cycle, describe each isolation anomaly, and justify an index for a particular query. Name the database engine when behavior is implementation-dependent.</p></details>

Sources: [SQL/JSON](https://www.postgresql.org/docs/15/datatype-json.html), [Replication](https://www.postgresql.org/docs/15/high-availability.html), [CAP](https://www.ibm.com/think/topics/cap-theorem), [Document database transactions](https://www.mongodb.com/docs/manual/core/transactions/).
