import type { LessonItem } from '../types/ide';

export const CURRICULUM_PART_2: LessonItem[] = [
  // ================= LEVEL 4: BACKEND FOUNDATIONS =================
  {
    id: 'l4-http-rest-json',
    levelId: 'level-4',
    levelNumber: 4,
    levelTitle: 'Backend Foundations',
    order: 1,
    title: 'Client-Server, HTTP & REST APIs',
    subtitle: 'How websites talk to your Java backend',
    xp: 120,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'How Requests, JSON & Status Codes Work',
    conceptExplanation:
      'Your browser (the client) sends an HTTP request to your Java server (the backend). The server runs your method and replies with a status number (like 200 for OK) and JSON data.',
    whyItMatters:
      'Every button click in a modern app—logging in, loading students, saving a task—sends an HTTP request to a backend URL.',
    analogy:
      'The frontend is a customer at a cafe, HTTP is the waiter carrying the order to the kitchen (your Java backend), and JSON is the meal brought back to the table.',
    codeWalkthrough: [
      {
        snippet: '@RestController',
        useLabel: 'Web entry point',
        whatItDoes: 'Tells Spring Boot this class listens for web requests and sends back JSON.',
        whyNeeded: 'Without `@RestController`, Spring ignores this class and returns 404 Not Found.',
      },
      {
        snippet: '@GetMapping("/api/status")',
        useLabel: 'Connect a URL',
        whatItDoes: 'Links the URL `/api/status` to your `getStatus()` method.',
        whyNeeded: 'Tells Spring exactly which Java method should answer when a user opens `/api/status`.',
      },
    ],
    taskDescription:
      'In `StatusController.java`, add `@RestController` above the class and `@GetMapping("/api/status")` above `getStatus()`, returning `Map.of("status", "UP", "protocol", "HTTP/1.1")`. Click Run Backend and test it!',
    expectedOutput: '{\n  "status": "UP",\n  "protocol": "HTTP/1.1"\n}',
    hints: [
      'Put `@RestController` right above `public class StatusController`.',
      'Put `@GetMapping("/api/status")` right above `getStatus()`.',
      'Return `Map.of("status", "UP", "protocol", "HTTP/1.1");`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/StatusController.java',
        name: 'StatusController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

// TODO: Add @RestController here
public class StatusController {

    // TODO: Add @GetMapping("/api/status") and return {"status": "UP", "protocol": "HTTP/1.1"}
    public Map<String, Object> getStatus() {
        return new HashMap<>();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'GET /api/status returns 200 OK',
        description: 'Endpoint responds with HTTP 200 and JSON status UP',
        type: 'http',
        method: 'GET',
        endpoint: '/api/status',
        expectedStatus: 200,
        expectedContains: ['UP', 'HTTP/1.1'],
      },
    ],
    quiz: {
      question: 'Which HTTP number means "New item created successfully"?',
      options: ['200 OK', '201 Created', '400 Bad Request', '404 Not Found'],
      correctIndex: 1,
      explanation: '201 Created means a POST request created a brand new item.',
    },
  },
  {
    id: 'l4-api-testing-methods',
    levelId: 'level-4',
    levelNumber: 4,
    levelTitle: 'Backend Foundations',
    order: 2,
    title: 'HTTP Verbs & API Testing',
    subtitle: 'GET to read, POST to send data',
    xp: 130,
    estimatedMinutes: 14,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Using GET, POST, PUT & DELETE',
    conceptExplanation:
      'REST APIs use clear action words: GET reads data, POST creates new data, PUT updates existing data, and DELETE removes data.',
    whyItMatters:
      'Using the right verb lets one clean URL like `/api/students` handle both reading (GET) and adding (POST).',
    analogy:
      'Think of a notebook: GET reads a page, POST writes a new page, PUT edits a line, and DELETE tears out a page.',
    codeWalkthrough: [
      {
        snippet: '@PostMapping("/api/echo")',
        useLabel: 'Accept incoming data',
        whatItDoes: 'Handles HTTP POST requests sent to `/api/echo`.',
        whyNeeded: 'GET requests do not carry large JSON forms—POST is built for sending new data.',
      },
      {
        snippet: '@RequestBody Map<String, Object> payload',
        useLabel: 'Read JSON from request',
        whatItDoes: 'Unpacks the JSON sent by the browser into a Java `Map` you can read.',
        whyNeeded: 'Without `@RequestBody`, your `payload` parameter stays empty!',
      },
    ],
    taskDescription:
      'Add `@GetMapping("/api/ping")` returning `Map.of("ok", true)` and `@PostMapping("/api/echo")` accepting `@RequestBody Map<String, Object> payload` and returning `payload`.',
    expectedOutput: 'GET /api/ping -> {"ok": true}\nPOST /api/echo -> returns sent JSON',
    hints: [
      'Write `@GetMapping("/api/ping") public Map<String, Object> ping() { return Map.of("ok", true); }`.',
      'Write `@PostMapping("/api/echo") public Map<String, Object> echo(@RequestBody Map<String, Object> payload) { return payload; }`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/EchoController.java',
        name: 'EchoController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
public class EchoController {

    // TODO: Add @GetMapping("/api/ping") returning Map.of("ok", true)

    // TODO: Add @PostMapping("/api/echo") accepting @RequestBody Map<String, Object> payload
    
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'GET /api/ping returns ok: true',
        description: 'Responds 200 OK',
        type: 'http',
        method: 'GET',
        endpoint: '/api/ping',
        expectedStatus: 200,
        expectedJsonMatch: { ok: true },
      },
      {
        id: 'tc-2',
        name: 'POST /api/echo returns submitted JSON',
        description: 'Echoes request payload',
        type: 'http',
        hidden: true,
        method: 'POST',
        endpoint: '/api/echo',
        body: { message: 'Testing REST' },
        expectedStatus: 200,
        expectedContains: ['Testing REST'],
      },
    ],
    quiz: {
      question: 'Which HTTP verb removes an item at /api/students/5?',
      options: ['GET', 'POST', 'DELETE', 'HEAD'],
      correctIndex: 2,
      explanation: 'DELETE is the standard HTTP verb for removing a record.',
    },
  },

  // ================= LEVEL 5: SPRING BOOT =================
  {
    id: 'l5-first-rest-controller',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 1,
    title: 'Your First REST API (@RestController)',
    subtitle: 'Build /api/hello and run Spring Boot',
    xp: 140,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Starting Spring Boot & Returning JSON',
    conceptExplanation:
      '`@SpringBootApplication` starts your whole backend server on port 8080. Inside your controller, `@RestController` tells Spring to turn whatever Java object you return straight into JSON.',
    whyItMatters:
      'Every Spring Boot microservice begins with an Application main class and `@RestController` classes.',
    analogy:
      '`@SpringBootApplication` turns on the building power; `@RestController` opens the front window so visitors can talk to your app.',
    codeWalkthrough: [
      {
        snippet: '@SpringBootApplication',
        useLabel: 'App starter switch',
        whatItDoes: 'Automatically finds all your controllers, services, and starts the web server.',
        whyNeeded: 'Without this, Spring Boot will not scan your files or open port 8080.',
      },
      {
        snippet: '@RestController',
        useLabel: 'JSON API class',
        whatItDoes: 'Marks the class as an API handler that outputs JSON automatically.',
        whyNeeded: 'A plain `@Controller` expects an HTML page name—`@RestController` returns JSON data.',
      },
      {
        snippet: '@GetMapping("/api/hello")',
        useLabel: 'Route GET requests',
        whatItDoes: 'Runs `sayHello()` whenever anyone visits `GET /api/hello`.',
        whyNeeded: 'Connects the web address to your Java code.',
      },
    ],
    taskDescription:
      'In `HelloController.java`, add `@RestController` and `@GetMapping("/api/hello")`, and return `Map.of("message", "Hello, Backend Developer!")`. Click Run Backend and test `/api/hello`.',
    expectedOutput: '{\n  "message": "Hello, Backend Developer!"\n}',
    hints: [
      'Put `@RestController` above `public class HelloController`.',
      'Put `@GetMapping("/api/hello")` above `sayHello()`.',
      'Return `Map.of("message", "Hello, Backend Developer!");`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/Application.java',
        name: 'Application.java',
        language: 'java',
        readOnly: true,
        content: `package com.javalab;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/HelloController.java',
        name: 'HelloController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

// TODO: Add @RestController
public class HelloController {

    // TODO: Add @GetMapping("/api/hello") returning {"message": "Hello, Backend Developer!"}
    public Map<String, String> sayHello() {
        return new HashMap<>();
    }
}
`,
      },
      {
        path: 'pom.xml',
        name: 'pom.xml',
        language: 'xml',
        readOnly: true,
        content: `<project>
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.javalab</groupId>
  <artifactId>hello-spring</artifactId>
  <version>1.0.0</version>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
  </dependencies>
</project>`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'GET /api/hello returns greeting JSON',
        description: 'Returns {"message": "Hello, Backend Developer!"}',
        type: 'http',
        method: 'GET',
        endpoint: '/api/hello',
        expectedStatus: 200,
        expectedJsonMatch: { message: 'Hello, Backend Developer!' },
      },
    ],
    quiz: {
      question: 'Why do we use @RestController instead of @Controller for APIs?',
      options: [
        '@RestController turns returned Java objects into JSON automatically',
        '@RestController connects to MySQL automatically',
        '@Controller cannot accept GET requests',
        '@RestController only works in Light mode',
      ],
      correctIndex: 0,
      explanation: '@RestController automatically converts Java return values into JSON responses.',
    },
  },
  {
    id: 'l5-post-requestbody',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 2,
    title: '@PostMapping & @RequestBody',
    subtitle: 'Save form submissions from the live UI',
    xp: 160,
    estimatedMinutes: 15,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Receiving Form Data with @PostMapping & @RequestBody',
    conceptExplanation:
      'When you click "Register Student" in the form on the right, the browser sends JSON to your backend. `@PostMapping` catches that POST request, and `@RequestBody` fills your `Student` object with the form fields.',
    whyItMatters:
      'Without `@RequestBody`, Spring leaves `student.getName()` as `null` because it does not read the JSON body.',
    analogy:
      '`@RequestBody` is like a mail clerk opening an envelope (JSON) and placing the contents neatly onto your desk (a Java `Student` object).',
    whySeparateClass: {
      title: 'Why create Student.java instead of sending raw JSON directly like FastAPI?',
      fastApiComparison:
        'In FastAPI you can accept a raw `dict` or return `{...}` directly. In Spring Boot, creating a separate `Student.java` class gives your API a strict contract:',
      reasons: [
        {
          label: 'Automatic JSON <-> Java translation',
          detail: 'Spring reads the JSON `{"name": "Maya", "email": "maya@edu.io"}` and fills `Student` fields automatically—no manual `body["name"]` unpacking.',
        },
        {
          label: 'Type safety before running',
          detail: 'If someone sends text where a number (`Long id` or `double gpa`) belongs, Spring rejects it cleanly instead of crashing later.',
        },
        {
          label: 'Autocomplete & fewer bugs',
          detail: 'Typing `student.` shows `getName()`, `getEmail()`, `getMajor()` in your IDE so typos are caught right away.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: '@RequestMapping("/api/students")',
        useLabel: 'Base URL folder',
        whatItDoes: 'Sets `/api/students` as the starting path for every method inside this class.',
        whyNeeded: 'Saves you from typing `"/api/students"` over and over on every method.',
      },
      {
        snippet: '@PostMapping\npublic Student addStudent(@RequestBody Student student)',
        useLabel: 'Create new record',
        whatItDoes: 'Reads the JSON form into `student` so you can save it and send it back.',
        whyNeeded: 'Both `@PostMapping` (right HTTP verb) and `@RequestBody` (read JSON) are required for forms to work.',
      },
    ],
    taskDescription:
      'In `StudentController.java`, add `@PostMapping` above `addStudent` and `@RequestBody` before `Student student`. Give the student an ID (`student.setId(nextId++);`), add it to `students`, and return it. Then test the live form on the right!',
    expectedOutput: 'Submitting the form on the right adds the new student to the list.',
    hints: [
      'Change the method header to `@PostMapping public Student addStudent(@RequestBody Student student)`.',
      'Inside the method: `student.setId(nextId++); students.add(student); return student;`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/Student.java',
        name: 'Student.java',
        language: 'java',
        content: `package com.javalab;

public class Student {
    private Long id;
    private String name;
    private String email;
    private String major;

    public Student() {}

    public Student(Long id, String name, String email, String major) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.major = major;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMajor() { return major; }
    public void setMajor(String major) { this.major = major; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentController.java',
        name: 'StudentController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private List<Student> students = new ArrayList<>();
    private Long nextId = 1L;

    @GetMapping
    public List<Student> getStudents() {
        return students;
    }

    // TODO: Add @PostMapping and @RequestBody Student student
    public Student addStudent(Student student) {
        // TODO: Give student an id, add to students, and return student
        return student;
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'POST /api/students creates a student',
        description: 'Creates student and assigns an id',
        type: 'http',
        method: 'POST',
        endpoint: '/api/students',
        body: { name: 'Aiden Park', email: 'aiden@edu.io', major: 'Software Engineering' },
        expectedContains: ['Aiden Park', 'aiden@edu.io'],
      },
      {
        id: 'tc-2',
        name: 'GET /api/students returns created student',
        description: 'Persists student in backend memory',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/students',
        expectedContains: ['Aiden Park'],
      },
    ],
    quiz: {
      question: 'What happens if you forget @RequestBody on a POST method?',
      options: [
        'The app fails to build',
        'Fields like name and email stay empty (null) because Spring does not read the JSON body',
        'Spring turns it into a GET request',
        'The browser crashes',
      ],
      correctIndex: 1,
      explanation: '@RequestBody is what tells Spring to read the JSON text sent by the frontend.',
    },
  },
  {
    id: 'l5-put-delete-path-param',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 3,
    title: '@PathVariable, @PutMapping, @DeleteMapping & @RequestParam',
    subtitle: 'Search, edit, and delete records live',
    xp: 180,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Reading IDs & Search Words from URLs',
    conceptExplanation:
      '`@PathVariable` grabs an ID right out of the URL path, like `5` in `/api/students/5`. `@RequestParam` reads optional search words after `?`, like `elena` in `/api/students?q=elena`.',
    whyItMatters:
      'These two annotations let users search lists, edit a specific student, and delete an exact record.',
    analogy:
      '`@PathVariable` is a house number on a street (`/houses/5`). `@RequestParam` is a filter tag (`?color=blue`).',
    codeWalkthrough: [
      {
        snippet: '@RequestParam(required = false) String q',
        useLabel: 'Optional search text',
        whatItDoes: 'Reads `?q=elena` when provided, or stays `null` if the user did not search.',
        whyNeeded: 'Setting `required = false` stops Spring from throwing an error when loading the full list without `?q=`.',
      },
      {
        snippet: '@PutMapping("/{id}")\npublic Student updateStudent(@PathVariable Long id, @RequestBody Student updated)',
        useLabel: 'Update one record',
        whatItDoes: 'Takes `{id}` from the URL and the new fields from `@RequestBody` to update that student.',
        whyNeeded: 'Tells your backend WHICH student to edit (`id`) and WHAT to change (`updated`).',
      },
      {
        snippet: '@DeleteMapping("/{id}")',
        useLabel: 'Delete one record',
        whatItDoes: 'Matches DELETE requests for a specific student ID.',
        whyNeeded: 'Keeps deleting separate from reading or editing.',
      },
    ],
    taskDescription:
      'Finish search filtering in `getStudents`, add `@PutMapping("/{id}")` with `@PathVariable Long id` & `@RequestBody Student updated`, and add `@DeleteMapping("/{id}")` with `@PathVariable Long id`.',
    expectedOutput: 'Search, Edit, and Delete buttons work in the Student Directory UI.',
    hints: [
      'In `getStudents`: `return students.stream().filter(s -> s.getName().toLowerCase().contains(query)).collect(Collectors.toList());`',
      'In `updateStudent`: loop over `students`, when `s.getId().equals(id)`, update name, email, major and return `s`.',
      'In `deleteStudent`: `students.removeIf(s -> s.getId().equals(id));` and return `Map.of("deleted", true)`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/Student.java',
        name: 'Student.java',
        language: 'java',
        content: `package com.javalab;

public class Student {
    private Long id;
    private String name;
    private String email;
    private String major;

    public Student() {}
    public Student(Long id, String name, String email, String major) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.major = major;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMajor() { return major; }
    public void setMajor(String major) { this.major = major; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentController.java',
        name: 'StudentController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.stream.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private List<Student> students = new ArrayList<>();
    private Long nextId = 1L;

    public StudentController() {
        students.add(new Student(nextId++, "Elena Rostova", "elena@javalab.dev", "Computer Science"));
        students.add(new Student(nextId++, "Marcus Chen", "marcus@javalab.dev", "Backend Systems"));
    }

    @GetMapping
    public List<Student> getStudents(@RequestParam(required = false) String q) {
        if (q == null || q.isBlank()) {
            return students;
        }
        String query = q.toLowerCase();
        // TODO: Return students whose name contains query
        return students;
    }

    @PostMapping
    public Student addStudent(@RequestBody Student student) {
        student.setId(nextId++);
        students.add(student);
        return student;
    }

    // TODO: Add @PutMapping("/{id}") using @PathVariable Long id and @RequestBody Student updated
    public Student updateStudent(Long id, Student updated) {
        return null;
    }

    // TODO: Add @DeleteMapping("/{id}") using @PathVariable Long id
    public Map<String, Object> deleteStudent(Long id) {
        return Map.of("deleted", false);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Search filters students by ?q=',
        description: 'GET /api/students?q=elena returns Elena only',
        type: 'http',
        method: 'GET',
        endpoint: '/api/students?q=elena',
        expectedStatus: 200,
        expectedContains: ['Elena Rostova'],
      },
      {
        id: 'tc-2',
        name: 'PUT /api/students/1 updates student details',
        description: 'Updates name/major for student 1',
        type: 'http',
        method: 'PUT',
        endpoint: '/api/students/1',
        body: { name: 'Elena Updated', email: 'elena@javalab.dev', major: 'Distributed Systems' },
        expectedStatus: 200,
        expectedContains: ['Elena Updated', 'Distributed Systems'],
      },
      {
        id: 'tc-3',
        name: 'DELETE /api/students/2 removes student',
        description: 'Deletes student 2',
        type: 'http',
        hidden: true,
        method: 'DELETE',
        endpoint: '/api/students/2',
        expectedStatus: 200,
        expectedContains: ['true'],
      },
    ],
    quiz: {
      question: 'Which annotation reads `{id}` from `@GetMapping("/students/{id}")`?',
      options: ['@RequestParam', '@RequestBody', '@PathVariable', '@Autowired'],
      correctIndex: 2,
      explanation: '@PathVariable pulls the value right out of the URL path.',
    },
  },
  {
    id: 'l5-di-service-repository',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 4,
    title: 'Dependency Injection, @Service & @Repository',
    subtitle: 'Organize code cleanly into 3 layers',
    xp: 180,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Controller -> Service -> Repository',
    conceptExplanation:
      'In real apps, we split code into three jobs: Controller handles web requests, `@Service` holds business rules, and `@Repository` saves data. Spring connects them for you automatically (Dependency Injection).',
    whyItMatters:
      'Putting everything inside one Controller file gets messy fast. Splitting into 3 layers keeps rules neat and easy to test.',
    analogy:
      'In a restaurant: the Waiter (Controller) takes orders, the Chef (Service) cooks by the recipe, and the Pantry (Repository) stores ingredients.',
    codeWalkthrough: [
      {
        snippet: '@Service',
        useLabel: 'Business rules layer',
        whatItDoes: 'Marks `StudentService` so Spring creates one copy and shares it with Controllers.',
        whyNeeded: 'Without `@Service`, Spring does not know how to pass `StudentService` into `StudentController`.',
      },
      {
        snippet: 'public StudentService(StudentRepository repository)',
        useLabel: 'Constructor injection',
        whatItDoes: 'Asks Spring to hand over `StudentRepository` when building `StudentService`.',
        whyNeeded: 'Guarantees `repository` is ready and never null when methods run.',
      },
    ],
    taskDescription:
      'Add `@Service` to `StudentService.java` and reject blank names in `create(Student student)` by throwing `new IllegalArgumentException("Name is required")`.',
    expectedOutput: 'Blank names return 400 error; valid students save cleanly.',
    hints: [
      'Put `@Service` right above `public class StudentService`.',
      'Inside `create`: `if (student.getName() == null || student.getName().isBlank()) { throw new IllegalArgumentException("Name is required"); }`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/Student.java',
        name: 'Student.java',
        language: 'java',
        content: `package com.javalab;

public class Student {
    private Long id;
    private String name;
    private String email;
    private String major;

    public Student() {}
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMajor() { return major; }
    public void setMajor(String major) { this.major = major; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentRepository.java',
        name: 'StudentRepository.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class StudentRepository {
    private List<Student> store = new ArrayList<>();
    private Long seq = 1L;

    public List<Student> findAll() {
        return store;
    }

    public Student save(Student s) {
        if (s.getId() == null) {
            s.setId(seq++);
        }
        store.add(s);
        return s;
    }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentService.java',
        name: 'StudentService.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.stereotype.Service;
import java.util.*;

// TODO: Add @Service annotation
public class StudentService {
    private final StudentRepository repository;

    public StudentService(StudentRepository repository) {
        this.repository = repository;
    }

    public List<Student> getAll() {
        return repository.findAll();
    }

    public Student create(Student student) {
        // TODO: Throw IllegalArgumentException if student.getName() is null or blank
        return repository.save(student);
    }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentController.java',
        name: 'StudentController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping
    public List<Student> list() {
        return studentService.getAll();
    }

    @PostMapping
    public Student create(@RequestBody Student student) {
        return studentService.create(student);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Rejects blank student name with 400',
        description: 'Service throws IllegalArgumentException on blank name',
        type: 'http',
        method: 'POST',
        endpoint: '/api/students',
        body: { name: '  ', email: 'test@edu.io', major: 'CS' },
        expectedStatus: 400,
      },
      {
        id: 'tc-2',
        name: 'Saves valid student through Service and Repository',
        description: 'Returns saved student with generated id',
        type: 'http',
        hidden: true,
        method: 'POST',
        endpoint: '/api/students',
        body: { name: 'Nora Vale', email: 'nora@edu.io', major: 'AI' },
        expectedStatus: 200,
        expectedContains: ['Nora Vale'],
      },
    ],
    quiz: {
      question: 'Why do developers pass dependencies into the constructor?',
      options: [
        'It makes sure required services are ready before the class runs',
        'It skips error checking',
        'It turns classes into SQL tables',
        'It hides REST endpoints',
      ],
      correctIndex: 0,
      explanation: 'Constructor injection makes dependencies clear, safe, and easy to test.',
    },
  },

  // ================= LEVEL 6: DATABASE INTEGRATION =================
  {
    id: 'l6-mysql-sql',
    levelId: 'level-6',
    levelNumber: 6,
    levelTitle: 'Database Integration',
    order: 1,
    title: 'MySQL, JDBC & Relational Queries',
    subtitle: 'Save and search rows in database tables',
    xp: 150,
    estimatedMinutes: 14,
    mode: 'sql',
    previewAppId: 'console',
    conceptTitle: 'MySQL Tables & Simple SQL Queries',
    conceptExplanation:
      'MySQL is a popular database that saves your data permanently inside tables—just like Excel sheets with named columns. Each row is one record, and SQL commands like `INSERT INTO` and `SELECT` add or read rows from MySQL.',
    whyItMatters:
      'Lists in Java memory disappear whenever the server restarts. Connecting Spring Boot to MySQL keeps your students, users, and orders saved safely on disk.',
    analogy:
      'A MySQL table is a labeled filing cabinet: every column (`id`, `name`, `email`, `major`, `gpa`) enforces what kind of data belongs in that slot.',
    whySeparateClass: {
      title: 'How MySQL tables connect to Java classes',
      fastApiComparison:
        'Instead of passing loose JSON dicts into MySQL queries, Java pairs one MySQL table (`students`) with one Java class (`Student.java`):',
      reasons: [
        {
          label: '1 Table = 1 Java Class',
          detail: 'The MySQL `students` table (`id`, `name`, `email`, `major`) maps directly to `Student.java` fields.',
        },
        {
          label: 'Column types match Java types',
          detail: 'MySQL `BIGINT` -> Java `Long`, MySQL `VARCHAR` -> Java `String`, MySQL `DOUBLE` -> Java `double`.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: 'INSERT INTO students (name, email, major, gpa) VALUES (...);',
        useLabel: 'Add a row in MySQL',
        whatItDoes: 'Puts one new student record into the MySQL `students` table.',
        whyNeeded: 'Listing column names guarantees each value lands in the exact right MySQL column.',
      },
      {
        snippet: "SELECT * FROM students WHERE name = 'Sofia Patel';",
        useLabel: 'Read rows from MySQL',
        whatItDoes: 'Fetches all columns (`*`) from the MySQL `students` table where `name` matches.',
        whyNeeded: 'Lets MySQL filter and return only the matching student instead of loading the entire table.',
      },
    ],
    taskDescription:
      'In `queries.sql`, write a MySQL `INSERT INTO` for `"Sofia Patel"`, `"sofia@javalab.dev"`, `"Data Engineering"`, `3.95`, then write `SELECT * FROM students WHERE name = \'Sofia Patel\';`.',
    expectedOutput: 'MySQL returns Sofia Patel row with major Data Engineering.',
    hints: [
      'Write: `INSERT INTO students (name, email, major, gpa) VALUES (\'Sofia Patel\', \'sofia@javalab.dev\', \'Data Engineering\', 3.95);`',
      'Then add: `SELECT * FROM students WHERE name = \'Sofia Patel\';`',
    ],
    suggestedCommand: 'mvn test',
    files: [
      {
        path: 'schema.sql',
        name: 'schema.sql',
        language: 'sql',
        readOnly: true,
        content: `-- MySQL Table Definition for reference
CREATE TABLE IF NOT EXISTS students (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL,
    major VARCHAR(100),
    gpa DOUBLE
);
`,
      },
      {
        path: 'queries.sql',
        name: 'queries.sql',
        language: 'sql',
        content: `-- MySQL table: students(id, name, email, major, gpa)
-- TODO: INSERT Sofia Patel into students

-- TODO: SELECT Sofia Patel from students
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Inserts and queries Sofia Patel in SQL',
        description: 'Result set includes Sofia Patel and Data Engineering',
        type: 'sql',
        expectedContains: ['Sofia Patel', 'Data Engineering'],
      },
    ],
    quiz: {
      question: 'Why should Java JDBC code use `?` placeholders instead of joining user strings into SQL?',
      options: [
        'To block SQL injection attacks safely',
        'Because SQL does not allow text',
        'To turn SQL into JSON',
        'To skip saving data',
      ],
      correctIndex: 0,
      explanation: 'Placeholders keep user text separate from SQL commands so attackers cannot alter your query.',
    },
  },
  {
    id: 'l6-spring-data-jpa',
    levelId: 'level-6',
    levelNumber: 6,
    levelTitle: 'Database Integration',
    order: 2,
    title: 'Spring Data JPA & Entity CRUD',
    subtitle: 'Save to the database without writing SQL',
    xp: 180,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Connecting Spring Data JPA to MySQL',
    conceptExplanation:
      'Spring Data JPA connects your `@Entity` Java class directly to a MySQL table. Using `application.properties`, Spring hooks up to MySQL (`jdbc:mysql://localhost:3306/javalab_db`), and `JpaRepository<Student, Long>` gives you `findAll()`, `save()`, and `deleteById()` without writing SQL.',
    whyItMatters:
      'You do not need to write manual MySQL `INSERT` or `SELECT` code for everyday CRUD—Spring Data JPA generates the MySQL queries for you.',
    analogy:
      'Think of `JpaRepository` as an automatic translator: you write `repository.save(student)` in Java and it sends the exact MySQL `INSERT` command behind the scenes.',
    whySeparateClass: {
      title: 'Why does JPA require an @Entity Student class?',
      fastApiComparison:
        'Unlike sending schemaless JSON dicts directly, MySQL needs fixed columns (`id`, `name`, `email`, `major`). Spring JPA reads your `Student` class to know how to build and query the MySQL table:',
      reasons: [
        {
          label: 'Automatic MySQL table creation',
          detail: 'With `ddl-auto=update`, Hibernate reads `@Entity Student` and creates the MySQL `student` table automatically.',
        },
        {
          label: 'Primary key auto-increment',
          detail: '`@Id` and `@GeneratedValue` tell MySQL to make `id` an `AUTO_INCREMENT PRIMARY KEY`.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: '@Entity\npublic class Student',
        useLabel: 'MySQL table link',
        whatItDoes: 'Tells Spring JPA that each `Student` object is one row in the MySQL `student` table.',
        whyNeeded: 'Without `@Entity`, JPA ignores the class and never creates a MySQL table for it.',
      },
      {
        snippet: 'public interface StudentRepository extends JpaRepository<Student, Long>',
        useLabel: 'Free MySQL CRUD methods',
        whatItDoes: 'Gives you `.findAll()`, `.save()`, `.findById()`, and `.deleteById()` backed by MySQL.',
        whyNeeded: 'Saves hours of writing manual JDBC MySQL queries.',
      },
    ],
    taskDescription:
      'Make `StudentRepository` extend `JpaRepository<Student, Long>`. Check `application.properties` to see how MySQL is configured, then update `StudentController` to call `repository.findAll()`, `repository.save(student)`, and `repository.deleteById(id)`.',
    expectedOutput: 'Student UI creates, lists, and deletes rows via MySQL + JpaRepository.',
    hints: [
      'In `StudentRepository.java`: `public interface StudentRepository extends JpaRepository<Student, Long> {}`.',
      'In `getAll()`: `return repository.findAll();`.',
      'In `create()`: `return repository.save(student);`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/resources/application.properties',
        name: 'application.properties',
        language: 'properties',
        readOnly: true,
        content: `# MySQL Database Connection Configuration
spring.datasource.url=jdbc:mysql://localhost:3306/javalab_db
spring.datasource.username=root
spring.datasource.password=javalab
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

# Automatically sync @Entity classes to MySQL tables
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
`,
      },
      {
        path: 'src/main/java/com/javalab/Student.java',
        name: 'Student.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.persistence.*;

@Entity
public class Student {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String email;
    private String major;

    public Student() {}
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMajor() { return major; }
    public void setMajor(String major) { this.major = major; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentRepository.java',
        name: 'StudentRepository.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.data.jpa.repository.JpaRepository;

// TODO: Extend JpaRepository<Student, Long>
public interface StudentRepository {
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentController.java',
        name: 'StudentController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private final StudentRepository repository;

    public StudentController(StudentRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Student> getAll() {
        // TODO: Return repository.findAll()
        return new ArrayList<>();
    }

    @PostMapping
    public Student create(@RequestBody Student student) {
        // TODO: Save using repository.save(student)
        return student;
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> remove(@PathVariable Long id) {
        // TODO: Call repository.deleteById(id)
        return Map.of("deleted", true);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Saves entity via JpaRepository',
        description: 'POST /api/students persists and assigns auto-generated id',
        type: 'http',
        method: 'POST',
        endpoint: '/api/students',
        body: { name: 'Liam Brooks', email: 'liam@javalab.dev', major: 'Cloud Engineering' },
        expectedStatus: 200,
        expectedContains: ['Liam Brooks'],
      },
      {
        id: 'tc-2',
        name: 'Lists persisted entities via findAll()',
        description: 'GET /api/students returns Liam Brooks',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/students',
        expectedStatus: 200,
        expectedContains: ['Liam Brooks'],
      },
    ],
    quiz: {
      question: 'What does @GeneratedValue(strategy = GenerationType.IDENTITY) do?',
      options: [
        'Scrambles user passwords',
        'Automatically picks the next unique ID number (1, 2, 3...) when saving a row',
        'Creates a REST endpoint',
        'Checks email addresses',
      ],
      correctIndex: 1,
      explanation: 'It lets the database assign a fresh ID number automatically for each new row.',
    },
  },

  // ================= LEVEL 7: ADVANCED BACKEND =================
  {
    id: 'l7-validation-dto-exceptions',
    levelId: 'level-7',
    levelNumber: 7,
    levelTitle: 'Advanced Backend',
    order: 1,
    title: 'DTOs, Validation & Global Exceptions',
    subtitle: 'Block empty or broken form inputs cleanly',
    xp: 200,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Checking Input Rules with @Valid',
    conceptExplanation:
      'Validation rules like `@NotBlank` and `@Email` check incoming forms before your method even runs. Putting `@Valid` in your controller turns bad input into a clean `400 Bad Request` error.',
    whyItMatters:
      'Without validation, blank names or fake emails can sneak into your database and cause bugs later.',
    analogy:
      '`@Valid` is like a ticket checker at a gate—if your ticket is missing details, you are politely stopped before entering.',
    whySeparateClass: {
      title: 'Why create a separate StudentRequest DTO class for API input?',
      fastApiComparison:
        'You might wonder: why make `StudentRequest.java` separate from raw JSON or even separate from the MySQL `@Entity Student`? Just like Pydantic schemas in FastAPI, a DTO protects your API:',
      reasons: [
        {
          label: 'Hide internal MySQL columns',
          detail: 'Users should not send `id` or `role="ADMIN"` in JSON. `StudentRequest` only accepts safe fields (`name`, `email`, `major`).',
        },
        {
          label: 'Keep validation rules tidy',
          detail: 'Putting `@NotBlank` and `@Email` on `StudentRequest` keeps your controller clean and rejects bad requests automatically.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: '@NotBlank\nprivate String name;',
        useLabel: 'Block empty text',
        whatItDoes: 'Rejects `null`, `""`, or spaces-only `"   "`.',
        whyNeeded: 'Ensures every student has a real name.',
      },
      {
        snippet: '@Valid @RequestBody StudentRequest req',
        useLabel: 'Turn on checking',
        whatItDoes: 'Tells Spring to actually run the `@NotBlank` and `@Email` checks on `req`.',
        whyNeeded: 'If you forget `@Valid`, Spring ignores the rules on `StudentRequest`!',
      },
      {
        snippet: 'ResponseEntity.status(HttpStatus.CREATED).body(saved)',
        useLabel: 'Send exact status code',
        whatItDoes: 'Returns HTTP 201 Created instead of generic 200 OK.',
        whyNeeded: 'Follows clean REST rules so frontends know a new record was created.',
      },
    ],
    taskDescription:
      'In `StudentRequest.java`, add `@NotBlank` on `name` and `@NotBlank` + `@Email` on `email`. In `StudentController.java`, add `@Valid` before `@RequestBody` and return `ResponseEntity.status(HttpStatus.CREATED).body(saved)`.',
    expectedOutput: 'Bad emails get HTTP 400; valid requests get HTTP 201.',
    hints: [
      'Put `@NotBlank` above `private String name;`, and `@NotBlank` + `@Email` above `private String email;`.',
      'Change parameter to `(@Valid @RequestBody StudentRequest req)`.',
      'Change return to `return ResponseEntity.status(HttpStatus.CREATED).body(saved);`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/StudentRequest.java',
        name: 'StudentRequest.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.validation.constraints.*;

public class StudentRequest {
    // TODO: Add @NotBlank
    private String name;

    // TODO: Add @NotBlank and @Email
    private String email;

    private String major;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMajor() { return major; }
    public void setMajor(String major) { this.major = major; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentController.java',
        name: 'StudentController.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private List<Map<String, Object>> students = new ArrayList<>();
    private Long nextId = 1L;

    @GetMapping
    public List<Map<String, Object>> list() {
        return students;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(@RequestBody StudentRequest req) {
        // TODO: Add @Valid before @RequestBody above, and return 201 Created below
        Map<String, Object> saved = new HashMap<>();
        saved.put("id", nextId++);
        saved.put("name", req.getName());
        saved.put("email", req.getEmail());
        saved.put("major", req.getMajor());
        students.add(saved);
        return ResponseEntity.ok(saved);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Rejects invalid email with 400 Bad Request',
        description: '@Valid catches malformed email',
        type: 'http',
        method: 'POST',
        endpoint: '/api/students',
        body: { name: 'Leo', email: 'not-an-email', major: 'CS' },
        expectedStatus: 400,
      },
      {
        id: 'tc-2',
        name: 'Returns 201 Created for valid DTO',
        description: 'Valid payload succeeds with HTTP 201',
        type: 'http',
        hidden: true,
        method: 'POST',
        endpoint: '/api/students',
        body: { name: 'Leo Vance', email: 'leo@javalab.dev', major: 'Security' },
        expectedStatus: 201,
        expectedContains: ['Leo Vance'],
      },
    ],
    quiz: {
      question: 'Which annotation tells Spring to actually check @NotBlank and @Email rules?',
      options: ['@Checked', '@Valid', '@Verify', '@NotNull'],
      correctIndex: 1,
      explanation: 'Without @Valid on the controller parameter, validation annotations are skipped.',
    },
  },
  {
    id: 'l7-security-jwt-pagination',
    levelId: 'level-7',
    levelNumber: 7,
    levelTitle: 'Advanced Backend',
    order: 2,
    title: 'Spring Security, Password Hashing & JWT',
    subtitle: 'Keep passwords safe and issue login tokens',
    xp: 220,
    estimatedMinutes: 18,
    mode: 'spring-boot',
    previewAppId: 'auth',
    conceptTitle: 'Hashing Passwords & Login Tokens',
    conceptExplanation:
      'Never save plain passwords! Scramble them one-way with `BCrypt.hashpw(...)` when a user signs up. When they log in, check with `BCrypt.checkpw(...)` and hand them a signed JWT token (`JwtUtil.generateToken(email)`).',
    whyItMatters:
      'If someone ever leaks your database, hashed passwords keep users protected—and JWT tokens let users stay logged in safely.',
    analogy:
      'A JWT is like a stamped concert wristband: show your ticket once at the door, and every stage inside lets you in when they see the wristband.',
    codeWalkthrough: [
      {
        snippet: 'userHashes.put(email, BCrypt.hashpw(password));',
        useLabel: 'Scramble password safely',
        whatItDoes: 'Turns `"Secret123!"` into an unreadable random-looking hash before storing.',
        whyNeeded: 'Plain passwords can be stolen easily; hashes cannot be reversed back.',
      },
      {
        snippet: 'BCrypt.checkpw(password, storedHash)',
        useLabel: 'Check login password',
        whatItDoes: 'Safely tests whether the typed password matches the stored hash.',
        whyNeeded: 'Returns true only for the real password without ever decoding the hash.',
      },
      {
        snippet: 'JwtUtil.generateToken(email)',
        useLabel: 'Create login token',
        whatItDoes: 'Builds a signed token proving who logged in.',
        whyNeeded: 'The frontend sends this token on future requests to unlock protected routes like `/api/auth/me`.',
      },
    ],
    taskDescription:
      'In `AuthController.java`, save `BCrypt.hashpw(password)` in `register`. In `login`, verify with `BCrypt.checkpw(password, storedHash)` and return `Map.of("token", JwtUtil.generateToken(email), "email", email)`.',
    expectedOutput: 'Sign Up, Login, and Protected /me profile work in the Live Auth Preview.',
    hints: [
      'In `register`: `userHashes.put(email, BCrypt.hashpw(password));`',
      'In `login`: `if (storedHash != null && BCrypt.checkpw(password, storedHash)) { return ResponseEntity.ok(Map.of("token", JwtUtil.generateToken(email), "email", email)); }`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/AuthController.java',
        name: 'AuthController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private Map<String, String> userHashes = new HashMap<>();

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String password = body.get("password");
        // TODO: Hash password using BCrypt.hashpw(password) and store in userHashes
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("email", email, "registered", true));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String password = body.get("password");
        String storedHash = userHashes.get(email);
        // TODO: Check BCrypt.checkpw(password, storedHash) and return JWT token
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Not implemented"));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(@RequestHeader("Authorization") String authHeader) {
        if (authHeader == null || !JwtUtil.validateToken(authHeader)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid or missing token"));
        }
        String email = JwtUtil.extractUsername(authHeader);
        return ResponseEntity.ok(Map.of("email", email, "authenticated", true));
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Registers user with hashed password',
        description: 'POST /api/auth/register returns 201',
        type: 'http',
        method: 'POST',
        endpoint: '/api/auth/register',
        body: { email: 'dev@javalab.dev', password: 'Secret123!' },
        expectedStatus: 201,
        expectedContains: ['dev@javalab.dev'],
      },
      {
        id: 'tc-2',
        name: 'Logs in and returns JWT token',
        description: 'POST /api/auth/login verifies BCrypt and issues JWT',
        type: 'http',
        hidden: true,
        method: 'POST',
        endpoint: '/api/auth/login',
        body: { email: 'dev@javalab.dev', password: 'Secret123!' },
        expectedStatus: 200,
        expectedContains: ['token'],
      },
    ],
    quiz: {
      question: 'Why do we hash passwords with BCrypt instead of saving plain text?',
      options: [
        'BCrypt scrambles passwords one-way so leaked databases do not expose real passwords',
        'BCrypt makes the file smaller',
        'BCrypt lets admins view user passwords easily',
        'JWT tokens require plain text passwords',
      ],
      correctIndex: 0,
      explanation: 'BCrypt is a one-way salted hash built specifically to keep passwords safe.',
    },
  },
];
