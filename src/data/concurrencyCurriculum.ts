import type { LessonItem } from '../types/ide';

export const CONCURRENCY_LESSONS: LessonItem[] = [
  {
    id: 'c1-threads-runnable',
    levelId: 'concurrency',
    levelNumber: 9,
    levelTitle: 'Multithreading & Concurrency',
    order: 1,
    title: 'Threads & Runnable: Two Jobs at Once',
    subtitle: 'Run slow background tasks without freezing your main app',
    xp: 120,
    estimatedMinutes: 10,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Running Tasks Side-by-Side with Thread & Runnable',
    conceptExplanation:
      'Normally, Java runs code one line after another on one worker called the `main` thread. If you create a `Runnable` task and start a `Thread`, a second worker runs that task at the same time—so your app does not freeze while waiting!',
    whyItMatters:
      'When 1,000 users click a button on your Spring Boot server, Java handles each user on a thread so one slow file upload does not block everyone else.',
    analogy:
      'One chef chopping salad, boiling pasta, and baking bread one after another takes forever. Hiring a second chef (`Thread`) lets the salad get prepped while the pasta cooks!',
    codeWalkthrough: [
      {
        snippet: 'Runnable emailTask = () -> { ... };',
        useLabel: 'Write the job',
        whatItDoes: 'Packages a piece of work into a reusable `Runnable` task (a job with no return value).',
        whyNeeded: 'Separates *what* work needs to be done from *which* worker thread runs it.',
      },
      {
        snippet: 'Thread worker = new Thread(emailTask, "EmailWorker");',
        useLabel: 'Assign a worker',
        whatItDoes: 'Creates a new thread named `"EmailWorker"` ready to run `emailTask`.',
        whyNeeded: 'Gives the job its own background worker instead of using `main`.',
      },
      {
        snippet: 'worker.start();\nworker.join();',
        useLabel: 'Launch & wait safely',
        whatItDoes: '`.start()` launches the new thread; `.join()` tells `main` to wait until the worker finishes.',
        whyNeeded: 'Always call `.start()`, not `.run()`—calling `.run()` directly skips creating a new thread!',
      },
    ],
    taskDescription:
      'In `Main.java`: (1) Create a `Runnable emailTask` that prints `"Worker [" + Thread.currentThread().getName() + "] sending welcome email"`. (2) Create `Thread worker = new Thread(emailTask, "EmailWorker");`. (3) Call `worker.start();`, then `worker.join();`, and finally print `"Main finished!"`.',
    expectedOutput:
      'Worker [EmailWorker] sending welcome email\nMain finished!',
    hints: [
      'Write: `Runnable emailTask = () -> System.out.println("Worker [" + Thread.currentThread().getName() + "] sending welcome email");`',
      'Create the thread: `Thread worker = new Thread(emailTask, "EmailWorker");`',
      'Start and wait: `worker.start(); worker.join();` then print `"Main finished!"`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) throws Exception {
        // TODO: Create Runnable emailTask that prints:
        // "Worker [" + Thread.currentThread().getName() + "] sending welcome email"

        // TODO: Create Thread worker = new Thread(emailTask, "EmailWorker");

        // TODO: Call worker.start(), worker.join(), then print "Main finished!"
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Runs task on named EmailWorker thread',
        description: 'Prints Worker [EmailWorker] sending welcome email',
        type: 'stdout',
        expectedContains: ['Worker [EmailWorker] sending welcome email'],
      },
      {
        id: 'tc-2',
        name: 'Waits with join() before main finishes',
        description: 'Prints Main finished!',
        type: 'stdout',
        hidden: true,
        expectedContains: ['Main finished!'],
      },
    ],
    quiz: {
      question: 'What happens if you call worker.run() instead of worker.start()?',
      options: [
        'It runs faster on 4 CPU cores',
        'It runs on the current main thread without starting a new worker thread',
        'Java throws a compile error',
        'It automatically calls join() for you',
      ],
      correctIndex: 1,
      explanation: 'Calling .run() directly just calls a normal method on the same thread. Always call .start() to launch a new thread.',
    },
  },
  {
    id: 'c2-thread-safety-synchronized-atomic',
    levelId: 'concurrency',
    levelNumber: 9,
    levelTitle: 'Multithreading & Concurrency',
    order: 2,
    title: 'Thread Safety: synchronized & AtomicInteger',
    subtitle: 'Stop two threads from breaking shared counters',
    xp: 130,
    estimatedMinutes: 12,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Preventing Race Conditions Simply',
    conceptExplanation:
      'When two threads update the same variable at once (like `count++`), one thread can overwrite the other and lose an update. That bug is a **race condition**. You have two easy fixes: put `synchronized` on a method so only one thread enters at a time, or use `AtomicInteger`, which updates safely in one unbreakable step.',
    whyItMatters:
      'Think of two shoppers buying the last concert ticket in the exact same millisecond—without thread safety, you accidentally sell the same seat twice!',
    analogy:
      '`synchronized` is a single-person room with a door lock: person B waits until person A steps out. `AtomicInteger` is a mechanical turnstile that clicks once per person and never skips a count.',
    codeWalkthrough: [
      {
        snippet: 'private AtomicInteger sold = new AtomicInteger(0);',
        useLabel: 'Thread-safe counter',
        whatItDoes: 'Stores an integer inside an atomic box built for safe multi-thread updates.',
        whyNeeded: 'Plain `int count++` has 3 hidden steps (read, add 1, write back) that two threads can mix up.',
      },
      {
        snippet: 'sold.incrementAndGet()',
        useLabel: 'Safe +1 update',
        whatItDoes: 'Adds 1 and returns the new number in one unbreakable operation.',
        whyNeeded: 'Guarantees zero lost ticket counts even when dozens of threads call it together.',
      },
      {
        snippet: 'public synchronized void reserveLog(String msg)',
        useLabel: 'One thread at a time',
        whatItDoes: 'Locks the method so a second thread waits until the first finishes.',
        whyNeeded: 'Great when you need to update two related things together safely.',
      },
    ],
    taskDescription:
      'In `TicketCounter.java`, `sold` is an `AtomicInteger`. Finish `bookTicket()` to call `return sold.incrementAndGet();` and `getSold()` to return `sold.get()`. In `Main.java`, start `t1` and `t2` (each booking 50 tickets), call `.join()` on both, and print `"Total tickets sold: " + counter.getSold()`.',
    expectedOutput: 'Total tickets sold: 100',
    hints: [
      'In `TicketCounter.bookTicket()`: `return sold.incrementAndGet();`',
      'In `TicketCounter.getSold()`: `return sold.get();`',
      'In `Main.java`: `t1.start(); t2.start(); t1.join(); t2.join();` then `System.out.println("Total tickets sold: " + counter.getSold());`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'TicketCounter.java',
        name: 'TicketCounter.java',
        language: 'java',
        content: `import java.util.concurrent.atomic.AtomicInteger;

public class TicketCounter {
    private AtomicInteger sold = new AtomicInteger(0);

    public synchronized int bookTicket() {
        // TODO: Increment sold safely and return the updated count
        return 0;
    }

    public int getSold() {
        // TODO: Return current sold count
        return 0;
    }
}
`,
      },
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) throws Exception {
        TicketCounter counter = new TicketCounter();

        Runnable buyerJob = () -> {
            for (int i = 0; i < 50; i++) {
                counter.bookTicket();
            }
        };

        Thread t1 = new Thread(buyerJob);
        Thread t2 = new Thread(buyerJob);

        // TODO: Start t1 and t2, join both, and print "Total tickets sold: " + counter.getSold()
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Counts all 100 concurrent bookings safely',
        description: 'Prints Total tickets sold: 100',
        type: 'stdout',
        expectedContains: ['Total tickets sold: 100'],
      },
    ],
    quiz: {
      question: 'Which class gives you a thread-safe counter with .incrementAndGet() without writing a synchronized lock?',
      options: ['ArrayList', 'AtomicInteger', 'StringBuilder', 'TreeMap'],
      correctIndex: 1,
      explanation: 'AtomicInteger performs read-add-write as a single atomic step so concurrent threads never lose updates.',
    },
  },
  {
    id: 'c3-executors-future-concurrent',
    levelId: 'concurrency',
    levelNumber: 9,
    levelTitle: 'Multithreading & Concurrency',
    order: 3,
    title: 'Thread Pools, CompletableFuture & ConcurrentHashMap',
    subtitle: 'Modern Java concurrency without managing threads by hand',
    xp: 140,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Using Modern Concurrency Tools',
    conceptExplanation:
      'Making a brand-new `Thread` for every small task wastes memory. Modern Java gives you three clean tools:\n1) **`ExecutorService`**: A reusable pool of worker threads (`Executors.newFixedThreadPool(2)`).\n2) **`CompletableFuture`**: Runs work in the background and lets you chain `.thenApply(...)` on the answer, then `.join()` to read it.\n3) **`ConcurrentHashMap`**: A thread-safe `HashMap` that multiple threads can safely read and write at once.',
    whyItMatters:
      'In real Spring Boot apps, `ExecutorService` powers `@Async` background jobs, `CompletableFuture` calls two slow APIs at once, and `ConcurrentHashMap` stores live in-memory caches.',
    analogy:
      'Instead of hiring and firing a new delivery driver for every single pizza (`new Thread`), a restaurant keeps a steady team of drivers (`ExecutorService`) ready to grab orders from the counter.',
    codeWalkthrough: [
      {
        snippet: 'ExecutorService pool = Executors.newFixedThreadPool(2);',
        useLabel: 'Reusable worker team',
        whatItDoes: 'Creates a pool of 2 worker threads ready to run tasks one after another.',
        whyNeeded: 'Prevents crashing your server by limiting how many threads run at once.',
      },
      {
        snippet: 'CompletableFuture.supplyAsync(() -> "Order #42", pool).thenApply(id -> id + " Packed")',
        useLabel: 'Chain async results',
        whatItDoes: 'Computes `"Order #42"` on the pool, then automatically transforms it into `"Order #42 Packed"`.',
        whyNeeded: 'Lets you build clean step-by-step async pipelines without nested callbacks.',
      },
      {
        snippet: 'Map<String, Integer> cache = new ConcurrentHashMap<>();',
        useLabel: 'Thread-safe cache',
        whatItDoes: 'Works just like `HashMap`, but safely handles concurrent `.put()` and `.get()` calls.',
        whyNeeded: 'A plain `HashMap` can break or lose data when updated by multiple threads at once.',
      },
    ],
    taskDescription:
      'In `Main.java`: (1) Create `ExecutorService pool = Executors.newFixedThreadPool(2);`. (2) Use `CompletableFuture.supplyAsync(() -> "Order #42", pool).thenApply(s -> s + " Packed")` and print `"Async result: " + future.join()`. (3) Store `"activeUsers" -> 5` in a `ConcurrentHashMap<String, Integer>` and print `"Cache activeUsers: " + cache.get("activeUsers")`. (4) Call `pool.shutdown();`.',
    expectedOutput: 'Async result: Order #42 Packed\nCache activeUsers: 5',
    hints: [
      'Write: `CompletableFuture<String> future = CompletableFuture.supplyAsync(() -> "Order #42", pool).thenApply(s -> s + " Packed");`',
      'Print `System.out.println("Async result: " + future.join());`.',
      'Create `ConcurrentHashMap<String, Integer> cache = new ConcurrentHashMap<>();`, call `cache.put("activeUsers", 5);`, print it, and call `pool.shutdown();`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `import java.util.concurrent.*;

public class Main {
    public static void main(String[] args) {
        ExecutorService pool = Executors.newFixedThreadPool(2);

        // TODO: Build CompletableFuture that produces "Order #42" and appends " Packed"

        // TODO: Print "Async result: " + future.join()

        // TODO: Create ConcurrentHashMap<String, Integer>, put("activeUsers", 5), and print it

        pool.shutdown();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Chains CompletableFuture on ExecutorService pool',
        description: 'Prints Async result: Order #42 Packed',
        type: 'stdout',
        expectedContains: ['Async result: Order #42 Packed'],
      },
      {
        id: 'tc-2',
        name: 'Stores and reads value in ConcurrentHashMap',
        description: 'Prints Cache activeUsers: 5',
        type: 'stdout',
        hidden: true,
        expectedContains: ['Cache activeUsers: 5'],
      },
    ],
    quiz: {
      question: 'Why should you call pool.shutdown() when finished with an ExecutorService?',
      options: [
        'It deletes all saved HashMap data',
        'It stops idle worker threads cleanly so the program can exit and free memory',
        'It converts CompletableFuture into ArrayList',
        'It makes single-core CPUs run slower',
      ],
      correctIndex: 1,
      explanation: 'Thread pool workers stay alive waiting for tasks until you call shutdown().',
    },
  },
];
