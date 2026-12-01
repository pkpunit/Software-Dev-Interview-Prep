/* ------------------------------------------------------------------
   THE ONLY FILE YOU EDIT TO ADD CONTENT.
   - A page WITH `path`    = published (path is the file location, no extension)
   - A page WITHOUT `path` = planned (shown greyed out, not clickable)
   To publish a page: create the .md file, then add its `path` here.
------------------------------------------------------------------- */
window.NAV = [
  { id: "design-patterns", emoji: "🧩", title: "Design patterns",
    desc: "Creational, structural and behavioural patterns with Java examples.",
    pages: [
      { title: "Singleton", path: "design-pattern/singleton-pattern", desc: "Seven implementations, how they break, and the fixes." },
      { title: "Factory Method", path: "design-pattern/factory-method-pattern", desc: "Let a subclass decide which object the parent creates." },
      { title: "Abstract Factory", path: "design-pattern/abstract-factory-pattern", desc: "Create families of related objects." },
      { title: "Builder", path: "design-pattern/builder-pattern", desc: "Construct complex objects step by step." },
      { title: "Prototype", path: "design-pattern/prototype-pattern", desc: "Clone objects instead of building from scratch." },
      { title: "Adapter", path: "design-pattern/adapter-pattern", desc: "Wrap objects to change or extend behaviour." },
      { title: "Observer", path: "design-pattern/observer-pattern", desc: "Notify many listeners when state changes." },
      { title: "Strategy", path: "design-pattern/strategy-pattern", desc: "Swap algorithms at runtime." },
      { title: "Decorator", path: "design-pattern/decorator-pattern", desc: "Wrap an object inside another object." }
    ]},
     { id: "microservices", emoji: "🧩", title: "Microservice pattern & architecture",
    desc: "Microservice pattern & architecture ques that come up in every backend round.",
    pages: [
      { title: "CQRS", path: "microservices/cqrs-pattern", desc: "CQRS PAttern" },
       { title: "SAGA", path: "microservices/saga-pattern", desc: "Saga PAttern" },
       { title: "Strangler", path: "microservices/strangler-pattern", desc: "Strangler PAttern" },
       { title: "Event Sourcing", path: "microservices/event-sourcing", desc: "Event Sourcing PAttern" }
    ]},
  { id: "java", emoji: "☕", title: "Java core",
    desc: "Language and JVM questions that come up in every backend round.",
    pages: [
      { title: "Collections and HashMap internals", path: "core-java/collections/collections", desc: "Hashing, resizing, treeification, ConcurrentHashMap." },
      { title: "Oops", path: "core-java/java-oops-interview-questions", desc: "Java OOPs Interview Questions and Answers." },
      { title: "Concurrency and executors", path: "core-java/multithreading/java-multithreading-concurrency", desc: "Threads, locks, volatile, CompletableFuture." },
      { title: "JVM memory and garbage collection", desc: "Heap layout, GC algorithms, tuning basics." },
      { title: "Java 8, Streams and lambdas", path: "core-java/java8-stream-api", desc: "Pipelines, collectors, common pitfalls." },
      { title: "JVM, Memory and Garbage collectors", path: "core-java/jvm-memory-management-and-gc", desc: "jvm-memory-management-and-gc" },
      { title: "Java 17 and 21 features", desc: "Records, sealed classes, virtual threads." }
    ]},
  { id: "spring", emoji: "🍃", title: "Spring Boot",
    desc: "How the framework works under the hood.",
    pages: [
      { title: "Springboot Core", path: "springboot/spring-boot-core", desc: "Springboot core." },
      { title: "AOP", path: "springboot/spring-aop", desc: "AOP" },
      { title: "Spring boot security", path: "springboot/spring-security", desc: "Springboot security" },
      { title: "Transactions", path: "spring-boot-transactions", desc: "@Transactional, propagation, common traps." },
      { title: "Spring boot rest", path: "springboot/spring-boot-rest-api", desc: "Spring boot rest api" },
      { title: "Springboot microservices and kafka", path: "springboot/spring-boot-microservices-kafka", desc: "Springboot microservices" },
      { title: "Springboot Testing", path: "springboot/spring-boot-testing", desc: "Springboot testing" },
      { title: "Auto-configuration", path: "springboot/spring-boot-core", desc: "How starters and conditions wire beans." },
      { title: "Transactions", path: "springboot/spring-boot-core", desc: "@Transactional, propagation, common traps." },
      { title: "REST API design", path: "springboot/spring-boot-core", desc: "Idempotency, versioning, error handling." },
      { title: "Spring Data JPA", path: "springboot/spring-data-jpa", desc: "Spring Data JPA" }
    ]},
  { id: "kafka", emoji: "📨", title: "Kafka and messaging",
    desc: "Event-driven design for production and interviews.",
    pages: [
      { title: "Kafka architecture", desc: "Brokers, topics, partitions, replication." },
      { title: "Producers and consumers", desc: "Acks, batching, offsets, consumer groups." },
      { title: "Rebalancing and ordering", desc: "Why partitions rebalance and what it costs." },
      { title: "Delivery guarantees", desc: "At-least-once, at-most-once, exactly-once." }
    ]},
  { id: "system-design", emoji: "🏗️", title: "System design",
    desc: "Components and trade-offs for open-ended design rounds.",
    pages: [
      { title: "Rate limiter", desc: "Token bucket, sliding window, distributed counters." },
      { title: "URL shortener", desc: "ID generation, storage, caching." },
      { title: "Distributed cache", desc: "Eviction, consistency, cache stampede." },
      { title: "Saga and idempotency", desc: "Consistency across microservices." }
    ]},
  { id: "dsa", emoji: "🧮", title: "Data structures and algorithms",
    desc: "Patterns for coding rounds, in optimal Java.",
    pages: [
      { title: "Arrays and strings", desc: "Two pointers, sliding window, prefix sums." },
      { title: "Linked lists", desc: "Fast and slow pointers, reversal, merging." },
      { title: "Trees and graphs", desc: "DFS, BFS, topological sort." },
      { title: "Dynamic programming", desc: "State, transitions, memoisation to tabulation." }
    ]},
  { id: "cloud", emoji: "☁️", title: "Cloud and DevOps",
    desc: "Deployment and runtime knowledge.",
    pages: [
      { title: "Kubernetes essentials", desc: "Pods, deployments, services, probes." },
      { title: "AWS core services", desc: "EC2, S3, SQS, SNS, RDS, IAM." }
    ]}
];
