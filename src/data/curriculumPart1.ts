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
    subtitle: 'Save names, numbers, and yes/no values',
    xp: 50,
    estimatedMinutes: 8,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'What is a Variable?',
    conceptExplanation:
      'A variable is a named box in your computer memory that holds a value. In Java, you tell the computer what kind of thing goes inside the box before you use it: String for words, int for whole numbers, double for decimals, and boolean for true or false.',
    whyItMatters:
      'When someone signs up on a website, your backend saves their name (String), age (int), and whether their account is active (boolean). Naming the right type stops mistakes like adding a word to a number.',
    analogy:
      'Think of labeled kitchen jars: one jar says "Sugar" and another says "Salt". You never mix them up because the label tells you what fits inside.',
    codeWalkthrough: [
      {
        snippet: 'String serviceName = "Student API";',
        useLabel: 'Text values',
        whatItDoes: 'Creates a box named serviceName and stores words inside double quotes.',
        whyNeeded: 'Without quotes or the word String, Java will not know this is text.',
      },
      {
        snippet: 'int port = 8080;',
        useLabel: 'Whole numbers',
        whatItDoes: 'Saves the whole number 8080 inside a box named port.',
        whyNeeded: 'You need int so you can do math or set server port numbers cleanly.',
      },
      {
        snippet: 'boolean active = true;',
        useLabel: 'True or False flags',
        whatItDoes: 'Stores a simple yes (true) or no (false) answer.',
        whyNeeded: 'Helps your app check things like "is the user logged in?" or "is the server running?".',
      },
    ],
    taskDescription:
      'In Main.java, make three variables: `String serviceName = "Student API";`, `int port = 8080;`, and `boolean active = true;`. Then print all three lines as shown below.',
    expectedOutput: 'Service: Student API\nPort: 8080\nActive: true',
    hints: [
      'Start with `String serviceName = "Student API";` using double quotes.',
      'Add `int port = 8080;` and `boolean active = true;` without quotes.',
      'Print each line using `System.out.println("Service: " + serviceName);`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Main.java',
        name: 'Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        // TODO: Create serviceName (String), port (int), and active (boolean)
        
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
      question: 'Which type should you use to store a price like 19.99?',
      options: ['int', 'double', 'boolean', 'char'],
      correctIndex: 1,
      explanation: 'double holds numbers with decimal points like 19.99, while int only holds whole numbers.',
    },
  },
  {
    id: 'l1-operators-conditions',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Java Foundations',
    order: 2,
    title: 'Operators & Conditions',
    subtitle: 'Make decisions with if and else',
    xp: 60,
    estimatedMinutes: 10,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Choosing What Runs Next with if / else',
    conceptExplanation:
      'Operators like ==, >=, <, and && let you compare values. An if / else block checks a rule: if the rule is true, one block runs; otherwise, the else block runs.',
    whyItMatters:
      'Your backend uses if/else constantly—for example, checking if a password matches or if a web request succeeded.',
    analogy:
      'Think of a door lock: IF you have the right key AND the door is unlocked, you walk in. ELSE you stay outside.',
    codeWalkthrough: [
      {
        snippet: 'if (statusCode >= 200 && statusCode < 300)',
        useLabel: 'Check two rules together',
        whatItDoes: 'Uses && (AND) to make sure statusCode is from 200 up to 299.',
        whyNeeded: 'If you only checked >= 200, error codes like 404 or 500 would wrongly count as success.',
      },
      {
        snippet: 'else { System.out.println("Request Failed"); }',
        useLabel: 'Backup plan',
        whatItDoes: 'Runs only when the if check turns out false.',
        whyNeeded: 'Gives users a clear message when something goes wrong instead of doing nothing.',
      },
    ],
    taskDescription:
      'Using `statusCode` and `hasBody`, write an `if / else`: if `statusCode >= 200 && statusCode < 300 && hasBody`, print `"Request Succeeded"`. Otherwise print `"Request Failed"`.',
    expectedOutput: 'Request Succeeded',
    hints: [
      'Join all three checks using `&&`.',
      'Write `if (statusCode >= 200 && statusCode < 300 && hasBody) { ... }`.',
      'In `else`, write `System.out.println("Request Failed");`.',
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

        // TODO: Check if statusCode is 200..299 AND hasBody is true
        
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
      question: 'Which sign checks if two whole numbers are equal in Java?',
      options: ['=', '==', '===', 'equals'],
      correctIndex: 1,
      explanation: 'A single = puts a value into a box. Double == compares two values to see if they match.',
    },
  },
  {
    id: 'l1-loops-arrays',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Java Foundations',
    order: 3,
    title: 'Loops & Arrays',
    subtitle: 'Work through lists of items quickly',
    xp: 70,
    estimatedMinutes: 10,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Arrays and Repeating Loops',
    conceptExplanation:
      'An array holds many values of the same type together, like `int[] scores = {80, 92, 75, 88};`. A `for` loop walks through each item one by one so you do not repeat code.',
    whyItMatters:
      'Backends loop through lists all the time—like adding up prices in a shopping cart or sending emails to every student.',
    analogy:
      'An array is a row of numbered lockers, and a loop is a teacher checking each locker from first to last.',
    codeWalkthrough: [
      {
        snippet: 'int[] scores = {80, 92, 75, 88};',
        useLabel: 'Group of values',
        whatItDoes: 'Creates a fixed list holding 4 whole numbers in one variable.',
        whyNeeded: 'Instead of making score1, score2, score3, score4, one array keeps them tidy.',
      },
      {
        snippet: 'for (int s : scores) { total += s; }',
        useLabel: 'Visit every item',
        whatItDoes: 'Picks each number `s` from `scores` and adds it to `total`.',
        whyNeeded: 'Works automatically whether the list has 4 numbers or 4,000 numbers.',
      },
    ],
    taskDescription:
      'Loop over `scores`, add every score into `total`, and print `"Total: 335"` and `"Average: 83"`.',
    expectedOutput: 'Total: 335\nAverage: 83',
    hints: [
      'Use `for (int s : scores) { total += s; }`.',
      'Divide `total / scores.length` to get the average.',
      'Print `"Total: " + total` and `"Average: " + (total / scores.length)`.',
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

        // TODO: Add every score to total using a loop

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
      question: 'If an array has 4 items, what number is the last slot?',
      options: ['4', '3', '1', '0'],
      correctIndex: 1,
      explanation: 'Java starts counting slots from 0 (0, 1, 2, 3), so the 4th item is at index 3.',
    },
  },
  {
    id: 'l1-methods-strings-input',
    levelId: 'level-1',
    levelNumber: 1,
    levelTitle: 'Java Foundations',
    order: 4,
    title: 'Methods, Strings & User Input',
    subtitle: 'Clean user text and write reusable helpers',
    xp: 80,
    estimatedMinutes: 12,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Reusable Methods & Text Cleaning',
    conceptExplanation:
      'A method is a mini-machine you write once and call whenever you need it. String tools like `.trim()` remove extra spaces, and `.toLowerCase()` makes letters lowercase. `Scanner` reads text typed by a user.',
    whyItMatters:
      'Users often type extra spaces or capital letters in email boxes (`"  Maya@Site.COM "`). Your backend cleans that text before saving it.',
    analogy:
      'A method is like a blender: put fruit in (input), press start, and get a smoothie back (return value).',
    codeWalkthrough: [
      {
        snippet: 'public static String normalizeEmail(String raw)',
        useLabel: 'Reusable helper method',
        whatItDoes: 'Takes a messy String called `raw` and promises to give back a clean `String`.',
        whyNeeded: 'Lets you clean emails in one place instead of copying the same code everywhere.',
      },
      {
        snippet: 'return raw.trim().toLowerCase();',
        useLabel: 'Clean and return text',
        whatItDoes: 'Removes spaces at both ends with `.trim()`, then changes all letters to lowercase.',
        whyNeeded: 'Without cleaning, "Maya@Site.com" and "maya@site.com" would look like two different users.',
      },
    ],
    taskDescription:
      'Finish `normalizeEmail(String raw)` so it trims spaces and converts to lowercase. In `main`, pass `input` to `normalizeEmail` and print `"Normalized: " + clean`.',
    expectedOutput: 'Normalized: maya@javalab.dev',
    hints: [
      'Inside `normalizeEmail`, write `return raw.trim().toLowerCase();`.',
      'In `main`, write `String clean = normalizeEmail(input);`.',
      'Print `System.out.println("Normalized: " + clean);`.',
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
        // TODO: Remove extra spaces and make lowercase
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
      question: 'Why do we use .equals() instead of == to compare two Strings in Java?',
      options: [
        '== checks if two boxes are the exact same object in memory; .equals() checks the actual letters',
        '== only works on true/false values',
        '.equals() automatically fixes spelling',
        'Java does not allow == anywhere',
      ],
      correctIndex: 0,
      explanation: 'Always use `.equals()` for Strings so Java compares the actual text inside.',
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
    subtitle: 'Create custom data blueprints like Student',
    xp: 90,
    estimatedMinutes: 12,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Blueprints (Classes) and Real Items (Objects)',
    conceptExplanation:
      'A class is a blueprint that describes what data something has (like a Student having a name and major). A constructor runs when you create a new object with `new Student(...)` and fills in its starting values.',
    whyItMatters:
      'When your frontend sends student details to your Spring Boot backend, Java turns that data into a `Student` object automatically.',
    analogy:
      'A class is a cookie cutter shape. Each object you make with `new` is a real cookie made from that shape.',
    whySeparateClass: {
      title: 'Why create a separate Student.java class instead of sending raw JSON?',
      fastApiComparison:
        'In Python FastAPI or JavaScript, you can return a plain dictionary like {"name": "Elena"} without making a class. Java is strict—it wants a blueprint class first.',
      reasons: [
        {
          label: 'Catch spelling mistakes early',
          detail: 'If you write student.getNaem(), Java stops you right away with a red error before the app runs.',
        },
        {
          label: 'Exact shape for every record',
          detail: 'Every Student is guaranteed to have a String name and String major—never random missing keys.',
        },
        {
          label: 'Ready for Spring Boot & MySQL',
          detail: 'Later, this exact same Student class turns straight into JSON responses and MySQL database rows.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: 'public Student(String name, String major)',
        useLabel: 'Constructor setup',
        whatItDoes: 'Runs automatically when someone writes `new Student("Elena", "Computer Science")`.',
        whyNeeded: 'Makes sure every new Student starts with a real name and major instead of empty nulls.',
      },
      {
        snippet: 'this.name = name;',
        useLabel: 'Save into the object',
        whatItDoes: '`this.name` means the field inside this Student object; `name` is the input passed in.',
        whyNeeded: 'Without `this.`, Java gets confused because both names are called `name`.',
      },
    ],
    taskDescription:
      'In `Student.java`, add `private String name;` and `private String major;`, a constructor `public Student(String name, String major)`, and finish `getSummary()` to return `name + " (" + major + ")"`. In `Main.java`, create `"Elena"` studying `"Computer Science"` and print `getSummary()`.',
    expectedOutput: 'Elena (Computer Science)',
    hints: [
      'In Student.java add `private String name;` and `private String major;`.',
      'In the constructor write `this.name = name; this.major = major;`.',
      'In Main.java write `Student s = new Student("Elena", "Computer Science"); System.out.println(s.getSummary());`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Student.java',
        name: 'Student.java',
        language: 'java',
        content: `public class Student {
    // TODO: Add private String name and private String major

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
      question: 'Why do we write `this.name = name;` inside a constructor?',
      options: [
        'It ends the program',
        'It tells Java to save the input into this object’s own field',
        'It prints the name on screen',
        'It deletes old students',
      ],
      correctIndex: 1,
      explanation: '`this.name` points to the object field so it does not clash with the parameter name.',
    },
  },
  {
    id: 'l2-encapsulation-inheritance',
    levelId: 'level-2',
    levelNumber: 2,
    levelTitle: 'Object-Oriented Programming',
    order: 2,
    title: 'Encapsulation & Inheritance',
    subtitle: 'Protect fields and share code between classes',
    xp: 100,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Private Fields (Encapsulation) & Sharing (Inheritance)',
    conceptExplanation:
      'Encapsulation marks fields `private` so outside code must go through safe getter and setter methods. Inheritance (`extends`) lets a child class reuse everything from a parent class.',
    whyItMatters:
      'Spring Boot uses getters and setters to read your objects into JSON, and setters let you block bad values like blank emails.',
    analogy:
      'Your car hides engine wires under the hood (private) and gives you a safe steering wheel and pedal (public methods).',
    codeWalkthrough: [
      {
        snippet: 'private String email;',
        useLabel: 'Hide sensitive fields',
        whatItDoes: 'Stops outside files from changing `email` directly.',
        whyNeeded: 'Forces everyone to use `setEmail(...)` where you can check if the email is valid.',
      },
      {
        snippet: 'public class AdminUser extends User',
        useLabel: 'Reuse parent features',
        whatItDoes: 'Gives `AdminUser` all fields and methods from `User` automatically.',
        whyNeeded: 'Saves you from rewriting `email`, `getEmail`, and `setEmail` all over again.',
      },
    ],
    taskDescription:
      'In `User.java`, update `setEmail` so it only saves `email` when it is not null and not blank. In `AdminUser.java`, make it `extends User`. In `Main.java`, set email to `"elena@javalab.dev"` and print `"elena@javalab.dev | ADMIN"`.',
    expectedOutput: 'elena@javalab.dev | ADMIN',
    hints: [
      'In `setEmail`: `if (email != null && !email.isBlank()) { this.email = email; }`',
      'In `AdminUser.java`: `public class AdminUser extends User`',
      'In `Main.java`: `admin.setEmail("elena@javalab.dev"); System.out.println(admin.getEmail() + " | " + admin.getRole());`',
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
      question: 'Which word makes one class inherit fields and methods from another class?',
      options: ['implements', 'extends', 'inherits', 'super'],
      correctIndex: 1,
      explanation: 'Use `extends` to inherit from a parent class, and `implements` for an interface.',
    },
  },
  {
    id: 'l2-super-keyword',
    levelId: 'level-2',
    levelNumber: 2,
    levelTitle: 'Object-Oriented Programming',
    order: 3,
    title: 'Using super() & super.method()',
    subtitle: 'Reuse parent constructors and parent methods cleanly',
    xp: 105,
    estimatedMinutes: 12,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Two Simple Uses of `super`',
    conceptExplanation:
      'When a child class extends a parent class, `super` lets the child talk directly to its parent. `super(name)` runs the parent constructor first so the parent sets up its fields. `super.describe()` runs the parent method inside an `@Override` method so you can add extra details without repeating code.',
    whyItMatters:
      'In real Spring Boot backends, base classes like `BaseEntity` store `id` and `createdAt`, or `BaseException` stores the error message. Every child class simply calls `super(message)` instead of repeating boilerplate.',
    analogy:
      'Think of a CheeseBurger extending Burger: `super("Beef")` tells the main Burger station to grill the base burger first, and then the CheeseBurger adds cheese on top!',
    codeWalkthrough: [
      {
        snippet: 'super(name);',
        useLabel: 'Run parent constructor',
        whatItDoes: 'Passes `name` up to `Employee(String name)` so the parent saves `this.name`.',
        whyNeeded: 'Must be the very first line in the child constructor so the parent part is ready before the child adds its own fields.',
      },
      {
        snippet: '@Override\npublic String describe() {\n    return super.describe() + " | Dept: " + department;\n}',
        useLabel: 'Extend parent method',
        whatItDoes: 'Calls the parent `describe()` method (`"Employee: Maya"`) and glues `" | Dept: Engineering"` onto the end.',
        whyNeeded: 'Lets you customize a parent method without copy-pasting what the parent already wrote.',
      },
    ],
    taskDescription:
      'In `Manager.java`, finish the constructor by calling `super(name);` on the first line before `this.department = department;`. Then finish `describe()` using `@Override` to return `super.describe() + " | Dept: " + department`. Run `Main.java` to print `"Employee: Maya | Dept: Engineering"`.',
    expectedOutput: 'Employee: Maya | Dept: Engineering',
    hints: [
      'Inside `public Manager(String name, String department)`, write `super(name);` as the first line.',
      'Inside `describe()`, return `super.describe() + " | Dept: " + department;`.',
    ],
    suggestedCommand: 'java Main.java',
    files: [
      {
        path: 'Employee.java',
        name: 'Employee.java',
        language: 'java',
        content: `public class Employee {
    private String name;

    public Employee(String name) {
        this.name = name;
    }

    public String describe() {
        return "Employee: " + name;
    }
}
`,
      },
      {
        path: 'Manager.java',
        name: 'Manager.java',
        language: 'java',
        content: `public class Manager extends Employee {
    private String department;

    public Manager(String name, String department) {
        // TODO: Call super(name); first, then save this.department
        
    }

    @Override
    public String describe() {
        // TODO: Return super.describe() + " | Dept: " + department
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
        Manager m = new Manager("Maya", "Engineering");
        System.out.println(m.describe());
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Uses super(name) and super.describe()',
        description: 'Prints Employee: Maya | Dept: Engineering',
        type: 'stdout',
        expectedContains: ['Employee: Maya | Dept: Engineering'],
      },
    ],
    quiz: {
      question: 'Where must `super(...)` appear when calling a parent constructor?',
      options: [
        'At the very end of the child constructor',
        'As the very first line inside the child constructor',
        'Inside main() only',
        'Anywhere inside any method',
      ],
      correctIndex: 1,
      explanation: 'Java requires `super(...)` to be the very first statement in a child constructor so parent fields are set up first.',
    },
  },
  {
    id: 'l2-polymorphism-interfaces',
    levelId: 'level-2',
    levelNumber: 2,
    levelTitle: 'Object-Oriented Programming',
    order: 4,
    title: 'Polymorphism, Abstraction & Interfaces',
    subtitle: 'Write clean contracts so parts can be swapped',
    xp: 110,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Using Interfaces to Keep Code Flexible',
    conceptExplanation:
      'An `interface` lists the actions a class must have, without writing the actual code yet. Any class that `implements` that interface guarantees those methods exist.',
    whyItMatters:
      'Spring Boot uses interfaces everywhere! For instance, `JpaRepository` is an interface—Spring builds the database code for you behind the scenes.',
    analogy:
      'A wall power socket is an interface: whether you plug in a phone charger or a lamp, both follow the exact same plug shape.',
    codeWalkthrough: [
      {
        snippet: 'public interface PaymentProcessor',
        useLabel: 'Shared rulebook',
        whatItDoes: 'Promises that every payment class will have a `process(double amount)` method.',
        whyNeeded: 'Lets you switch from Stripe to PayPal later without breaking the rest of your app.',
      },
      {
        snippet: 'public class StripeProcessor implements PaymentProcessor',
        useLabel: 'Follow the rulebook',
        whatItDoes: 'Connects `StripeProcessor` to `PaymentProcessor` and fills in the real method.',
        whyNeeded: 'Java checks that you did not forget any required methods.',
      },
    ],
    taskDescription:
      'Make `StripeProcessor` implement `PaymentProcessor` and return `"Charged $" + amount + " via Stripe"` from `process(double amount)`. In `Main.java`, create it and print `processor.process(49.5)`.',
    expectedOutput: 'Charged $49.5 via Stripe',
    hints: [
      'Write `public class StripeProcessor implements PaymentProcessor`.',
      'Inside it add `public String process(double amount) { return "Charged $" + amount + " via Stripe"; }`.',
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
      question: 'Why does Spring Boot encourage interfaces like JpaRepository or NotificationService?',
      options: [
        'Interfaces make the CPU run twice as fast',
        'You can swap real services for test or alternate versions without rewriting your controller',
        'Java bans calling methods on normal classes',
        'Interfaces automatically create HTML pages',
      ],
      correctIndex: 1,
      explanation: 'Interfaces keep your code loosely connected so changing implementations is simple.',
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
    subtitle: 'Store growing lists, fast lookups, and unique items',
    xp: 110,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Choosing the Right Collection',
    conceptExplanation:
      '`ArrayList` is a list that grows as you add items. `HashMap` saves key-and-value pairs so you can look something up instantly by key. `HashSet` keeps only unique items and skips duplicates.',
    whyItMatters:
      'Before adding a database, your backend stores items in `ArrayList` or looks up users by ID in a `HashMap`.',
    analogy:
      'ArrayList is a shopping list, HashMap is a phone book (look up name to get number), and HashSet is a VIP list that never writes the same name twice.',
    codeWalkthrough: [
      {
        snippet: 'Map<String, Integer> stock = new HashMap<>();',
        useLabel: 'Fast key lookup',
        whatItDoes: 'Maps a product name (String) to its quantity (Integer).',
        whyNeeded: 'Finding `"Keyboard"` in a HashMap is instant even with a million products.',
      },
      {
        snippet: 'Set<String> tags = new HashSet<>();',
        useLabel: 'No duplicates allowed',
        whatItDoes: 'Stores unique words—adding `"java"` twice keeps only one `"java"`.',
        whyNeeded: 'Great for categories, tags, or unique email lists.',
      },
    ],
    taskDescription:
      'Make a `HashMap<String, Integer> stock` with `"Keyboard" -> 12` and `"Mouse" -> 25`, plus a `HashSet<String> tags` with `"java"`, `"spring"`, `"java"`. Print `"Keyboard stock: 12"` and `"Unique tags: 2"`.',
    expectedOutput: 'Keyboard stock: 12\nUnique tags: 2',
    hints: [
      'Add items with `stock.put("Keyboard", 12);`.',
      'Add tags with `tags.add("java");`.',
      'Print `stock.get("Keyboard")` and `tags.size()`.',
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
      question: 'Which Java collection automatically removes duplicate items?',
      options: ['ArrayList', 'HashMap values', 'HashSet', 'LinkedList'],
      correctIndex: 2,
      explanation: 'HashSet stores only unique items and ignores duplicates.',
    },
  },
  {
    id: 'l3-exceptions-files',
    levelId: 'level-3',
    levelNumber: 3,
    levelTitle: 'Intermediate Java',
    order: 2,
    title: 'Exception Handling & File I/O',
    subtitle: 'Handle errors safely and save files',
    xp: 120,
    estimatedMinutes: 14,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Catching Errors Without Crashing',
    conceptExplanation:
      'When something goes wrong (like dividing by zero), Java throws an exception. Wrapping risky code in `try { ... } catch (Exception e) { ... }` lets you catch the problem nicely instead of crashing your server.',
    whyItMatters:
      'If a user requests a missing ID, catching the error lets your API send a clean 404 message instead of shutting down.',
    analogy:
      'A `try/catch` block is like a safety net under a tightrope walker—if someone slips, the net catches them safely.',
    codeWalkthrough: [
      {
        snippet: 'throw new IllegalArgumentException("Cannot divide by zero");',
        useLabel: 'Stop bad inputs early',
        whatItDoes: 'Raises a clear error message when someone passes `b == 0`.',
        whyNeeded: 'Gives the caller a helpful reason instead of a sudden math crash.',
      },
      {
        snippet: 'Files.writeString(Path.of("status.txt"), "OK");',
        useLabel: 'Save text to a file',
        whatItDoes: 'Writes `"OK"` into a file named `status.txt`.',
        whyNeeded: 'Lets programs save logs or settings so they stay saved after closing.',
      },
    ],
    taskDescription:
      'In `divide(a, b)`, throw `IllegalArgumentException("Cannot divide by zero")` if `b == 0`. In `main`, wrap `divide(10, 0)` in `try/catch`, print `"Caught: " + e.getMessage()`, then write `"OK"` to `status.txt`, read it back, and print `"File status: " + content`.',
    expectedOutput: 'Caught: Cannot divide by zero\nFile status: OK',
    hints: [
      'Check `if (b == 0) { throw new IllegalArgumentException("Cannot divide by zero"); }`.',
      'In `catch (Exception e)` print `"Caught: " + e.getMessage()`.',
      'Use `Files.writeString(Path.of("status.txt"), "OK");` and `Files.readString(Path.of("status.txt"))`.',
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
        // TODO: Catch error from divide(10, 0) and print "Caught: " + e.getMessage()

        // TODO: Write "OK" to status.txt, read it back, and print "File status: " + content
        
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
      question: 'Which block runs every time, whether an error happened or not?',
      options: ['catch', 'throw', 'finally', 'else'],
      correctIndex: 2,
      explanation: 'The `finally` block always runs at the end of try/catch.',
    },
  },
  {
    id: 'l3-generics-lambdas-streams',
    levelId: 'level-3',
    levelNumber: 3,
    levelTitle: 'Intermediate Java',
    order: 3,
    title: 'Generics, Lambdas & Streams',
    subtitle: 'Filter and sort lists in one clean chain',
    xp: 130,
    estimatedMinutes: 15,
    mode: 'java',
    previewAppId: 'console',
    conceptTitle: 'Filtering Lists with Lambdas & Streams',
    conceptExplanation:
      'Generics (`List<Integer>`) make sure a list holds only one type. A lambda (`p -> p >= 20`) is a tiny one-line rule. Streams let you `.filter()`, `.sorted()`, and `.collect()` a list cleanly without messy loops.',
    whyItMatters:
      'In Spring Boot APIs, Streams make searching, sorting, and converting database results super short and readable.',
    analogy:
      'A Stream is like a conveyor belt: items move past a filter gate, get lined up in order, and drop into a new box at the end.',
    codeWalkthrough: [
      {
        snippet: '.filter(p -> p >= 20)',
        useLabel: 'Keep matching items',
        whatItDoes: 'Keeps only prices that are 20 or higher and drops smaller ones.',
        whyNeeded: 'Replaces a multi-line `if` inside a `for` loop with one clear rule.',
      },
      {
        snippet: '.sorted().collect(Collectors.toList())',
        useLabel: 'Sort & save to a new list',
        whatItDoes: 'Puts remaining numbers in order from smallest to largest and puts them in a List.',
        whyNeeded: 'Streams do not change your original list—`collect` builds your final answer.',
      },
    ],
    taskDescription:
      'Use `prices.stream()` to keep numbers `>= 20`, sort them ascending, and collect into `result`.',
    expectedOutput: 'Filtered: [25, 45, 60]',
    hints: [
      'Start with `prices.stream()`.',
      'Chain `.filter(p -> p >= 20).sorted().collect(Collectors.toList())`.',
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
      question: 'Which Stream step changes each item into something new?',
      options: ['.filter()', '.map()', '.count()', '.anyMatch()'],
      correctIndex: 1,
      explanation: '.map() transforms every item in the stream into a new value.',
    },
  },
];
