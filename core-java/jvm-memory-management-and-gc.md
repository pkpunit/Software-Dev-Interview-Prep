---
title: JVM Memory Management, Garbage Collection, Memory Leaks & ClassLoaders — Interview Guide
layout: docs
category: java-jvm
tags: [jvm, memory-management, garbage-collection, g1, zgc, shenandoah, memory-leak, jfr, heap-dump, mat, tuning, classloader, metaspace, interview]
level: mid-to-senior
questions: 85
---

# JVM Memory Management, GC, Memory Leaks & ClassLoaders — Interview Questions & Answers

> **85 questions** written in plain language, with **definitions, analogies, code, log/command examples, follow-ups, scenario questions and production runbooks**. It covers: how the JVM manages memory · heap vs stack vs Metaspace · garbage collection (G1, ZGC, Shenandoah, Parallel, Serial) · stop-the-world pauses · memory leaks and how to find them (JVisualVM, JFR, heap dumps/MAT) · JVM tuning for throughput and latency · **class loaders** and related topics (Java Memory Model, virtual threads, OutOfMemoryError types).
> Every answer follows the same pattern: **In one line** → **Explained simply** (analogy) → **Example / code** → **Interview tip / trap / follow-up**.
> **Sources and version note:** this page is written from the OpenJDK/Oracle documentation and JEPs (G1, ZGC, Shenandoah, JFR, NMT), the Eclipse MAT and VisualVM tool docs, and standard production troubleshooting practice — no external web pages were fetched for it. Examples assume **Java 17/21/25 (LTS)**; flags, defaults and collector availability change between releases and vendor builds (for example Shenandoah is not in Oracle JDK builds), so **verify against your JDK** with `java -XX:+PrintFlagsFinal` and `jcmd <pid> VM.flags`.

**Legend:** 🟢 Easy &nbsp;|&nbsp; 🟡 Medium &nbsp;|&nbsp; 🔴 Hard &nbsp;|&nbsp; ⭐ Must-know (asked very often)

> 📎 **Companion pages:** `spring-boot-production.md` · `spring-boot-core.md` (graceful shutdown, containers) · `hibernate.md` / `spring-data-jpa.md` (persistence-context memory) · `spring-boot-microservices-kafka.md` · `spring-boot-testing.md`

---

## 📑 On this page

