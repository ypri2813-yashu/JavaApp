import type { LessonItem } from '../types/ide';

export const CURRICULUM_PART_1: LessonItem[] = [
  // ================= LEVEL 1: JAVA FOUNDATIONS =================
  {
    id: 'l1-variables',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Java Foundations',
    order: 1,
    title: 'Variables & Data Types',
    subtitle: 'Store typed values in memory',
    xp: 50,
    estimatedMinutes: 8,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Strong Typing in Java',
    conceptExplanation:
      'In Java, every variable must declare the exact kind of data it holds before you store anything in it: int for whole numbers, double for decimals, boolean for true/false, and String for text.',
    whyItMatters:
      'Backend APIs receive user profiles, prices, and flags. Declaring strict types prevents a text string from accidentally being treated like a number in your database.',
    analogy:
      'Think of labeled storage boxes in a warehouse: a box labeled "Fragile Glass" only accepts glass items, so the shipping crew never crushes it with bricks.',
    taskDescription:
      'Inside Main.java, declare a String variable `serviceName` set to `"Student API"`, an int `port` set to `8080`, and a boolean `active` set to `true`. Print them in the exact format shown below.',
    expectedOutput: 'Service: Student API\nPort: 8080\nActive: true',
    hints: [
      'Use `String serviceName = "Student API";` with double quotes for text.',
      'Use `int port = 8080;` and `boolean active = true;` without quotes.',
      'Print each line with `System.out.println("Service: " + serviceName);`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        // TODO: Declare serviceName (String), port (int), and active (boolean)
        
        // TODO: Print Service, Port, and Active lines
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Prints service name and port',
        description: 'Output includes Service: Student API and Port: 8080',
        type: 'stdout',
        expectedContains: ['Service: Student API', 'Port: 8080'],
      },
      {
        id: 'tc-2',
        name: 'Prints active boolean flag',
        description: 'Output includes Active: true',
        type: 'stdout',
        hidden: true,
        expectedContains: ['Active: true'],
      },
    ],
    quiz: {
      question: 'Which Java data type stores a decimal price like 19.99?',
      options: ['int', 'double', 'boolean', 'char'],
      correctIndex: 1,
      explanation: 'double stores floating-point decimal numbers, while int only holds whole numbers.',
    },
  },
  {
    id: 'l1-operators-conditions',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Java Foundations',
    order: 2,
    title: 'Operators & Conditions',
    subtitle: 'Branch logic with if / else',
    xp: 60,
    estimatedMinutes: 10,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Decision Making with Operators & if/else',
    conceptExplanation:
      'Operators (+, -, *, /, %, >=, ==, &&) compute and compare values. Conditional statements (if / else if / else) let your backend choose different responses depending on the data.',
    whyItMatters:
      'Every REST endpoint validates rules—for example, checking whether an HTTP status is 200 OK or whether a user has enough balance before confirming an order.',
    analogy:
      'An airport security gate checks two conditions: valid boarding pass AND matching ID. Only when both are true does the gate open.',
    taskDescription:
      'Given `int statusCode = 201;` and `boolean hasBody = true;`, write an if/else condition: if `statusCode >= 200 && statusCode < 300 && hasBody`, print `"Request Succeeded"`. Otherwise print `"Request Failed"`.',
    expectedOutput: 'Request Succeeded',
    hints: [
      'Combine conditions with the logical AND operator `&&`.',
      'Write `if (statusCode >= 200 && statusCode < 300 && hasBody) { ... }`.',
      'Inside the `else` block, call `System.out.println("Request Failed");`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        int statusCode = 201;
        boolean hasBody = true;

        // TODO: Check if statusCode is between 200 and 299 AND hasBody is true
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Evaluates 2xx status with body as success',
        description: 'Prints Request Succeeded',
        type: 'stdout',
        expectedContains: ['Request Succeeded'],
      },
    ],
    quiz: {
      question: 'Which operator checks if two primitive integers are equal in Java?',
      options: ['=', '==', '===', 'equals'],
      correctIndex: 1,
      explanation: 'Single = assigns a value, while == compares two primitive values for equality.',
    },
  },
  {
    id: 'l1-loops-arrays',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Java Foundations',
    order: 3,
    title: 'Loops & Arrays',
    subtitle: 'Iterate over fixed-size collections',
    xp: 70,
    estimatedMinutes: 10,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Arrays and for Loops',
    conceptExplanation:
      'An array stores multiple values of the same type in contiguous memory (`int[] scores = {90, 82, 95};`). A `for` loop repeats a block of code for each element.',
    whyItMatters:
      'Backends constantly process batches of IDs, calculate totals across cart items, or scan records.',
    analogy:
      'An array is an egg carton with numbered slots (starting at index 0), and a loop is inspecting each egg one slot at a time.',
    taskDescription:
      'Iterate through `int[] scores = {80, 92, 75, 88};` using a loop, calculate their sum, and print `"Total: 335"` and `"Average: 83"`.',
    expectedOutput: 'Total: 335\nAverage: 83',
    hints: [
      'Initialize `int total = 0;` before the loop.',
      'Use `for (int i = 0; i < scores.length; i++) { total += scores[i]; }` or an enhanced loop `for (int s : scores)`.',
      'Divide `total / scores.length` for integer average (335 / 4 = 83).',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        int[] scores = {80, 92, 75, 88};
        int total = 0;

        // TODO: Sum all elements in scores using a loop

        // TODO: Print Total and Average
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Computes array sum',
        description: 'Prints Total: 335',
        type: 'stdout',
        expectedContains: ['Total: 335'],
      },
      {
        id: 'tc-2',
        name: 'Computes integer average',
        description: 'Prints Average: 83',
        type: 'stdout',
        hidden: true,
        expectedContains: ['Average: 83'],
      },
    ],
    quiz: {
      question: 'What is the index of the last element in an array of length 4?',
      options: ['4', '3', '1', '0'],
      correctIndex: 1,
      explanation: 'Java arrays are zero-indexed, so valid indices for length 4 are 0, 1, 2, and 3.',
    },
  },
  {
    id: 'l1-methods-strings-input',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Java Foundations',
    order: 4,
    title: 'Methods, Strings & User Input',
    subtitle: 'Reusable functions and Scanner input',
    xp: 80,
    estimatedMinutes: 12,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Methods, String Normalization & Scanner',
    conceptExplanation:
      'Methods group reusable logic with inputs (parameters) and a return value. Strings have built-in methods like `.trim()` and `.toLowerCase()`. `Scanner(System.in)` reads user input lines.',
    whyItMatters:
      'When a user registers with `"  Maya@Example.COM  "`, backend helper methods clean and normalize the email before saving it.',
    analogy:
      'A method is like a coffee espresso machine: pass in beans and water (parameters), press brew, and it always returns a fresh shot (return value).',
    taskDescription:
      'Complete `normalizeEmail(String raw)` so it trims whitespace and converts to lowercase. In `main`, read one line from `Scanner`, pass it to `normalizeEmail`, and print `"Normalized: " + result`.',
    expectedOutput: 'Normalized: maya@javalab.dev',
    hints: [
      'Inside `normalizeEmail`, return `raw.trim().toLowerCase();`.',
      'Read input with `String input = scanner.nextLine();`.',
      'Call `String clean = normalizeEmail(input);` and print `"Normalized: " + clean`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `import java.util.Scanner;

public class Main {
    public static String normalizeEmail(String raw) {
        // TODO: Trim spaces and convert to lowercase
        return "";
    }

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        String input = scanner.hasNextLine() ? scanner.nextLine() : "  Maya@JavaLab.DEV  ";
        // TODO: Call normalizeEmail and print "Normalized: <result>"
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Normalizes default input',
        description: 'Trims and lowercases Maya@JavaLab.DEV',
        type: 'stdout',
        expectedContains: ['Normalized: maya@javalab.dev'],
      },
      {
        id: 'tc-2',
        name: 'Normalizes custom stdin input',
        description: 'Handles arbitrary user input via Scanner',
        type: 'stdout',
        hidden: true,
        stdin: '   Alex.K@Domain.ORG   ',
        expectedContains: ['Normalized: alex.k@domain.org'],
      },
    ],
    quiz: {
      question: 'Why should we compare two Strings in Java using .equals() instead of ==?',
      options: [
        '== checks memory reference, .equals() compares characters',
        '== only works on booleans',
        '.equals() converts Strings to lowercase automatically',
        'Java does not allow == on any variable',
      ],
      correctIndex: 0,
      explanation: '== compares object references in memory, whereas .equals() compares the actual text content.',
    },
  },

  // ================= LEVEL 2: OBJECT-ORIENTED PROGRAMMING =================
  {
    id: 'l2-classes-constructors',
    levelId: 'level-2',
    levelNumber: 2,
    levelTitle: 'Object-Oriented Programming',
    order: 1,
    title: 'Classes, Objects & Constructors',
    subtitle: 'Model domain entities in Java',
    xp: 90,
    estimatedMinutes: 12,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Blueprints (Classes) and Instances (Objects)',
    conceptExplanation:
      'A class defines the fields and behavior of a concept (like `Student`). A constructor initializes a new object with `new Student(...)`, and `this.field` distinguishes the object field from the parameter.',
    whyItMatters:
      'Every Spring Boot JSON payload (`{"name": "Liam", "major": "CS"}`) is automatically deserialized into a Java class instance.',
    analogy:
      'A class is an architectural house blueprint; each object created with `new` is an actual physical house built from that blueprint.',
    taskDescription:
      'In `Student.java`, add fields `name` and `major`, a constructor `public Student(String name, String major)`, and `getSummary()` returning `name + " (" + major + ")"`. Create a Student in `Main.java` and print its summary.',
    expectedOutput: 'Elena (Computer Science)',
    hints: [
      'In Student.java: `private String name;` and `private String major;`',
      'Inside the constructor: `this.name = name; this.major = major;`',
      'In Main.java: `Student s = new Student("Elena", "Computer Science"); System.out.println(s.getSummary());`',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Student.java',
        name: 'Student.java',
        language: 'java',
        content: `public class Student {
    // TODO: Add private String name and major fields

    // TODO: Add constructor public Student(String name, String major)

    public String getSummary() {
        // TODO: Return name + " (" + major + ")"
        return "";
    }
}
`,
      },
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        // TODO: Create Student("Elena", "Computer Science") and print getSummary()
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Creates Student via constructor and prints summary',
        description: 'Prints Elena (Computer Science)',
        type: 'stdout',
        expectedContains: ['Elena (Computer Science)'],
      },
    ],
    quiz: {
      question: 'What is the purpose of the `this` keyword inside a constructor?',
      options: [
        'It stops the program',
        'It refers to the current object instance being constructed',
        'It makes a field static',
        'It deletes previous objects',
      ],
      correctIndex: 1,
      explanation: '`this.name = name` assigns the constructor parameter `name` into the current object field `name`.',
    },
  },
  {
    id: 'l2-encapsulation-inheritance',
    levelId: 'level-2',
    levelNumber: 2,
    levelTitle: 'Object-Oriented Programming',
    order: 2,
    title: 'Encapsulation & Inheritance',
    subtitle: 'Protect state and share behavior',
    xp: 100,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Private Fields, Getters/Setters & extends',
    conceptExplanation:
      'Encapsulation hides internal fields with `private` and exposes validated getters/setters. Inheritance (`extends`) lets a child class reuse fields and methods from a parent class.',
    whyItMatters:
      'Spring Boot models use getters/setters for JSON serialization, and domain models share common fields (like `id` and `createdAt`) via base classes.',
    analogy:
      'A car dashboard encapsulates the engine: you press the accelerator pedal (public setter) rather than manually injecting fuel into cylinders.',
    taskDescription:
      'In `User.java`, protect `email` with a getter/setter that rejects blank emails. In `AdminUser.java`, extend `User` and add `role = "ADMIN"`. Print `"elena@javalab.dev | ADMIN"` from `Main.java`.',
    expectedOutput: 'elena@javalab.dev | ADMIN',
    hints: [
      'In `setEmail(String email)`, only assign `this.email = email;` if `email != null && !email.isBlank()`.',
      'In `AdminUser.java`, declare `public class AdminUser extends User`.',
      'In `Main.java`, instantiate `AdminUser`, call `setEmail("elena@javalab.dev")`, and print `admin.getEmail() + " | " + admin.getRole()`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'User.java',
        name: 'User.java',
        language: 'java',
        content: `public class User {
    private String email = "unknown@javalab.dev";

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        // TODO: Only update this.email if email is not null and not blank
        
    }
}
`,
      },
      {
        path: 'AdminUser.java',
        name: 'AdminUser.java',
        language: 'java',
        content: `// TODO: Make AdminUser extend User
public class AdminUser {
    private String role = "ADMIN";

    public String getRole() {
        return role;
    }
}
`,
      },
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        AdminUser admin = new AdminUser();
        // TODO: Set email to "elena@javalab.dev" and print "email | role"
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Inherits User methods and prints email + role',
        description: 'Prints elena@javalab.dev | ADMIN',
        type: 'stdout',
        expectedContains: ['elena@javalab.dev | ADMIN'],
      },
    ],
    quiz: {
      question: 'Which keyword makes a Java class inherit from another class?',
      options: ['implements', 'extends', 'inherits', 'super'],
      correctIndex: 1,
      explanation: '`extends` inherits from a parent class; `implements` is used for interfaces.',
    },
  },
  {
    id: 'l2-polymorphism-interfaces',
    levelId: 'level-2',
    levelNumber: 2,
    levelTitle: 'Object-Oriented Programming',
    order: 3,
    title: 'Polymorphism, Abstraction & Interfaces',
    subtitle: 'Design flexible backend contracts',
    xp: 110,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Programming to an Interface',
    conceptExplanation:
      'An `interface` defines a contract of methods without implementation. Different classes can implement that interface in their own way (polymorphism), allowing your service code to swap implementations effortlessly.',
    whyItMatters:
      'Spring Boot Dependency Injection is built entirely on interfaces! For example, `StudentRepository extends JpaRepository` lets Spring swap an in-memory store for MySQL without changing your Controller.',
    analogy:
      'A standard USB-C port is an interface: whether you plug in a charger, SSD, or monitor, the laptop interacts through the same contract.',
    taskDescription:
      'Implement `PaymentProcessor` in `StripeProcessor.java` so `process(double amount)` returns `"Charged $" + amount + " via Stripe"`. Call it through the `PaymentProcessor` type in `Main.java`.',
    expectedOutput: 'Charged $49.5 via Stripe',
    hints: [
      'In `StripeProcessor.java`, write `public class StripeProcessor implements PaymentProcessor`.',
      'Implement `public String process(double amount) { return "Charged $" + amount + " via Stripe"; }`.',
      'In `Main.java`, write `PaymentProcessor processor = new StripeProcessor(); System.out.println(processor.process(49.5));`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'PaymentProcessor.java',
        name: 'PaymentProcessor.java',
        language: 'java',
        content: `public interface PaymentProcessor {
    String process(double amount);
}
`,
      },
      {
        path: 'StripeProcessor.java',
        name: 'StripeProcessor.java',
        language: 'java',
        content: `// TODO: Implement PaymentProcessor
public class StripeProcessor {
    
}
`,
      },
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        // TODO: Create StripeProcessor and print processor.process(49.5)
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Executes polymorphic PaymentProcessor',
        description: 'Prints Charged $49.5 via Stripe',
        type: 'stdout',
        expectedContains: ['Charged $49.5 via Stripe'],
      },
    ],
    quiz: {
      question: 'Why does Spring Boot encourage injecting interfaces like NotificationService?',
      options: [
        'Interfaces run faster than classes',
        'You can swap real email senders for test doubles without rewriting controllers',
        'Java forbids calling methods on concrete classes',
        'Interfaces automatically create SQL tables',
      ],
      correctIndex: 1,
      explanation: 'Programming to interfaces decouples callers from concrete implementations, making testing and swapping providers clean.',
    },
  },

  // ================= LEVEL 3: INTERMEDIATE JAVA =================
  {
    id: 'l3-collections-list-map-set',
    levelId: 'level-3',
    levelNumber: 3,
    levelTitle: 'Intermediate Java',
    order: 1,
    title: 'Collections: ArrayList, HashMap & HashSet',
    subtitle: 'In-memory data structures for APIs',
    xp: 110,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Dynamic Lists, Key-Value Maps & Unique Sets',
    conceptExplanation:
      '`ArrayList<T>` grows dynamically as items are added. `HashMap<K, V>` looks up values by key in O(1) time. `HashSet<T>` automatically deduplicates items.',
    whyItMatters:
      'Before connecting a database, REST APIs store entities in `ArrayList` or `HashMap<Long, Student>` and deduplicate tags with `HashSet`.',
    analogy:
      'ArrayList is a numbered waiting line, HashMap is a coat-check ticket counter (give ticket ID, get your coat instantly), and HashSet is a guest list that rejects duplicate names.',
    taskDescription:
      'Create a `HashMap<String, Integer>` named `stock`, put `"Keyboard" -> 12` and `"Mouse" -> 25`, and a `HashSet<String>` of unique tags (`"java"`, `"spring"`, `"java"`). Print `"Keyboard stock: 12"` and `"Unique tags: 2"`.',
    expectedOutput: 'Keyboard stock: 12\nUnique tags: 2',
    hints: [
      'Use `Map<String, Integer> stock = new HashMap<>();` and `stock.put("Keyboard", 12);`.',
      'Use `Set<String> tags = new HashSet<>();` and call `tags.add(...)` three times.',
      'Print `"Keyboard stock: " + stock.get("Keyboard")` and `"Unique tags: " + tags.size()`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        // TODO: Create HashMap<String, Integer> stock with Keyboard=12, Mouse=25

        // TODO: Create HashSet<String> tags and add "java", "spring", "java"

        // TODO: Print Keyboard stock and Unique tags count
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Reads value from HashMap',
        description: 'Prints Keyboard stock: 12',
        type: 'stdout',
        expectedContains: ['Keyboard stock: 12'],
      },
      {
        id: 'tc-2',
        name: 'Deduplicates items in HashSet',
        description: 'Prints Unique tags: 2',
        type: 'stdout',
        hidden: true,
        expectedContains: ['Unique tags: 2'],
      },
    ],
    quiz: {
      question: 'Which collection guarantees there will never be duplicate entries?',
      options: ['ArrayList', 'HashMap values', 'HashSet', 'LinkedList'],
      correctIndex: 2,
      explanation: 'HashSet enforces uniqueness and ignores duplicate additions.',
    },
  },
  {
    id: 'l3-exceptions-files',
    levelId: 'level-3',
    levelNumber: 3,
    levelTitle: 'Intermediate Java',
    order: 2,
    title: 'Exception Handling & File I/O',
    subtitle: 'Graceful error recovery and persistence',
    xp: 120,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'try / catch / throw and Safe File Access',
    conceptExplanation:
      'Exceptions signal unexpected errors at runtime. `try/catch` lets you recover cleanly instead of crashing the server, while `throw new IllegalArgumentException(...)` rejects invalid input.',
    whyItMatters:
      'When a client requests `/students/999` that does not exist, throwing a domain exception lets Spring Boot return HTTP 404 instead of crashing.',
    analogy:
      'A `try/catch` block is a safety net beneath a trapeze: if a step slips, you catch it cleanly and guide the user rather than shutting down the circus.',
    taskDescription:
      'Inside `divide(int a, int b)`, throw `IllegalArgumentException("Cannot divide by zero")` if `b == 0`. In `main`, wrap `divide(10, 0)` in `try/catch`, print `"Caught: " + e.getMessage()`, and write `"OK"` to `Files.writeString(Path.of("status.txt"), "OK")` then read it back.',
    expectedOutput: 'Caught: Cannot divide by zero\nFile status: OK',
    hints: [
      'Check `if (b == 0) { throw new IllegalArgumentException("Cannot divide by zero"); }`.',
      'In `catch (Exception e)`, print `"Caught: " + e.getMessage()`.',
      'Use `Files.writeString(Path.of("status.txt"), "OK");` and `String content = Files.readString(Path.of("status.txt"));`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `import java.nio.file.*;

public class Main {
    public static int divide(int a, int b) {
        // TODO: Throw IllegalArgumentException if b == 0
        return a / b;
    }

    public static void main(String[] args) {
        // TODO: Catch exception from divide(10, 0) and print "Caught: " + e.getMessage()

        // TODO: Write "OK" to status.txt and read it back
        
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Throws and catches division by zero',
        description: 'Prints Caught: Cannot divide by zero',
        type: 'stdout',
        expectedContains: ['Caught: Cannot divide by zero'],
      },
      {
        id: 'tc-2',
        name: 'Writes and reads file content',
        description: 'Prints File status: OK',
        type: 'stdout',
        hidden: true,
        expectedContains: ['File status: OK'],
      },
    ],
    quiz: {
      question: 'Which block always runs whether an exception was thrown or not?',
      options: ['catch', 'throw', 'finally', 'else'],
      correctIndex: 2,
      explanation: 'A `finally` block executes after `try` and `catch` regardless of whether an exception occurred.',
    },
  },
  {
    id: 'l3-generics-lambdas-streams',
    levelId: 'level-3',
    levelNumber: 3,
    levelTitle: 'Intermediate Java',
    order: 3,
    title: 'Generics, Lambdas & Streams',
    subtitle: 'Modern functional data pipelines',
    xp: 130,
    estimatedMinutes: 15,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Declarative Data Filtering with Streams',
    conceptExplanation:
      'Generics (`List<String>`) keep collections type-safe. Lambda expressions (`n -> n > 10`) pass concise functions inline. Java Streams let you `.filter()`, `.map()`, and `.collect()` data in clean pipelines.',
    whyItMatters:
      'In Spring Boot services, you frequently transform database entities into response DTOs using `.stream().filter(...).map(...).collect(Collectors.toList())`.',
    analogy:
      'A Stream is a factory assembly line: raw parts enter, one station filters out defects, the next polishes them, and the final box collects the finished goods.',
    taskDescription:
      'Given `List<Integer> prices = Arrays.asList(12, 45, 8, 60, 25);`, use `.stream()` to keep prices `>= 20`, double each price? No—keep prices `>= 20`, sort them ascending, and collect into a list. Print `"Filtered: " + result`.',
    expectedOutput: 'Filtered: [25, 45, 60]',
    hints: [
      'Start with `prices.stream()`.',
      'Chain `.filter(p -> p >= 20).sorted().collect(Collectors.toList())`.',
      'Print `"Filtered: " + result`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> prices = Arrays.asList(12, 45, 8, 60, 25);

        // TODO: Filter prices >= 20, sort them, and collect to a List
        List<Integer> result = new ArrayList<>();

        System.out.println("Filtered: " + result);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Filters and sorts with Java Stream',
        description: 'Prints Filtered: [25, 45, 60]',
        type: 'stdout',
        expectedContains: ['Filtered: [25, 45, 60]'],
      },
    ],
    quiz: {
      question: 'Which Stream operation transforms each element into a new value (like Entity to DTO)?',
      options: ['.filter()', '.map()', '.count()', '.anyMatch()'],
      correctIndex: 1,
      explanation: '.map() applies a transformation function to every element in the stream.',
    },
  },
];
