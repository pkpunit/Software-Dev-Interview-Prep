---
title: Spring Data JPA Interview Questions & Answers
layout: docs
category: persistence
tags: [spring-data-jpa, jpa, hibernate, spring-boot, repository, interview]
level: junior-to-senior
questions: 100
---

# Spring Data JPA Interview Questions & Answers

> **100 questions** explained in clean, simple language so you don't need to look anywhere else. Every answer follows the same pattern:
> **In one line** → **Explained simply** (with analogy) → **Example / code** → **Interview tip** (traps and follow-ups, only where useful).
> Sources consolidated: InterviewBit (JPA), Javarevisited (Spring Data JPA), ACTE (JPA), CodeBegun (Spring Data JPA), Medium (Spring Data Q&A), a LinkedIn "JPA for experienced" post, Spring Data JPA reference docs, Baeldung / Vlad Mihalcea style best practices, plus real interview scenarios.
> *(Medium and LinkedIn pages block automated access, so their topics are covered from the standard question set they follow.)*

**Legend:** 🟢 Easy &nbsp;|&nbsp; 🟡 Medium &nbsp;|&nbsp; 🔴 Hard &nbsp;|&nbsp; ⭐ Must-know (asked very often)

> 📎 This page is about **Spring Data JPA** (repositories, queries, transactions in Spring). Pure Hibernate internals (session, dirty checking, caches in depth) are in the companion **hibernate.md** page.

---

## 📑 On this page