| # | Section | Questions |
|---|---------|-----------|
| 1 | [JVM Fundamentals & Memory Areas](#1-jvm-fundamentals--memory-areas) | Q1 – Q11 |
| 2 | [Object Lifecycle, Reachability & References](#2-object-lifecycle-reachability--references) | Q12 – Q17 |
| 3 | [Garbage Collection & Collectors](#3-garbage-collection--collectors) | Q18 – Q32 |
| 4 | [Memory Leaks — Causes](#4-memory-leaks--causes) | Q33 – Q43 |
| 5 | [Diagnosing Memory Issues — Tools & Heap Analysis](#5-diagnosing-memory-issues--tools--heap-analysis) | Q44 – Q56 |
| 6 | [JVM Tuning for Throughput & Latency](#6-jvm-tuning-for-throughput--latency) | Q57 – Q65 |
| 7 | [ClassLoaders & Related JVM Topics](#7-classloaders--related-jvm-topics) | Q66 – Q74 |
| 8 | [Production Scenarios & Wrap-up](#8-production-scenarios--wrap-up) | Q75 – Q85 |

**Your original questions → where they are answered**

| Your question | Answered in |
|---------------|-------------|
| Part 1 — How does Java manage memory internally? Role of the JVM and GC | Q1 |
| Common causes of memory leaks in large enterprise applications | Q34, Q33 |
| Identify leaks with JVisualVM, JFR and heap dumps | Q44, Q45, Q46, Q50, Q51, Q52 |
| Analyse object retention / what prevents GC | Q47, Q48, Q49 |
| Troubleshoot and resolve memory-related production issues | Q56, Q75, Q76 |
| Part 2 — Different memory areas in the JVM | Q3, Q8 |
| Heap vs Stack vs Metaspace | Q6, Q4, Q5, Q7 |
| How does garbage collection work in modern Java? | Q18, Q23, Q29, Q30 |
| G1 vs ZGC vs Shenandoah | Q24, Q25, Q26, Q27 |
| Stop-the-world pauses and performance impact | Q20 |
| Tune the JVM for high-throughput, low-latency enterprise apps | Q58, Q57, Q63, Q65 |
| Extended: ClassLoaders and more | Q66, Q67, Q68, Q71, Q72, Q73, Q74 |

**⭐ Must-know questions:** Q1, Q2, Q3, Q4, Q5, Q6, Q7, Q8, Q12, Q13, Q14, Q18, Q19, Q20, Q23, Q24, Q25, Q26, Q27, Q30, Q33, Q34, Q35, Q37, Q39, Q44, Q45, Q46, Q47, Q48, Q49, Q50, Q51, Q56, Q57, Q58, Q62, Q63, Q65, Q66, Q67, Q68, Q74, Q75, Q76, Q77, Q84, Q85

---

## 1. JVM Fundamentals & Memory Areas

### Q1. ⭐🟢 How does Java manage memory internally? What is the role of the JVM and the garbage collector?
**In one line:** The **JVM** gives your program memory (mostly on the **heap**), keeps track of which objects are still in use, and the **garbage collector (GC)** automatically **frees the ones nobody can reach anymore** — so you don't call `free()` yourself.

**Explained simply (analogy — a hotel):**
- Your program is a **guest** who keeps asking for rooms (objects).
- The **JVM** is the hotel: it owns the building (memory), hands out rooms quickly, and keeps a register of who has which room.
- The **garbage collector** is the housekeeping team: it checks which rooms nobody can possibly return to (no key is held by anyone) and **cleans them for reuse**.
- You never have to hand a room back — but if a guest keeps a key forever "just in case" (a forgotten reference), housekeeping can't clean that room. That is a **memory leak** in Java.

**What the JVM does for memory (step by step):**
1. **Loads classes** (their metadata goes to **Metaspace**).
2. When you call `new Order()`, it **allocates the object on the heap** (very fast — normally just "bump a pointer" inside a per-thread buffer).
3. Each method call gets a **stack frame** holding local variables and references.
4. The **GC** periodically finds **live objects** (reachable from roots) and reclaims everything else.
5. The **JIT compiler** turns hot code into machine code (stored in the **code cache**).

```java
void handle() {
    Order o = new Order();   // 'o' (a reference) lives in the stack frame; the Order OBJECT lives on the heap
    process(o);
}                            // frame is popped → 'o' disappears → Order becomes unreachable → GC can free it
```
**Interview tip:** The precise answer is *"Java uses **automatic memory management**: allocation is done by the JVM, reclamation by the GC based on **reachability** — not on scope or `null` assignment."*
**Follow-up:** *"Does setting a variable to `null` free memory?"* → No. It only removes **one reference**; the object is collectable **when no reachable reference remains**, and it's freed **only when the GC runs**.

---

### Q2. ⭐🟡 What is the JVM architecture? (class loader, runtime data areas, execution engine)
**In one line:** The JVM has three main parts — the **Class Loader Subsystem** (loads `.class` files), the **Runtime Data Areas** (memory), and the **Execution Engine** (runs the bytecode).

```
          .class files / JARs
                 │
   ┌─────────────▼──────────────┐
   │   CLASS LOADER SUBSYSTEM    │  load → link (verify, prepare, resolve) → initialize
   └─────────────┬──────────────┘
   ┌─────────────▼──────────────────────────────────────────────┐
   │              RUNTIME DATA AREAS (memory)                     │
   │  Shared:    Heap  |  Metaspace (class metadata)  | Code cache │
   │  Per thread: Stack | PC register | Native method stack       │
   └─────────────┬──────────────────────────────────────────────┘
   ┌─────────────▼──────────────┐
   │      EXECUTION ENGINE       │  Interpreter → JIT (C1, C2) → Garbage Collector
   └─────────────┬──────────────┘
          Native Method Interface (JNI) ↔ OS / native libraries
```
| Part | Job |
|------|-----|
| **Class loader subsystem** | Finds and loads classes, checks them (verification), prepares static fields, runs static initializers |
| **Runtime data areas** | The memory the JVM manages (heap, stacks, metaspace…) |
| **Interpreter** | Runs bytecode instruction by instruction (fast to start, slow to run) |
| **JIT compiler** | Compiles **hot methods** to native code (C1 = quick, C2 = heavily optimised) |
| **Garbage collector** | Reclaims unreachable objects |
| **JNI** | Lets Java call native (C/C++) code |
**JDK vs JRE vs JVM:** the **JVM** runs bytecode; the **JRE** = JVM + core libraries; the **JDK** = JRE + developer tools (`javac`, `jcmd`, `jfr`…). Modern distributions ship only a JDK.

---

### Q3. ⭐🟡 What are the different memory areas in the JVM and how do they work?
**In one line:** Some areas are **shared by all threads** (heap, metaspace, code cache) and some are **private to each thread** (stack, PC register, native stack).

```
SHARED by all threads                         PER THREAD (created with each thread)
┌──────────────────────────────┐              ┌───────────────────────┐
│ HEAP  (objects, arrays)       │              │ JVM STACK  (frames)    │
│   Young: Eden | S0 | S1       │              │ PC REGISTER (next op)  │
│   Old / Tenured               │              │ NATIVE METHOD STACK    │
├──────────────────────────────┤              └───────────────────────┘
│ METASPACE (class metadata) — native memory
│ CODE CACHE (JIT-compiled code) — native memory
│ Runtime constant pool, string table …
└──────────────────────────────┘
OUTSIDE the heap too: Direct ByteBuffers, GC data structures, thread stacks, CDS archive, JNI/native libs
```
| Area | Holds | Cleaned by | Typical error |
|------|-------|-----------|---------------|
| **Heap** | Objects, arrays, instance fields | **GC** | `OutOfMemoryError: Java heap space` |
| **JVM stack** | Frames: locals, operand stack, return info | Automatically on method return | `StackOverflowError` |
| **Metaspace** | Class metadata (methods, fields, constant pool) | When the class loader is collected | `OutOfMemoryError: Metaspace` |
| **Code cache** | JIT-compiled native code | JIT/sweeper | "CodeCache is full" warning (JIT stops) |
| **PC register** | Address of the current bytecode instruction (per thread) | — | — |
| **Native method stack** | Frames for native (JNI) calls | — | `StackOverflowError`/crash |
| **Direct memory** | `ByteBuffer.allocateDirect`, Netty buffers | GC of the owning buffer object / manual | `OutOfMemoryError: Direct buffer memory` |

---

### Q4. ⭐🟢 What is the Heap? How is it organised?
**In one line:** The **heap** is where **all objects and arrays** live; it's shared by all threads and managed by the GC.

**Classic generational layout (Serial/Parallel; G1 uses regions that play the same roles):**
```
HEAP
├─ Young generation        (new objects; collected often & cheaply)
│    ├─ Eden               ← new objects are allocated here
│    ├─ Survivor 0 (S0)    ← survivors of a young GC (copied back and forth)
│    └─ Survivor 1 (S1)
└─ Old generation (Tenured) ← long-lived objects (promoted after surviving several young GCs)
```
**Example walk-through:**
```java
for (int i = 0; i < 1_000_000; i++) {
    String tmp = "row-" + i;          // short-lived → dies in Eden, cheaply reclaimed
}
static final Map<String, Config> CACHE = new HashMap<>();   // long-lived → survives GCs → promoted to Old
```
**Heap flags:** `-Xms` (initial), `-Xmx` (maximum), `-XX:NewRatio`, `-XX:SurvivorRatio`, `-XX:MaxRAMPercentage` (container-friendly). **Tip:** set `-Xms = -Xmx` in production to avoid resize pauses.
**Follow-up:** *"Is the heap contiguous?"* → In Serial/Parallel yes (young + old regions); in **G1/ZGC/Shenandoah** the heap is split into **many equal-size regions** and roles move between regions.

---

### Q5. ⭐🟢 What is the Stack? What lives on it?
**In one line:** Every **thread has its own stack**; each **method call** pushes a **frame**, which is popped when the method returns.

A **frame** contains:
- **Local variable array** (method parameters + local variables: **primitives** and **references**)
- **Operand stack** (scratch space for bytecode operations)
- **Frame data** (constant-pool reference, return address, exception table)
```java
int total(int a, int b) {        // frame: a, b, result live here (primitives on the stack)
    List<Integer> list = new ArrayList<>();   // 'list' (a reference) on the stack; the ArrayList object on the HEAP
    list.add(a); list.add(b);
    return list.stream().mapToInt(i -> i).sum();
}
```
**Key facts:**
- Stack memory is **very fast** (push/pop) and **automatically freed** — **no GC involved**.
- Size per thread is set by **`-Xss`** (default ≈ 512 KB–1 MB; 1 MB on 64-bit Linux). **1,000 threads × 1 MB = 1 GB of stack** (native memory!).
- **`StackOverflowError`** = too-deep call chain (usually unbounded recursion):
```java
int boom(int n) { return boom(n + 1); }   // StackOverflowError
```
**Follow-up:** *"Are objects ever on the stack?"* → Logically no, but the JIT may use **escape analysis** to avoid allocating an object at all (**scalar replacement**) — see "allocation" question below.

---

### Q6. ⭐🟡 Heap vs Stack vs Metaspace — what are the differences?
| | **Heap** | **Stack** | **Metaspace** |
|---|----------|-----------|---------------|
| What it stores | Objects, arrays | Frames: local vars, references, call info | Class metadata (class structure, methods, bytecode, constant pool) |
| Shared? | **All threads** | **Per thread** | All threads (per class loader) |
| Memory type | JVM-managed Java heap | Native memory (thread stacks) | **Native memory** (outside the heap) |
| Managed by | **GC** | Automatic (push/pop) | Freed when class loader is unloaded |
| Speed | Slower (allocation + GC) | Very fast | — |
| Size flags | `-Xms`, `-Xmx` | `-Xss` | `-XX:MaxMetaspaceSize` (unlimited by default!) |
| Error | `OutOfMemoryError: Java heap space` | `StackOverflowError` | `OutOfMemoryError: Metaspace` |
| Typical cause | Leaks, huge data, too small heap | Deep/infinite recursion | Class loader leaks, dynamic class generation |
**Memorise:** *"Objects → heap, calls → stack, class definitions → Metaspace."*

---

### Q7. ⭐🟡 What is Metaspace? How is it different from PermGen?
**In one line:** **Metaspace** (Java 8+) stores **class metadata** in **native memory**, replacing the fixed-size **PermGen** (a part of the heap) used up to Java 7.

| | PermGen (≤ Java 7) | Metaspace (Java 8+) |
|---|--------------------|---------------------|
| Location | Inside the JVM heap | **Native memory** (outside heap) |
| Default size limit | Fixed (`-XX:MaxPermSize`) | **Grows until the OS/container limit** unless capped |
| Typical failure | `OutOfMemoryError: PermGen space` (redeploys!) | `OutOfMemoryError: Metaspace` (or container OOM-kill if uncapped) |
| Tuning | `-XX:PermSize`, `-XX:MaxPermSize` | `-XX:MetaspaceSize`, `-XX:MaxMetaspaceSize` |

**What goes in Metaspace:** class structure, method bytecode, field info, constant pool, annotations. *(Static field **values** live on the heap; **String literals** are in the heap's string table.)*
**Behaviour:** `MetaspaceSize` is the **threshold that triggers a GC** to unload classes (not a hard limit); `MaxMetaspaceSize` is the hard limit.
**Why it grows:** many classes (big apps, frameworks), **dynamic proxies/bytecode generation** (CGLIB, Hibernate, Groovy), and **class-loader leaks** on redeploys.
```bash
-XX:MaxMetaspaceSize=256m      # set a cap so a leak fails fast with a clear OOM instead of killing the pod
```
**Follow-up:** *"When are classes unloaded?"* → only when **their class loader** becomes unreachable and a GC cycle processes it (see the ClassLoader section).

---

### Q8. ⭐🟡 "JVM memory is more than the heap" — what else uses memory? (important for containers)
**In one line:** The process's real memory (RSS) = **heap + Metaspace + code cache + thread stacks + direct memory + GC structures + native libs + JVM internals**.

| Consumer | Typical size / driver |
|----------|----------------------|
| Java heap | `-Xmx` or `MaxRAMPercentage` |
| Metaspace | 50–300 MB (depends on classes) |
| Code cache | up to 240 MB (`-XX:ReservedCodeCacheSize`) |
| Thread stacks | `threads × -Xss` (e.g., 500 × 1 MB = 500 MB) |
| Direct buffers | Netty, NIO, Kafka clients (`-XX:MaxDirectMemorySize`) |
| GC data (remembered sets, mark bitmaps, card tables) | ~5–20% of heap (G1/ZGC use more) |
| CDS/shared archives, JNI libraries, glibc arenas | tens of MB |
**Why it matters:** a pod with `memory limit = 2 GB` and `-Xmx2g` **will be OOM-killed by Kubernetes** (exit code **137**) even though no `OutOfMemoryError` appears in the logs, because the non-heap parts push the process over the limit.
**Rule of thumb:** `-XX:MaxRAMPercentage=70–75` for typical services, and check `jcmd <pid> VM.native_memory` (NMT).

---

### Q9. 🟡 Where are strings, static variables, local variables and objects stored? (the String pool)
| Item | Location |
|------|----------|
| Local **primitive** (`int x`) | Stack frame |
| Local **reference** (`Order o`) | Stack frame (the reference), object on heap |
| **Instance fields** | Inside the object on the heap |
| **Static field values** | Heap (the class's static storage area; **the class metadata is in Metaspace**) |
| **String literals** (`"abc"`) | **String pool (string table)** — on the **heap** since Java 7 |
| `new String("abc")` | A new object on the heap (+ the literal in the pool) |
| Arrays | Heap (even arrays of primitives) |
| Class metadata | Metaspace |
```java
String a = "hello";            // from the pool
String b = "hello";            // same pooled object → a == b is true
String c = new String("hello");// new heap object → a == c is false
String d = c.intern();         // returns the pooled instance → a == d is true
```
**Why it matters:** the pool is garbage-collected (since Java 7), and **interning huge numbers of unique strings** can bloat memory. Use `equals()`, not `==`, for strings.

---

### Q10. 🟡 How much memory does an object take? (object header, alignment, compressed oops)
**In one line:** An object = **header + fields + padding**, aligned to **8 bytes**.

**Layout on 64-bit HotSpot (compressed oops on, default for heaps < ~32 GB):**
- **Header: 12 bytes** (mark word 8 + compressed class pointer 4) *(JDK 24–25 introduce **compact object headers**, shrinking this to 8 bytes — check your JDK)*
- Fields: `int`=4, `long`=8, `boolean/byte`=1, **reference = 4 bytes** (compressed) or 8 (uncompressed)
- Padding to a multiple of 8
```java
class Point { int x; int y; }        // 12 header + 4 + 4 = 20 → padded to 24 bytes
class Order { long id; String name; double total; }   // 12 + 8 + 4 + 8 = 32 bytes (the String object is extra)
Integer i = 127;                     // ≈ 16 bytes vs 4 bytes for a primitive int
```
**Implications:** millions of tiny objects (boxed `Integer`, `Optional`, small wrappers) waste memory; `ArrayList<Integer>` of 1M entries ≈ 16–20 MB vs `int[]` ≈ 4 MB. **Compressed oops** let 64-bit JVMs use 4-byte references up to ~32 GB heaps — going to `-Xmx40g` can **increase** footprint.
**Tools:** **JOL (Java Object Layout)** prints real layouts; heap dumps show **shallow size** per class.

---

### Q11. 🔴 How does the JVM allocate objects so quickly? (TLAB and escape analysis)
**In one line:** Each thread gets a private slice of Eden called a **TLAB (Thread-Local Allocation Buffer)**, so allocation is just **bump a pointer — no locking**. The JIT may even **skip allocating** objects that never escape a method.

- **`new Foo()`** → TLAB has space? → advance the pointer, zero the memory, set the header → done in a few CPU instructions.
- TLAB full → fetch a new one (a short synchronised step); big objects go directly to Eden or Old/humongous.
- **Escape analysis (JIT):** if an object **doesn't escape** the method (not stored in a field, not returned, not passed to unknown code), the JIT can use **scalar replacement** — keep its fields in registers/stack and **never allocate it on the heap**.
```java
double distance(double x1, double y1, double x2, double y2) {
    Point a = new Point(x1, y1);   // never escapes → may be eliminated entirely
    Point b = new Point(x2, y2);
    return Math.hypot(a.x - b.x, a.y - b.y);
}
```
**Takeaway:** short-lived allocation is **cheap** in Java; the cost is **GC work when many objects survive**, not allocation itself. Don't pre-optimise with object pools for ordinary objects.

---

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; Next: [Object Lifecycle, Reachability & References →](#2-object-lifecycle-reachability--references)

---

## 2. Object Lifecycle, Reachability & References

### Q12. ⭐🟡 What is the life cycle of an object from allocation to garbage collection?
```
 new Order()
    │ allocate in TLAB (Eden)
    ▼
 [Eden] ──minor GC──► survived? ──yes──► copied to Survivor (age 1) ──more minor GCs──► age++ …
    │ no                                          │ age ≥ tenuring threshold (or Survivor full)
    ▼                                             ▼
 reclaimed (cheap — only live objects are copied)  PROMOTED to Old generation
                                                      │ later: old GC (mixed/major/full)
                                                      ▼
                                               reclaimed when unreachable
```
**Step by step:** (1) allocated in **Eden**; (2) **minor GC** finds live objects and **copies** them to **Survivor**; (3) each survived GC increases **age**; (4) at the **tenuring threshold** (default up to 15 — G1 adapts it) they're **promoted** to **Old**; (5) Old gets collected less often (**mixed/major/full** GC).
**Why it's efficient:** most objects die young (the **weak generational hypothesis**), so the young GC only touches **a small number of live objects** — cost ∝ live data, not garbage.

---

### Q13. ⭐🟡 What are GC roots and how does the GC decide an object is garbage? (reachability)
**In one line:** The GC starts from **GC roots** and follows references; **everything it can reach is alive, everything else is garbage** — *not* reference counting.

**GC roots include:**
- **Local variables and parameters** in active thread stacks
- **Static fields** of loaded classes
- **Active threads** themselves
- **JNI references** (native code holding objects)
- **Class loaders / loaded classes**, monitors (synchronized objects), system classes
```
GC roots ──► OrderService (static singleton) ──► cache HashMap ──► Order#1 ──► Customer
                                                              └─► Order#2
Order#3 (nobody references it)  ← unreachable → garbage
```
**Reachability, not scope:** an object that's unreachable **but referenced only by another unreachable object** (a cycle) is **still garbage** — Java handles circular references fine (unlike plain reference counting).
**This is the foundation of leak hunting:** a "leak" is an object that is **still reachable from a root** (through some chain) though the program will never use it again.
**Follow-up:** *"How do you see why an object isn't collected?"* → in a heap dump use **"Path to GC Roots"** (see the diagnosis section).

---

### Q14. ⭐🟡 Strong, soft, weak and phantom references — what are they and when do you use each?
| Type | Collected when… | Typical use |
|------|-----------------|-------------|
| **Strong** (`Order o = new Order()`) | Never while reachable | Everything normal |
| **Soft** (`SoftReference<T>`) | **Memory is tight** (before OOM) | Memory-sensitive caches *(use a real cache library instead)* |
| **Weak** (`WeakReference<T>`, `WeakHashMap`) | **Next GC** once only weakly reachable | Canonicalizing maps, metadata keyed by objects, listeners that shouldn't keep objects alive |
| **Phantom** (`PhantomReference<T>`) | After the object is finalized/unreachable; `get()` always null | Post-mortem cleanup (`Cleaner`) |
```java
WeakReference<byte[]> ref = new WeakReference<>(new byte[10_000_000]);
System.gc();
System.out.println(ref.get());          // very likely null — the array was collected

Map<Key, Meta> map = new WeakHashMap<>();   // entry removed automatically when Key is no longer strongly referenced elsewhere
```
**Finalization/Cleaner:** `finalize()` is **deprecated for removal** — it delays collection, runs on a special thread, isn't guaranteed, and can resurrect objects. Use **try-with-resources** (`AutoCloseable`) and, as a safety net, **`java.lang.ref.Cleaner`**.
**Trap:** `WeakHashMap` with **values that reference their own key** keeps the key alive → never cleared.

---

### Q15. 🟡 What is the generational hypothesis and why is the heap split into young and old?
**In one line:** Observation: **most objects die young**, and a few live very long. So collect the **young region often and cheaply**, and the **old region rarely**.

- **Young GC** copies the few survivors out of Eden → cost depends on **live data**, not on how much garbage there was.
- **Old GC** is more expensive (big, mostly-live data) → run it less often.
- **Cross-generation pointers:** an old object pointing to a young one must be found without scanning all of Old → the JVM keeps a **card table / remembered set** updated by a **write barrier**.
**Consequence for design:** short-lived allocations are nearly free; **medium-lived** objects (live just long enough to be promoted, e.g., request-scoped caches kept for seconds) are the **expensive** pattern — they fill Old with garbage.

---

### Q16. 🟡 What is premature promotion / tenuring threshold, and why does it hurt?
**In one line:** If objects get **promoted to Old too early** (Survivor too small, young gen too small, high allocation rate), short-lived garbage piles up in Old and triggers **expensive old/full GCs**.

**Causes:** young generation too small; large bursts of live data (batch loads); `-XX:MaxTenuringThreshold` too low; survivor overflow ("premature promotion").
**Symptoms:** Old gen grows quickly but drops sharply after a **mixed/full GC**; frequent old collections despite no real leak.
**Fixes:** let **G1 size the young gen** (don't force `-Xmn`), increase heap, **reduce allocation rate** and object lifetimes, avoid holding big temporary collections across requests, check the **GC log "tenuring distribution"** (`-Xlog:gc+age=trace`).

---

### Q17. 🟢 Should I call `System.gc()`? What does it do?
**In one line:** It's only a **request** for a (usually **full, stop-the-world**) GC — the JVM may ignore it (`-XX:+DisableExplicitGC`). **Avoid it** in application code.

- Typically triggers a **Full GC** → long pause; hides real tuning problems.
- Libraries sometimes call it (RMI distributed GC every hour; NIO direct-buffer cleanup). Control with `-XX:+ExplicitGCInvokesConcurrent` (concurrent instead of stop-the-world on G1/CMS-style) or `-XX:+DisableExplicitGC` (but then **direct buffers may not be freed promptly** — know your library).
- Valid uses: **tests/benchmarks** (to stabilise measurements), rare controlled maintenance windows.
**Interview tip:** *"I never call it in production code; if I see periodic full GCs at fixed intervals, I check for explicit GC calls in logs (`Pause Full (System.gc())`)."*

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← JVM Fundamentals & Memory Areas](#1-jvm-fundamentals--memory-areas) &nbsp;|&nbsp; Next: [Garbage Collection & Collectors →](#3-garbage-collection--collectors)

---

## 3. Garbage Collection & Collectors

### Q18. ⭐🟡 How does garbage collection work? (mark, sweep, compact, copy)
**In one line:** The GC **finds live objects** (mark), **reclaims the space of dead ones** (sweep or copy), and may **compact** memory to avoid fragmentation.

**Explained simply (analogy — packing a moving truck):** Walk through the house and **tag** everything you want to keep (**mark**). Then either **throw away** the untagged stuff and leave gaps (**sweep**), or **carry the tagged items to a new room** and discard the old room entirely (**copy**). Finally, push the leftovers together so there are no gaps (**compact**).

| Phase / algorithm | What it does | Cost / issue |
|-------------------|--------------|--------------|
| **Mark** | Starting from GC roots, flag every reachable object | Proportional to **live data** |
| **Sweep** | Free the unmarked objects' space | Leaves **fragmentation** |
| **Compact** | Slide live objects together | Moves objects → must update all references |
| **Copying (evacuation)** | Copy live objects to a fresh region; whole old region becomes free | Needs spare space; **fast for young gen** (few survivors) |
**Typical combination:** **Young** = copying (cheap, because most objects are dead). **Old** = mark + (sweep/compact or region evacuation).
**Tri-color marking (concurrent collectors):** objects are **white** (unseen), **grey** (seen, children not scanned yet), **black** (fully scanned). The collector repeats "scan grey → blacken" until no grey remain; white = garbage. **Barriers** keep the invariant true while the application keeps changing references (see below).

---

### Q19. ⭐🟡 What are Minor, Major, Mixed and Full GC?
| Event | Collects | STW? | Triggered when |
|-------|----------|------|----------------|
| **Minor / Young GC** | Young generation only | Yes (short) | Eden is full |
| **Mixed GC** (G1) | Young + **some** Old regions with the most garbage | Yes | After a concurrent marking cycle finds old regions worth collecting |
| **Major / Old GC** | Old generation | Depends on collector | Old gen fills up / occupancy threshold |
| **Full GC** | **Whole heap** (+ Metaspace) | **Yes, usually long** | Last resort: evacuation failure, allocation failure, `System.gc()`, Metaspace threshold, promotion failure |
**Interview tip:** Terms are **collector-specific**; "major GC" isn't an official G1 term (G1 has **young**, **mixed**, and **full**). **A Full GC in G1/ZGC/Shenandoah is a red flag** — it means the concurrent collector couldn't keep up (`Pause Full (G1 Compaction Pause)`, ZGC `Allocation Stall`, Shenandoah `Degenerated/Full GC`).

---

### Q20. ⭐🟡 What are Stop-the-World (STW) pauses and how do they affect performance?
**In one line:** During an **STW pause the JVM stops all application threads** (at a **safepoint**) so the GC can safely inspect or move objects. Your service does **nothing** during that time.

**Explained simply (analogy):** A traffic cop halts every car at the junction so a crew can repaint the road; nothing moves until they finish.

**How it works:** the JVM raises a flag; each thread **reaches a safepoint** (safe spot in code: loop back-edges, method returns, calls) and parks. When **all** threads are parked, the GC works, then threads resume.
**Pause ≈ time-to-safepoint (TTSP) + GC work.** A thread stuck in a long counted loop or a slow native call can delay *everyone* (TTSP problem).

**Effects on the application:**
| Impact | Example |
|--------|---------|
| **Latency spikes (p99/p999)** | A 1.8 s Full GC → a request that normally takes 40 ms takes 1.8 s |
| **Timeouts & retries** | Callers time out → retry storm → more load |
| **Missed heartbeats** | Kafka consumer misses `session.timeout.ms` → **rebalance**; ZooKeeper/Eureka/DB sessions dropped; load balancer marks the node unhealthy |
| **Throughput loss** | % of time spent paused = GC overhead (e.g., 5% pauses → 5% less capacity) |
| **Cascading failures** | One node pausing → others absorb traffic → they pause too |
**Other STW reasons (besides GC):** class redefinition/deoptimization, JIT code-cache sweeping, heap dumps (`jmap -dump`), thread dumps with many threads, biased-lock revocation (removed in modern JDKs), `-XX:+PrintSafepointStatistics`.
```bash
-Xlog:safepoint*:file=safepoint.log        # see what stopped the world and how long it took to reach the safepoint
```
**Mitigation menu:** reduce **allocation rate**, right-size heap, choose a **low-pause collector** (ZGC/Shenandoah/G1 with a pause target), avoid humongous allocations, remove `System.gc()`, fix long native/JNI calls, and **monitor pause percentiles**, not just averages.

---

### Q21. 🟡 What do "throughput", "latency", "footprint", "parallel" and "concurrent" mean for GC?
**The GC trade-off triangle:**
- **Throughput** — % of time doing useful work (not GC). Favoured by **Parallel GC**.
- **Latency (pause time)** — how long the app stops. Favoured by **ZGC / Shenandoah / G1**.
- **Footprint** — memory used. Favoured by **Serial**, small heaps.
You can **optimise two at the expense of the third**.

| Term | Meaning |
|------|---------|
| **Serial** | One GC thread, STW |
| **Parallel** | **Many GC threads**, but still **STW** (app is stopped) |
| **Concurrent** | GC threads run **at the same time as the app** (needs barriers; costs some throughput/CPU) |
| **Incremental** | Work split into small STW slices |
| **Generational** | Separate young/old handling |
| **Region-based** | Heap split into many equal regions, collected selectively |
| **Compacting vs non-compacting** | Moves objects to remove fragmentation or not |

---

### Q22. 🔴 What are write/load barriers, the card table, remembered sets and SATB? (how concurrent GCs stay correct)
**In one line:** **Barriers** are tiny code snippets the JIT inserts around **reference reads/writes** so the GC can track changes while the application keeps running.

- **Card table / remembered set:** the heap is split into 512-byte **cards**; when an **old object is written to point to a young object**, a **write barrier** marks the card "dirty". The young GC scans **only dirty cards** instead of the whole old gen. (**Remembered sets** are the per-region version used by G1.)
- **SATB (Snapshot-At-The-Beginning)** in **G1**: concurrent marking assumes the object graph at the start; a **pre-write barrier** logs overwritten references so nothing reachable-at-start is missed.
- **Load barriers** (**ZGC**, Shenandoah): when the app **loads** a reference, a small check can **heal/forward** it if the object was moved — this is how objects move **while the app runs**.
**Cost:** barriers add a few % CPU/throughput overhead — the price paid for short pauses. *(That's why Parallel GC, which needs fewer barriers, usually wins on raw throughput.)*

---

### Q23. ⭐🟡 What garbage collectors does HotSpot offer, and which is the default?
| Collector | Flag | Style | Best for |
|-----------|------|-------|----------|
| **Serial** | `-XX:+UseSerialGC` | Single-threaded, STW | Tiny heaps/containers (<~2 CPUs/≈1.8 GB), CLI tools |
| **Parallel** | `-XX:+UseParallelGC` | Multi-threaded, STW | **Batch/throughput** jobs where pauses don't matter |
| **G1** | `-XX:+UseG1GC` | Region-based, mostly concurrent, **pause-target** | **General-purpose server default** |
| **ZGC** | `-XX:+UseZGC` | Fully concurrent, **sub-ms pauses**, huge heaps | Strict latency, big heaps |
| **Shenandoah** | `-XX:+UseShenandoahGC` | Concurrent compaction, low pauses | Low latency on OpenJDK builds that include it |
| **Epsilon** | `-XX:+UseEpsilonGC` | **No-op** (allocates, never frees) | Benchmarks, short-lived tests |
| ~~CMS~~ | — | Removed in Java 14 | Replaced by G1/ZGC |
**Defaults:** **Java 8 → Parallel**; **Java 9+ → G1** (JVM chooses **Serial** automatically on machines with **< 2 CPUs or < ~1.8 GB RAM** — "client-class" detection).
**Check what you're running:** `java -XX:+PrintFlagsFinal -version | grep Use.*GC` or `jcmd <pid> VM.flags`.

---

### Q24. ⭐🔴 Explain G1 GC in detail.
**In one line:** **G1 (Garbage-First)** splits the heap into **equal-sized regions** (1–32 MB), collects the **regions with the most garbage first**, and tries to meet a **pause-time goal** (`-XX:MaxGCPauseMillis`, default 200 ms).

**Heap layout:**
```
Heap = ~2048 regions   [E][E][S][O][O][H][H][E][O][ ][ ][O] …
E = Eden   S = Survivor   O = Old   H = Humongous (≥ 50% of a region)   ' ' = free
Roles are assigned dynamically; the number of young regions is tuned to hit the pause goal.
```
**Cycle:**
1. **Young GC** (STW, parallel): evacuate live objects from Eden/Survivor regions to new regions (copying).
2. When heap occupancy passes **IHOP** (`InitiatingHeapOccupancyPercent`, default 45%, **adaptive**), start a **concurrent marking cycle**: *Concurrent Start* (piggybacked on a young GC) → *Concurrent Mark* (SATB, concurrent) → **Remark** (short STW) → *Cleanup*.
3. **Mixed GCs** (STW): evacuate young **plus the old regions with the highest garbage ratio**, a few at a time, within the pause goal.
4. If things go wrong → **Evacuation failure ("to-space exhausted")** → **Full GC** (stop-the-world compaction, parallel since Java 10).

**Humongous objects:** an allocation **≥ half a region** (e.g., a 20 MB array with 16 MB regions) goes into **contiguous humongous regions** directly in Old — they fragment the heap and are reclaimed only at the end of concurrent marking (newer JDKs reclaim some earlier). **Symptom:** early concurrent cycles, "G1 Humongous Allocation" GC cause. **Fix:** reduce huge array allocations (stream/chunk), or increase `-XX:G1HeapRegionSize`.

**Strengths:** predictable pauses (tens–hundreds of ms), good general throughput, scales to multi-GB heaps, default.
**Weaknesses:** pauses grow with **live set/remembered set size**, big heaps (> ~16–32 GB) or high allocation rates can cause **Full GCs**; many tuning knobs tempt people to over-tune.
**Key flags:** `-XX:MaxGCPauseMillis`, `-XX:InitiatingHeapOccupancyPercent`, `-XX:G1HeapRegionSize`, `-XX:G1ReservePercent` (default 10, headroom to avoid evacuation failure), `-XX:ParallelGCThreads`, `-XX:ConcGCThreads`. **Advice:** **don't set `-Xmn`/`NewSize`** — it disables G1's adaptive sizing and its ability to meet the pause goal.

---

### Q25. ⭐🔴 Explain ZGC in detail.
**In one line:** **ZGC** is a **fully concurrent, region-based** collector designed for **pause times in the low-millisecond / sub-millisecond range**, **independent of heap size** (heaps from a few hundred MB up to **16 TB**).

**How it achieves tiny pauses:**
- Marking, **relocation (compaction)** and reference updating all happen **concurrently** with the application.
- **Colored pointers + load barriers:** metadata bits in each reference (e.g., "marked", "remapped") and a **load barrier** on reads let the app **detect an object has moved and fix the pointer on the fly**.
- Pauses only for **tiny root scanning** steps (typically **< 1 ms**).

**Generational ZGC:** added in **JDK 21** (`-XX:+UseZGC -XX:+ZGenerational`), made the **default mode in JDK 23**, and the **non-generational mode was removed in JDK 24**. Splitting young/old lets ZGC use the **generational hypothesis** → much **lower CPU and memory overhead** and better throughput than the original single-generation ZGC.
```bash
-XX:+UseZGC                        # JDK 23+ this is generational by default
-XX:SoftMaxHeapSize=6g             # try to stay under 6g, grow to -Xmx only if needed
-XX:ZUncommitDelay=300             # return unused memory to the OS
```
**Strengths:** very low and **predictable** pauses; great for **latency-critical services** and **large heaps**; little tuning.
**Costs/weaknesses:** **barrier overhead** (a few % throughput vs Parallel), **more CPU used by concurrent GC threads**, and **needs headroom** — if the app allocates faster than ZGC can reclaim, you hit an **Allocation Stall** (app threads wait). Higher **memory footprint** than G1 for small heaps; requires 64-bit and (on Linux) some OS features (multi-mapped memory).

---

### Q26. ⭐🔴 Explain Shenandoah GC in detail.
**In one line:** **Shenandoah** (from Red Hat, in OpenJDK) is a **concurrent, region-based** collector that also **compacts concurrently**, so **pauses don't grow with heap size** — a ZGC-like goal with a different implementation.

**Phases (mostly concurrent):** *Init Mark* (tiny STW) → **Concurrent Mark** → *Final Mark* (tiny STW) → **Concurrent Evacuation** (moves live objects while the app runs) → *Init/Final Update Refs* (tiny STW) → **Concurrent Update References** → **Concurrent Cleanup**.
**Key mechanism:** **forwarding pointers** + a **load-reference barrier** — when the application loads a reference to an evacuated object, the barrier redirects it to the **new copy**.
```bash
-XX:+UseShenandoahGC
-XX:ShenandoahGCHeuristics=adaptive        # also: compact, static, aggressive
```
**Availability:** included in **OpenJDK builds** (Red Hat, Temurin, Amazon Corretto, Azul, etc.) — **not in Oracle JDK builds**; *generational mode* is a newer addition (experimental in JDK 24, matured in JDK 25 — verify on your build).
**Strengths:** low pauses regardless of heap size, good on **medium-sized heaps** (a few GB to tens of GB), **less memory overhead** than the original ZGC.
**Weaknesses:** barrier cost (throughput), higher CPU use during GC, "**degenerated GC**" / **Full GC** fallbacks when it can't keep up, and vendor dependency.

---

### Q27. ⭐🟡 G1 vs ZGC vs Shenandoah — comparison and how do you choose?
| | **G1** | **ZGC** | **Shenandoah** |
|---|--------|---------|----------------|
| Goal | Balanced throughput + **pause target** | **Ultra-low pause**, huge heaps | **Low pause**, compaction concurrent |
| Typical pauses | 10–200+ ms (grow with live set) | **< 1 ms** (independent of heap) | **~1–10 ms** (independent of heap) |
| Compaction | STW evacuation (incremental) | **Concurrent** | **Concurrent** |
| Heap range | MBs – tens of GB | 8 MB – **16 TB** | MBs – hundreds of GB |
| Throughput | **Good** | Slightly lower (barriers) | Slightly lower (barriers) |
| CPU/memory overhead | Moderate | Higher (concurrent threads, headroom) | Moderate–higher |
| Generational | Yes | **Yes (JDK 21+; only mode from 24)** | Newer (JDK 24–25) |
| Default? | **Yes (Java 9+)** | No | No |
| Availability | Everywhere | JDK 15+ production | OpenJDK vendor builds (not Oracle) |
**Decision guide:**
| Situation | Pick |
|-----------|------|
| Most Spring Boot microservices, heap 1–8 GB, p99 of 50–200 ms acceptable | **G1 (default)** |
| **Latency SLO** (p99 < ~20 ms), big heap (≥ 16 GB), trading/real-time APIs | **ZGC** |
| Same low-latency need on an OpenJDK build, moderate heap | **Shenandoah** |
| Batch/ETL/analytics, only total time matters | **Parallel** |
| Tiny container (< 1 CPU / < 512 MB) | **Serial** |
| Benchmarks/ultra short-lived | **Epsilon** |
**Interview line:** *"I start with G1, measure with GC logs/JFR, and move to ZGC only if p99 pauses or a large heap justify the extra CPU and memory — and I **load-test the change**."*

---

### Q28. 🟡 When is Parallel GC (or Serial GC) the right choice?
- **Parallel GC** maximises **throughput** by using all cores during STW pauses; no concurrent barriers. Ideal for **batch jobs, offline processing, CI builds** where **total runtime** matters more than individual pauses (pauses of seconds are OK).
- **Serial GC** has the smallest footprint and no thread overhead — good for **single-CPU containers, small tools, CLI utilities, tests**, and as an **auto-selected** default on tiny machines.
- Both are **non-concurrent**: pause ∝ heap/live set. Don't use them for latency-sensitive APIs with big heaps.
```bash
-XX:+UseParallelGC -XX:ParallelGCThreads=8      # batch job on an 8-core node
```

---

### Q29. 🟡 How has GC evolved across Java versions?
| Version | Milestone |
|---------|-----------|
| **Java 8** | Default **Parallel**; CMS and G1 available; PermGen → **Metaspace** |
| **Java 9** | **G1 becomes default**; CMS deprecated; unified GC logging (`-Xlog`) |
| **Java 10** | **Parallel Full GC** for G1; container awareness improvements |
| **Java 11 (LTS)** | **ZGC** (experimental), **Epsilon** GC |
| **Java 12** | **Shenandoah** (experimental); abortable mixed collections |
| **Java 14** | **CMS removed** |
| **Java 15** | **ZGC and Shenandoah production-ready** |
| **Java 17 (LTS)** | Many G1/ZGC improvements; strong encapsulation |
| **Java 21 (LTS)** | **Generational ZGC**; virtual threads |
| **Java 23–24** | **Generational ZGC default; non-generational ZGC removed (24)**; Shenandoah generational work |
| **Java 25 (LTS)** | **Compact object headers**, generational Shenandoah (verify build), ongoing G1 throughput work |
**Takeaway:** On **Java 21/25** you have **three production-grade modern collectors**; **upgrading the JDK is often the cheapest GC tuning** you can do.

---

### Q30. ⭐🟡 How do you read GC logs?
**Enable (Java 9+ unified logging):**
```bash
-Xlog:gc*,gc+age=trace,safepoint:file=/var/log/app/gc.log:time,uptime,level,tags:filecount=5,filesize=20m
```
**Sample lines (G1) and how to read them:**
```
[10:12:01.123][info][gc] GC(42) Pause Young (Normal) (G1 Evacuation Pause) 512M->210M(1024M) 18.450ms
        │               │                                                 │      │    │        └ pause duration
        │               │                                                 │      │    └ total heap size
        │               │                                                 │      └ heap AFTER GC
        │               │                                                 └ heap BEFORE GC
        └ GC number
[10:12:40.001][info][gc] GC(50) Pause Young (Concurrent Start) (G1 Humongous Allocation) …   ← humongous trigger
[10:12:41.500][info][gc] GC(51) Concurrent Mark Cycle  … 
[10:13:10.200][info][gc] GC(58) Pause Young (Mixed) (G1 Evacuation Pause) 800M->520M(1024M) 45.2ms
[10:14:02.900][info][gc] GC(64) Pause Full (G1 Compaction Pause) 1020M->890M(1024M) 2310.5ms   ← 🚨 BAD
```
**What to look for:**
| Signal | Meaning |
|--------|---------|
| **Heap after GC keeps rising** over hours | **Leak** (live set growing) |
| **Frequent Full GCs** | Heap too small, leak, premature promotion, humongous allocations |
| **Pause times** above SLO | Tune pause goal / switch collector / reduce live set |
| **Many young GCs per second** | **High allocation rate** (reduce garbage) |
| "to-space exhausted" / "Evacuation Failure" | G1 ran out of space during evacuation → raise headroom/heap, lower IHOP |
| ZGC "Allocation Stall" | Allocation faster than reclaim → more heap/CPU |
**Tools:** **GCeasy**, **GCViewer**, **JDK Mission Control**, Grafana via Micrometer (`jvm.gc.pause`, `jvm.memory.used`).

---

### Q31. 🟡 What is "GC overhead limit exceeded" and GC thrashing?
**In one line:** The JVM is spending **almost all its time in GC** (default: > 98% of time, recovering < 2% of heap, repeatedly — **Parallel/Serial GC**) → `java.lang.OutOfMemoryError: GC overhead limit exceeded`.
**Meaning:** the heap is **effectively full of live data**; the app is "alive" but crawling (**GC thrashing**: back-to-back GCs reclaiming almost nothing).
**Causes:** memory leak, heap too small for the workload, a **load spike** with big in-memory results.
**Not a fix:** `-XX:-UseGCOverheadLimit` just delays the real `Java heap space` OOM. **Fix:** find what fills the heap (heap dump), cap caches/result sizes, raise `-Xmx` only with evidence.
**Detect early:** alert on **GC time %** and **heap-after-GC > 85%**.

---

### Q32. 🟡 How does GC behave in containers (Docker/Kubernetes)?
- JVMs since **Java 10 (and 8u191+)** are **container-aware**: they read **cgroup CPU/memory limits**, not the host's.
- **CPU limit matters for GC:** with **< 2 CPUs** the JVM auto-selects **Serial GC** and few GC threads. A pod limited to 1 CPU running G1 settings may behave very differently. Set `-XX:ActiveProcessorCount=N` if needed.
- **CPU throttling** (CFS quota) can **stretch GC pauses** (threads get paused by the kernel).
- **Memory:** use **percentages** (`-XX:MaxRAMPercentage=70`) rather than hard `-Xmx` so the heap follows the pod limit; keep headroom for non-heap memory (see "JVM memory is more than the heap").
- Don't set CPU **limits** too tight for concurrent collectors (ZGC/Shenandoah need spare cores).
```yaml
resources:
  requests: { cpu: "2", memory: "3Gi" }
  limits:   { memory: "3Gi" }              # many teams omit CPU limits to avoid throttling
env: [{ name: JAVA_TOOL_OPTIONS, value: "-XX:MaxRAMPercentage=70 -XX:+UseG1GC" }]
```

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Object Lifecycle, Reachability & References](#2-object-lifecycle-reachability--references) &nbsp;|&nbsp; Next: [Memory Leaks — Causes →](#4-memory-leaks--causes)

---

## 4. Memory Leaks — Causes

### Q33. ⭐🟢 What is a memory leak in Java? Can it happen even with a garbage collector?
**In one line:** A Java memory leak is an object that is **still reachable (so the GC must keep it) but will never be used again** — memory use **grows over time** until you get `OutOfMemoryError` or endless GC.

**Explained simply (analogy):** The GC only throws away things **nobody holds a key to**. If you keep a key in a drawer "just in case" and never open it again, housekeeping can't clear the room. Java has no *forgotten `free()`* leaks, but it has **forgotten-reference** leaks.

| | Memory **leak** | Memory **bloat** | Normal **high usage** |
|---|-----------------|------------------|-----------------------|
| Heap after full GC | **Keeps growing** with time/requests | High but **stable** | Stable |
| Cause | Unwanted references retained | Inefficient data structures (too many objects, large caches) | Legit working set |
| Fix | Remove the reference/bound it | Redesign data (primitive arrays, streaming) | Right-size the heap |
**Symptoms:** heap-after-GC **trend rising**, more frequent/longer GCs, latency degradation, `OutOfMemoryError` (often after hours/days), pod restarts.
**Interview tip:** *"A leak is a **reachability** problem, not an **allocation** problem."*

---

### Q34. ⭐🟡 What are the common causes of memory leaks in large enterprise applications?
| Cause | Typical example | Where to look |
|-------|----------------|---------------|
| **Unbounded caches / static collections** | `static Map<Key,Value>` that only grows | Dominator tree → big `HashMap`/`ConcurrentHashMap` |
| **Listeners/callbacks never removed** | Event bus, `addListener` without `remove` | Objects retained by a listener list |
| **`ThreadLocal` in thread pools** | Value never `remove()`d, threads live forever | `ThreadLocalMap` entries held by pool threads |
| **Class loader leaks** | App redeploys in Tomcat/JBoss; JDBC drivers, static refs, threads started by webapp | Metaspace growth, many `WebappClassLoader` instances |
| **Unclosed resources** | Streams, `Connection`, `Statement`, `HttpClient`, `ExecutorService` | Native memory/file handles + objects held |
| **Huge persistence contexts / result sets** | JPA `findAll()` of 1M entities, long-running Hibernate session in a batch | Hibernate `StatefulPersistenceContext` |
| **HTTP session bloat** | Large objects stored per user session | `StandardSession` attribute sizes |
| **Collections keyed by bad `equals/hashCode`** | Mutable keys, missing `hashCode` → entries never found/removed | Map with duplicates |
| **High-cardinality metrics/labels** | Micrometer tags with user ids/URLs | Meter registry map size |
| **Unbounded queues / executors / thread creation** | `LinkedBlockingQueue` without capacity, `newCachedThreadPool` | Queue sizes, thread count |
| **Inner/anonymous classes & lambdas holding `this`** | Long-lived callbacks capturing big outer objects | Retained outer instance |
| **Interned/duplicated strings** | `intern()` on unbounded values | String table size |
| **Off-heap/native** | DirectByteBuffers, Netty pooled buffers, JNI | RSS ≫ heap |
| **Kafka/consumer buffering** | Accumulating records in a list; slow processing with large `max.poll.records` | Large `ConsumerRecords` |
**Interview tip:** answer with **category + how you'd detect it** (heap dump path-to-root, thread/ThreadLocal analysis, NMT).

---

### Q35. ⭐🟡 How do static collections and unbounded caches cause leaks, and how do you fix them?
```java
// ❌ LEAK: grows forever; static root keeps every entry alive
class PriceService {
    private static final Map<String, Quote> CACHE = new HashMap<>();
    Quote get(String sku) { return CACHE.computeIfAbsent(sku, this::load); }   // never evicted, never bounded
}
```
**Why it leaks:** `CACHE` is reachable from a **static field (GC root)** → every `Quote` stays reachable forever; with many unique keys (user ids, session ids, timestamps) it grows without limit.
**Fixes (best → worst):**
```java
// ✅ Bounded cache with eviction/expiry (Caffeine)
Cache<String, Quote> cache = Caffeine.newBuilder()
        .maximumSize(10_000)
        .expireAfterWrite(Duration.ofMinutes(10))
        .recordStats().build();                       // export hit/miss/eviction metrics
// ✅ Or Spring Cache + Caffeine/Redis with size & TTL
// ⚠️ SoftReference/WeakHashMap — unpredictable; GC decides, not you
```
**Rules:** every cache needs a **max size** and a **TTL**; watch **cache hit ratio** and **entry count** metrics; key cardinality must be **bounded** (don't key by raw request IDs).

---

### Q36. 🟡 How do listeners, callbacks and inner classes leak memory?
```java
class Dashboard {
    Dashboard(EventBus bus) {
        bus.register(this);                // bus is long-lived (singleton) → holds a strong ref to every Dashboard
    }
    // forgot: bus.unregister(this) when the dashboard is closed
}

class Screen {
    byte[] hugeData = new byte[50_000_000];
    Runnable task() { return new Runnable() { public void run() { /* … */ } }; }   // anonymous inner class captures Screen.this!
}
```
- **Observer/listener lists** in long-lived objects retain short-lived subscribers.
- **Non-static inner classes, anonymous classes and lambdas** capture the **outer instance (`this`)** → a tiny callback keeps a big object alive.
**Fixes:** **always unregister** (lifecycle hooks `@PreDestroy`/`close()`), use **weak listeners**, make inner classes **`static`**, avoid capturing `this` in long-lived lambdas (capture only needed values), and cancel scheduled tasks (`ScheduledFuture.cancel(true)`).

---

### Q37. ⭐🔴 How do `ThreadLocal`s cause leaks in thread pools?
**In one line:** A `ThreadLocal` value is stored **inside the Thread object** (`ThreadLocalMap`). In a **thread pool**, threads **never die**, so values you forget to `remove()` live **forever** (and, in app servers, they can pin the whole **web-app class loader**).
```java
static final ThreadLocal<UserContext> CTX = new ThreadLocal<>();

void handle(Request r) {
    CTX.set(new UserContext(r.user(), new byte[1_000_000]));   // set per request
    process(r);
}                                  // ❌ no remove(): the pooled thread keeps UserContext until the thread dies

// ✅ always clean up
void handle(Request r) {
    CTX.set(new UserContext(...));
    try { process(r); } finally { CTX.remove(); }
}
```
**Extra danger:** if the value's **class (or the ThreadLocal's class) was loaded by the webapp class loader**, the pool thread (owned by the container) now holds a path to that **class loader** → on redeploy **the entire old app stays in Metaspace** (a **class loader leak**).
**Also relevant:** **MDC** (logging context), **Spring `RequestContextHolder`/`SecurityContextHolder`**, `SimpleDateFormat` caches. With **virtual threads** the pattern changes (threads are cheap and short-lived), but still `remove()`/prefer **`ScopedValue`** (finalised in recent JDKs).
**Detect:** heap dump → big `Thread` objects retaining `ThreadLocalMap$Entry`; Tomcat logs *"The web application created a ThreadLocal with key of type … but failed to remove it"*.

---

### Q38. 🟡 How do unclosed resources cause leaks?
Each unclosed `Connection`, `Statement`, `ResultSet`, `InputStream`, `Socket`, or `HttpClient` can pin **buffers, native handles and object graphs** (and eventually exhaust **connection pools/file descriptors** — "Too many open files").
```java
// ❌
Statement st = conn.createStatement();
ResultSet rs = st.executeQuery(sql);        // exception → never closed

// ✅ try-with-resources closes in reverse order, even on exceptions
try (Connection c = ds.getConnection();
     PreparedStatement ps = c.prepareStatement(sql);
     ResultSet rs = ps.executeQuery()) {
    while (rs.next()) { … }
}
```
**More:** shut down `ExecutorService`s you create (`shutdown()`), cancel `Timer`s, close `Cache`/`HttpClient`/Kafka clients in `@PreDestroy`. **Pool leak detection:** HikariCP `leakDetectionThreshold`. **Safety net:** `Cleaner` (not a design strategy).

---

### Q39. ⭐🔴 What are class loader leaks and why do they cause Metaspace growth?
**In one line:** A **class loader** and **all the classes it loaded** can be freed only if **nothing reachable references any of them**. If something long-lived (a thread, a static in a parent loader, a JDBC driver registry) holds **one object or class** from a web app's loader, **the whole app's classes stay in Metaspace** — and each redeploy adds another copy.

**Classic holders:**
- A **thread** started by the web app that is still running (executors, `Timer`, JDBC cleanup threads).
- **`ThreadLocal`** values on container threads.
- **JDBC drivers** registered in `DriverManager` (parent loader) referencing the webapp loader.
- **Static fields** in shared/parent-loader libraries (logging frameworks, `ResourceBundle` caches, JMX MBeans, shutdown hooks).
- **Dynamic proxies / generated classes** cached globally.
```
JVM  ─► Container thread (long-lived) ─► ThreadLocalMap ─► YourApp$Context ─► YourApp class ─► WebappClassLoader ─► ALL classes of v1
```
**Symptoms:** `OutOfMemoryError: Metaspace` after N redeploys; `jcmd <pid> GC.class_histogram` shows many instances of the same class; MAT shows multiple `WebappClassLoader` instances.
**Fixes:** shut down threads/executors in `ServletContextListener.contextDestroyed`, deregister drivers/MBeans, `ThreadLocal.remove()`, avoid static refs to app classes from shared libs, use modern containers' leak-prevention listeners, and **prefer containers (restart the JVM) over hot redeploys** in production. In Spring Boot (one app per JVM) this is mostly a **dev-tools/hot-reload** or plugin-framework problem.

---

### Q40. 🟡 How can JPA/Hibernate, HTTP sessions and large result sets cause memory problems?
- **Persistence context growth:** a long transaction/batch that loads or persists many entities keeps **every managed entity (plus its snapshot)** in the first-level cache → heap explodes. **Fix:** process in chunks, `flush()` + `clear()`, `StatelessSession`, **streaming/pagination**, `@Transactional(readOnly = true)`, projections/DTOs.
```java
for (int i = 0; i < ids.size(); i++) {
    process(em.find(Employee.class, ids.get(i)));
    if (i % 500 == 0) { em.flush(); em.clear(); }      // release managed entities
}
```
- **`findAll()` on big tables / unbounded `Page`/`List`** → loads everything. **Fix:** pagination, `Stream` with fetch size, keyset pagination (see `spring-data-jpa.md`).
- **HTTP session bloat:** storing big objects (carts, search results, entire entities) in `HttpSession` × thousands of users × long timeouts. **Fix:** store ids, not objects; shorter timeouts; externalise (Redis/Spring Session); watch `StandardSession` sizes in dumps.
- **Second-level cache/query cache** without limits (see `hibernate.md`).
- **Lazy-loading chains** fetching whole object graphs for serialization (N+1 + giant JSON).

---

### Q41. 🟡 How do bad `equals/hashCode`, high-cardinality metrics and interned strings cause leaks?
- **Missing/incorrect `hashCode/equals` on map keys** → logically equal keys are stored as **different entries** (map grows with duplicates) or **can't be found/removed**. **Mutable keys** changed after insertion become **unreachable inside the map** (still retained!).
```java
Map<Key, Data> m = new HashMap<>();
Key k = new Key("a"); m.put(k, data);
k.setName("b");                  // hash changes → m.get(k)/remove(k) fail, entry stays forever
```
- **Micrometer/Prometheus high-cardinality tags** (user id, full URL, order id as a tag) create **millions of Meter objects** held by the registry → classic production leak. **Fix:** tag by **route template** (`/orders/{id}`), limit cardinality (`MeterFilter.maximumAllowableTags`).
- **`String.intern()`** on unbounded unique values bloats the string table (and slows GC).
- **Logging contexts** (MDC) not cleared; **caches keyed by lambda/class** objects; **`Collections.synchronizedList` used as an unbounded log buffer**.

---

### Q42. 🟡 How do unbounded queues, executors and consumers leak memory?
- **`Executors.newCachedThreadPool()`** → unlimited threads (each with a stack) under load → "unable to create native thread" / native memory growth.
- **`Executors.newFixedThreadPool(n)` / `LinkedBlockingQueue`** with **no capacity** → if producers outpace consumers, the queue **grows without bound** (heap fills with pending tasks).
- **Async pipelines/CompletableFuture chains** piling up when downstream is slow; **reactive streams without backpressure**.
- **Kafka consumers** that accumulate records in memory, or listener threads blocked while `max.poll.records` × record size is large; **producers** with huge `buffer.memory` and slow brokers.
**Fixes:** **bounded queues** + rejection policy (`CallerRunsPolicy` for backpressure), `ThreadPoolExecutor` with sane max, **backpressure** (`Flux.limitRate`, semaphores), pause consumption when behind, **monitor queue depth and thread counts**.
```java
new ThreadPoolExecutor(8, 32, 60, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(1_000),                       // bounded
        new ThreadPoolExecutor.CallerRunsPolicy());            // slow the producer instead of buffering forever
```

---

### Q43. 🔴 What are off-heap / native memory leaks, and how do they differ from heap leaks?
**In one line:** The **Java heap looks healthy**, but the **process RSS keeps growing** — memory is leaking **outside the heap**.

**Common sources:** `ByteBuffer.allocateDirect` (Netty, gRPC, Kafka, NIO), **thread stacks** (thread explosion), **Metaspace** (class generation), **code cache**, **JNI/native libraries** (compression, image, crypto, DB drivers), **glibc malloc arena fragmentation**, `MappedByteBuffer`s, GC native structures with huge heaps.
**Netty example:** `ByteBuf`s are **reference-counted** and **not freed by GC** if you forget `release()` → direct memory leak. Enable temporarily: `-Dio.netty.leakDetection.level=paranoid`.
**Symptoms:** pod **OOMKilled (137)** with **no Java `OutOfMemoryError`**; `RSS ≫ heap used`; `OutOfMemoryError: Direct buffer memory`.
**Diagnose:** **NMT** (`-XX:NativeMemoryTracking=summary`, `jcmd <pid> VM.native_memory summary.diff`), compare `RSS` vs heap committed, thread count, `jcmd VM.metaspace`, library-specific leak detectors; consider `MALLOC_ARENA_MAX=2` or jemalloc for fragmentation. Cap with `-XX:MaxDirectMemorySize` so failures are **explicit**.

---

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Garbage Collection & Collectors](#3-garbage-collection--collectors) &nbsp;|&nbsp; Next: [Diagnosing Memory Issues — Tools & Heap Analysis →](#5-diagnosing-memory-issues--tools--heap-analysis)

---

## 5. Diagnosing Memory Issues — Tools & Heap Analysis

### Q44. ⭐🟡 How do you tell a real leak from normal memory growth?
**In one line:** Look at **heap after garbage collection**, not the raw "used" graph.

```
Used heap (healthy):   ╱╲╱╲╱╲╱╲╱╲   sawtooth — climbs between GCs, drops back to the SAME floor
Used heap (LEAK):      ╱╲╱╲╱╲╱╲╱╲   same sawtooth, but the FLOOR (heap after GC) climbs steadily → OOM eventually
Used heap (too small): flat at the top with constant GC (thrashing)
```
**Checklist:**
1. Plot **"heap after GC"** (G1: `jvm.memory.used` after a mixed/full cycle; or GC-log "after" values) over **hours/days**.
2. Is the floor **rising with traffic/time**? → leak. **Stable but high** → bloat/undersized.
3. Does growth correlate with a **release, feature or tenant**?
4. Check **other areas**: Metaspace, thread count, direct memory, RSS — "leak" might not be on the heap.
5. Run a **soak test** (steady load for hours) to reproduce in staging.
**Careful:** G1 may postpone old collections, so used heap can look high; trigger **`jcmd <pid> GC.run`** in a **test** (not prod peak) or inspect post-mixed-cycle values.

---

### Q45. ⭐🟡 What are the first commands you run on a suspect JVM? (`jcmd`, `jstat`, histograms)
```bash
jcmd                                      # list JVMs/PIDs
jcmd <pid> VM.version / VM.flags          # confirm JVM version, GC, heap flags
jcmd <pid> GC.heap_info                   # current heap/regions/Metaspace usage
jstat -gcutil <pid> 5s                    # live GC stats every 5 s
#   S0  S1   E    O    M    CCS  YGC  YGCT  FGC  FGCT  GCT   ← O (old %) rising? FGC increasing? M (Metaspace %) rising?
jcmd <pid> GC.class_histogram | head -30  # top classes by instance count/bytes (forces a GC unless -all)
jcmd <pid> Thread.print > threads.txt     # thread dump
jcmd <pid> VM.native_memory summary       # needs -XX:NativeMemoryTracking=summary at startup
```
**Histogram diff trick:** take `GC.class_histogram` **twice, 15–30 minutes apart**, and diff — **classes whose instance count only grows** (e.g., `com.app.Session`, `byte[]`, `char[]`, `HashMap$Node`) are your suspects.
`jmap -histo:live <pid>` is the older equivalent. **Safe in production?** `GC.heap_info`/`jstat` yes; histograms trigger a **STW GC** (short but real) — avoid during peak on a single instance.

---

### Q46. ⭐🟡 How do you take a heap dump? What precautions are needed?
**Methods:**
```bash
# 1) On demand (preferred)
jcmd <pid> GC.heap_dump /tmp/heap.hprof          # dumps live objects (triggers a GC first); add -all to include unreachable
jmap -dump:live,format=b,file=/tmp/heap.hprof <pid>

# 2) Automatically on OutOfMemoryError (ALWAYS enable in production)
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps/ -XX:+ExitOnOutOfMemoryError

# 3) Spring Boot Actuator (secure it!): GET /actuator/heapdump
# 4) Kubernetes: kubectl exec <pod> -- jcmd 1 GC.heap_dump /dumps/h.hprof ; kubectl cp <pod>:/dumps/h.hprof ./h.hprof
```
**Precautions:**
- **STW pause** while dumping (seconds to minutes for multi-GB heaps) → take it from an instance **removed from the load balancer** or a replica with the same traffic pattern.
- **File size ≈ heap size** → ensure disk/volume space (mount a volume; ephemeral pod storage may evict the pod).
- **Sensitive data:** dumps contain **passwords, tokens, PII** → restrict access, encrypt, delete after analysis, and never expose `/actuator/heapdump` publicly.
- `-XX:+ExitOnOutOfMemoryError` makes the JVM **restart cleanly** instead of limping along in a broken state (let Kubernetes restart the pod).
- Take **two dumps at different times** if you can (diff = growth).

---

### Q47. ⭐🟡 How do you analyse a heap dump with Eclipse MAT? (workflow)
**Eclipse Memory Analyzer (MAT)** is the standard heap-dump tool (needs a machine with RAM ≥ dump size; run headless `ParseHeapDump.sh` for big dumps).
**Step-by-step workflow:**
1. **Open the dump → "Leak Suspects Report"** (automatic) — shows the biggest retained "accumulation points" (e.g., *"One instance of `ConcurrentHashMap` retains 1.2 GB (78%)"*).
2. **Histogram** — classes by **instance count / shallow heap / retained heap**; sort by retained heap.
3. **Dominator Tree** — objects ordered by **retained heap**; drill down to see **what a big object holds**.
4. Select a suspicious object → **Path to GC Roots → exclude weak/soft/phantom references** — shows **who keeps it alive**.
5. **List objects → with incoming references** to find all holders; use **OQL** for queries (`SELECT * FROM com.app.Session s WHERE s.expired = true`).
6. Compare two dumps (Histogram → **Compare to another heap dump**) to see **growth by class**.
7. Map the finding to **code** (class/field name → who populates it → why it's never removed) → fix.

---

### Q48. ⭐🟡 What are shallow size, retained size and the dominator tree?
- **Shallow size** — memory of **the object itself** (header + fields), **not** the objects it references. (`String` ≈ 24 bytes shallow; its `byte[]` is separate.)
- **Retained size** — memory that **would be freed if this object were garbage collected**: itself **+ everything only reachable through it**.
- **Dominator tree** — a tree where **A dominates B** if **every path from a GC root to B goes through A**. So retained size = shallow sizes of all objects it dominates.
```
Root ─► CacheManager ─► Map ─► Entry1 ─► Customer1 ─► Address1
                          └──► Entry2 ─► Customer2 ─► Address2
Retained(Map) ≈ Map + Entry1/2 + Customer1/2 + Address1/2   (if nothing else references them)
```
**Why it matters:** sorting by **retained** (not shallow) size surfaces the **one object holding gigabytes** — typically a cache, session store, or queue. A class with large **shallow** total (e.g., `byte[]`/`char[]`) usually needs **"who holds these?"** (incoming references) to find the owner.

---

### Q49. ⭐🟡 How do you find out which objects are preventing garbage collection? (path to GC roots)
**In one line:** Pick a leaked object and ask the tool **"Show me the shortest path from a GC root to this object"** — every link in that chain is a reference you must break.

**In MAT:** right-click an object → **Path To GC Roots → with all references** (then **exclude weak/soft references** to see *strong* holders).
```
com.app.Order @0x7f..          (leaked object)
  ◄ value  java.util.HashMap$Node
  ◄ [12345]  java.util.HashMap$Node[]
  ◄ table  java.util.HashMap
  ◄ CACHE  com.app.PriceService (static field)       ← GC ROOT: class PriceService (static)
```
**Typical roots you'll see:** **static field**, **thread stack local**, **`Thread` → `ThreadLocalMap`**, **JNI global**, **class loader**, **monitor** (`synchronized`), **`Finalizer` queue**.
**Interpretation → fix:** *static map* → bound/evict; *thread local* → `remove()`; *listener list* → unregister; *class loader* → stop threads/deregister; *finalizer queue* → remove finalizers; *`java.lang.ref.Reference`* chains → check soft/weak/phantom usage.
**With JFR:** `OldObjectSample` events can include the **same path-to-GC-root** without taking a heap dump (next questions).

---

### Q50. ⭐🟡 How do you use VisualVM for memory problems?
**VisualVM** is a free GUI profiler/monitor (a standalone download since JDK 9; the old "JVisualVM" bundled in JDK 8). Good for **dev/test and quick looks**.
**Typical workflow:**
1. **Connect** to a local JVM (auto-listed) or a remote one via **JMX** (needs `-Dcom.sun.management.jmxremote.port=…` + auth/SSL — avoid open JMX in production).
2. **Monitor tab:** live **heap, Metaspace, classes loaded, threads, CPU** graphs — watch the **sawtooth floor** (leak sign) and **classes loaded** (class loader leak sign).
3. **Sampler → Memory:** low-overhead **per-class histogram over time**; sort by **Live bytes/Live objects**; run a **GC** and see what remains.
4. **Heap Dump** button → opens a viewer (classes, instances, references; limited vs MAT) — export `.hprof` for MAT.
5. **Threads tab / Thread Dump** for thread leaks and deadlocks; **Visual GC plugin** for young/old/survivor behaviour.
6. **Profiler (instrumentation):** allocation stack traces — **heavy overhead**, use only in test.
**Limits:** remote prod use is awkward (JMX exposure, overhead); in **Kubernetes** prefer **`jcmd` + JFR + `kubectl cp`** and analyse offline.

---

### Q51. ⭐🟡 How do you use Java Flight Recorder (JFR) to find memory and GC problems?
**JFR** is a **built-in, low-overhead (~1–2%) event recorder** — safe to run in production. Analyse recordings in **JDK Mission Control (JMC)** or with the `jfr` CLI.
```bash
# Start at launch (continuous, keeps last 6 h on disk)
-XX:StartFlightRecording=name=cont,maxage=6h,disk=true,settings=profile,filename=/dumps/cont.jfr
# Or attach later
jcmd <pid> JFR.start name=mem settings=profile duration=10m filename=/tmp/mem.jfr
jcmd <pid> JFR.dump  name=cont filename=/tmp/now.jfr          # snapshot of a continuous recording
jfr summary /tmp/mem.jfr ;  jfr print --events jdk.GCPhasePause /tmp/mem.jfr
```
**What to look at in JMC:**
| JMC page | Insight |
|----------|---------|
| **Memory → Garbage Collections** | Pause times (max/avg), GC cause, **heap after GC trend**, allocation rate |
| **Memory → Allocations (by class/thread/stack trace)** | **Who allocates the most** (hot allocation sites → GC pressure) |
| **Memory → Heap statistics / Old Object Samples** | **Leak candidates + reference chains** |
| **Threads / Lock instances** | Blocked/waiting threads, contention |
| **Method Profiling (CPU)** | Hot methods, including time in GC |
| **Class loading / Metaspace** | Classes loaded, class-loader statistics |
| **JVM Internals → Safepoints/Compilation/Code cache** | STW sources, JIT issues |
**Best practice:** run **continuous low-overhead JFR in production** so you have data **before** the incident; add custom events for business metrics.

---

### Q52. 🟡 What is JFR's "Old Object Sample" and how does it help find leaks?
**In one line:** `jdk.OldObjectSample` is a JFR event that **samples objects that have survived many GCs** (likely leaks) and can record **the allocation stack trace** (where it was created) and **the reference chain to a GC root** (what holds it) — *without a full heap dump*.
```bash
# 1) Record with stack traces for old objects
jcmd <pid> JFR.start name=leak settings=profile duration=30m
# 2) Dump WITH path-to-gc-roots (expensive – run on a test/replica or off-peak)
jcmd <pid> JFR.dump name=leak path-to-gc-roots=true filename=/tmp/leak.jfr
```
In **JMC → Memory → "Old Object Sample"** you get a tree: **leak candidate class → reference path → allocation stack trace** (e.g., *`byte[]` allocated in `OrderMapper.toDto` ← held by `static OrderCache.entries`*).
**Why use it:** cheap, safe, available in prod; points to **the code that allocated** the leaking objects. **Limitation:** sampling (misses small leaks); path-to-root computation pauses the app briefly and is heavy → don't run it at peak.

---

### Q53. 🟡 How do you find who creates garbage? (allocation profiling)
**When the issue is **GC pressure** (high allocation rate), not a leak:**
- **JFR** `jdk.ObjectAllocationSample` / allocation events by **class and stack trace** (JMC → *Allocations*).
- **async-profiler** in allocation mode: `./profiler.sh -e alloc -d 60 -f alloc.html <pid>` → **flame graph of allocation sites**.
- **Metrics:** allocation rate (MB/s) from GC logs (`young GC frequency × young size`).
**Typical culprits:** string concatenation in loops, `String.format` per request, JSON (de)serialization of large payloads, boxing in streams, regex compilation per call, copying large `byte[]`, `ArrayList` growth, logging with eager message building, `SELECT *` loading entire graphs.
**Fix pattern:** measure → remove the top 3 allocation sites → re-measure (profile-driven, not guesses).

---

### Q54. 🔴 How do you diagnose native/off-heap memory growth? (NMT and friends)
```bash
# Start with:  -XX:NativeMemoryTracking=summary   (detail ≈ more overhead)
jcmd <pid> VM.native_memory baseline                  # take a baseline
… wait while memory grows …
jcmd <pid> VM.native_memory summary.diff              # what grew since baseline?
```
**Read it:** categories like **Java Heap, Class (Metaspace), Thread (stacks), Code, GC, Internal, Symbol, Native Memory Tracking, Arena Chunk, Other**. Growth in **Thread** → thread leak; **Class** → class loader/dynamic proxies; **Other/Internal** → direct buffers/JNI; **GC** → huge heap structures.
**What NMT can't see:** memory malloc'ed by **native libraries (JNI)** and glibc fragmentation → compare **process RSS** (`ps`, `/proc/<pid>/status` VmRSS, `pmap -x`) with NMT total; large gap ⇒ native-library or allocator issue (try `MALLOC_ARENA_MAX=2`, jemalloc, library leak detectors).
**Direct buffers:** check `BufferPoolMXBean` metrics (`java.nio:type=BufferPool,name=direct`), Netty `PlatformDependent.usedDirectMemory()`, cap with `-XX:MaxDirectMemorySize`.

---

### Q55. 🟡 What can thread dumps tell you about memory and performance problems?
```bash
jcmd <pid> Thread.print > t1.txt     # or jstack <pid>, or kill -3 <pid>
```
Take **3 dumps 10 seconds apart** to see what is *stuck* vs *moving*.
**Look for:**
- **Thread count growing** (leak) — many `pool-N-thread-M`, `Timer-N`, or `http-nio-…-exec-N` stuck.
- **Many threads BLOCKED on the same lock** (contention/deadlock — `jstack` prints "Found one Java-level deadlock").
- **Threads WAITING on DB/HTTP** (pool exhaustion — pair with Hikari metrics).
- **GC threads busy** (`G1 Conc#N`, `GC Thread#N`) → GC pressure.
- Stack traces of **who is allocating** in huge loops.
**Tools:** fastThread.io, IntelliJ thread-dump analyser, JFR thread events. A growing thread count also **consumes native memory** (stack per thread) — a leak without heap growth.

---

### Q56. ⭐🔴 What is your strategy to troubleshoot and resolve memory-related production issues? (runbook)
**0. Prepare before incidents (cheap insurance):**
`-Xlog:gc*` to a rotating file · `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps -XX:+ExitOnOutOfMemoryError` · **continuous JFR** · Micrometer JVM metrics + alerts · container limits sized with headroom · **runbook + access to dumps** · NMT enabled (`summary`) in non-trivial services.

**1. Triage (5 min) — define the symptom & blast radius:** OOM? latency spikes? pod restarts (exit 137)? since when? **what changed** (deploy, config, traffic, data volume)? one pod or all?

**2. Look at dashboards:** heap **after GC** trend · GC pause/time % · allocation rate · Metaspace · thread count · RSS vs limit · direct memory · error logs · request rate/latency.

**3. Classify the problem:**
| Pattern | Likely class |
|---------|--------------|
| Heap-after-GC floor rises | **Heap leak / unbounded data structure** |
| Heap high & stable, GC thrashing | **Undersized heap / bloat / load spike** |
| Heap fine, **RSS grows**, pod 137 | **Native/off-heap/threads/Metaspace or limit too tight** |
| Metaspace/class count rises | **Class loader leak / dynamic class generation** |
| Latency spikes at regular intervals | **GC pauses / safepoints / `System.gc()`** |
| Thread count rises | **Thread leak / unbounded pool** |

**4. Capture evidence safely:** drain/replica instance · 2× `GC.class_histogram` (30 min apart) · **heap dump** · **JFR (5–10 min with Old Object Sample)** · thread dumps ×3 · NMT diff · GC logs.

**5. Analyse:** MAT leak suspects → dominator tree → **path to GC roots**; JFR allocation/GC pages; map to code & recent change.

**6. Mitigate (stop the bleeding) vs fix (root cause):**
| Mitigation (minutes) | Root-cause fix (days) |
|----------------------|-----------------------|
| Rolling restarts / more replicas, raise heap/limit **temporarily**, disable the feature flag, shed load, circuit-break | Bound the cache, `remove()` the ThreadLocal, unregister listeners, close resources, chunk the batch, fix tags cardinality, redesign data model, upgrade library |

**7. Verify:** reproduce with a **soak/load test**, confirm the **heap-after-GC floor is flat**, add a **regression test** (memory/leak test), **alerts** (heap-after-GC %, GC time %, RSS/limit), and write a **post-mortem** (what signal would have caught it earlier?).

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Memory Leaks — Causes](#4-memory-leaks--causes) &nbsp;|&nbsp; Next: [JVM Tuning for Throughput & Latency →](#6-jvm-tuning-for-throughput--latency)

---

## 6. JVM Tuning for Throughput & Latency

### Q57. ⭐🟡 How do you size the heap, especially in containers?
**In one line:** Measure the **live set** (heap after a full/mixed GC), give the heap **~3–4× that** with headroom, and make sure **heap + non-heap fits inside the container limit**.

**Step by step:**
1. **Find the live set (L):** heap-after-GC at steady load (from GC logs/JFR/metrics).
2. **Initial heap:** `Xmx ≈ 3–4 × L` for G1 (more headroom when allocation rate is high; ZGC/Shenandoah also need free space for concurrent work).
3. **Equal min and max** in production (`-Xms = -Xmx` or `InitialRAMPercentage = MaxRAMPercentage`) → no resize pauses; optional `-XX:+AlwaysPreTouch` commits memory up front (slower start, steadier latency).
4. **Budget the container** (example: pod limit **4 GiB**):

| Consumer | Estimate |
|----------|---------|
| Heap (`MaxRAMPercentage=70`) | 2.8 GiB |
| Metaspace | 0.2 GiB |
| Code cache | 0.1 GiB |
| Thread stacks (≈200 × 1 MiB) | 0.2 GiB |
| Direct buffers (Netty/Kafka/NIO) | 0.2 GiB |
| GC structures + JVM internals + libc | 0.3 GiB |
| **Total** | **≈ 3.8 GiB** — dangerously close to 4 GiB! → lower heap % or raise the limit |
```bash
-XX:MaxRAMPercentage=70 -XX:InitialRAMPercentage=70
-XX:MaxMetaspaceSize=256m -XX:MaxDirectMemorySize=256m
```
**Rules of thumb:** heap **60–75%** of the container limit; > ~32 GB heaps lose **compressed oops** (references double in size) — scale **out** (more pods) before scaling heap **up**; validate with **load tests**, not guesses.

---

### Q58. ⭐🔴 How would you tune the JVM for a high-throughput, low-latency enterprise application? (methodology)
**In one line:** **Measure → fix code/data first → pick the collector → size memory → tune one flag at a time → verify under load → monitor forever.**

**1. Define targets (SLOs):** e.g., **8,000 req/s**, **p99 < 150 ms**, **p99.9 < 400 ms**, memory limit 4 GiB, GC time < 5%.
**2. Baseline:** realistic load test + **GC logs + JFR + Micrometer** (allocation rate, pause percentiles, heap-after-GC, CPU).
**3. Reduce the problem at the source (cheapest, biggest win):** cut allocation (see below), fix N+1/large payloads, bound caches, batch I/O. *No flag beats allocating less.*
**4. Choose JDK + GC:**
| Goal | Choice |
|------|--------|
| General API, balanced | **G1** (default), `MaxGCPauseMillis` 100–200 |
| Strict tail latency/large heap | **ZGC** (or Shenandoah on OpenJDK builds) |
| Pure batch throughput | **Parallel** |
**5. Size memory** (previous question) — equal `Xms/Xmx`, headroom, don't force young size on G1.
**6. Tune non-heap & threads:** Metaspace cap, thread pool sizes (don't over-thread: each thread = stack + context switching), direct memory limit, connection pools aligned to CPUs.
**7. Give GC CPU room:** CPU **requests** adequate; concurrent collectors need spare cores; avoid hard CPU limits that cause **throttling** (stretches pauses).
**8. Iterate with discipline:** change **one thing at a time**; compare **p99/p99.9, throughput, GC time %, allocation rate**; run **soak (hours)** + **failure** tests (spikes, slow DB).
**9. Operate:** alerts, dashboards, runbook; **re-tune after** JDK upgrades, traffic growth, major features.

**Throughput vs latency levers:**
| To improve… | Levers |
|-------------|--------|
| **Throughput** | Parallel/G1 with larger heap (fewer GCs), fewer barriers, bigger young gen (Parallel), reduce allocation, JIT warm-up |
| **Tail latency** | Low-pause GC (ZGC/Shenandoah or G1 with realistic goal), pre-touch memory, avoid humongous objects & `System.gc()`, no swapping, no CPU throttling, smaller live set, avoid long safepoints |
**Interview tip:** emphasise **evidence-driven tuning** and the fact that **most wins come from code and data design**, not magic flags.

---

### Q59. 🟡 Which G1 settings matter, and which should you leave alone?
| Setting | Meaning | Advice |
|---------|---------|--------|
| `-XX:MaxGCPauseMillis=200` | **Target** pause (not a guarantee) | Keep realistic (100–250); too low (e.g., 10 ms) → tiny young gen, more frequent GCs, lower throughput |
| `-XX:InitiatingHeapOccupancyPercent` (IHOP, default 45%, adaptive) | When to start concurrent marking | Lower if you see "to-space exhausted"/Full GCs; leave adaptive otherwise |
| `-XX:G1HeapRegionSize` | Region size 1–32 MB | Increase if many **humongous** allocations (big arrays) |
| `-XX:G1ReservePercent=10` | Headroom to avoid evacuation failure | Raise to 15–20 if evacuation failures occur |
| `-XX:ParallelGCThreads / ConcGCThreads` | STW / concurrent worker counts | Defaults follow CPU count; adjust only with CPU limits in mind |
| `-Xmn`, `-XX:NewSize`, `-XX:NewRatio` | Fix young size | ❌ **Don't** — disables G1's adaptive sizing for the pause goal |
| `-XX:+UseStringDeduplication` | Dedup identical `String` char arrays | Optional; helps string-heavy heaps (small CPU cost) |
**G1 troubleshooting recipe:** Full GCs / to-space exhausted → **more heap, lower IHOP, higher reserve, reduce humongous allocations**. Long young pauses → **reduce live data per young GC**, lower pause target, check **remembered-set** growth, more cores.

---

### Q60. 🟡 How do you tune ZGC and Shenandoah?
**ZGC (mostly "set heap and let it run"):**
```bash
-XX:+UseZGC                         # generational by default on JDK 23+ (JDK 21: add -XX:+ZGenerational)
-Xmx8g -XX:SoftMaxHeapSize=6g       # soft target: GC tries to stay under it; may exceed up to Xmx under pressure
-XX:ConcGCThreads=<n>               # concurrent threads (default auto); more = faster reclaim, more CPU
-XX:ZUncommitDelay=300              # give unused memory back to the OS after N seconds
```
- Watch for **"Allocation Stall"** in logs → allocation outruns reclaim → **more heap headroom** or more GC CPU.
- Leave **CPU headroom**; ZGC is CPU-hungry compared to G1 at the same load.
**Shenandoah:**
```bash
-XX:+UseShenandoahGC -XX:ShenandoahGCHeuristics=adaptive   # compact | static | aggressive (testing)
```
- Watch for **"Pacing"** (it slows allocating threads to let GC keep up) and **degenerated/full GCs** → increase heap/free threshold/GC threads.
**Common for both:** very **short, size-independent pauses** but need **free headroom** and **spare cores**; benchmark against G1 with **your** traffic.

---

### Q61. 🟡 How do you size Metaspace, code cache, thread stacks and direct memory?
| Area | Flags | Guidance |
|------|-------|----------|
| **Metaspace** | `-XX:MaxMetaspaceSize=256m` | Measure steady value (e.g., 120 MB) × 1.5–2; **cap it** so leaks fail fast with a clear error |
| **Code cache** | `-XX:ReservedCodeCacheSize=240m` (default ~240 MB with tiered) | Rarely needs change; "CodeCache is full" → JIT stops → **CPU slowdown**; raise if you see it |
| **Thread stacks** | `-Xss512k` (default 1 MB) | Lower only if you have **thousands** of platform threads; deep recursion needs more. Prefer **virtual threads** or smaller pools |
| **Direct memory** | `-XX:MaxDirectMemorySize=256m` | Netty/Kafka/NIO heavy apps; failures become explicit `Direct buffer memory` OOM |
| **Tracking** | `-XX:NativeMemoryTracking=summary` | Low overhead; enables `jcmd VM.native_memory` |
**Remember:** all of these are **outside `-Xmx`** and count toward the container limit.

---

### Q62. ⭐🟡 How do you reduce GC pressure in application code? (practical tips with examples)
**Principle:** garbage is cheap to *allocate*, but **allocation rate** (MB/s) drives **GC frequency**, and **survivors** drive **GC cost**.
| ❌ Allocation-heavy | ✅ Better |
|--------------------|----------|
| `String s = ""; for (...) s += x;` | `StringBuilder` (or `String.join`/`Collectors.joining`) |
| `List<Integer>`/`Map<Long,…>` with millions of boxed values | primitive arrays/specialised collections (fastutil/Eclipse Collections), `IntStream` |
| Creating `new ObjectMapper()`/`Pattern.compile`/`SimpleDateFormat` per request | **Reuse** thread-safe instances (static/`@Bean`), `DateTimeFormatter` |
| Loading `findAll()` then filtering in Java | Filter/page in the **database**; **stream** with fetch size; **projections/DTOs** |
| `SELECT *` + big entity graphs for a list screen | Select needed columns |
| Copying large `byte[]` repeatedly; reading whole files | **Stream** (`InputStream`, `Files.lines`), chunks, pooled buffers where measured |
| `String.format`/eager logging `log.debug("x=" + obj)` | Parameterised logging `log.debug("x={}", obj)` |
| Unbounded `ArrayList` growth | Pre-size (`new ArrayList<>(n)`) |
| Caching with no bound | Bounded cache + TTL |
**Don't:** pool ordinary objects (modern GCs are good; pools cause **old-gen retention**), or `System.gc()`, or micro-optimise without a profiler. **Do:** profile allocation (JFR/async-profiler), fix the **top 3 allocation sites**, re-measure.

---

### Q63. ⭐🟡 Show me sample JVM flag sets for common workloads — and what each flag does.
**A) Typical Spring Boot microservice on Kubernetes (G1, 4 GiB pod):**
```bash
-XX:+UseG1GC
-XX:MaxRAMPercentage=70 -XX:InitialRAMPercentage=70     # heap follows the pod limit, fixed size
-XX:MaxGCPauseMillis=200
-XX:MaxMetaspaceSize=256m
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps -XX:+ExitOnOutOfMemoryError
-Xlog:gc*,safepoint:file=/var/log/gc.log:time,uptime,level,tags:filecount=5,filesize=20m
-XX:NativeMemoryTracking=summary
-XX:StartFlightRecording=name=cont,maxage=6h,disk=true,settings=default,dumponexit=true,filename=/dumps/cont.jfr
```
**B) Low-latency service with large heap (ZGC):**
```bash
-XX:+UseZGC                         # (JDK 21: + -XX:+ZGenerational)
-XX:MaxRAMPercentage=75 -XX:SoftMaxHeapSize=… -XX:+AlwaysPreTouch
# + same logging/diagnostics flags as above; leave CPU headroom
```
**C) Batch/ETL (throughput):**
```bash
-XX:+UseParallelGC -XX:ParallelGCThreads=<cores> -Xms8g -Xmx8g -XX:+AlwaysPreTouch
```
**What each diagnostic flag buys you:** GC log (history of pauses/heap), heap dump on OOM (post-mortem), `ExitOnOutOfMemoryError` (clean restart), NMT (native growth), continuous JFR (evidence at incident time).
**Flags to avoid/question:**
| Flag | Why |
|------|-----|
| `-Xmn…`, `-XX:NewRatio` with G1/ZGC | Breaks adaptive sizing |
| Legacy CMS flags (`UseConcMarkSweepGC`, `CMSInitiatingOccupancyFraction`) | CMS was **removed** in Java 14 — flags are ignored or fail |
| `-XX:+DisableExplicitGC` blindly | Can stop direct buffers being cleaned; know why before using |
| `-XX:-UseGCOverheadLimit` | Hides thrashing |
| `-Xmx` > 32 GB "just in case" | Loses compressed oops; longer pauses/more footprint |
| Copy-pasted 40-flag blobs from the internet | Often wrong for your JDK/workload — start with defaults |
| Swap enabled / THP "always" | Unpredictable latency |

---

### Q64. 🟡 How do the JIT compiler, warm-up, CDS and native images affect performance and memory?
- **Tiered JIT:** code starts in the **interpreter** → hot methods compiled by **C1** (fast) → very hot by **C2** (optimised). **Warm-up** takes seconds–minutes: early requests are slower (and use extra CPU for compilation). Compiled code lives in the **code cache**; **deoptimization** can happen when assumptions break.
- **Warm-up strategies:** readiness probe **after** warm-up requests, canary traffic ramp-up, avoid CPU limits that starve the JIT threads.
- **Class Data Sharing (CDS/AppCDS):** pre-parsed class metadata archive → **faster startup, lower memory** when many JVMs share it.
- **CRaC / checkpoint-restore (Project CRaC):** snapshot a warmed-up JVM and restore it quickly (platform support varies).
- **GraalVM native image:** AOT-compiled binary → **milliseconds startup, small memory**, but **no JIT peak optimisations**, limited reflection/dynamic features, different GC (Serial/G1 in recent versions). Good for serverless/scale-to-zero, not always best for long-running peak throughput.
- **Flags to know:** `-XX:+TieredCompilation` (default), `-XX:TieredStopAtLevel=1` (C1 only, fast start/low memory for tools), `-Xshare:auto`.

---

### Q65. ⭐🟡 What JVM metrics should you monitor and alert on?
**Micrometer (Spring Boot Actuator) → Prometheus/Grafana:**
| Metric | What to alert on |
|--------|------------------|
| `jvm.memory.used` / `jvm.memory.max` (heap, non-heap, per pool) | **Heap-after-GC > 80% for 15 min**; Metaspace > 80% of max |
| `jvm.gc.live.data.size` | Rising trend = leak |
| `jvm.gc.pause` (timer: count, max, p99) | Pause p99 above SLO; sudden max spikes |
| GC **time %** (`rate(jvm_gc_pause_seconds_sum)`) | > 5–10% of wall time |
| `jvm.gc.memory.allocated` / `promoted` | Allocation rate jump; high promotion = premature promotion |
| `jvm.threads.live/peak/daemon` | Unexpected growth |
| `jvm.classes.loaded` | Steady growth = class loader / proxy leak |
| `jvm.buffer.memory.used` (direct) | Growth near `MaxDirectMemorySize` |
| `process.cpu.usage`, container CPU throttling | Throttling correlates with latency |
| Container `working_set_bytes` / limit | **> 85%** of limit → OOMKilled risk |
| HikariCP / thread pool / queue sizes | Saturation signals |
Also: **GC logs shipped to logging**, JFR on demand, **dashboards per service**, and **SLO-based** alerts (latency/error) paired with JVM metrics for root cause.

---

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← Diagnosing Memory Issues — Tools & Heap Analysis](#5-diagnosing-memory-issues--tools--heap-analysis) &nbsp;|&nbsp; Next: [ClassLoaders & Related JVM Topics →](#7-classloaders--related-jvm-topics)

---

## 7. ClassLoaders & Related JVM Topics

### Q66. ⭐🟡 What is a ClassLoader? Explain the hierarchy and the delegation model.
**In one line:** A **ClassLoader** finds a class's bytes (from a JAR, directory, network…) and turns them into a `Class` object inside the JVM. Loaders form a **hierarchy** and **ask their parent first** (**parent delegation**).

**Explained simply (analogy — a library branch asking the central library first):** A local branch (child) gets a request for a book. It first asks the **head library (parent)**. Only if the head library doesn't have it does the branch look on its own shelves. This prevents the branch from stocking a fake copy of a core book.

**Built-in hierarchy (Java 9+):**
```
Bootstrap class loader   (native; loads java.base, java.sql… core modules; getClassLoader() == null)
        ▲ parent
Platform class loader    (JDK platform modules; formerly "Extension")
        ▲ parent
Application (System) class loader   (your classpath / module path)
        ▲ parent
Custom class loaders     (Tomcat WebappClassLoader, Spring Boot LaunchedClassLoader, OSGi, plugins…)
```
**Delegation algorithm (`loadClass(name)`):** 1) already loaded? return it → 2) ask **parent** → 3) if parent fails, **findClass** in this loader.
**Why delegation:** **security** (nobody can replace `java.lang.String` with their own), **consistency** (core classes loaded once), **no duplicates**.
**Class identity = fully-qualified name + the defining ClassLoader.** The *same* `.class` loaded by two loaders = **two different classes** (cause of confusing `ClassCastException`s).
```java
System.out.println(String.class.getClassLoader());              // null (bootstrap)
System.out.println(MyService.class.getClassLoader());            // jdk.internal.loader.ClassLoaders$AppClassLoader@…
```

---

### Q67. ⭐🟡 What are the phases of class loading — loading, linking, initialization?
| Phase | What happens |
|-------|-------------|
| **1. Loading** | Find the bytes, parse them, create the `Class` object (metadata → Metaspace) |
| **2. Linking → Verification** | Check bytecode is valid/safe (stack, types, access) |
| **2. Linking → Preparation** | Allocate **static fields** with **default values** (`0`, `null`) |
| **2. Linking → Resolution** | Replace symbolic references (names) with direct references (may be lazy) |
| **3. Initialization** | Run **static initializers** and assign static field values, **in textual order**, **once** (thread-safe) |
**Initialization is triggered by:** `new`, calling a **static method**, reading/writing a **non-constant static field**, `Class.forName("X")` (init=true), initializing a **subclass**, and the **`main` class**.
**NOT triggered by:** compile-time **constants** (`static final int X = 5`), array creation, `X.class` literals, `loadClass()` alone.
```java
class Config {
    static final int MAX = 10;                    // constant → no init when accessed
    static final List<String> NAMES = load();     // runs at initialization
    static { System.out.println("Config initialized"); }
}
```
**Trap:** if a static initializer **throws**, you get `ExceptionInInitializerError` once, then **`NoClassDefFoundError: Could not initialize class …`** on every later use. Also **class-init deadlocks** between two classes initialising each other from different threads.

---

### Q68. ⭐🟡 `ClassNotFoundException` vs `NoClassDefFoundError` vs `ClassCastException` vs `NoSuchMethodError` — what's the difference?
| Error | Type | Meaning | Typical cause |
|-------|------|---------|---------------|
| **`ClassNotFoundException`** | Checked **Exception** | A class **named by a string** couldn't be found while **dynamically loading** (`Class.forName`, `loadClass`, reflection, JDBC driver name) | Missing JAR / wrong name / wrong loader |
| **`NoClassDefFoundError`** | **Error** | The class **was present at compile time** but **can't be found/initialised at runtime** | Missing dependency at runtime, **static initializer failed**, different classpath in prod |
| **`ClassCastException`** | Runtime exception | Object isn't an instance of the target type | **Same class name from two class loaders** (e.g., app + shared lib, DevTools restart loader), or genuinely wrong type |
| **`NoSuchMethodError` / `NoSuchFieldError` / `IncompatibleClassChangeError`** | **Linkage** errors | Compiled against one version, running with another | **Jar hell** — two versions of a library on the classpath |
| **`LinkageError: loader constraint violation`** | Error | Two loaders disagree on a class used in a signature | Duplicate libraries in different loaders |
**Debug toolkit:**
```bash
-Xlog:class+load:file=classload.log         # which class was loaded from which JAR (or -verbose:class)
mvn dependency:tree  |  gradle dependencies  # who pulls which version
jcmd <pid> VM.classloaders                  # list loaders/hierarchy
```
```java
SomeClass.class.getProtectionDomain().getCodeSource().getLocation();   // which JAR provided this class?
```

---

### Q69. 🟡 What are custom class loaders and the thread context class loader used for?
**Custom class loaders** enable: **plugin systems** (load JARs at runtime), **isolation** (different versions of a library side by side), **hot reload** (new loader per version), **app servers** (each web app gets its own loader), **bytecode generation**.
```java
URL pluginJar = new File("plugins/report-v2.jar").toURI().toURL();
try (URLClassLoader loader = new URLClassLoader(new URL[]{pluginJar}, getClass().getClassLoader())) {
    Class<?> clazz = loader.loadClass("com.plugin.ReportPlugin");
    Plugin p = (Plugin) clazz.getDeclaredConstructor().newInstance();   // 'Plugin' interface must come from the PARENT loader
    p.run();
}   // close() releases the JAR; the classes are unloadable once nothing references the loader/classes/instances
```
**Tomcat's WebappClassLoader** is **child-first** for the app's own classes (so each WAR can bundle its own library versions), but still delegates the Servlet API/JRE classes to the parent.
**Thread Context ClassLoader (TCCL):** `Thread.currentThread().getContextClassLoader()` — lets **framework code loaded by a parent loader** (JNDI, JDBC `ServiceLoader`, JAXB, logging) **load classes from the application's loader**. Wrong TCCL in custom threads/executors → "class not found" for resources that exist.
**Follow-up:** *"Why do plugin interfaces have to come from the parent loader?"* → Otherwise the host and plugin each load their **own** `Plugin` class → **`ClassCastException`** (different class identity).

---

### Q70. 🟡 How does class loading work in Spring Boot fat JARs and with DevTools? What is "jar hell"?
- A **Spring Boot executable JAR** contains `BOOT-INF/classes` (your code) and `BOOT-INF/lib/*.jar` (nested dependencies). The **`JarLauncher`** creates a special class loader (Boot's launched loader) that can read **nested JARs** and then starts your `main`. Because there's a single app per JVM, **class loader leaks across redeploys don't occur in production** — but **plugin frameworks, hot-reload and tests** can create loaders.
- **DevTools restart:** uses **two class loaders** — a **base** loader (3rd-party JARs, unchanging) and a **restart** loader (your changing classes). Quick restarts, but can cause `ClassCastException` when a library caches classes across loaders, and Metaspace churn in long dev sessions.
- **Jar hell:** the same library at **different versions** on the classpath → the first one found wins → `NoSuchMethodError`, `ClassCastException`, wrong behaviour. **Fix:** use the **BOM/dependency management** (`spring-boot-dependencies`), `mvn dependency:tree`, **exclude** conflicting transitive deps, enforce with **maven-enforcer** (`dependencyConvergence`), shade/relocate if truly needed.

---

### Q71. 🟡 When are classes unloaded, and how does that relate to Metaspace?
**In one line:** A class can be unloaded only when **its ClassLoader becomes unreachable** (no references to the loader, any of its classes, or any instances/`Class` objects/ThreadLocals/static refs pointing into it) **and a GC cycle processes it**.
- **Application/bootstrap classes are never unloaded** in normal apps (their loaders live forever).
- Unloading frees **Metaspace** (class metadata, methods, constant pools).
- **Dynamic classes** (CGLIB proxies, lambdas' hidden classes, Groovy scripts, JSP compilation, bytecode-generating ORMs) are unloaded **with their loader** — an app that creates a **new class loader per request/script** without releasing it leaks Metaspace.
- Trigger: Metaspace reaching `MetaspaceSize` threshold triggers a GC that can unload; if nothing is unloadable → growth until `MaxMetaspaceSize` → `OutOfMemoryError: Metaspace`.
**Diagnose:** `jcmd <pid> VM.metaspace`, `jcmd <pid> VM.classloaders`, `jstat -gc` (MU/CCSU), JFR class-loading events, MAT (`ClassLoader` instances count).

---

### Q72. 🟡 What is the Java Memory Model (happens-before, `volatile`) and why does it matter for memory visibility?
**In one line:** The **Java Memory Model (JMM)** defines **when one thread's writes become visible to another** and which **reorderings** the compiler/CPU may do. (Not the same as "JVM memory areas"!)

**Key rule — happens-before:** if action A **happens-before** B, then A's effects are visible to B. Sources of happens-before: **`synchronized`** (unlock → lock), **`volatile`** (write → read), **`Thread.start()/join()`**, `final` field publication, `java.util.concurrent` classes.
```java
class Worker {
    private boolean stop = false;                // ❌ not volatile → the loop thread may NEVER see stop = true
    void run()  { while (!stop) { /* work */ } }
    void halt() { stop = true; }
}
private volatile boolean stop = false;           // ✅ guarantees visibility (and ordering) across threads
```
- `volatile` gives **visibility + ordering**, **not atomicity**: `volatile int count; count++` is still a race → use `AtomicInteger`/`synchronized`/`LongAdder`.
- Each CPU has caches/registers; without happens-before edges, threads can see **stale values**.
**Interview tie-in:** memory leaks and visibility bugs are different problems — but both come from **references and threads**; mention **safe publication** and **immutability** as the simplest cure.

---

### Q73. 🟡 How do virtual threads affect JVM memory?
- A **virtual thread's stack** is stored **on the heap** as small **stack chunk objects** that grow/shrink with actual call depth — so you can have **hundreds of thousands/millions** of them (vs ~1 MB native stack per platform thread).
- **Heap pressure:** many **blocked virtual threads** keep their **local variables and call chains alive** (a million parked tasks holding big objects = a million retained graphs) → watch live-set size and GC.
- **`ThreadLocal`** per virtual thread × millions = lots of memory → prefer **`ScopedValue`**/explicit parameters; avoid caching heavy objects in `ThreadLocal`s.
- **Pinning:** blocking while holding a `synchronized` monitor (or in native frames) **pins** the carrier thread (improved in JDK 24 for `synchronized`); diagnose with JFR (`jdk.VirtualThreadPinned`).
- **Resource limits** still apply: DB pool size, downstream rate limits — virtual threads don't remove those bottlenecks.
- Thread dumps: `jcmd <pid> Thread.dump_to_file -format=json file.json` shows virtual threads.

---

### Q74. ⭐🟡 What are the different `OutOfMemoryError` types, what do they mean, and how do you fix each?
| Message | Meaning | Typical cause | First actions |
|---------|---------|---------------|---------------|
| **`Java heap space`** | Heap can't satisfy an allocation | Leak, too small heap, huge request/data set | Heap dump (MAT), check heap-after-GC trend, bound data, then size |
| **`GC overhead limit exceeded`** | Almost all time in GC, little reclaimed (Parallel/Serial) | Heap full of live data | Same as above; don't disable the limit |
| **`Metaspace`** | Class metadata space exhausted | Class loader leak, dynamic class generation | `VM.classloaders`, class histogram, cap Metaspace, fix redeploy/proxy generation |
| **`Compressed class space`** | The compressed class pointer region is full | Extreme class counts | Raise `-XX:CompressedClassSpaceSize` (rare) + find class explosion |
| **`Direct buffer memory`** | Exceeded `MaxDirectMemorySize` | NIO/Netty buffer leak, huge direct allocations | Fix `release()`/lifecycle, size direct memory, Netty leak detector |
| **`unable to create native thread`** | OS refused a new thread | Too many threads, `ulimit -u`/pids limit, native memory exhausted | Thread dump, bound pools, check limits (cgroup `pids.max`) |
| **`Requested array size exceeds VM limit`** | Array > ~2³¹ elements | Bad size calculation/huge `byte[]` | Chunk/stream the data |
| **`Out of swap space` / OS "Killed"** *(not a Java exception)* | OS/container OOM-killer terminated the process | RSS > limit (native + heap) | `kubectl describe pod` (OOMKilled/137), NMT, budget memory |
| **`StackOverflowError`** *(separate)* | Call stack exhausted | Infinite/deep recursion | Fix recursion, raise `-Xss` only with evidence |
**Best practice:** always run with `-XX:+HeapDumpOnOutOfMemoryError` and `-XX:+ExitOnOutOfMemoryError` and **alert on restarts**.

[⬆ Back to top](#-on-this-page) &nbsp;|&nbsp; [← JVM Tuning for Throughput & Latency](#6-jvm-tuning-for-throughput--latency) &nbsp;|&nbsp; Next: [Production Scenarios & Wrap-up →](#8-production-scenarios--wrap-up)

---

## 8. Production Scenarios & Wrap-up

### Q75. ⭐🔴 Scenario: "Heap usage grows steadily and the service hits OutOfMemoryError after 2–3 days." What do you do?
**Step 1 — confirm it's a leak:** plot **heap-after-GC** for several days. A **rising floor** = leak (not just a busy sawtooth). Check **other areas** (Metaspace, threads, RSS) so you don't chase the wrong one.
**Step 2 — find the growing class (cheap):** two `GC.class_histogram` snapshots 30 min apart:
```
 num   #instances   #bytes   class name
   1:   4,812,330   231 MB   [B                       (byte[])        ← growing
   2:   2,100,114   100 MB   com.app.model.SessionData ← growing fast  ← suspect
```
**Step 3 — find the holder:** capture a **heap dump** from a drained replica (or use the **OOM dump**), open in **MAT** → *Leak Suspects* → *Dominator tree* → **Path to GC roots (exclude weak refs)**.
```
SessionData … ◄ ConcurrentHashMap$Node ◄ ConcurrentHashMap ◄ static SessionRegistry.ACTIVE (GC ROOT)
```
**Step 4 — map to code:** `SessionRegistry.ACTIVE.put(id, data)` on login, but `remove(id)` is never called on logout/timeouts.
**Step 5 — fix:** bounded cache with TTL (`Caffeine.expireAfterAccess(30m).maximumSize(50_000)`), remove on session end (listener), add metrics for entry count.
**Step 6 — verify & prevent:** run a **soak test**, confirm a **flat heap-after-GC floor**; add alerts (heap-after-GC > 80%), a regression/load test, and a code-review checklist item ("every static/long-lived collection must be bounded").
**Interim mitigation:** scheduled rolling restart + temporarily larger heap while the fix ships — *document it as debt*.
**Follow-up:** *"What if you can't take a heap dump (too big/PII)?"* → JFR **Old Object Sample** with path-to-root, histogram diffs, **async-profiler allocation profile**, or reproduce in staging with a smaller heap.

---

### Q76. ⭐🔴 Scenario: "Our pod is OOMKilled (exit 137) but the Java heap never reached `-Xmx` and there's no OutOfMemoryError." Why?
**Cause:** the **process memory (RSS)** exceeded the **container limit**, and the kernel's OOM killer terminated it. Heap is only **part** of RSS.
**Typical numbers:** limit **2 GiB**, `-Xmx1536m` (75%) + Metaspace 150 MB + code cache 60 MB + **300 threads × 1 MB = 300 MB** + direct buffers 200 MB + GC/JVM internals 150 MB ≈ **2.4 GiB** → killed.
**Investigate:**
```bash
kubectl describe pod <pod>              # Last State: Terminated, Reason: OOMKilled, Exit Code: 137
jcmd <pid> VM.native_memory summary     # needs -XX:NativeMemoryTracking=summary
jcmd <pid> VM.flags | grep -E "MaxHeap|Metaspace|DirectMemory"
# watch container_memory_working_set_bytes vs limit; compare with jvm.memory.used by pool
```
**Fixes:**
- Lower **`MaxRAMPercentage` (e.g., 60–70%)** or raise the **limit**.
- **Cap** the other regions: `MaxMetaspaceSize`, `MaxDirectMemorySize`, thread pools, `-Xss`.
- Find the **growing native area** with **NMT diff** (threads? Metaspace? direct buffers?).
- For allocator fragmentation: `MALLOC_ARENA_MAX=2` or **jemalloc**.
- Make the failure explicit: caps → Java-level OOM with a stack trace instead of a silent kill.
**Interview tip:** *"Heap ≠ process memory. I budget **heap + Metaspace + stacks + direct + code cache + GC + libc** against the container limit."*

---

### Q77. ⭐🔴 Scenario: "p99 latency spikes to 1–2 seconds every few minutes; average latency is fine." How do you investigate?
**Hypotheses to test (in this order):**
1. **GC pauses** — correlate spikes with `jvm.gc.pause` / GC log timestamps. A `Pause Full` of 1.5 s, or `to-space exhausted`, matches exactly.
2. **Safepoint delays** — `-Xlog:safepoint`: long **time-to-safepoint** (a thread in a long loop/native call).
3. **CPU throttling** — `container_cpu_cfs_throttled_seconds_total` rising → the kernel froze threads (CPU limit too tight).
4. **Swap/page faults**, noisy neighbour, disk I/O (GC log on slow disk).
5. **Not the JVM** — DB slow query, downstream dependency, lock contention (thread dumps), connection pool exhaustion, a **scheduled job** at the same interval.
**Typical findings & fixes:**
| Finding | Fix |
|---------|-----|
| Periodic **Full GC** (humongous allocations, small heap, premature promotion) | Larger heap/headroom, reduce huge arrays, fix leak, tune IHOP |
| G1 young pauses 400–800 ms (huge live set/remembered sets) | Lower live data, adjust pause goal, more cores, or move to **ZGC** |
| `System.gc()` every hour (RMI/library) | Find the caller, `-XX:+ExplicitGCInvokesConcurrent` or fix source |
| Throttled CPU | Raise/remove CPU **limit**, set **requests** appropriately |
| Safepoint outliers | Find the long-running native/loop; upgrade JDK; avoid heap dumps during peaks |
**Measure the change:** compare **p99/p99.9 and max pause** before/after under the same load; keep **GC logs** at INFO.

---

### Q78. 🟡 Scenario: "`OutOfMemoryError: Metaspace` appears after a few redeployments of our WAR on Tomcat." What's happening?
**Diagnosis:** a **class loader leak** — the old webapp's `WebappClassLoader` is still reachable, so all its classes stay in Metaspace; each redeploy stacks another copy.
**Check:** `jcmd <pid> VM.classloaders`, MAT → histogram of `WebappClassLoader` instances; Tomcat log lines such as *"created a ThreadLocal with key of type…"*, *"failed to stop thread"*, *"registered the JDBC driver … but failed to unregister it"*.
**Common culprits & fixes:** threads/executors/timers not stopped in `contextDestroyed`; **ThreadLocal** values left on container threads (`remove()`); JDBC driver in the app (`DriverManager.deregisterDriver`) or move the driver to the container `lib`; static references from shared libs; MBeans/shutdown hooks; caches keyed by app classes.
**Pragmatic production advice:** avoid hot redeploys — **restart the JVM per release** (immutable deployments/containers). Set `-XX:MaxMetaspaceSize` so the failure is explicit.

---

### Q79. 🔴 Scenario: "G1 does a Full GC every few minutes. Heap is 8 GB and the live set is only ~2 GB." Why, and how do you fix it?
**Likely causes (check the GC log):**
- **Humongous allocations** (big arrays/`byte[]`/large JSON strings ≥ half a region) → premature concurrent cycles and **fragmentation** → Full GC. *Log hint:* `G1 Humongous Allocation`.
- **Concurrent marking starts too late** (high allocation rate): *"to-space exhausted"* / *Evacuation Failure* → Full GC. *Fix:* lower **IHOP** (e.g., `-XX:InitiatingHeapOccupancyPercent=35`), raise `-XX:G1ReservePercent`, add heap.
- **Premature promotion** filling Old with short-lived data (large temporary collections held across requests).
- **Metaspace threshold** Full GCs (`Pause Full (Metadata GC Threshold)`): raise `MetaspaceSize`.
- **`System.gc()`** (`Pause Full (System.gc())`).
- Forced young size (`-Xmn`) breaking G1's adaptation.
**Process:** read **GC cause** per Full GC → fix the **specific** trigger; reduce huge allocations (stream/chunk), `-XX:G1HeapRegionSize=16m` if many 8–16 MB arrays, remove `-Xmn`, ensure headroom. Re-test. If the app genuinely needs very low pauses with big allocations → evaluate **ZGC**.

---

### Q80. 🟡 Scenario: "After a JDK upgrade / traffic growth, CPU is high and throughput dropped; GC logs show constant young GCs." What do you check?
- **Allocation rate** jumped (new code path, bigger payloads, logging, JSON changes) → compute MB/s from GC logs/JFR; find top allocation sites (JFR/async-profiler).
- **Ergonomics changed:** new default GC (Serial vs G1 depending on CPU/RAM), different **young sizing**, container CPU count → verify `jcmd <pid> VM.flags`.
- **Heap too small** after the container limit change → high GC frequency; **live set grew** (cache growth).
- **GC thread count vs CPU limit** (too many GC threads on a throttled pod).
- **Concurrent GC choice** (ZGC/Shenandoah) consuming extra CPU on a tight CPU quota.
- **JIT warm-up** period (CPU spike at startup is normal).
**Fix pattern:** compare **before/after** with the same load test; pin the **JDK/GC flags** in the baseline; address the largest allocation or live-set change; re-tune heap/pause goal; avoid reflexively adding flags.

---

### Q81. 🟡 Scenario: "A product cache keeps filling the heap. Redesign it safely."
**Problems with a naive cache:** unbounded size, no expiry, high-cardinality keys, large values, no metrics, stampedes, per-instance duplication.
**Design:**
```java
@Bean
CacheManager cacheManager() {
    CaffeineCacheManager m = new CaffeineCacheManager("products");
    m.setCaffeine(Caffeine.newBuilder()
        .maximumWeight(200_000_000)                                   // bound by size in bytes, not just entries
        .weigher((String k, Product v) -> v.estimatedSizeBytes())
        .expireAfterWrite(Duration.ofMinutes(15))
        .refreshAfterWrite(Duration.ofMinutes(5))                     // async refresh, avoids stampede
        .recordStats());
    return m;
}
```
**Add:** metrics (hit ratio, evictions, size), **key normalization** (bounded cardinality), store **DTOs/ids not entity graphs**, consider **Redis/distributed cache** for large or shared data, **negative caching** with short TTL, and a **load test** at max cardinality. Alerting: cache size and heap-after-GC.

---

### Q82. 🟡 Scenario: "A nightly batch job loading millions of rows fails with OutOfMemoryError." How do you fix it?
**Root cause:** loading everything into memory (`findAll()`, `List<Row>`), or a **persistence context** that never clears.
**Fix strategy:**
1. **Stream/chunk:** page or cursor (`fetchSize`, `Stream`, keyset pagination); process **500–5,000 rows** at a time.
2. **Release memory:** `em.flush(); em.clear();` per chunk; `StatelessSession`; don't accumulate results in a growing list — write out as you go.
3. Use **Spring Batch** (chunk-oriented, restartable) with a bounded chunk size.
4. **Projections/primitive arrays** instead of heavy entity graphs; avoid `String` duplication.
5. Choose **Parallel GC** + fixed heap sized to a **chunk's** working set (not the whole dataset); monitor with GC logs/JFR.
6. Make the job **idempotent/restartable** (checkpoints).
```java
try (Stream<Order> s = repo.streamAll()) {                      // @QueryHints fetchSize=1000, readOnly tx
    s.forEach(o -> { writer.write(map(o)); if (++n % 1000 == 0) { em.flush(); em.clear(); } });
}
```

---

### Q83. 🟡 Scenario: "`OutOfMemoryError: unable to create native thread`." What does it mean and what do you do?
**Meaning:** the OS refused to create another **platform thread** — not necessarily a heap problem.
**Causes:** **thread explosion** (unbounded `newCachedThreadPool`, a thread per request/task, scheduler/connector threads leaking), **per-user process/pid limits** (`ulimit -u`, cgroup `pids.max`), **native memory exhausted** (each thread reserves a stack), too-large `-Xss`.
**Diagnose:** thread dump (count, names — `pool-N-thread-M` growth), `jstat`/metrics `jvm.threads.live`, `cat /proc/<pid>/status | grep Threads`, `ulimit -a`, container `pids` limit, NMT "Thread" category.
**Fix:** **bounded pools** with queues and rejection policy; reuse executors (don't create per request); lower `-Xss` only if safe; raise OS/cgroup limits if legitimate; consider **virtual threads** for I/O-bound concurrency (with downstream limits in place); fix the code that spawns threads.

---

### Q84. ⭐🟡 Scenario: "Choose JVM settings for three services: (a) a payments API with p99 < 30 ms, (b) a typical CRUD microservice, (c) a nightly ETL job."
| | **(a) Payments API (ultra low latency)** | **(b) CRUD microservice** | **(c) Nightly ETL** |
|---|-------------------------------------------|---------------------------|---------------------|
| **GC** | **ZGC** (or Shenandoah on OpenJDK build) | **G1 (default)** | **Parallel** |
| **Heap** | 8–16 GB, `-Xms = -Xmx`, `AlwaysPreTouch`, headroom 2× live set | 1–4 GB via `MaxRAMPercentage=70` | Large fixed heap sized to the **chunk working set** |
| **CPU** | Generous (concurrent GC threads), **no tight limits** | 1–2 cores | All cores during GC |
| **Key tuning** | Avoid allocation spikes & humongous objects; JIT warm-up before traffic | Default pause goal 100–200 ms; bounded pools | Maximise throughput; pauses irrelevant |
| **Diagnostics** | GC logs, JFR continuous, pause alerts | GC logs, OOM dump, metrics | GC logs, per-run stats |
| **Pitfall** | Hidden CPU cost of concurrent GC; allocation stalls | Over-tuning flags | Memory leaks across chunks |
**Interview line:** *"Different service profiles, different GC — I choose by SLO and verify with load tests."*

---

### Q85. ⭐🟢 Explain JVM memory management and tuning in 60 seconds (project-style answer).
> "The JVM allocates objects on the **heap** — young generation for short-lived objects, old for survivors — keeps method frames on **thread stacks**, class metadata in **Metaspace**, and there's also native memory for threads, the code cache and direct buffers, so **process memory is more than the heap**. The **garbage collector** frees objects that are **unreachable from GC roots**; leaks are objects that are still reachable but useless — typically **unbounded caches, ThreadLocals in pools, listeners, class loader leaks or unclosed resources**.
> I diagnose with **GC logs and heap-after-GC trends**, **jcmd/jstat**, **JFR** (including Old Object Sample), **heap dumps in MAT** (dominator tree + path to GC roots), NMT for native memory, and thread dumps. I default to **G1**, move to **ZGC/Shenandoah** when tail latency or heap size demands it, size the heap from the **live set** with container headroom, avoid forced young sizes, cap Metaspace/direct memory, and fix **allocation hot spots first**. In production I always enable GC logging, **heap dump on OOM with exit**, continuous JFR and alerts on heap-after-GC, GC time and RSS vs container limit."

[⬆ Back to top](#-on-this-page)

---

## ✅ Last-minute cheat sheet

| Topic | One-liner to remember |
|-------|----------------------|
| Heap / Stack / Metaspace | Objects / frames & locals / class metadata (native) |
| Process memory | Heap + Metaspace + stacks + code cache + direct + GC + libc |
| Reachability | GC roots (stack locals, statics, threads, JNI, class loaders) → live; else garbage |
| Leak definition | Reachable but never used again |
| Generational hypothesis | Most objects die young → cheap young GC |
| Full GC | Whole heap, STW — a red flag on modern collectors |
| STW | All app threads paused at a safepoint (pause = TTSP + GC work) |
| G1 | Regions, pause goal (200 ms), young + mixed, humongous ≥ ½ region |
| ZGC | Concurrent, colored pointers + load barriers, sub-ms pauses, generational (default 23+) |
| Shenandoah | Concurrent compaction, forwarding pointers, OpenJDK builds |
| Parallel / Serial | Throughput batch / tiny containers |
| Default GC | Java 8 Parallel; 9+ G1 (Serial on < 2 CPU / ~1.8 GB) |
| Leak causes | Static/unbounded caches, listeners, ThreadLocals, class loaders, resources, sessions, queues, high-cardinality tags |
| Leak vs normal | Heap **after GC** floor rising |
| Heap dump | `jcmd <pid> GC.heap_dump` + `HeapDumpOnOutOfMemoryError`; sensitive & STW |
| MAT | Leak suspects → dominator tree → path to GC roots (exclude weak refs) |
| Shallow vs retained | Object itself / everything freed if it dies |
| JFR | Low-overhead, continuous in prod; Old Object Sample finds leaks |
| NMT | `jcmd VM.native_memory summary.diff` for non-heap growth |
| OOMKilled (137) | RSS > container limit — heap ≠ process |
| Heap sizing | ≈ 3–4× live set; 60–75% of container; `Xms = Xmx` |
| Don't | `-Xmn` with G1, `System.gc()`, giant flag blobs, > 32 GB heap casually |
| ClassLoader | Bootstrap → Platform → App → custom; parent-first; identity = name + loader |
| Class errors | CNFE (dynamic), NCDFE (runtime missing/init failed), CCE (two loaders), NoSuchMethodError (jar hell) |
| Class unloading | Only when its loader is unreachable |
| Metaspace OOM | Class loader leak / dynamic classes |
| JMM | happens-before; `volatile` = visibility not atomicity |

## 🎤 How to answer in an interview (template)
1. **One-line definition** (what it is).
2. **Explain with an analogy** (hotel/housekeeping, library, traffic cop).
3. **Small example** (code, log line, command).
4. **Trap / failure mode** (leak, Full GC, OOMKilled, wrong loader).
5. **What you do in production:** metrics, tools (GC logs, JFR, MAT), safe capture, fix, verify, prevent.
*Follow-up pattern:* **symptom → hypothesis → evidence (tool) → fix → verification**.

## 📚 References
- Oracle — *HotSpot Virtual Machine Garbage Collection Tuning Guide* (Java 21/25)
- OpenJDK JEPs — **JEP 248** (G1 default), **JEP 333/377** (ZGC), **JEP 439** (Generational ZGC), **JEP 474/490** (ZGC generational default / non-generational removed), **JEP 379** (Shenandoah production), **JEP 363** (CMS removed), **JEP 450/519** (compact object headers)
- Oracle — *Java Flight Recorder* & *JDK Mission Control* documentation; `jcmd`, `jstat`, `jfr` tool guides
- Eclipse **MAT** documentation (Leak Suspects, dominator tree, OQL) · **VisualVM** (visualvm.github.io)
- Java Language Specification & JVM Specification (class loading, JMM chapters)
- Scott Oaks, *Java Performance* (O'Reilly) · Aleksey Shipilёv, *JVM Anatomy Quarks* · Spring Boot docs (Actuator metrics, container images)
- Related pages in this series: `spring-boot-production.md`, `hibernate.md`, `spring-data-jpa.md`, `spring-boot-microservices-kafka.md`
