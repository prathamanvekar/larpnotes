### SQL vs NoSQL and document databases
**SQL** is a query language commonly used with relational databases. **NoSQL** broadly describes document, key-value, graph and wide-column models. A **document database** groups nested fields and arrays into documents. Relational design represents facts through relations and constraints.

Choose from access patterns, relationships, consistency needs and operations. Relational databases can store JSON and scale horizontally. Some NoSQL databases support multi-record ACID transactions. A flexible document structure does not remove the application's responsibility for schemas and validation.

### OLTP vs OLAP
**OLTP** serves operational transactions, such as placing orders. These transactions often use short reads and writes that affect selected rows. **OLAP** supports analytical scans and aggregates such as monthly sales by region. Row-oriented operational and column-oriented analytical stores are common choices, not rigid definitions.

### Vertical vs horizontal scaling
**Vertical scaling** adds resources to one machine. **Horizontal scaling** adds machines and distributes work or data. Distribution adds costs for coordination, routing and failure handling. Horizontal scaling is not limited to NoSQL. It does not automatically correct inefficient queries.

### Replication vs sharding
**Replication** keeps copies for availability, recovery or read capacity. Replication lag and the failover policy affect which data a read sees. **Sharding** divides different data across nodes, such as customer-ID partitions. Cross-shard work and uneven load need planning. A system can both shard and replicate each shard.

### CAP theorem
During a **network partition**, a distributed system cannot guarantee both linearizable **consistency** and **availability** for every request as CAP defines them. Consistency means a single up-to-date ordering, not ACID validity rules. Availability means requests to non-failing nodes receive responses without waiting indefinitely for the partition to heal.

CAP is not simply "pick any two" unrelated features. A partition forces a choice. Reject or delay some operations to preserve a consistent view. Alternatively, allow responses that can disagree. Outside partitions, latency and other trade-offs still exist.

### Connection pooling
A **connection pool** reuses a bounded set of established connections. It reduces setup costs and limits server pressure. Requests borrow connections and return them promptly. Complete transactions and reset session state as necessary before reusing a connection. A pool does not make one connection run unlimited independent transactions simultaneously or fix slow queries by itself.

<details><summary>Interview recap</summary><p>Trace a join, including unmatched rows. Explain how COUNT and NOT IN handle NULL. Find a candidate key using closure. Explain the difference between 3NF and BCNF. Identify a cycle in a precedence graph.

Describe each isolation anomaly. Explain why an index helps a particular query. Name the database engine when behavior is implementation-dependent.</p></details>

Sources: [SQL/JSON](https://www.postgresql.org/docs/15/datatype-json.html), [Replication](https://www.postgresql.org/docs/15/high-availability.html), [CAP](https://www.ibm.com/think/topics/cap-theorem), [Document database transactions](https://www.mongodb.com/docs/manual/core/transactions/).