| # | Section | Questions |
|---|---------|-----------|
| 1 | [Foundations: JPA, Hibernate, Spring Data JPA](#1-foundations-jpa-hibernate-spring-data-jpa) | Q1 – Q10 |
| 2 | [Setup & Configuration in Spring Boot](#2-setup--configuration-in-spring-boot) | Q11 – Q17 |
| 3 | [Repositories & CRUD](#3-repositories--crud) | Q18 – Q30 |
| 4 | [Query Methods: Derived, @Query, Paging, Projections, Specifications](#4-query-methods) | Q31 – Q46 |
| 5 | [Entity Mapping & Auditing](#5-entity-mapping--auditing) | Q47 – Q57 |
| 6 | [Relationships & Cascade](#6-relationships--cascade) | Q58 – Q67 |
| 7 | [Performance: N+1, Fetching, Batching](#7-performance-n1-fetching-batching) | Q68 – Q77 |
| 8 | [Transactions & Locking](#8-transactions--locking) | Q78 – Q86 |
| 9 | [Advanced Topics](#9-advanced-topics) | Q87 – Q92 |
| 10 | [Scenarios, Exceptions & Wrap-up](#10-scenarios-exceptions--wrap-up) | Q93 – Q100 |

**Quick revision — top 15 ⭐ to never miss:** Q3 (JPA vs Hibernate vs Spring Data JPA) · Q5 (how repositories work internally) · Q18–19 (repository hierarchy) · Q22 (how `save()` works) · Q25 (`findById` vs `getReferenceById`) · Q31 (derived queries) · Q36 (`@Modifying`) · Q38 (Page vs Slice) · Q40 (projections) · Q44 (custom repository) · Q60 (`mappedBy`) · Q65 (lazy vs eager) · Q68 (N+1) · Q78 & Q81 (`@Transactional` & self-invocation) · Q83 (optimistic locking)

**Running example used everywhere:** an HR app — `Department` (1) ↔ `Employee` (many), `Employee` ↔ `Project` (many-to-many).

---

## 1. Foundations: JPA, Hibernate, Spring Data JPA

### Q1. 🟢 What is JPA?
**In one line:** JPA (Java Persistence API, now *Jakarta* Persistence) is the **standard specification** that defines how Java objects are mapped to relational tables.

**Explained simply:** JPA is a **rulebook**. It says "an entity is annotated with `@Entity`, you save it with `persist()`, you query with JPQL…". It contains **no real code** that talks to the database. You need an *implementation* (Hibernate, EclipseLink, OpenJPA) that follows the rulebook.

**Interview tip:** JPA is only a specification — "JPA doesn't do anything by itself; Hibernate does the actual work." (ACTE and InterviewBit both ask this.)

### Q2. 🟢 What is ORM, and what are the benefits of JPA over plain JDBC?
**In one line:** ORM maps **objects ↔ tables**; JPA removes most of the SQL/boilerplate you'd write in JDBC.

| JDBC | JPA |
|------|-----|
| Hand-written SQL | Generated SQL |
| Manual `ResultSet` → object mapping | Automatic mapping |
| You manage connection/statement/close | Managed for you |
| No caching, no change tracking | L1/L2 cache, **dirty checking** |
| DB-specific SQL | Portable across databases |
| No relationship handling | `@OneToMany`, cascade, lazy loading |

**Benefits:** productivity, portability, maintainability, caching, transaction integration, support for inheritance & relationships.

**Interview tip:** Always mention the *downside* too — hidden SQL can be slow (N+1), and complex reports are better in native SQL.

### Q3. ⭐🟢 JPA vs Hibernate vs Spring Data JPA — what's the difference?
**In one line:** **JPA = rules**, **Hibernate = engine that follows the rules**, **Spring Data JPA = convenience layer on top** that writes repository code for you.

**Explained simply (analogy — ordering food):**
- **JPA** = the *menu format* everyone agrees on.
- **Hibernate** = the *kitchen* that actually cooks.
- **Spring Data JPA** = the *waiter* who takes your short order ("findByName") and does all the paperwork with the kitchen.

```
Your code ──► Spring Data JPA (repositories)
                    │ uses
                    ▼
              JPA API (EntityManager, JPQL)   ← specification
                    │ implemented by
                    ▼
                Hibernate                      ← implementation
                    │ uses
                    ▼
                  JDBC ──► Database
```

| | JPA | Hibernate | Spring Data JPA |
|---|-----|-----------|-----------------|
| Type | Specification | JPA implementation (ORM) | Spring abstraction over JPA |
| Main API | `EntityManager`, JPQL | `Session`, HQL | `JpaRepository`, `@Query` |
| You write | Boilerplate DAO | Boilerplate DAO | **Just an interface** |

**Interview tip:** Trap — *"Does Spring Data JPA replace Hibernate?"* → **No.** It calls the `EntityManager`; Hibernate is still doing the real work, so Hibernate problems (N+1, lazy exceptions) still apply.

### Q4. 🟢 What is Spring Data JPA and why do we use it?
**In one line:** A Spring module that **generates repository implementations** from interfaces, so you write almost no data-access code.

**Without it (plain JPA DAO):**
```java
@Repository
public class EmployeeDao {
    @PersistenceContext private EntityManager em;
    public Employee findById(Long id) { return em.find(Employee.class, id); }
    public List<Employee> findByName(String name) {
        return em.createQuery("select e from Employee e where e.name = :n", Employee.class)
                 .setParameter("n", name).getResultList();
    }
    public Employee save(Employee e) { return em.merge(e); }
}
```
**With Spring Data JPA:**
```java
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    List<Employee> findByName(String name);     // that's it
}
```
**Advantages:** no boilerplate, query methods from method names, built-in paging & sorting, auditing, specifications, projections, transaction defaults, exception translation, easy testing (`@DataJpaTest`).

### Q5. ⭐🟡 How does Spring Data JPA work internally?
**In one line:** At startup Spring creates a **proxy** for your repository interface that delegates to `SimpleJpaRepository` (for CRUD) and to **query objects** it builds from your method names / `@Query`.

**Explained simply (step by step):**
1. `@SpringBootApplication` → auto-configuration turns on `@EnableJpaRepositories` and scans for interfaces extending `Repository`.
2. For each interface, a **`JpaRepositoryFactoryBean`** creates a **JDK dynamic proxy**.
3. Calls like `save()`, `findById()` → go to **`SimpleJpaRepository`** (the real class that uses `EntityManager`).
4. Your custom methods (`findByName`) → Spring Data **parses the method name** (or reads `@Query`), builds a JPQL/Criteria query **once at startup** (so typos fail fast) and executes it via `EntityManager`.
5. Transactions and exception translation are added by proxy interceptors.

```
 employeeRepository.findByName("A")
        │
   [Proxy] → QueryExecutorMethodInterceptor → PartTreeJpaQuery (parsed at startup)
        │                                          │
        └── TransactionInterceptor ────────────────► EntityManager ─► Hibernate ─► DB
```
**Interview tip:** "Who implements my interface?" → *Nobody writes it — Spring creates a proxy at startup backed by `SimpleJpaRepository`.* A candidate who says "I must create an `@Repository` class" misses the whole point.

### Q6. 🟢 What are `EntityManager`, `EntityManagerFactory`, and Persistence Unit?
**In one line:** `EntityManagerFactory` = heavy, built-once factory; `EntityManager` = light, per-unit-of-work object; **Persistence Unit** = the configuration (which entities, which DB).

| Concept | Role | Hibernate equivalent |
|---------|------|---------------------|
| **Persistence Unit** | Named config of entity classes + DB settings (`persistence.xml`); in Spring Boot it's auto-built | `Configuration` / settings |
| **EntityManagerFactory** | Creates `EntityManager`s; **thread-safe**, one per DB, created at startup | `SessionFactory` |
| **EntityManager** | The API to persist/find/remove/query; **not thread-safe** | `Session` |

In Spring you almost never create them manually — Boot builds the `EntityManagerFactory` and Spring injects a **thread-safe proxy** `EntityManager` (via `@PersistenceContext`) that gives each transaction its own real one.

### Q7. 🟡 What is the persistence context, and what are the main `EntityManager` methods?
**In one line:** The persistence context is the `EntityManager`'s **in-memory workspace** of managed entities (= first-level cache).

**Main methods:**
| Method | What it does |
|--------|--------------|
| `persist(e)` | Make a **new** entity managed (INSERT on flush) |
| `find(Class, id)` | SELECT by id; returns `null` if absent |
| `getReference(Class, id)` | Lazy proxy; no SELECT until used |
| `merge(e)` | Copy detached/new state onto a managed instance, return it |
| `remove(e)` | Schedule DELETE |
| `flush()` | Push pending SQL to the DB (not a commit) |
| `clear()` / `detach(e)` | Empty / remove from the context |
| `refresh(e)` | Reload from DB |
| `createQuery / createNamedQuery / createNativeQuery` | Run JPQL / named / SQL queries |

**Why it matters:** inside the context you get an **identity guarantee** (same id → same Java object), **dirty checking** (changes auto-saved at flush) and **delayed SQL** (write-behind).

### Q8. ⭐🟡 What are the entity lifecycle states in JPA?
**In one line:** **New → Managed → Detached → Removed** — only *managed* entities are tracked.

**Explained simply (analogy — a library book):** *New* = a book you wrote at home. *Managed* = registered in the library and watched. *Detached* = registered earlier but you took it home; changes aren't noticed. *Removed* = marked to be discarded.

| State | Meaning | Auto-saved? |
|-------|---------|-------------|
| **New / Transient** | `new Employee()`, no id, not in context | ❌ |
| **Managed** | Attached to an open persistence context | ✅ (dirty checking) |
| **Detached** | Was managed; transaction/context ended | ❌ |
| **Removed** | `remove()` called | Deleted on flush |

```java
@Transactional
public void rename(Long id) {
    Employee e = repo.findById(id).orElseThrow();   // MANAGED (inside tx)
    e.setName("Punit K");                            // no save() needed → UPDATE at commit
}                                                    // after tx ends → DETACHED
```
**Best practices:** use `persist` for new, `merge` for detached; keep the persistence context small; do all DB work inside a transaction.

### Q9. 🟡 Attached vs detached entity — what's the practical difference?
**In one line:** Attached (managed) entities are **auto-synchronised** with the DB; detached ones are **plain Java objects**.

**Where you meet detached entities in Spring:** after the `@Transactional` service method returns; in controllers; when you receive an entity from a JSON request body (it's `new`, not managed).

**Common bug:** modifying a detached entity and expecting it to save — nothing happens until you call `repo.save(entity)` (which does `merge`) or reload it inside a transaction and change the managed copy.

### Q10. 🟢 What are the rules for an entity class? Which annotations are must-haves?
**In one line:** `@Entity`, an `@Id`, a no-arg constructor, a non-final class.

```java
@Entity
@Table(name = "employees")
public class Employee {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    protected Employee() {}                // required by JPA (can be protected)
    public Employee(String name) { this.name = name; }
    // getters/setters
}
```
**Rules:** `@Entity`; `@Id` (primary key); **no-arg constructor** (public/protected); class **not final** (Hibernate creates lazy proxies as subclasses); persistent fields not `final`; use `Serializable` for composite-key classes. Imports are **`jakarta.persistence.*`** in Spring Boot 3 (Q16).

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; Next: [Setup & Configuration →](#2-setup--configuration-in-spring-boot)

---

## 2. Setup & Configuration in Spring Boot

### Q11. 🟢 How do you add Spring Data JPA to a Spring Boot project? What gets auto-configured?
**In one line:** Add `spring-boot-starter-data-jpa` + a JDBC driver and set datasource properties — Boot does the rest.

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-data-jpa</artifactId>
</dependency>
<dependency>
  <groupId>org.postgresql</groupId>
  <artifactId>postgresql</artifactId>
  <scope>runtime</scope>
</dependency>
```
**Auto-configured for you:**
- `DataSource` with **HikariCP** pool
- `EntityManagerFactory` using **Hibernate**
- `JpaTransactionManager` (so `@Transactional` works)
- Repository scanning (`@EnableJpaRepositories` behaviour)
- Exception translation (`PersistenceExceptionTranslationPostProcessor`)

### Q12. 🟡 When do you need `@EnableJpaRepositories`, `@EntityScan`, `@EnableJpaAuditing`?
**In one line:** Boot scans from the main class's package downward; use these annotations when things live **elsewhere** or when you need an optional feature.

| Annotation | Use when |
|------------|----------|
| `@EnableJpaRepositories(basePackages = "...")` | Repositories are **outside** the main app package, or you have **multiple datasources** |
| `@EntityScan("com.shared.entities")` | Entities are outside the main package (e.g., a shared library). Missing it → *"Not a managed type"* |
| `@EnableJpaAuditing` | To turn on `@CreatedDate` / `@LastModifiedBy` etc. (Q53) |

**Interview tip:** "Not a managed type: class X" almost always means a missing `@EntityScan`.

### Q13. 🟢 Which `application.properties` do you usually set for JPA?
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/hr
spring.datasource.username=app
spring.datasource.password=secret

spring.jpa.hibernate.ddl-auto=validate            # none/validate in prod
spring.jpa.open-in-view=false                     # avoid OSIV (Q72)
spring.jpa.show-sql=false                         # use logging instead
spring.jpa.properties.hibernate.format_sql=true
spring.jpa.properties.hibernate.jdbc.batch_size=50
spring.jpa.properties.hibernate.default_batch_fetch_size=50
spring.jpa.properties.hibernate.order_inserts=true
```
Pool: `spring.datasource.hikari.maximum-pool-size=20`.

### Q14. 🟡 What does `spring.jpa.hibernate.ddl-auto` do?
**In one line:** Tells Hibernate whether to create/alter the DB schema from your entities at startup.

| Value | Meaning | Use in |
|-------|---------|--------|
| `none` | Do nothing | **Prod** |
| `validate` | Check entities match tables; fail if not | **Prod** |
| `update` | Add missing tables/columns (never drops/renames) | Local dev only |
| `create` | Drop + create at startup | Tests |
| `create-drop` | Create at startup, drop at shutdown | Tests |

**Defaults:** `create-drop` for embedded DBs (H2), `none` for real DBs.
**Interview tip:** In production, schema changes go through **Flyway/Liquibase** migrations; Hibernate only `validate`s.

### Q15. 🟢 How do you see the SQL and the bind values?
```properties
spring.jpa.show-sql=true                                   # quick, prints to stdout
spring.jpa.properties.hibernate.format_sql=true
logging.level.org.hibernate.SQL=DEBUG                      # better: via logger
logging.level.org.hibernate.orm.jdbc.bind=TRACE            # shows ? values (Hibernate 6)
spring.jpa.properties.hibernate.generate_statistics=true   # query counts, cache hits
```
**Interview tip:** For regression-proofing, assert **query counts** in tests (datasource-proxy / Hibernate `Statistics`) so N+1 bugs get caught in CI.

### Q16. 🟡 What changed in Spring Boot 3 (Hibernate 6, `jakarta`)?
**In one line:** Spring Boot 3 needs **Java 17+**, uses **`jakarta.persistence.*`** instead of `javax.persistence.*`, and ships **Hibernate 6**.

| Topic | Boot 2 | Boot 3 |
|-------|--------|--------|
| Package | `javax.persistence` | **`jakarta.persistence`** |
| Hibernate | 5.x | **6.x** |
| `CrudRepository.findAll()` | `Iterable` | `Iterable` (use `ListCrudRepository` for `List`) |
| `PagingAndSortingRepository` | extends `CrudRepository` | **no longer** extends it (`JpaRepository` still has both) |
| Dialect | Often set manually | Auto-detected |
| `@Where` | Hibernate | `@SQLRestriction` (6.3+) |

**Interview tip:** If an old tutorial's imports don't compile — it's the `javax` → `jakarta` rename.

### Q17. 🔴 How do you configure multiple datasources with Spring Data JPA?
**In one line:** Create a `DataSource`, `LocalContainerEntityManagerFactoryBean` and `PlatformTransactionManager` **per database**, and point each `@EnableJpaRepositories` to its own beans.

```java
@Configuration
@EnableJpaRepositories(
    basePackages = "com.app.orders",
    entityManagerFactoryRef = "ordersEmf",
    transactionManagerRef  = "ordersTm")
public class OrdersDbConfig {

    @Bean @Primary @ConfigurationProperties("app.orders.datasource")
    public DataSource ordersDs() { return DataSourceBuilder.create().build(); }

    @Bean(name = "ordersEmf")
    public LocalContainerEntityManagerFactoryBean ordersEmf(
            EntityManagerFactoryBuilder b, @Qualifier("ordersDs") DataSource ds) {
        return b.dataSource(ds).packages("com.app.orders.entity").persistenceUnit("orders").build();
    }

    @Bean(name = "ordersTm")
    public PlatformTransactionManager ordersTm(@Qualifier("ordersEmf") EntityManagerFactory emf) {
        return new JpaTransactionManager(emf);
    }
}
```
Repeat for the second DB. Use `@Transactional("ordersTm")` to choose the transaction manager. Keep entities/repositories in **separate packages** per DB. Mark one set `@Primary`.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Foundations](#1-foundations-jpa-hibernate-spring-data-jpa) &nbsp;|&nbsp; Next: [Repositories & CRUD →](#3-repositories--crud)

---

## 3. Repositories & CRUD

### Q18. ⭐🟢 Explain the Spring Data repository hierarchy.
**In one line:** Each interface **adds capability** on top of the previous one — you extend the one whose API you need (usually `JpaRepository`).

```
Repository<T, ID>                      ← marker (no methods)
  └─ CrudRepository<T, ID>             ← save, findById, findAll, deleteById, count, existsById
       └─ ListCrudRepository           ← same, but findAll() returns List (Spring Data 3)
  └─ PagingAndSortingRepository        ← findAll(Sort), findAll(Pageable)
       └─ ListPagingAndSortingRepository
  └─ QueryByExampleExecutor            ← findAll(Example)

JpaRepository<T, ID>  = ListCrudRepository + ListPagingAndSortingRepository + QueryByExampleExecutor
                        + flush(), saveAndFlush(), deleteAllInBatch(), getReferenceById()

JpaSpecificationExecutor<T>           ← separate add-on for Specifications (Q42)
SimpleJpaRepository<T, ID>            ← the REAL implementation class behind all of the above
```
| Interface | Adds |
|-----------|------|
| `Repository` | Nothing — just marks the interface |
| `CrudRepository` | Basic CRUD |
| `PagingAndSortingRepository` | Paging + sorting |
| `JpaRepository` | JPA extras: `flush`, batch deletes, `List` returns, `getReferenceById` |

**Interview tip:** Mention that `QueryDslRepository` in older blogs is not a standard interface — Querydsl uses `QuerydslPredicateExecutor`.

### Q19. ⭐🟢 `CrudRepository` vs `JpaRepository` — what's the difference?
**In one line:** `CrudRepository` is **generic** CRUD (works for any Spring Data store); `JpaRepository` is **JPA-specific** and adds more.

| `CrudRepository` | `JpaRepository` |
|------------------|-----------------|
| Store-agnostic (JPA, Mongo, Redis…) | JPA only |
| `findAll()` → `Iterable` | `findAll()` → `List` |
| `saveAll()` → `Iterable` | `saveAll()` → `List` |
| No paging/sorting | Paging + sorting included |
| No `flush`, no batch delete | `flush()`, `saveAndFlush()`, `deleteAllInBatch()` |

**Rule of thumb:** use `JpaRepository` for JPA projects unless you want to **limit** what the repository exposes (then use `Repository` or a custom `@NoRepositoryBean`, Q29).

### Q20. 🟢 Who implements the repository interface? Do I need `@Repository`?
**In one line:** Spring creates the implementation (a proxy backed by `SimpleJpaRepository`) — **no `@Repository` needed** on the interface.

`@Repository` on **your own classes** (e.g., a custom DAO) marks them as persistence beans and enables **exception translation** (`SQLException` → Spring's `DataAccessException`). Spring Data repositories get exception translation automatically.

### Q21. 🟢 Which CRUD methods does `CrudRepository`/`JpaRepository` give me?
| Method | Purpose |
|--------|---------|
| `save(entity)` / `saveAll(list)` | Insert **or** update |
| `findById(id)` | `Optional<T>` |
| `existsById(id)` | `boolean` (efficient `select 1`-style query) |
| `findAll()` / `findAllById(ids)` | All / by ids |
| `count()` | Row count |
| `deleteById(id)` / `delete(entity)` / `deleteAll()` | Delete |
| `flush()`, `saveAndFlush()` | JpaRepository extras |
| `findAll(Pageable)` / `findAll(Sort)` | Paging / sorting |

### Q22. ⭐🟡 How does `save()` work? Does it insert or update?
**In one line:** `save()` checks **"is this entity new?"** — if yes → `em.persist()` (INSERT); if no → `em.merge()` (UPDATE, usually after a SELECT).

**Explained simply:** Inside `SimpleJpaRepository`:
```java
@Transactional
public <S extends T> S save(S entity) {
    if (entityInformation.isNew(entity)) {
        em.persist(entity);     // INSERT
        return entity;          // same instance
    } else {
        return em.merge(entity); // SELECT (to load existing) + UPDATE; returns a DIFFERENT managed copy
    }
}
```
**How "is new" is decided:**
- `@Version` field present → new if version is `null` (wrapper type) 
- Otherwise → new if the **`@Id` is `null`** (or `0` for primitive ids)
- Or implement `Persistable<ID>` and control `isNew()` yourself

**Gotchas (great follow-ups):**
1. **Assigned ids (e.g., UUID/business key you set yourself)** → `id != null` → Spring thinks "not new" → runs **`merge` → extra SELECT** before INSERT. Fix: add `@Version`, or implement `Persistable`.
2. `save()` returns the **managed instance** — for `merge` it's a *different object* from what you passed. **Always use the returned value.**
3. For an already **managed** entity inside a transaction, `save()` is unnecessary — dirty checking writes the UPDATE anyway (Q88).

### Q23. 🟡 `save()` vs `saveAndFlush()` vs `flush()`?
**In one line:** `save()` queues the SQL; `saveAndFlush()` also **sends it to the DB immediately**; neither commits.

| | `save()` | `saveAndFlush()` |
|---|----------|------------------|
| SQL sent | At flush time (commit / before a query / manual flush) | **Immediately** |
| Commit? | No — commit happens at end of transaction | No |
| Speed | Better (allows batching) | Slower if used in loops |
| Use when | Normal case | You need the SQL to run now (e.g., catch a constraint violation immediately, or a native query must see the data) |

*(Exception: with `IDENTITY` ids, the INSERT runs immediately at `persist()` to get the id.)*

**Interview tip:** A flush is **not** a commit — a rollback after a flush still undoes everything. (InterviewBit's table says "persisted regardless of commit" — that's misleading; flushed ≠ committed.)

### Q24. 🟡 How do `saveAll()` and batch inserts work? Why can it be slow?
**In one line:** `saveAll()` just calls `save()` in a loop; real batching needs **JDBC batching config + a batch-friendly ID strategy**.

```properties
spring.jpa.properties.hibernate.jdbc.batch_size=50
spring.jpa.properties.hibernate.order_inserts=true
spring.jpa.properties.hibernate.order_updates=true
# MySQL: add rewriteBatchedStatements=true to the JDBC URL
```
**Why it can be slow:**
- `GenerationType.IDENTITY` **disables** insert batching → use `SEQUENCE` with `allocationSize` (Q47).
- Assigned ids → `merge` → extra SELECT per row (Q22).
- Huge lists → persistence context grows → slow dirty checking & memory. Chunk it: save 500–1000 rows, `flush()` + `clear()`.

### Q25. ⭐🟡 `findById()` vs `getReferenceById()` (old `getOne()`) vs `existsById()`?
**In one line:** `findById` hits the DB now and returns `Optional`; `getReferenceById` returns a **lazy proxy** without a query; `existsById` only checks existence.

| | `findById(id)` | `getReferenceById(id)` | `existsById(id)` |
|---|----------------|------------------------|------------------|
| SQL | SELECT immediately | **None** until you touch a non-id field | `select count/1 … where id=?` |
| Returns | `Optional<T>` (empty if missing) | Proxy (never `null`) | `boolean` |
| Missing row | Empty Optional | `EntityNotFoundException` **later** | `false` |
| Interface | `CrudRepository` | `JpaRepository` | `CrudRepository` |

`getOne()` / `getById()` are the **old/deprecated names** for `getReferenceById()` (Javarevisited's "getOne vs findById" question).

**Great use case for `getReferenceById`** — set a foreign key without loading the parent:
```java
Department dept = departmentRepo.getReferenceById(5L);   // no SELECT
employee.setDepartment(dept);                             // only the id is needed
employeeRepo.save(employee);                              // single INSERT
```
**Interview tip:** Using a proxy after the transaction ends and touching fields → `LazyInitializationException`.

### Q26. 🟡 What delete methods exist and how are they different?
| Method | What it does | SQL |
|--------|--------------|-----|
| `deleteById(id)` | Loads entity (`findById`), then removes it | SELECT + DELETE (and cascades/callbacks work) |
| `delete(entity)` | Removes the entity | DELETE (merge first if detached) |
| `deleteAll()` | Loads **all** then deletes one-by-one | N DELETEs 😬 |
| `deleteAllInBatch()` | **Single** `DELETE FROM table` | 1 bulk statement, **no cascades/callbacks** |
| `deleteAllByIdInBatch(ids)` | `DELETE … WHERE id IN (…)` | 1 bulk statement |
| Derived `deleteByStatus(...)` | **Loads** matching entities then deletes each | SELECT + N DELETEs |
| `@Modifying @Query("delete …")` | Bulk delete | 1 statement, no cascades/callbacks (Q36) |

**Interview tip:** `deleteInBatch` is the deprecated old name; the "InBatch" versions are fast but **bypass the persistence context** (stale entities, no cascade, no `@PreRemove`).

### Q27. 🟢 What can repository methods return? How do `Optional` and `null` work?
**In one line:** Single result → `T` / `Optional<T>`; many → `List`, `Set`, `Stream`, `Page`, `Slice`; plus `boolean`, `long`, `void`.

- Prefer **`Optional<T>`** for "maybe one" — never returns `null`.
- If you return `T` and nothing is found → `null`.
- If more than one row matches but you expect one → **`IncorrectResultSizeDataAccessException`**.
- Collection returns are **empty, never null**.
- Also supported: `CompletableFuture<T>` with `@Async`, `Stream<T>` (needs transaction, close it), `Page<T>`, `Slice<T>`.

### Q28. 🟡 What are `@NoRepositoryBean` and a custom base repository?
**In one line:** `@NoRepositoryBean` marks an **intermediate interface** that Spring must **not** instantiate; it's used to build your own base repository.

```java
@NoRepositoryBean
public interface BaseRepository<T, ID> extends JpaRepository<T, ID> {
    List<T> findAllActive();            // implemented in a custom base class
}

public class BaseRepositoryImpl<T, ID> extends SimpleJpaRepository<T, ID> implements BaseRepository<T, ID> {
    private final EntityManager em;
    public BaseRepositoryImpl(JpaEntityInformation<T, ?> info, EntityManager em) {
        super(info, em); this.em = em;
    }
    public List<T> findAllActive() { /* common logic for all repos */ return List.of(); }
}

@EnableJpaRepositories(repositoryBaseClass = BaseRepositoryImpl.class)
```
**Use when:** every repository needs the same extra method (e.g., soft-delete handling).

### Q29. 🟡 How do you expose only some CRUD methods (read-only repository)?
**In one line:** Extend `Repository<T, ID>` (or use `@RepositoryDefinition`) and **declare only the methods you want**.

```java
public interface CountryRepository extends Repository<Country, Long> {
    Optional<Country> findById(Long id);
    List<Country> findAll();
    // no save/delete exposed → callers physically can't modify data
}
```
Great for reference data or read-model repositories where write methods must not exist.

### Q30. 🟡 How do you stream large results from a repository?
**In one line:** Return `Stream<T>` from the repository, keep it **inside a transaction**, and **close** it.

```java
@Query("select e from Employee e")
Stream<Employee> streamAll();

@Transactional(readOnly = true)
public void process() {
    try (Stream<Employee> s = repo.streamAll()) {      // try-with-resources closes the cursor
        s.forEach(this::handle);
    }
}
```
Pair with `@QueryHints(@QueryHint(name = "org.hibernate.fetchSize", value = "500"))` to control JDBC fetch size. For very large jobs call `entityManager.clear()` periodically to avoid memory growth. Many drivers (e.g., PostgreSQL) only truly stream with `autocommit=false` / a fetch size set.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Setup](#2-setup--configuration-in-spring-boot) &nbsp;|&nbsp; Next: [Query Methods →](#4-query-methods)

---

## 4. Query Methods

### Q31. ⭐🟢 How do derived query methods work?
**In one line:** Spring Data **parses the method name** into a query: `findBy` + property + keyword.

**Explained simply:** The name is split into **subject** (`find…By`, `count…By`, `exists…By`, `delete…By`) and **predicate** (`NameAndSalaryGreaterThan`). Each property must exist in the entity.

```java
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    List<Employee> findByName(String name);
    List<Employee> findByNameAndSalaryGreaterThan(String name, BigDecimal min);
    List<Employee> findBySalaryBetweenOrderBySalaryDesc(BigDecimal lo, BigDecimal hi);
    boolean existsByEmail(String email);
    long countByDepartmentName(String deptName);
}
// findByNameAndSalaryGreaterThan →  select e from Employee e where e.name = ?1 and e.salary > ?2
```
**Key facts:**
- Queries are **validated at startup** → a typo in a property name (`findByNmae`) makes the app **fail to start** (`PropertyReferenceException`). That's a feature (fail-fast).
- Great for **1–3 conditions**; beyond that names become unreadable → switch to `@Query`.

**Interview tip:** The classic question — *"What if you misspell a field in a derived method?"* → application context fails at startup, not at runtime.

### Q32. 🟢 Which keywords can I use in derived queries?
| Keyword | Example | JPQL idea |
|---------|---------|-----------|
| `And`, `Or` | `findByNameAndCity` | `… and …` |
| `Is`, `Equals` | `findByNameIs` | `= ?` |
| `Not` | `findByStatusNot` | `<> ?` |
| `Between` | `findBySalaryBetween` | `between ? and ?` |
| `LessThan`, `GreaterThanEqual`… | `findByAgeLessThan` | `<`, `>=` |
| `Like`, `NotLike` | `findByNameLike("A%")` | `like ?` (you add `%`) |
| `Containing`, `StartingWith`, `EndingWith` | `findByNameContaining("ab")` | `like %ab%` (auto `%`) |
| `IgnoreCase` | `findByEmailIgnoreCase` | `upper(...) = upper(?)` |
| `In`, `NotIn` | `findByIdIn(List<Long>)` | `in (...)` |
| `IsNull`, `IsNotNull` | `findByManagerIsNull` | `is null` |
| `True`, `False` | `findByActiveTrue` | `= true` |
| `OrderBy…Asc/Desc` | `findByCityOrderByNameAsc` | `order by` |
| `Distinct` | `findDistinctByCity` | `select distinct` |

### Q33. 🟢 How do `First`/`Top`, `existsBy`, `countBy`, `deleteBy` work?
```java
Employee findFirstByOrderBySalaryDesc();            // highest paid
List<Employee> findTop3ByDepartmentOrderBySalaryDesc(Department d);
boolean existsByEmail(String email);                // cheap existence check
long countByStatus(Status s);                       // select count(*)
@Transactional long deleteByStatus(Status s);       // loads entities, deletes each (cascades work)
```
**Trap:** derived `deleteBy…` **loads then deletes one by one** (N+1 deletes). For bulk deletes use `@Modifying @Query` (Q36), accepting that cascades/callbacks won't run.

### Q34. ⭐🟡 When do you use `@Query`? JPQL vs native; positional vs named parameters?
**In one line:** Use `@Query` when a derived name is too long/awkward or you need joins/aggregates/native SQL.

```java
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    // JPQL – entities & fields (portable)
    @Query("select e from Employee e where e.department.name = :dept and e.salary > :min")
    List<Employee> findRich(@Param("dept") String dept, @Param("min") BigDecimal min);

    // Positional parameters (?1, ?2) – works but is easier to get wrong
    @Query("select e from Employee e where e.name = ?1")
    List<Employee> byName(String name);

    // Native SQL – tables & columns (DB specific)
    @Query(value = "select * from employees where created_at > now() - interval '7 days'",
           nativeQuery = true)
    List<Employee> recentNative();
}
```
| JPQL | Native |
|------|--------|
| Entity/field names | Table/column names |
| Portable | DB-specific |
| Validated at startup | Validated by the DB at runtime |
| Understands relationships | Raw SQL power: CTEs, window functions, hints |

**Tips:**
- Prefer **named parameters** (`:name` + `@Param`) — readable and safe from injection.
- JPQL `select e` returns **managed entities**; a native query that returns all columns of a mapped entity does too. Partial selects return **non-managed** data (changes aren't saved).

### Q35. 🟡 How do you use `LIKE`, SpEL and paging with native queries?
```java
@Query("select e from Employee e where lower(e.name) like lower(concat('%', :kw, '%'))")
List<Employee> search(@Param("kw") String keyword);

@Query("select e from Employee e where e.name like %:kw%")    // Spring Data shortcut
List<Employee> search2(@Param("kw") String keyword);

// SpEL: use entity name without hard-coding it (handy in generic base repositories)
@Query("select t from #{#entityName} t where t.active = true")
List<T> findActive();

// Native + paging → you MUST supply a countQuery
@Query(value = "select * from employees where dept_id = :d",
       countQuery = "select count(*) from employees where dept_id = :d",
       nativeQuery = true)
Page<Employee> pageNative(@Param("d") Long deptId, Pageable pageable);
```
**Interview tip:** Never build queries by string concatenation — always bind parameters (SQL injection safety, plan reuse).

### Q36. ⭐🟡 What is `@Modifying`? Why is it needed?
**In one line:** `@Modifying` marks a `@Query` as an **UPDATE/DELETE** (not a SELECT) so Spring executes it as a **bulk statement**.

```java
@Modifying(clearAutomatically = true, flushAutomatically = true)
@Transactional
@Query("update Employee e set e.status = :s where e.lastLogin < :cutoff")
int expireOld(@Param("s") Status s, @Param("cutoff") Instant cutoff);   // returns rows affected
```
**Key facts:**
1. It **must run in a transaction** (`@Transactional`), otherwise `TransactionRequiredException`.
2. It **bypasses the persistence context** → entities already loaded are now **stale**. Use `clearAutomatically = true` (clears the context after) and `flushAutomatically = true` (flushes pending changes before).
3. **No** cascades, **no** lifecycle callbacks, **no** `@Version` increment (unless you add it manually).
4. Returns **`int`** (rows affected) or `void`.

**Interview tip:** "Why did my entity show the old value after a bulk update?" → persistence context wasn't cleared.

### Q37. 🟡 Named queries and the query lookup strategy?
**In one line:** `@NamedQuery` defines a query on the entity; Spring Data decides **which query to use** via a lookup strategy.

```java
@Entity
@NamedQuery(name = "Employee.findByEmail", query = "select e from Employee e where e.email = :email")
public class Employee { ... }

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Employee findByEmail(@Param("email") String email);   // finds "Employee.findByEmail" first
}
```
**Strategy (default `CREATE_IF_NOT_FOUND`):**
1. `@Query` on the method → use it
2. A named query `Entity.methodName` → use it
3. Otherwise → **derive** from the method name

**Benefits of named queries:** validated at startup, reusable, central. Modern code usually prefers `@Query` on the repository (everything in one place).

### Q38. ⭐🟡 How does pagination work? `Page` vs `Slice` vs `List`?
**In one line:** Pass a `Pageable`; return `Page<T>` (with total count), `Slice<T>` (no count), or `List<T>`.

```java
Page<Employee> findByDepartmentName(String dept, Pageable pageable);

Pageable p = PageRequest.of(0, 20, Sort.by("name").ascending());   // page index starts at 0
Page<Employee> page = repo.findByDepartmentName("IT", p);

page.getContent();          // the 20 rows
page.getTotalElements();    // total rows (needs extra COUNT query)
page.getTotalPages();
page.hasNext();
```
| | `Page<T>` | `Slice<T>` | `List<T>` |
|---|-----------|-----------|-----------|
| Content | ✅ | ✅ | ✅ |
| Total count | ✅ (**extra `COUNT(*)` query**) | ❌ | ❌ |
| Knows if next page exists | ✅ | ✅ (fetches `size + 1` rows) | ❌ |
| Cost | Higher | Cheaper | Cheapest |
| Use for | UI with page numbers | "Load more" / infinite scroll | Just limit the rows |

**Interview tips:**
- On big tables the `COUNT(*)` can be slower than the page query itself → use `Slice`, or provide a cheaper `countQuery`.
- Always add a **stable sort** (e.g., `id`) for consistent paging.
- Offset paging gets slow for deep pages → use **keyset (seek) pagination**: `where id > :lastId order by id limit 20`.
- Paging with `JOIN FETCH` on a **collection** → in-memory paging warning (Q69).

### Q39. 🟢 How does sorting work?
```java
repo.findAll(Sort.by("lastName").ascending().and(Sort.by("salary").descending()));
repo.findByDepartment(dept, Sort.by(Sort.Direction.DESC, "salary"));

// In @Query: use Sort parameter for simple property sorts
@Query("select e from Employee e where e.active = true")
List<Employee> findActive(Sort sort);
```
Prefer property names from the **entity**, not column names. Dynamic sorting from user input → **whitelist** allowed fields to avoid errors/abuse.

### Q40. ⭐🟡 What are projections? When do you use them?
**In one line:** Projections let you **select only the columns you need** (instead of whole entities) — faster and cleaner for read APIs.

**1) Interface-based (closed projection)** — Spring selects only these fields:
```java
public interface EmployeeView {
    Long getId();
    String getName();
    String getDepartmentName();      // nested path department.name
}
List<EmployeeView> findByDepartmentName(String name);
```
**2) Class/record-based (DTO projection):**
```java
public record EmployeeDto(Long id, String name) {}
List<EmployeeDto> findByStatus(Status s);      // constructor expression generated

@Query("select new com.app.dto.EmployeeDto(e.id, e.name) from Employee e where e.salary > :min")
List<EmployeeDto> rich(@Param("min") BigDecimal min);
```
**3) Open projection (SpEL):**
```java
public interface EmployeeSummary {
    @Value("#{target.firstName + ' ' + target.lastName}")
    String getFullName();            // ⚠️ loads the WHOLE entity — no optimisation
}
```
**4) Dynamic projection:**
```java
<T> List<T> findByName(String name, Class<T> type);
repo.findByName("A", EmployeeView.class);    // caller picks the shape
```
**Why use them:** less data from DB, no persistence-context overhead, avoids lazy-loading surprises (`LazyInitializationException`), good API/DTO boundary.
**Interview tip:** Open projections (`@Value`) defeat the performance benefit — they fetch the full entity.

### Q41. 🟡 What is Query By Example (QBE)?
**In one line:** Build a query from a **sample object** — non-null fields become conditions.

```java
Employee probe = new Employee();
probe.setDepartmentName("IT");                    // only fields we set are used

ExampleMatcher matcher = ExampleMatcher.matching()
        .withIgnoreCase()
        .withStringMatcher(ExampleMatcher.StringMatcher.CONTAINING);

List<Employee> result = repo.findAll(Example.of(probe, matcher));   // via QueryByExampleExecutor
```
**Limits:** only simple equality/string matching; no `>`, `<`, `between`, no nested/collection constraints. For richer dynamic filters use **Specifications**.

### Q42. ⭐🟡 What are Specifications? How do you build dynamic filters?
**In one line:** A `Specification<T>` is a **reusable, composable predicate** (wrapper over the Criteria API) for dynamic queries.

```java
public interface EmployeeRepository extends JpaRepository<Employee, Long>,
                                            JpaSpecificationExecutor<Employee> { }

public class EmployeeSpecs {
    public static Specification<Employee> nameContains(String n) {
        return (root, q, cb) -> n == null ? null : cb.like(cb.lower(root.get("name")), "%" + n.toLowerCase() + "%");
    }
    public static Specification<Employee> salaryAtLeast(BigDecimal min) {
        return (root, q, cb) -> min == null ? null : cb.ge(root.get("salary"), min);
    }
    public static Specification<Employee> inDepartment(Long id) {
        return (root, q, cb) -> id == null ? null : cb.equal(root.get("department").get("id"), id);
    }
}

// Compose only the filters the user supplied (null specs are ignored)
Specification<Employee> spec = Specification
        .where(EmployeeSpecs.nameContains(name))
        .and(EmployeeSpecs.salaryAtLeast(min))
        .and(EmployeeSpecs.inDepartment(deptId));

Page<Employee> page = repo.findAll(spec, PageRequest.of(0, 20));
```
**Use for:** search screens where every filter is optional. **Alternatives:** Querydsl (`QuerydslPredicateExecutor`) for more readable type-safe queries.

### Q43. 🟡 Criteria API vs JPQL vs Querydsl vs native — how do you choose?
| Need | Pick |
|------|------|
| Simple lookup (1–3 fields) | **Derived query** |
| Fixed join/aggregate | **`@Query` JPQL** |
| Dynamic optional filters | **Specification** (Criteria) or **Querydsl** |
| DB-specific feature, heavy report | **Native query** (or jOOQ) |
| Read-only screen needing few columns | **Projection / DTO** |

### Q44. ⭐🔴 How do you add a custom repository implementation?
**In one line:** Create a **fragment interface + `Impl` class** and make your repository extend the fragment — Spring merges them.

```java
// 1) Fragment interface
public interface EmployeeRepositoryCustom {
    List<Employee> searchComplex(String name, BigDecimal min);
}

// 2) Implementation — class name = fragment interface name + "Impl"
public class EmployeeRepositoryCustomImpl implements EmployeeRepositoryCustom {
    @PersistenceContext private EntityManager em;

    @Override
    public List<Employee> searchComplex(String name, BigDecimal min) {
        return em.createQuery(/* any logic: criteria, native, jOOQ, etc. */
            "select e from Employee e where e.name = :n and e.salary > :m", Employee.class)
            .setParameter("n", name).setParameter("m", min).getResultList();
    }
}

// 3) Combine
public interface EmployeeRepository extends JpaRepository<Employee, Long>, EmployeeRepositoryCustom { }
```
**Use when:** logic can't be expressed by derived queries/`@Query` (dynamic queries, bulk SQL, calling stored procedures, mixing technologies). Naming rule: the **fragment's** `Impl` (or the repository interface + `Impl` for the old style).

### Q45. 🟡 What are `@QueryHints` and `@Lock` on a repository method?
```java
@QueryHints(@QueryHint(name = "org.hibernate.readOnly", value = "true"))
@Query("select e from Employee e")
List<Employee> findAllReadOnly();                         // skip dirty-checking snapshots

@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select a from Account a where a.id = :id")
Optional<Account> findForUpdate(@Param("id") Long id);    // SELECT ... FOR UPDATE
```
`@QueryHints` passes provider hints (read-only, fetch size, cacheable). `@Lock` sets the JPA lock mode (details in Q83–84).

### Q46. 🟡 How do you query nested properties in derived methods, and what is the ambiguity trap?
**In one line:** Spring walks property paths (`department.name` → `DepartmentName`); use `_` to make the split explicit.

```java
List<Employee> findByDepartmentName(String name);      // e.department.name = ?
List<Employee> findByDepartment_Name(String name);     // explicit traversal with underscore
```
**Trap:** if `Employee` has a field called `departmentName` **and** a `department.name`, `findByDepartmentName` is ambiguous — Spring prefers the direct property first. Use `_` (e.g., `findByDepartment_Name`) to disambiguate.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Repositories & CRUD](#3-repositories--crud) &nbsp;|&nbsp; Next: [Entity Mapping →](#5-entity-mapping--auditing)

---

## 5. Entity Mapping & Auditing

### Q47. ⭐🟡 What are the `@GeneratedValue` strategies and which should I use?
**In one line:** They decide **who creates the primary key** — the DB (`IDENTITY`), a sequence (`SEQUENCE`), or the provider (`AUTO`).

| Strategy | How the id is created | Pros | Cons |
|----------|-----------------------|------|------|
| `IDENTITY` | DB auto-increment column | Simple (MySQL default) | **Disables JDBC insert batching** (Hibernate must INSERT immediately to learn the id) |
| `SEQUENCE` | DB sequence (`nextval`) | **Supports batching**; id known before INSERT; best on PostgreSQL/Oracle | Needs sequence support |
| `TABLE` | Helper table holds next value | Portable | Slow + locking — avoid |
| `AUTO` | Provider picks (Hibernate 6 → sequence if supported) | Easy | Behaviour changes by version/DB |
| `UUID` | App generates a UUID | No DB round trip; good for distributed systems | Bigger index, random order |

```java
@Id
@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "emp_seq")
@SequenceGenerator(name = "emp_seq", sequenceName = "emp_seq", allocationSize = 50)
private Long id;
```
`allocationSize = 50` → Hibernate grabs 50 ids per DB call and hands them out from memory (**pooled optimizer**); make sure the DB sequence also has `INCREMENT BY 50`.

**Interview tip:** "Why is IDENTITY bad for bulk inserts?" → Hibernate can't know the id until the row is inserted, so it can't delay and batch statements.

### Q48. 🟢 What do `@Column`, `@Table`, `@Transient`, `@Enumerated`, `@Lob` do?
| Annotation | Purpose |
|------------|---------|
| `@Table(name, schema, indexes, uniqueConstraints)` | Table name & constraints (default = class name) |
| `@Column(name, nullable, unique, length, precision, scale, updatable, insertable)` | Column details |
| `@Transient` | **Don't persist** this field |
| `@Enumerated(EnumType.STRING)` | Store enum as text — **always prefer STRING**; `ORDINAL` breaks when the enum order changes |
| `@Lob` | Large text/binary (CLOB/BLOB) |
| `@Temporal` | Only for `java.util.Date`; with `java.time.*` types it's not needed |

```java
@Column(name = "email", nullable = false, unique = true, length = 150, updatable = false)
private String email;

@Enumerated(EnumType.STRING)
private Status status;
```

### Q49. 🟡 What are `@Embeddable` and `@Embedded`?
**In one line:** Group fields into a **value object with no table of its own**; its columns live in the owner's table.

```java
@Embeddable
public class Address { private String street; private String city; private String pincode; }

@Entity
public class Employee {
    @Id @GeneratedValue private Long id;

    @Embedded private Address homeAddress;

    @Embedded
    @AttributeOverrides({
        @AttributeOverride(name = "street", column = @Column(name = "office_street")),
        @AttributeOverride(name = "city",   column = @Column(name = "office_city")),
        @AttributeOverride(name = "pincode",column = @Column(name = "office_pincode"))
    })
    private Address officeAddress;     // same type twice → rename columns
}
```
**Entity vs Embeddable:** an entity has its **own identity & lifecycle**; an embeddable lives and dies with its owner. (ACTE asks "what is an embedded class?" — this is the answer.)

### Q50. 🟡 How do you map a composite primary key?
**In one line:** Use an `@Embeddable` key class with `@EmbeddedId` (preferred) or `@IdClass`.

```java
@Embeddable
public class OrderItemId implements Serializable {
    private Long orderId;
    private Long productId;
    // equals() and hashCode() are REQUIRED
}

@Entity
public class OrderItem {
    @EmbeddedId private OrderItemId id;
    private int quantity;
}
```
Repository: `JpaRepository<OrderItem, OrderItemId>`. Derived query: `findByIdOrderId(Long orderId)`. The key class must be `Serializable` and implement `equals`/`hashCode`.

### Q51. 🟢 What is `@MappedSuperclass`? Why use it?
**In one line:** A base class whose fields are **inherited by entities** but which has **no table** and can't be queried.

```java
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    @CreatedDate     private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;
    @Version         private Long version;
}

@Entity public class Employee extends BaseEntity { private String name; }
```
**`@MappedSuperclass` vs `@Inheritance`:** `@MappedSuperclass` only **shares fields/code** (no polymorphic queries, can't have a relationship *to* the parent type). `@Inheritance` creates a real entity hierarchy (Q52).

### Q52. 🟡 What are the JPA inheritance strategies?
**In one line:** Three ways to store a class hierarchy — one table, joined tables, or one table per concrete class.

| Strategy | Tables | Pros | Cons |
|----------|--------|------|------|
| `SINGLE_TABLE` (default) | 1 table + discriminator column | **Fastest** (no joins) | Many NULLs; subclass columns can't be `NOT NULL` |
| `JOINED` | Table per class, joined by PK | Normalised, constraints OK | Joins → slower |
| `TABLE_PER_CLASS` | Table per concrete class | No joins for one type | Polymorphic queries use `UNION`; avoid |

```java
@Entity @Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "type")
public abstract class Payment { @Id @GeneratedValue Long id; BigDecimal amount; }

@Entity @DiscriminatorValue("CARD") public class CardPayment extends Payment { String cardNo; }
@Entity @DiscriminatorValue("UPI")  public class UpiPayment  extends Payment { String upiId; }
```
**Choose:** `SINGLE_TABLE` for speed/simple hierarchies, `JOINED` when integrity matters, avoid `TABLE_PER_CLASS`. Querying the parent returns all children (**polymorphic query**).

### Q53. ⭐🟡 How do you implement auditing (created/modified date and user) in Spring Data JPA?
**In one line:** Enable auditing and add `@CreatedDate`, `@LastModifiedDate`, `@CreatedBy`, `@LastModifiedBy` through an entity listener.

```java
@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditorProvider")
public class AuditConfig {
    @Bean
    public AuditorAware<String> auditorProvider() {
        return () -> Optional.ofNullable(SecurityContextHolder.getContext().getAuthentication())
                             .map(Authentication::getName);          // current user from Spring Security
    }
}

@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class Auditable {
    @CreatedDate      @Column(updatable = false) private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;
    @CreatedBy        @Column(updatable = false) private String createdBy;
    @LastModifiedBy   private String updatedBy;
}
```
**Notes:** Needs `@EnableJpaAuditing`. Supports `Instant`, `LocalDateTime`, `Date`. For a **full history** of changes (old values) use **Hibernate Envers** (`@Audited`, Q89).

### Q54. 🟡 What is an `AttributeConverter` (`@Convert`)?
**In one line:** Custom logic to convert a Java type ↔ a DB column value.

```java
@Converter(autoApply = true)
public class BooleanYNConverter implements AttributeConverter<Boolean, String> {
    public String convertToDatabaseColumn(Boolean b) { return Boolean.TRUE.equals(b) ? "Y" : "N"; }
    public Boolean convertToEntityAttribute(String s) { return "Y".equals(s); }
}
```
Use for legacy `Y/N` columns, encrypted fields, JSON ↔ object, money wrappers, custom enums. `autoApply = true` applies it to every matching attribute type.

### Q55. 🟡 How should `equals()`/`hashCode()` be written for entities? Why is Lombok `@Data` risky?
**In one line:** Base them on a **stable business key** (or carefully on id), never on lazy collections.

**Problem:** the id is `null` before save, so an id-based `hashCode` **changes after persist** and the object "disappears" from a `HashSet`.
```java
// Option 1 – business key (best when you have one)
@Override public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof User other)) return false;
    return Objects.equals(email, other.email);
}
@Override public int hashCode() { return Objects.hash(email); }

// Option 2 – id based, with a constant hashCode
@Override public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof Employee other)) return false;
    return id != null && id.equals(other.getId());
}
@Override public int hashCode() { return getClass().hashCode(); }
```
**Lombok `@Data` on entities is risky:** it generates `equals/hashCode/toString` over **all fields**, including relationships → `StackOverflowError` (bidirectional `toString`), accidental lazy loading, mutable hash codes. Use `@Getter @Setter` and exclude relationships.

### Q56. 🟡 How do you implement soft delete?
**In one line:** Mark rows as deleted instead of removing them, and hide them automatically.

```java
@Entity
@SQLDelete(sql = "UPDATE employee SET deleted = true WHERE id = ?")   // repo.delete() → UPDATE
@SQLRestriction("deleted = false")      // Hibernate 6.3+  (older: @Where(clause = "deleted = false"))
public class Employee {
    @Id @GeneratedValue private Long id;
    private String name;
    private boolean deleted = false;
}
```
**Gotchas:** unique constraints must account for the flag; native queries bypass the restriction; to **see** deleted rows (admin screens) use a Hibernate `@Filter` you can enable/disable per session. Hibernate 6.4+ also offers `@SoftDelete`.

### Q57. 🟢 How do table/column names get generated? How do I switch to snake_case?
**In one line:** Spring Boot's default **`CamelCaseToUnderscoresNamingStrategy`** converts `firstName` → `first_name` and `OrderItem` → `order_item`.

```properties
# default (Boot): camelCase → snake_case, lower-case
spring.jpa.hibernate.naming.physical-strategy=org.hibernate.boot.model.naming.CamelCaseToUnderscoresNamingStrategy
# keep names exactly as written:
# spring.jpa.hibernate.naming.physical-strategy=org.hibernate.boot.model.naming.PhysicalNamingStrategyStandardImpl
```
Explicit `@Table(name=…)` / `@Column(name=…)` always wins. Mind reserved words (`user`, `order`, `group`) — rename the table (`users`, `orders`) or quote them.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Query Methods](#4-query-methods) &nbsp;|&nbsp; Next: [Relationships →](#6-relationships--cascade)

---

## 6. Relationships & Cascade

### Q58. 🟢 What entity relationships does JPA support?
| Annotation | Real-life example | Stored as |
|-----------|-------------------|-----------|
| `@OneToOne` | Employee ↔ Passport | FK column (or shared PK) |
| `@OneToMany` | Department → many Employees | FK on the **many** side |
| `@ManyToOne` | Employee → one Department | FK column |
| `@ManyToMany` | Student ↔ Course | **Join table** |

Directions: **unidirectional** (one side knows the other) or **bidirectional** (both sides). In a bidirectional relationship there is an **owning side** and an **inverse side** (Q60).

### Q59. ⭐🟡 Show a correct bidirectional OneToMany/ManyToOne mapping.
```java
@Entity
public class Department {
    @Id @GeneratedValue private Long id;
    private String name;

    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Employee> employees = new ArrayList<>();

    // helper methods keep both sides in sync
    public void addEmployee(Employee e)    { employees.add(e);    e.setDepartment(this); }
    public void removeEmployee(Employee e) { employees.remove(e); e.setDepartment(null); }
}

@Entity
public class Employee {
    @Id @GeneratedValue private Long id;
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")            // FK column in EMPLOYEE
    private Department department;
}
```
**Checklist:** `mappedBy` on the one side, `LAZY` on `@ManyToOne`, helper methods, initialised collection, `equals/hashCode` without relationships. Table: `employee(id, name, department_id → FK)`.

### Q60. ⭐🟡 What is `mappedBy`? What is the owning side?
**In one line:** The **owning side controls the foreign key column**; `mappedBy` marks the **inverse side**, which just mirrors it.

**Explained simply:** There's only **one** FK column. Hibernate looks at the **owning side only** to decide what to write. The other side is just a convenient view.

- Owning side = the one **without** `mappedBy` (usually `@ManyToOne` + `@JoinColumn`).
- Inverse side = `@OneToMany(mappedBy = "department")` — the value is the **field name** on the owning side.

**The classic bug:**
```java
dept.getEmployees().add(emp);   // only the inverse side changed
deptRepo.save(dept);            // emp.department_id stays NULL ❌
```
**Fix:** use the helper `dept.addEmployee(emp)` that sets both sides.
**Another trap:** a bidirectional `@OneToMany` **without** `mappedBy` makes Hibernate create an **extra join table** and extra SQL.

### Q61. 🟡 How do you model `@ManyToMany`? When should you avoid it?
**In one line:** `@ManyToMany` uses a **join table**; if the link needs extra columns, model it as a **separate entity**.

```java
@Entity
public class Employee {
    @ManyToMany
    @JoinTable(name = "employee_project",
        joinColumns = @JoinColumn(name = "employee_id"),
        inverseJoinColumns = @JoinColumn(name = "project_id"))
    private Set<Project> projects = new HashSet<>();
}
@Entity
public class Project {
    @ManyToMany(mappedBy = "projects") private Set<Employee> employees = new HashSet<>();
}
```
**Best practices:**
- Use **`Set`**, not `List` — a `List` (bag) makes Hibernate **delete all join rows and re-insert them** on small changes.
- **Never** cascade `REMOVE`/`ALL` on `@ManyToMany` — deleting one employee could delete shared projects.
- Need extra columns (assigned date, role)? Create `Assignment` with two `@ManyToOne` instead.

### Q62. 🟡 How do you map `@OneToOne` efficiently (`@MapsId`)?
**In one line:** Share the **primary key** between the two tables so no extra FK column/index is needed.

```java
@Entity
public class EmployeeProfile {
    @Id private Long id;                         // same value as employee.id

    @OneToOne(fetch = FetchType.LAZY) @MapsId
    @JoinColumn(name = "id")
    private Employee employee;
    private String bio;
}
```
**Notes:** the **inverse (`mappedBy`) side of `@OneToOne` can't be lazy** by default (Hibernate must check if the row exists) → causes extra queries; prefer putting the association on the side that holds the FK and loading the other side via repository when needed.

### Q63. ⭐🟡 What are the cascade types and when do you use them?
**In one line:** Cascade = "apply the same operation to the children automatically".

| Type | Effect |
|------|--------|
| `PERSIST` | `persist(parent)` also persists children |
| `MERGE` | `merge(parent)` also merges children |
| `REMOVE` | `remove(parent)` also deletes children |
| `REFRESH` | refresh parent → refresh children |
| `DETACH` | detach parent → detach children |
| `ALL` | all of the above |

```java
Department d = new Department("IT");
d.addEmployee(new Employee("A"));
d.addEmployee(new Employee("B"));
departmentRepo.save(d);        // CascadeType.ALL → inserts the department AND both employees
```
**Rule of thumb:** cascade only when the child **cannot exist without the parent** (Order → OrderItems — *composition*). **Never** cascade `REMOVE` on `@ManyToOne` or `@ManyToMany`.
**`ALL` vs `PERSIST`:** `ALL` also cascades delete/merge — convenient but riskier (can delete children unintentionally). (InterviewBit asks this.)

### Q64. 🟡 What is `orphanRemoval`? How is it different from cascade `REMOVE`?
**In one line:** If a child is **removed from the parent's collection**, it is **deleted from the DB**.

| | `CascadeType.REMOVE` | `orphanRemoval = true` |
|---|----------------------|------------------------|
| Trigger | The **parent is deleted** | The **child is detached from the parent** |
| Effect | Children deleted | Orphan child deleted |

```java
dept.getEmployees().remove(emp);     // with orphanRemoval → DELETE employee row
```
**Warning:** don't replace the whole collection (`dept.setEmployees(newList)`) → Hibernate throws *"A collection with cascade=all-delete-orphan was no longer referenced"*. Modify the existing collection (`clear()`, `addAll()`).

### Q65. ⭐🟡 What are `FetchType.LAZY` and `EAGER`? Defaults and best practice?
**In one line:** **LAZY** loads an association **when first used**; **EAGER** loads it **immediately with the parent**.

**Explained simply (restaurant):** EAGER = the waiter brings starter, main, dessert and drinks all at once even if you wanted only the main. LAZY = each item arrives only when you ask.

| Association | Default |
|-------------|---------|
| `@OneToMany`, `@ManyToMany` | **LAZY** |
| `@ManyToOne`, `@OneToOne` | **EAGER** ← often surprising |

```java
@ManyToOne(fetch = FetchType.LAZY)     // always set explicitly
private Department department;
```
**Best practice:** make **everything LAZY**, then load exactly what each use case needs with `JOIN FETCH`, `@EntityGraph`, or a DTO projection. A global `EAGER` loads unneeded data in **every** query and creates hidden N+1 (even in `findAll()`).
**Interview tip:** "How do you avoid `LazyInitializationException`?" → fetch inside the transaction (fetch join / entity graph) or use DTOs — **not** by switching to EAGER.

### Q66. ⭐🟡 Why do bidirectional entities cause infinite recursion in JSON, and how do you fix it?
**In one line:** `Department → employees → department → employees …` loops forever during serialization (`StackOverflowError` / `HttpMessageNotWritableException`).

**Fixes (best → least preferred):**
1. **Return DTOs/records from controllers** (not entities) ✅ — also hides internal fields and avoids lazy-loading in serialization.
2. `@JsonIgnore` on the back-reference, or `@JsonManagedReference` / `@JsonBackReference`.
3. `@JsonIdentityInfo` (works but produces odd JSON).
4. Make the relationship **unidirectional**.

```java
public record DepartmentDto(Long id, String name, List<EmployeeDto> employees) {}
public record EmployeeDto(Long id, String name) {}
```

### Q67. 🟡 `@JoinColumn`, `@JoinTable`, `@OrderBy` — and why is unidirectional `@OneToMany` inefficient?
- `@JoinColumn` → FK is a **column** in a table (`employee.department_id`).
- `@JoinTable` → relationship stored in a **link table** (ManyToMany).
- `@OrderBy("name ASC")` → order the collection when loaded; `@OrderColumn` → persist the list index.

**Unidirectional `@OneToMany` (no `@ManyToOne` on the child)** by default uses a **join table** or does `INSERT child` + `UPDATE child SET parent_id=?` (two statements). Fix: add `@JoinColumn(name = "department_id")` on the `@OneToMany`, or better — make it **bidirectional with `mappedBy`** (Q59).

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Entity Mapping](#5-entity-mapping--auditing) &nbsp;|&nbsp; Next: [Performance →](#7-performance-n1-fetching-batching)

---

## 7. Performance: N+1, Fetching, Batching

### Q68. ⭐🔴 What is the N+1 problem and how do you fix it?
**In one line:** 1 query loads N parents, then **N more queries** load each parent's lazy children — total **N+1**.

**Explained simply (analogy):** You ask the librarian for 100 authors (1 trip). Then for each author you walk back to ask for their books (100 more trips). Better: ask once for **authors with their books**.

```java
List<Department> deps = departmentRepo.findAll();            // 1 query
for (Department d : deps) {
    System.out.println(d.getEmployees().size());             // +1 query PER department
}
// 100 departments → 101 queries 😬
```
**Fixes:**
```java
// 1) Fetch join – one query for this use case
@Query("select distinct d from Department d join fetch d.employees")
List<Department> findAllWithEmployees();

// 2) @EntityGraph – declarative, works on derived queries
@EntityGraph(attributePaths = "employees")
List<Department> findAll();

// 3) Batch fetching – loads children for many parents at once (1 + N/50 queries)
@BatchSize(size = 50)    // or globally: spring.jpa.properties.hibernate.default_batch_fetch_size=50
@OneToMany(mappedBy = "department") private List<Employee> employees;

// 4) @Fetch(FetchMode.SUBSELECT) – 2 queries total
// 5) DTO projection with a join – only needed columns
```
| Situation | Pick |
|-----------|------|
| One use case, one collection | `JOIN FETCH` / `@EntityGraph` |
| Many places, varied needs | `default_batch_fetch_size` |
| Several collections / need pagination | `@BatchSize` or two-step query |
| Read-only screen | DTO projection |

**How to detect:** SQL logging, Hibernate statistics, query-count assertions in tests. Note: `@ManyToOne(EAGER)` also causes N+1 in `findAll()`.

### Q69. 🔴 What are the traps of `JOIN FETCH` (pagination, `MultipleBagFetchException`, duplicates)?
1. **Pagination + collection fetch** → Hibernate logs *"firstResult/maxResults specified with collection fetch; applying in memory"* — it loads **everything** and paginates in Java. Fix: two steps:
```java
List<Long> ids = em.createQuery("select d.id from Department d order by d.id", Long.class)
                   .setMaxResults(20).getResultList();                       // page of ids
List<Department> page = em.createQuery(
    "select distinct d from Department d join fetch d.employees where d.id in :ids", Department.class)
    .setParameter("ids", ids).getResultList();
```
2. **`MultipleBagFetchException`** → fetching **two `List` collections** in one query creates a cartesian product. Fix: change to `Set`, **or** fetch one collection per query, **or** use `@BatchSize`.
3. **Duplicate parents** → use `select distinct` (Hibernate 6 dedups automatically).
4. A **fetch join on a to-one** association (`@ManyToOne`) + pagination is fine.

### Q70. ⭐🟡 What is `@EntityGraph`?
**In one line:** A declarative way to say **"for this method, also fetch these associations"** without changing the entity's default fetch type.

```java
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    @EntityGraph(attributePaths = {"department", "projects"})
    Optional<Employee> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = "department")
    Page<Employee> findByStatus(Status s, Pageable p);   // OK for to-one association + paging
}
```
**Why use it:** cleaner than writing `JOIN FETCH` in every `@Query`; works with derived queries; keeps entity mappings LAZY. **Types:** `FETCH` (default; listed attributes eager, rest lazy) vs `LOAD`.

### Q71. ⭐🟡 What is `LazyInitializationException` and how do you fix it?
**In one line:** You touched a lazy field **after the transaction/session ended**, so Hibernate can't fetch it anymore.

```java
Department d = service.findDepartment(1L);   // @Transactional method returned → context closed
d.getEmployees().size();                     // 💥 could not initialize proxy - no Session
```
**Fixes (best → worst):**
1. **Fetch what you need inside the transaction** — `JOIN FETCH` / `@EntityGraph` ✅
2. **Return a DTO** built in the service layer ✅
3. `Hibernate.initialize(d.getEmployees())` inside the transaction ⚠️ (one more query)
4. ❌ Avoid: switching to `EAGER`, `enable_lazy_load_no_trans=true`, or relying on OSIV (Q72)

**Interview tip:** Explain the **root cause** (no active persistence context), then give fixes 1–2.

### Q72. 🟡 What is Open Session In View (OSIV)? Should you turn it off?
**In one line:** Spring Boot (by default) keeps the `EntityManager` open for the **whole web request** — including controller and JSON serialization — so lazy loading "just works" there.

**Problems:** hidden queries during serialization (N+1 outside your service), DB connection held for the **entire** request (including slow clients) → pool exhaustion, hard to see where queries happen.
```properties
spring.jpa.open-in-view=false      # recommended; Boot warns at startup if you leave the default
```
Then fetch everything in the service layer (fetch join / entity graph / DTO) and return DTOs.

### Q73. 🟡 How does `@BatchSize` / `default_batch_fetch_size` help?
**In one line:** When Hibernate must load lazy associations for many parents, it loads them in **batches** (`WHERE parent_id IN (?, ?, … 50)`) instead of one by one.

```properties
spring.jpa.properties.hibernate.default_batch_fetch_size=50
```
100 departments → **1 + 2** queries instead of 101. It works for collections **and** lazy `@ManyToOne` proxies, needs no query changes, and is a safe global default. Combine with `JOIN FETCH` only where you know you need the data.

### Q74. 🟡 How do you make bulk inserts/updates fast?
**In one line:** JDBC batching + `SEQUENCE` ids + periodic `flush()`/`clear()`.

```java
@Transactional
public void importAll(List<Employee> list) {
    for (int i = 0; i < list.size(); i++) {
        em.persist(list.get(i));
        if (i > 0 && i % 50 == 0) { em.flush(); em.clear(); }    // send batch, free memory
    }
}
```
```properties
spring.jpa.properties.hibernate.jdbc.batch_size=50
spring.jpa.properties.hibernate.order_inserts=true
spring.jpa.properties.hibernate.order_updates=true
```
**Traps:** `IDENTITY` ids disable batching (Q47); assigned ids → extra `SELECT` via `merge` (Q22); a persistence context that grows forever slows dirty checking. For **millions** of rows prefer native `JdbcTemplate.batchUpdate`/`COPY` or `StatelessSession`.

### Q75. 🟡 Why can pagination be slow, and how do you improve it?
- **`Page` triggers `COUNT(*)`** on every request → use `Slice` when you don't need totals, or supply a cheap `countQuery`.
- **Deep offsets** (`OFFSET 100000`) scan and discard rows → use **keyset (seek) pagination**:
```java
@Query("select e from Employee e where e.id > :lastId order by e.id")
List<Employee> next(@Param("lastId") Long lastId, Pageable limit);   // PageRequest.of(0, 20)
```
- Missing **indexes** on sort/filter columns.
- Fetching **collections** with paging → in-memory paging (Q69).
- Loading full entities for list screens → use **projections**.

### Q76. 🟡 How do read-only transactions and projections improve performance?
**In one line:** Less memory and no dirty-checking work.

- `@Transactional(readOnly = true)` → Hibernate skips snapshots/dirty-check (and may set the flush mode to `MANUAL`); the DB/driver can optimise (some setups route to read replicas). It's a **hint**, not a hard guard against writes.
- **Projections/DTOs** → select fewer columns; results aren't tracked in the persistence context.
- `@QueryHints(readOnly)` for a single query.

### Q77. 🟡 Does Spring Data JPA use caching? What about the second-level cache?
**In one line:** Three levels — **L1** (per `EntityManager`, always on), **L2** (shared across sessions, optional), **query cache** (optional).

- **L1:** `findById` twice in the **same transaction** hits the DB once; cleared when the persistence context closes.
- **L2:** enable with a provider (Ehcache/Caffeine via JCache, Infinispan, Hazelcast) and mark entities with `@Cacheable` + `@Cache(usage = READ_WRITE)`. Best for **read-mostly reference data** (countries, configs).
- **Query cache:** caches ids a query returned; invalidated whenever the table changes.
- **Don't confuse with Spring's `@Cacheable`** (method-level cache, e.g., Redis) — that's a separate application cache and often the simpler choice.

**Interview tip:** Cache is the **last** optimisation after fixing N+1, indexes and pagination.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Relationships](#6-relationships--cascade) &nbsp;|&nbsp; Next: [Transactions & Locking →](#8-transactions--locking)

---

## 8. Transactions & Locking

### Q78. ⭐🟡 How does `@Transactional` work with Spring Data JPA? Are repository methods transactional by default?
**In one line:** Spring wraps the bean in a **proxy** that opens a transaction before the method and commits/rolls back after; repository CRUD methods are already transactional.

**Flow:**
```
caller ─► [Spring proxy] ─► begin tx, bind EntityManager ─► your method ─► commit / rollback ─► close
```
**Defaults in Spring Data JPA:**
- `SimpleJpaRepository` is annotated `@Transactional(readOnly = true)` at class level; `save`, `delete` etc. override with plain `@Transactional`.
- **Query methods you declare** (derived/`@Query`) get **no** transaction by default — and `@Modifying` queries **need** one.
- Each repository call is its own transaction **unless** the caller (service) already has one → **put `@Transactional` on the service method** so multiple repository calls share **one** transaction and one persistence context.

```java
@Service
public class TransferService {
    @Transactional                                  // one transaction for both operations
    public void transfer(Long from, Long to, BigDecimal amt) {
        Account a = accountRepo.findById(from).orElseThrow();
        Account b = accountRepo.findById(to).orElseThrow();
        a.debit(amt); b.credit(amt);                 // dirty checking → two UPDATEs at commit
    }
}
```
**Interview tip:** InterviewBit's example puts `@Transactional` on a class that uses `EntityManager` — same idea; in Spring Data prefer the **service layer**.

### Q79. 🟡 Explain transaction propagation.
| Propagation | Behaviour |
|-------------|-----------|
| `REQUIRED` (default) | Join the existing transaction, or create one |
| `REQUIRES_NEW` | **Suspend** the current one and start a **separate** transaction (commits independently; uses a 2nd DB connection) |
| `MANDATORY` | Must already be in a transaction, else exception |
| `SUPPORTS` | Join if exists, else run without |
| `NOT_SUPPORTED` | Run without a transaction (suspend current) |
| `NEVER` | Fail if a transaction exists |
| `NESTED` | Savepoint inside the current transaction (if supported) |

```java
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void audit(AuditEvent e) { auditRepo.save(e); }   // commits even if the caller later rolls back
```
**Tip:** `REQUIRES_NEW` borrows another connection — overusing it can **exhaust the pool**.

### Q80. 🟡 When does a transaction roll back? What about checked exceptions?
**In one line:** By default **only on `RuntimeException` and `Error`** — checked exceptions **do not** roll back.

```java
@Transactional(rollbackFor = Exception.class)          // roll back on checked exceptions too
public void process() throws IOException { ... }

@Transactional(noRollbackFor = BusinessWarning.class)  // don't roll back for this one
```
**Trap:** catching an exception inside the method and swallowing it → Spring never sees it → **commits**. Also, if an inner `@Transactional` (REQUIRED) method fails, the shared transaction is marked **rollback-only**, and the outer commit throws `UnexpectedRollbackException`.

### Q81. ⭐🟡 Why does `@Transactional` sometimes "not work"? (self-invocation, private methods)
**In one line:** The annotation works through a **proxy**; calls that don't go through the proxy skip it.

1. **Self-invocation** — `this.otherTransactionalMethod()` inside the same class bypasses the proxy → no new transaction/propagation.
2. **Non-public methods** — proxies (by default) only intercept **public** methods called from **another bean**.
3. **`final`/`static` methods** or a class not managed by Spring.
4. **Wrong exception type** (checked) — no rollback (Q80).
5. **Swallowed exception** (Q80).
6. **Wrong transaction manager** in multi-datasource setups (Q17).

```java
@Service
public class OrderService {
    public void placeOrder() { this.saveAudit(); }   // ❌ proxy bypassed → REQUIRES_NEW ignored

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveAudit() { ... }
}
```
**Fix:** move the inner method to **another bean** and inject it (or inject the proxy / use `TransactionTemplate`).

### Q82. 🟡 What do `readOnly`, `isolation` and `timeout` do?
- `readOnly = true` → read-only hint (Q76).
- `isolation` → how much concurrent transactions can see of each other:

| Level | Dirty read | Non-repeatable read | Phantom read |
|-------|-----------|--------------------|--------------|
| `READ_UNCOMMITTED` | ✅ possible | ✅ | ✅ |
| `READ_COMMITTED` (PostgreSQL/Oracle default) | ❌ | ✅ | ✅ |
| `REPEATABLE_READ` (MySQL InnoDB default) | ❌ | ❌ | ✅ (InnoDB mostly prevents) |
| `SERIALIZABLE` | ❌ | ❌ | ❌ |

- `timeout = 5` → seconds before the transaction is rolled back.
```java
@Transactional(isolation = Isolation.REPEATABLE_READ, timeout = 5)
```

### Q83. ⭐🟡 How does optimistic locking with `@Version` work?
**In one line:** Add a **version column**; on update Hibernate checks the version hasn't changed — if it has, someone else modified the row and you get an exception (**lost update prevented**).

**Explained simply (analogy — shared document):** You and a colleague both open version 5. She saves first (→ v6). When you save your v5-based edit, the system says "this changed since you opened it" instead of silently overwriting her work.

```java
@Entity
public class Account {
    @Id private Long id;
    private BigDecimal balance;
    @Version private Long version;       // Hibernate increments it automatically on each UPDATE
}
```
SQL generated:
```sql
UPDATE account SET balance = ?, version = 6 WHERE id = ? AND version = 5
-- 0 rows updated → ObjectOptimisticLockingFailureException
```
**Handling:** catch `ObjectOptimisticLockingFailureException` → **retry** the read-modify-write (Spring Retry `@Retryable`) or show "record changed, please reload". Don't suppress or remove the version column.
**Version types:** `int/long/short`, `Timestamp`. Works across **detached** objects too (send the version back in the form/API).
**JPA lock modes:** `OPTIMISTIC`, `OPTIMISTIC_FORCE_INCREMENT` (also covers reads). (InterviewBit's `em.lock(entity, OPTIMISTIC)` example is this.)

### Q84. 🟡 What is pessimistic locking and when do you choose it over optimistic?
**In one line:** Lock the row **up front** (`SELECT … FOR UPDATE`) so others must wait until you finish.

```java
public interface AccountRepository extends JpaRepository<Account, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
    @Query("select a from Account a where a.id = :id")
    Optional<Account> findForUpdate(@Param("id") Long id);
}
```
| | Optimistic | Pessimistic |
|---|-----------|-------------|
| DB lock held | ❌ No | ✅ Until commit |
| On conflict | Exception → **retry** | Others **wait** / timeout / deadlock |
| Best for | Read-heavy, low contention (profile edits) | **High contention** hot rows (stock, ticket booking, wallet) |

**Answer pattern:** "Default to optimistic; use pessimistic for hot rows where retries would be too frequent." Always set a **lock timeout** and keep the transaction short.

### Q85. 🟡 Why should transactions be short? What about remote calls inside a transaction?
- A transaction holds a **DB connection** (and locks) for its entire duration. Long transactions → **pool exhaustion**, lock contention, deadlocks.
- **Don't call remote APIs / send emails / publish messages** inside a transaction: slow, can't be rolled back, and a later rollback leaves the outside world inconsistent.
- Patterns: do external calls **after** commit (`@TransactionalEventListener(phase = AFTER_COMMIT)`), use the **outbox pattern**, or `TransactionTemplate` for a narrow programmatic transaction:
```java
transactionTemplate.executeWithoutResult(status -> repo.save(entity));
```

### Q86. ⭐🟡 When does the SQL actually execute? (flush timing)
**In one line:** SQL is **delayed** until a **flush** — at commit, before a query that might be affected, or on manual `flush()`.

```java
@Transactional
public void demo() {
    Employee e = new Employee("A");
    repo.save(e);                   // INSERT may NOT run yet (unless IDENTITY)
    e.setName("B");                 // still in memory
    repo.findByName("B");           // AUTO flush → INSERT/UPDATE sent BEFORE this query runs
}                                   // commit → anything left is flushed, then COMMIT
```
- **Flush ≠ commit** — a rollback after a flush still undoes the changes.
- `IDENTITY` ids force the INSERT immediately.
- Exceptions (constraint violations) can appear at **flush/commit time**, not at the `save()` line — surprising when debugging. Use `saveAndFlush()` to force them earlier.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Performance](#7-performance-n1-fetching-batching) &nbsp;|&nbsp; Next: [Advanced Topics →](#9-advanced-topics)

---

## 9. Advanced Topics

### Q87. 🟡 What are JPA lifecycle callbacks and entity listeners?
**In one line:** Methods that run **automatically** around persistence events.

| Annotation | When it runs |
|-----------|--------------|
| `@PrePersist` / `@PostPersist` | Before / after INSERT |
| `@PreUpdate` / `@PostUpdate` | Before / after UPDATE |
| `@PreRemove` / `@PostRemove` | Before / after DELETE |
| `@PostLoad` | After an entity is loaded |

```java
// Inside the entity
@PrePersist void onCreate() { this.createdAt = Instant.now(); }

// Or in a separate listener (reusable)
public class UserListener {
    @PrePersist public void prePersist(User u) { u.setCreationDate(Instant.now()); }
}
@Entity @EntityListeners(UserListener.class)
public class User { ... }
```
**Use for:** auditing, validation, derived fields, publishing events. **Avoid** heavy logic or calling other repositories inside callbacks. Note: **bulk `@Modifying` queries don't trigger callbacks.**

### Q88. 🟡 Do I need to call `save()` after changing a managed entity? (dirty checking)
**In one line:** **No.** Inside a transaction, changes to a **managed** entity are detected and written at flush — `save()` is redundant (harmless).

```java
@Transactional
public void raise(Long id) {
    Employee e = repo.findById(id).orElseThrow();
    e.setSalary(e.getSalary().add(BigDecimal.TEN));     // UPDATE happens automatically at commit
}
```
Hibernate keeps a **snapshot** of each loaded entity and compares at flush. You **do** need `save()` for **new** or **detached** entities. By default all columns are updated; `@DynamicUpdate` updates only changed columns.

### Q89. 🟡 How do you keep a full history of changes? (Hibernate Envers)
**In one line:** Add `@Audited`; Envers creates `_AUD` tables and a revision table so you can query *"what did this row look like on date X?"*.

```java
@Entity @Audited
public class Employee { ... }
// dependency: org.hibernate.orm:hibernate-envers
// repository support: spring-data-envers → RevisionRepository
```
**`@CreatedDate`/`@LastModifiedBy` (Q53)** store only *who/when last*; **Envers** stores **every version**.

### Q90. 🟡 Why use Flyway/Liquibase instead of `ddl-auto`?
- `ddl-auto=update` can't rename/drop columns, doesn't migrate data, behaves differently per DB, and offers no history or rollback.
- **Flyway/Liquibase** give versioned, reviewable, repeatable migrations (`V1__create_employee.sql`), the same schema in every environment, and safe deployments.
- Typical setup: migrations create the schema; `spring.jpa.hibernate.ddl-auto=validate` makes Hibernate **verify** entities match it.

### Q91. 🟡 How do you test Spring Data JPA code?
**In one line:** Use `@DataJpaTest` with a **real database** via Testcontainers; assert behaviour **and** query count.

```java
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class EmployeeRepositoryTest {

    @Container @ServiceConnection                       // Boot 3.1+ wires the datasource automatically
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16");

    @Autowired EmployeeRepository repo;
    @Autowired TestEntityManager em;

    @Test void findsByDepartment() {
        em.persist(new Employee("A", dept));
        em.flush(); em.clear();                          // really hit the DB, not the L1 cache
        assertThat(repo.findByDepartmentName("IT")).hasSize(1);
    }
}
```
**Notes:** `@DataJpaTest` loads only JPA components and **rolls back** each test. Prefer Testcontainers over H2 (H2 hides dialect, locking, JSON and native-query differences). Run migrations in tests so schema = production.

### Q92. 🟡 When should you NOT use Spring Data JPA?
- Very **heavy reporting/analytics** with complex SQL (window functions, CTEs) → **jOOQ**, native SQL or a read-model.
- **Massive bulk loads** → `JdbcTemplate.batchUpdate`, `COPY`, or `StatelessSession`.
- Highly **dynamic/legacy schemas** that don't map cleanly to entities.
- Simple, **performance-critical** hot paths where you want total SQL control.
- NoSQL data → use the matching Spring Data module (MongoDB, Redis, Cassandra…) — the repository concepts carry over.

It's common (and good) to **mix**: JPA for CRUD + `JdbcTemplate`/jOOQ for reports.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Transactions & Locking](#8-transactions--locking) &nbsp;|&nbsp; Next: [Scenarios & Exceptions →](#10-scenarios-exceptions--wrap-up)

---

## 10. Scenarios, Exceptions & Wrap-up

### Q93. ⭐🟡 Which exceptions do you meet most often with Spring Data JPA, and what do they mean?
| Exception | Usual cause | Fix |
|-----------|-------------|-----|
| `PropertyReferenceException: No property 'x' found for type 'Employee'` | Typo/wrong field in a derived method name | Fix the name or use `@Query` (Q94) |
| `LazyInitializationException` | Lazy field accessed after the transaction ended | Fetch join / entity graph / DTO (Q71) |
| `DataIntegrityViolationException` | Unique/FK/NOT NULL violation | Validate first; handle & map to a 409/400 |
| `IncorrectResultSizeDataAccessException` | Query expected 1 row but got many | Make the query unique (`findFirst…`), add a unique constraint |
| `ObjectOptimisticLockingFailureException` | `@Version` conflict | Retry or ask user to reload (Q83) |
| `TransactionRequiredException` / `InvalidDataAccessApiUsageException: Executing an update/delete query` | `@Modifying` query without a transaction | Add `@Transactional` |
| `InvalidDataAccessApiUsageException: detached entity passed to persist` | Calling `persist` on an entity that has an id | Use `save()`/`merge` |
| `TransientPropertyValueException` / `TransientObjectException` | Relationship points to an **unsaved** entity | Save the child first or add cascade `PERSIST` |
| `QueryCreationException` / `BeanCreationException` on startup | Invalid `@Query` or derived-method name | Read the root cause at the bottom of the stack trace |
| `Not a managed type` | Entity not scanned | `@EntityScan` (Q12) |
| `StackOverflowError` / `HttpMessageNotWritableException` | Bidirectional relation in JSON / Lombok `toString` | DTOs / `@JsonIgnore` (Q66) |
| `MultipleBagFetchException` | Two `List` collections fetched together | `Set` or separate queries (Q69) |
| `HikariPool … Connection is not available` | Pool exhausted by leaks/long transactions | Short transactions, fix OSIV, check `leakDetectionThreshold` |

### Q94. 🟢 "No property found for type" — how do you debug it?
**Cause:** the name after `findBy` doesn't match an entity **field name** (not the column name!). Example: entity has `fullName`, method is `findByName`.
**Fix:** rename the method, add `_` for nested paths (`findByDepartment_Name`), or write a `@Query`. (Javarevisited has a dedicated post on this error.) Remember property names are **case-sensitive** after the keyword (`findByFirstName`).

### Q95. ⭐🟡 Scenario: "I changed an entity and called `save()`, but the database wasn't updated." Why?
Check in this order:
1. **No transaction / transaction not committed** (method not `@Transactional`, self-invocation, exception rolled it back).
2. **Detached entity modified after the transaction** → modify a **managed** one (reload inside the transaction) or `save()` the detached one.
3. **Exception swallowed** → transaction rolled back or `UnexpectedRollbackException`.
4. **Read-only transaction** (`readOnly = true`) → flush mode MANUAL, changes skipped.
5. **Field is `@Column(updatable = false)`** or is `@Transient`.
6. **You looked before commit** — another session/DB client can't see uncommitted data.
7. **`save()` returned a *different* instance** (merge) and you kept using the old object (Q22).
8. **Bulk `@Modifying` query** left stale entities (no `clearAutomatically`) (Q36).
**Habit:** turn on SQL logging first — it tells you immediately whether the UPDATE was even issued.

### Q96. ⭐🔴 Scenario: `findAll()` on a million-row table (or a slow list endpoint). What do you do?
1. **Never return everything** — use `Pageable` (`Slice` if totals aren't needed) or **keyset pagination** (Q75).
2. **Project to DTOs** with only the needed columns (Q40).
3. **Fix N+1** and over-fetching (`LAZY` + `@EntityGraph`/fetch join for to-one) (Q68).
4. **Index** filter/sort columns; check the plan (`EXPLAIN ANALYZE`).
5. For exports/batch → **stream** (`Stream<T>`, fetch size) in a read-only transaction and `clear()` periodically (Q30).
6. Cache stable reference data (Q77).
7. Measure with SQL logging/statistics and add a **query-count assertion** in tests.

### Q97. 🟡 Scenario: Should controllers return entities or DTOs?
**DTOs (or records).** Reasons: avoids **lazy-loading and N+1 in serialization**, no **infinite recursion**, hides internal/sensitive fields (password hash, version), decouples your API from your schema (schema changes don't break clients), enables validation per use case, and prevents **mass-assignment** when binding request bodies to entities.
Map with a hand-written mapper, **MapStruct**, or **projections** straight from the repository. Keep entities inside the service/transaction boundary.

### Q98. 🔴 Scenario: Two requests try to insert the same unique value at the same time. How do you handle it ("upsert")?
**Don't** rely on `existsBy… then save` — it's a race condition (check-then-act).
**Do:**
1. Put a **unique constraint** in the DB (the real guard).
2. Just `save()` and **catch `DataIntegrityViolationException`**, then re-read the existing row (or return 409).
3. For true upsert on PostgreSQL/MySQL use a **native query** (`INSERT … ON CONFLICT DO UPDATE` / `ON DUPLICATE KEY UPDATE`) with `@Modifying`.
4. For concurrent updates of the same row use **optimistic locking + retry** (Q83) or `PESSIMISTIC_WRITE` (Q84).
```java
try { return repo.save(new User(email)); }
catch (DataIntegrityViolationException ex) { return repo.findByEmail(email).orElseThrow(); }
```

### Q99. ⭐🟡 What are the best practices for Spring Data JPA in a real project? (checklist)
- ✅ `spring.jpa.open-in-view=false`; `ddl-auto=validate` + **Flyway/Liquibase**.
- ✅ All associations **LAZY**; load what you need via **`@EntityGraph` / fetch join / DTO**; set `default_batch_fetch_size`.
- ✅ **`@Transactional` on the service layer** (short, no remote calls); `readOnly = true` for queries.
- ✅ **DTOs** in controllers; entities stay inside the service.
- ✅ Use **`SEQUENCE`** ids + JDBC batching for write-heavy tables; **`@Version`** for concurrent updates.
- ✅ Helper methods for bidirectional relations; `Set` for many-to-many; no Lombok `@Data` on entities.
- ✅ Paginate every list; index filter/sort columns; **`Slice`** or keyset for big tables.
- ✅ Derived methods only for simple cases; `@Query` / Specifications for the rest.
- ✅ Test with **Testcontainers**; **assert query counts**; log SQL in dev.
- ✅ Monitor: slow-query log, Hikari metrics, `generate_statistics` in lower environments.

### Q100. ⭐🟢 Explain Spring Data JPA in 60 seconds (project-style answer).
> "Spring Data JPA is an abstraction over JPA — Hibernate in our case — that removes the boilerplate DAO layer. I declare an interface extending `JpaRepository<Entity, Id>` and Spring creates a proxy at startup backed by `SimpleJpaRepository`. For queries I use **derived methods** for simple filters, **`@Query`** for joins/aggregates, **Specifications** for dynamic search, **projections/DTOs** for read APIs, and **`Pageable`/`Slice`** for lists.
> I keep associations **LAZY** and fetch what I need with **`@EntityGraph`** or fetch joins to avoid the **N+1 problem**, turn **OSIV off**, and keep **`@Transactional` on the service layer** — short transactions, `readOnly` for reads. I handle concurrency with **`@Version` optimistic locking** and retries, use **`SEQUENCE` ids with JDBC batching** for bulk writes, manage the schema with **Flyway** (Hibernate only validates), and test repositories with **`@DataJpaTest` + Testcontainers**, asserting query counts."

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Advanced Topics](#9-advanced-topics)

---

## ✅ Last-minute cheat sheet

| Topic | One-liner to remember |
|-------|----------------------|
| JPA vs Hibernate vs Spring Data JPA | Spec / implementation / convenience layer on top |
| Who implements my repository? | Spring proxy → `SimpleJpaRepository` |
| CrudRepository vs JpaRepository | Generic CRUD / JPA extras (`flush`, batch delete, `List`) |
| `save()` | `isNew` → `persist`; else `merge` (extra SELECT, returns managed copy) |
| `save` vs `saveAndFlush` | Queue SQL vs send now (neither commits) |
| `findById` vs `getReferenceById` | Query now + `Optional` / lazy proxy, no query |
| Derived query typo | App fails at **startup** (`PropertyReferenceException`) |
| `@Modifying` | Bulk UPDATE/DELETE; needs `@Transactional`; bypasses context → `clearAutomatically` |
| `Page` vs `Slice` | Has `COUNT(*)` / no count, fetches `size+1` |
| Projections | Closed = fewer columns; open (`@Value`) = loads entity |
| Specification | Composable dynamic filter (`JpaSpecificationExecutor`) |
| Custom repo | Fragment interface + `...Impl` class |
| `mappedBy` | Inverse side; FK owner is the other side |
| Cascade vs orphanRemoval | Parent operation → children / child removed from list → deleted |
| Lazy defaults | ToMany = LAZY, ToOne = **EAGER** |
| N+1 | `JOIN FETCH` / `@EntityGraph` / `@BatchSize` / DTO |
| `LazyInitializationException` | Lazy access after transaction ended → fetch inside tx or DTO |
| OSIV | Turn off: `spring.jpa.open-in-view=false` |
| `@Transactional` pitfalls | Self-invocation, checked exceptions, swallowed exceptions, non-public |
| Propagation | `REQUIRED` (join) vs `REQUIRES_NEW` (separate tx) |
| Optimistic vs pessimistic | `@Version` + retry / `SELECT … FOR UPDATE` |
| Dirty checking | Managed entity changes auto-saved at flush; no `save()` needed |
| Auditing | `@EnableJpaAuditing` + `@CreatedDate`… via `AuditingEntityListener` |
| IDENTITY vs SEQUENCE | IDENTITY blocks batching; SEQUENCE allows it |

## 🎤 How to answer in an interview (template)
1. **Definition in one line** — what it is.
2. **Why it exists** — the problem it solves (an analogy helps).
3. **Small example** — 3–6 lines of code.
4. **Trade-off or pitfall** — N+1, stale entity, self-invocation…
5. **What you do in real projects** — the best practice. This separates senior answers.
*Follow-up pattern:* when you hear "what if…", answer with **cause → symptom → fix** (e.g., lazy access outside tx → `LazyInitializationException` → fetch in tx / DTO).

## 📚 References
- [InterviewBit – JPA Interview Questions](https://www.interviewbit.com/jpa-interview-questions/)
- [Javarevisited – Top 20 Spring Data JPA Interview Questions](https://javarevisited.blogspot.com/2022/06/spring-data-jpa-interview-questions.html)
- [ACTE – JPA Interview Questions and Answers](https://www.acte.in/jpa-interview-questions-and-answers)
- [CodeBegun – Spring Data JPA Interview Questions](https://www.codebegun.com/interview/spring-boot/spring-data-jpa)
- [Medium (psdevraye) – Essential Spring Data Questions and Answers](https://medium.com/@psdevraye/essential-spring-data-questions-and-answers-for-java-developers-88646a22b0d6)
- [LinkedIn (Java by Madhu Vundavalli) – JPA Interview Questions for Experienced](https://www.linkedin.com/posts/java-by-madhu-vundavalli_jpa-interview-questions-for-experienced-java-share-7419935824638787584-rePW/)
- [Spring Data JPA reference documentation](https://docs.spring.io/spring-data/jpa/reference/)
- [Hibernate ORM documentation](https://hibernate.org/orm/documentation/)
- [Vlad Mihalcea – JPA & Hibernate tutorials](https://vladmihalcea.com/tutorials/hibernate/)
- [HikariCP – About Pool Sizing](https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing)
