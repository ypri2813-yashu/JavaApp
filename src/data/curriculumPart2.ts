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
  {
    id: 'l4-postman-api-testing',
    levelId: 'level-4',
    levelNumber: 4,
    levelTitle: 'Backend Foundations',
    order: 3,
    title: 'Postman & API Testing Workflow',
    subtitle: 'Test Params, Headers, Bearer Auth & Bodies without a frontend',
    xp: 140,
    estimatedMinutes: 14,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Testing Your API Like a Pro with Postman',
    conceptExplanation:
      'Before building a full website, backend developers open a tool like Postman to fire real requests at their API. Every request has four simple parts: URL & Query Params (`?env=prod`), Headers (`X-Api-Key` or `Authorization: Bearer ...`), Body (`JSON` for text or `form-data` for files), and the Response (Status Code + JSON + Headers).',
    whyItMatters:
      'Testing in Postman (or the Postman Workbench right here on your right!) lets you prove your Java API works 100% before connecting any frontend.',
    analogy:
      'Postman is like a car mechanic’s test bench. You do not build an entire car body (React UI) just to check if the engine (Java backend) runs—you plug the test bench straight into the engine and read the gauges.',
    codeWalkthrough: [
      {
        snippet: '@RequestHeader(value = "X-Api-Key", required = false) String apiKey',
        useLabel: 'Read Postman Headers tab',
        whatItDoes: 'Reads a custom header (like `X-Api-Key` or `Authorization`) sent from the Headers or Auth tab.',
        whyNeeded: 'API keys and login tokens travel inside Headers, safely outside the URL.',
      },
      {
        snippet: '@RequestParam(value = "env", defaultValue = "dev") String env',
        useLabel: 'Read Postman Params tab',
        whatItDoes: 'Reads query settings after `?` like `/api/postman/inspect?env=prod`, defaulting to `"dev"` if left empty.',
        whyNeeded: 'Makes query options flexible without crashing when users omit them.',
      },
    ],
    taskDescription:
      'In `PostmanLabController.java`: (1) Finish `inspect(...)` so `authorized` is `true` when `apiKey != null && !apiKey.isBlank()`, returning `env`, `authorized`, and `"client": "Postman"`. (2) Add `@PostMapping("/api/postman/order")` accepting `@RequestBody Map<String, Object> order` and returning `ResponseEntity.status(HttpStatus.CREATED).body(order)`. Try both in the API Tester on the right!',
    expectedOutput: 'GET /api/postman/inspect returns {"authorized": true, "env": "prod", "client": "Postman"} when X-Api-Key header is sent.',
    hints: [
      'In `inspect`: `boolean ok = apiKey != null && !apiKey.isBlank();` then `return Map.of("authorized", ok, "env", env, "client", "Postman");`.',
      'For `createOrder`: `@PostMapping("/order") public ResponseEntity<Map<String, Object>> createOrder(@RequestBody Map<String, Object> order) { return ResponseEntity.status(HttpStatus.CREATED).body(order); }`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/PostmanLabController.java',
        name: 'PostmanLabController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/postman")
public class PostmanLabController {

    @GetMapping("/inspect")
    public Map<String, Object> inspect(
            @RequestHeader(value = "X-Api-Key", required = false) String apiKey,
            @RequestParam(value = "env", defaultValue = "dev") String env) {
        // TODO: Set authorized = true if apiKey is not null and not blank
        boolean authorized = false;
        return Map.of(
            "authorized", authorized,
            "env", env,
            "client", "Postman"
        );
    }

    // TODO: Add @PostMapping("/order") accepting @RequestBody Map<String, Object> order
    // Return ResponseEntity.status(HttpStatus.CREATED).body(order)
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Reads X-Api-Key header and ?env= query param',
        description: 'GET /api/postman/inspect?env=prod with X-Api-Key returns authorized: true',
        type: 'http',
        method: 'GET',
        endpoint: '/api/postman/inspect?env=prod',
        headers: { 'X-Api-Key': 'secret-123' },
        expectedStatus: 200,
        expectedJsonMatch: { authorized: true, env: 'prod', client: 'Postman' },
      },
      {
        id: 'tc-2',
        name: 'Without X-Api-Key returns authorized: false',
        description: 'GET /api/postman/inspect defaults env=dev and authorized=false',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/postman/inspect',
        expectedStatus: 200,
        expectedJsonMatch: { authorized: false, env: 'dev' },
      },
      {
        id: 'tc-3',
        name: 'POST /api/postman/order returns 201 Created',
        description: 'Echoes JSON Body with HTTP 201',
        type: 'http',
        method: 'POST',
        endpoint: '/api/postman/order',
        body: { item: 'Mechanical Keyboard', qty: 2 },
        expectedStatus: 201,
        expectedContains: ['Mechanical Keyboard'],
      },
    ],
    quiz: {
      question: 'In Postman, which tab do you use to send `X-Api-Key` or `Authorization` tokens?',
      options: ['Params', 'Headers / Auth', 'Cookies', 'Console'],
      correctIndex: 1,
      explanation: 'API keys and Bearer tokens belong in the Headers or Authorization tab—never inside the URL query string.',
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
  {
    id: 'l5-multipart-form-data',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 5,
    title: 'File Uploads & Retrieval (multipart/form-data)',
    subtitle: 'Send real files to the backend and fetch them back safely',
    xp: 180,
    estimatedMinutes: 15,
    mode: 'spring-boot',
    previewAppId: 'multipart-files',
    conceptTitle: 'Uploading Files (multipart/form-data) & Fetching Them Back',
    conceptExplanation:
      'JSON is great for simple words and numbers, like a name or price. But photos, PDFs, and text files are raw file bytes, not plain JSON text. Sending and fetching real files takes two clean steps: (1) Upload using `multipart/form-data` where one pocket holds the file (`MultipartFile`) and another holds text (`@RequestParam`). (2) Fetch/Retrieve using `GET /api/files` for the fast file list and `GET /api/files/{id}/download` (`ResponseEntity<byte[]>`) to bring back the exact file bytes.',
    whyItMatters:
      'Every real backend needs file uploads and downloads—profile pictures, resumes, homework PDFs, or invoices. Splitting upload, listing, and download keeps your API fast and clean.',
    analogy:
      'Think of sending mail. JSON is a flat postcard where you can only write text. `multipart/form-data` is a delivery box with separate pockets inside: you put a physical photo in Pocket A (`file`) and a sticky note saying "My avatar" in Pocket B (`description`).',
    whySeparateClass: {
      title: 'Why keep file info in a StoredFile class instead of raw bytes?',
      fastApiComparison:
        'A browser needs two separate things from your backend: a fast list of file names for the screen, and the real file bytes only when someone clicks Download.',
      reasons: [
        {
          label: 'Fast list on screen (GET /api/files)',
          detail: 'Keeping `filename`, `size`, and `description` in `StoredFile` lets you show a neat file list without sending big file bytes every time.',
        },
        {
          label: 'Remembering what kind of file it is',
          detail: '`StoredFile` saves the file type (like `image/png` or `text/plain`), so the browser knows whether to show a picture or download a file.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: 'consumes = MediaType.MULTIPART_FORM_DATA_VALUE',
        useLabel: 'Tell Spring a parcel box is coming',
        whatItDoes: 'Tells Spring Boot this endpoint expects `multipart/form-data` pockets instead of a JSON postcard.',
        whyNeeded: 'Without this, Spring expects JSON and refuses uploaded files.',
      },
      {
        snippet: '@RequestParam("file") MultipartFile file',
        useLabel: 'Open the file pocket',
        whatItDoes: 'Grabs the uploaded file from the pocket named `"file"` and gives you `file.getOriginalFilename()`, `file.getSize()`, and `file.getBytes()`.',
        whyNeeded: '`@RequestBody` only reads text JSON, so `MultipartFile` is how Spring reads real file bytes safely.',
      },
      {
        snippet: '@RequestParam(value = "description", defaultValue = "") String description',
        useLabel: 'Read the sticky note pocket',
        whatItDoes: 'Reads the extra text note sent in the same box, or uses `""` if the user left the note empty.',
        whyNeeded: 'Lets you send a file and text info together in one single upload click.',
      },
    ],
    taskDescription:
      'Complete `upload(...)` inside `FileController.java`. Check if `file.isEmpty()` (if true, throw `new IllegalArgumentException("Please pick a file first")`). Then create a new `StoredFile` using `nextId++`, `file.getOriginalFilename()`, `file.getContentType()`, `file.getSize()`, `description`, and `file.getBytes()`, add it to `files`, and return `toSummary(saved)`.',
    expectedOutput: 'Uploading a file in the Live Preview saves it to your Spring Boot backend and lets you preview or download it.',
    hints: [
      'Line 1: `if (file.isEmpty()) { throw new IllegalArgumentException("Please pick a file first"); }`',
      'Line 2: `StoredFile saved = new StoredFile(nextId++, file.getOriginalFilename(), file.getContentType(), file.getSize(), description, file.getBytes());`',
      'Line 3: `files.add(saved); return toSummary(saved);`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/StoredFile.java',
        name: 'StoredFile.java',
        language: 'java',
        content: `package com.javalab;

public class StoredFile {
    private Long id;
    private String filename;
    private String contentType;
    private long size;
    private String description;
    private byte[] data;

    public StoredFile(Long id, String filename, String contentType, long size, String description, byte[] data) {
        this.id = id;
        this.filename = filename;
        this.contentType = contentType;
        this.size = size;
        this.description = description;
        this.data = data;
    }

    public Long getId() { return id; }
    public String getFilename() { return filename; }
    public String getContentType() { return contentType; }
    public long getSize() { return size; }
    public String getDescription() { return description; }
    public byte[] getData() { return data; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/FileController.java',
        name: 'FileController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.*;

@RestController
@RequestMapping("/api/files")
public class FileController {
    private List<StoredFile> files = new ArrayList<>();
    private Long nextId = 1L;

    private Map<String, Object> toSummary(StoredFile f) {
        Map<String, Object> info = new HashMap<>();
        info.put("id", f.getId());
        info.put("filename", f.getFilename());
        info.put("contentType", f.getContentType());
        info.put("size", f.getSize());
        info.put("description", f.getDescription());
        return info;
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (StoredFile f : files) {
            result.add(toSummary(f));
        }
        return result;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "description", defaultValue = "") String description) {
        // TODO: Reject empty files, save a new StoredFile with file.getBytes(), and return toSummary(saved)
        return Map.of("status", "todo");
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(@PathVariable Long id) {
        for (StoredFile f : files) {
            if (f.getId().equals(id)) {
                return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\\"" + f.getFilename() + "\\"")
                    .contentType(MediaType.parseMediaType(f.getContentType()))
                    .body(f.getData());
            }
        }
        throw new ResourceNotFoundException("File not found");
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'POST /api/files/upload saves uploaded file and description',
        description: 'Reads MultipartFile name, size, note, and bytes',
        type: 'http',
        method: 'POST',
        endpoint: '/api/files/upload',
        multipart: {
          fileField: 'file',
          fileName: 'welcome-note.txt',
          contentType: 'text/plain',
          content: 'Multipart upload is easy!',
          fields: { description: 'My first uploaded file' },
        },
        expectedStatus: 200,
        expectedContains: ['welcome-note.txt', 'My first uploaded file'],
      },
      {
        id: 'tc-2',
        name: 'GET /api/files/1/download sends back the exact file',
        description: 'Returns the same text bytes that were uploaded',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/files/1/download',
        expectedStatus: 200,
        expectedContains: ['Multipart upload is easy!'],
      },
    ],
    quiz: {
      question: 'Why do we use multipart/form-data instead of JSON when uploading a photo or PDF?',
      options: [
        'JSON is only for numbers, not strings',
        'multipart/form-data lets the request carry raw file bytes in one pocket and text fields in another',
        'Spring Boot does not support JSON',
        'multipart/form-data makes files smaller automatically',
      ],
      correctIndex: 1,
      explanation: 'JSON works for text data, while multipart/form-data packs binary files and text fields cleanly into one request.',
    },
  },
  {
    id: 'l5-global-error-handling',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 6,
    title: 'Global Error Handling (@RestControllerAdvice)',
    subtitle: 'Catch errors in one place and return clean JSON replies',
    xp: 170,
    estimatedMinutes: 14,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'One Central Error Catcher for All Controllers',
    conceptExplanation:
      'If 10 controllers each write `try/catch` blocks, your code gets messy fast. Instead, Spring lets you create ONE `@RestControllerAdvice` class with `@ExceptionHandler` methods. Whenever any controller throws `ResourceNotFoundException`, Spring catches it automatically and sends back a neat JSON error message with HTTP 404.',
    whyItMatters:
      'Clean, predictable error JSON makes frontends and mobile apps much easier to build because every error follows the exact same shape.',
    analogy:
      'Think of `@RestControllerAdvice` as a store’s Customer Service Desk. Cashiers (Controllers) do not handle complaints on their own—if anything goes wrong anywhere in the store, it goes straight to the Customer Service Desk for one polite, consistent reply.',
    codeWalkthrough: [
      {
        snippet: '@RestControllerAdvice',
        useLabel: 'Watch all controllers',
        whatItDoes: 'Tells Spring Boot to listen for thrown exceptions across every `@RestController` in your app.',
        whyNeeded: 'Saves you from repeating `try/catch` inside every endpoint method.',
      },
      {
        snippet: '@ExceptionHandler(ResourceNotFoundException.class)',
        useLabel: 'Catch a specific error',
        whatItDoes: 'Runs this method whenever `throw new ResourceNotFoundException(...)` happens anywhere.',
        whyNeeded: 'Turns a Java crash/exception into a clean `404 Not Found` JSON object for the user.',
      },
    ],
    taskDescription:
      'In `GlobalExceptionHandler.java`, add `@RestControllerAdvice` above the class and `@ExceptionHandler(ResourceNotFoundException.class)` above `handleNotFound(ResourceNotFoundException ex)`. Return `ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("status", 404, "error", "Friendly Not Found", "message", ex.getMessage()))`.',
    expectedOutput: 'GET /api/items/99 returns HTTP 404 with {"status": 404, "error": "Friendly Not Found", "message": "..."}.',
    hints: [
      'Put `@RestControllerAdvice` above `public class GlobalExceptionHandler`.',
      'Put `@ExceptionHandler(ResourceNotFoundException.class)` above `handleNotFound`.',
      'Build the map with `"status"`, `"error"`, `"message"` (`ex.getMessage()`) and wrap in `ResponseEntity.status(HttpStatus.NOT_FOUND).body(...)`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/ItemController.java',
        name: 'ItemController.java',
        language: 'java',
        readOnly: true,
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/items")
public class ItemController {
    @GetMapping("/{id}")
    public Map<String, Object> getItem(@PathVariable Long id) {
        if (id != 1L) {
            throw new ResourceNotFoundException("Item " + id + " does not exist");
        }
        return Map.of("id", 1, "name", "Spring Boot Handbook");
    }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/GlobalExceptionHandler.java',
        name: 'GlobalExceptionHandler.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

// TODO: Add @RestControllerAdvice here
public class GlobalExceptionHandler {

    // TODO: Add @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(ResourceNotFoundException ex) {
        // TODO: Return 404 JSON with status, error: "Friendly Not Found", and message: ex.getMessage()
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Not handled"));
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Existing item returns 200 OK',
        description: 'GET /api/items/1 succeeds normally',
        type: 'http',
        method: 'GET',
        endpoint: '/api/items/1',
        expectedStatus: 200,
        expectedContains: ['Spring Boot Handbook'],
      },
      {
        id: 'tc-2',
        name: 'Missing item triggers @RestControllerAdvice 404 JSON',
        description: 'GET /api/items/99 returns custom Friendly Not Found body',
        type: 'http',
        method: 'GET',
        endpoint: '/api/items/99',
        expectedStatus: 404,
        expectedContains: ['Friendly Not Found', 'Item 99 does not exist'],
      },
    ],
    quiz: {
      question: 'Why is @RestControllerAdvice better than writing try/catch inside every endpoint?',
      options: [
        'It puts all error formatting in one central class instead of repeating it everywhere',
        'It makes MySQL run twice as fast',
        'It removes the need for @GetMapping',
        'It hides all HTTP status codes',
      ],
      correctIndex: 0,
      explanation: 'One @RestControllerAdvice class formats errors consistently across every controller.',
    },
  },
  {
    id: 'l5-cors-config',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 7,
    title: 'CORS, Ports & application.properties',
    subtitle: 'Allow your React/Vite frontend to call your Spring Boot backend',
    xp: 160,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Why Browsers Block Cross-Origin Calls (and How @CrossOrigin Fixes It)',
    conceptExplanation:
      'In real projects, your frontend runs on one port (like `http://localhost:5173`) and your Java backend runs on another (`http://localhost:8080`). For safety, web browsers block `fetch()` calls between different ports unless the backend sends back an `Access-Control-Allow-Origin` header. In Spring Boot, adding `@CrossOrigin` adds that header automatically! You can also customize your port or database URL inside `application.properties`.',
    whyItMatters:
      'Almost every beginner hits a "CORS policy blocked" error the very first time their React frontend tries to talk to Spring Boot. Knowing `@CrossOrigin` solves it in one line.',
    analogy:
      'CORS is like a security guard at an apartment gate. Your Java backend lives at apartment `:8080`, and your React website knocks from `:5173`. `@CrossOrigin(origins = "http://localhost:5173")` puts your React app on the building’s approved guest list so the guard lets replies through.',
    codeWalkthrough: [
      {
        snippet: '@CrossOrigin(origins = "http://localhost:5173")',
        useLabel: 'Approve frontend origin',
        whatItDoes: 'Tells Spring Boot to attach `Access-Control-Allow-Origin: http://localhost:5173` on every reply.',
        whyNeeded: 'Without this header, browsers block frontend JavaScript from reading your API response.',
      },
      {
        snippet: 'server.port=8080',
        useLabel: 'Configure app settings',
        whatItDoes: 'Sets the web server port and settings in `application.properties` without editing Java code.',
        whyNeeded: 'Lets you swap ports or database passwords cleanly between your laptop and production.',
      },
    ],
    taskDescription:
      'In `PublicInfoController.java`, add `@CrossOrigin(origins = "http://localhost:5173")` above `@RestController`, and add `@GetMapping("/api/public/info")` returning `Map.of("service", "javalab-api", "cors", "enabled")`.',
    expectedOutput: 'GET /api/public/info returns 200 OK with header Access-Control-Allow-Origin: http://localhost:5173.',
    hints: [
      'Put `@CrossOrigin(origins = "http://localhost:5173")` right above `@RestController`.',
      'Inside `info()`, return `Map.of("service", "javalab-api", "cors", "enabled");`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/resources/application.properties',
        name: 'application.properties',
        language: 'properties',
        readOnly: true,
        content: `# Core Spring Boot configuration
spring.application.name=javalab-api
server.port=8080
`,
      },
      {
        path: 'src/main/java/com/javalab/PublicInfoController.java',
        name: 'PublicInfoController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

// TODO: Add @CrossOrigin(origins = "http://localhost:5173")
@RestController
public class PublicInfoController {

    // TODO: Add @GetMapping("/api/public/info") returning service + cors status
    public Map<String, Object> info() {
        return new HashMap<>();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'GET /api/public/info returns service JSON',
        description: 'Endpoint responds 200 OK with service and cors keys',
        type: 'http',
        method: 'GET',
        endpoint: '/api/public/info',
        expectedStatus: 200,
        expectedJsonMatch: { service: 'javalab-api', cors: 'enabled' },
      },
      {
        id: 'tc-2',
        name: 'Response includes Access-Control-Allow-Origin header',
        description: 'CORS header matches http://localhost:5173',
        type: 'http',
        method: 'GET',
        endpoint: '/api/public/info',
        expectedStatus: 200,
        expectedHeaders: { 'Access-Control-Allow-Origin': 'http://localhost:5173' },
      },
    ],
    quiz: {
      question: 'Why does a React app on :5173 need @CrossOrigin on a Spring Boot controller on :8080?',
      options: [
        'Browsers block requests across different ports unless the server sends Access-Control-Allow-Origin',
        'React cannot send JSON without CORS',
        '@CrossOrigin makes Spring Boot connect to MySQL',
        'It speeds up Java compilation',
      ],
      correctIndex: 0,
      explanation: 'Browsers enforce the Same-Origin Policy across different ports/domains until the backend permits the origin with CORS headers.',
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
  {
    id: 'l6-relationships-foreign-keys',
    levelId: 'level-6',
    levelNumber: 6,
    levelTitle: 'Database Integration',
    order: 3,
    title: 'Table Relationships (@ManyToOne & Foreign Keys)',
    subtitle: 'Connect Enrollments to Students without copying data',
    xp: 190,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Linking Two MySQL Tables with a Foreign Key',
    conceptExplanation:
      'In a real database, you never copy a student’s name and email into every course enrollment row—if their email changes, you would have to update 20 places! Instead, the `enrollments` table stores a `studentId` (a Foreign Key) pointing back to `students.id`. One student can have many enrollments (`@OneToMany` / `@ManyToOne`).',
    whyItMatters:
      'Every real app connects tables—Users -> Orders, Students -> Enrollments, Authors -> Books. Understanding foreign keys keeps your database clean and bug-free.',
    analogy:
      'Think of a library receipt. Instead of printing your full name, birthday, and street address on every single book slip, the receipt simply stores your Library Card ID (`studentId`). One number links every borrowed book back to you.',
    whySeparateClass: {
      title: 'Why store Enrollment.java separately from Student.java?',
      fastApiComparison:
        'Each MySQL table models one real-world thing (`students` and `enrollments`), linked by `studentId`:',
      reasons: [
        {
          label: 'Zero duplicate student info',
          detail: '`Enrollment` stores only `id`, `studentId`, and `courseName`—updating the student’s email once updates it everywhere.',
        },
        {
          label: 'Nested relational endpoints',
          detail: 'Lets you build clean URLs like `GET /api/students/1/enrollments` to fetch all courses for one student.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: 'FOREIGN KEY (student_id) REFERENCES students(id)',
        useLabel: 'MySQL relationship link',
        whatItDoes: 'Tells MySQL that `student_id` in `enrollments` must point to a real row in `students`.',
        whyNeeded: 'Prevents orphan enrollments for students that do not exist.',
      },
      {
        snippet: '@GetMapping("/students/{studentId}/enrollments")',
        useLabel: 'Query child records',
        whatItDoes: 'Filters enrollments where `e.getStudentId().equals(studentId)`.',
        whyNeeded: 'Lets the frontend load only one student’s classes at a time.',
      },
    ],
    taskDescription:
      'In `EnrollmentController.java`: (1) Finish `@PostMapping("/enrollments")` to set `enrollment.setId(nextId++)`, add it to `enrollments`, and return `ResponseEntity.status(HttpStatus.CREATED).body(enrollment)`. (2) Finish `@GetMapping("/students/{studentId}/enrollments")` to return a `List<Enrollment>` containing only items where `e.getStudentId().equals(studentId)`.',
    expectedOutput: 'POST /api/enrollments saves an enrollment for student 1; GET /api/students/1/enrollments returns only student 1 courses.',
    hints: [
      'In `addEnrollment`: `enrollment.setId(nextId++); enrollments.add(enrollment); return ResponseEntity.status(HttpStatus.CREATED).body(enrollment);`',
      'In `getByStudent`: loop over `enrollments` and add to `matches` when `e.getStudentId() != null && e.getStudentId().equals(studentId)`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'schema.sql',
        name: 'schema.sql',
        language: 'sql',
        readOnly: true,
        content: `-- One Student -> Many Enrollments (Foreign Key)
CREATE TABLE IF NOT EXISTS students (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL
);

CREATE TABLE IF NOT EXISTS enrollments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    course_name VARCHAR(120) NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students(id)
);
`,
      },
      {
        path: 'src/main/java/com/javalab/Enrollment.java',
        name: 'Enrollment.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.persistence.*;

@Entity
public class Enrollment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long studentId;
    private String courseName;

    public Enrollment() {}
    public Enrollment(Long id, Long studentId, String courseName) {
        this.id = id;
        this.studentId = studentId;
        this.courseName = courseName;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getCourseName() { return courseName; }
    public void setCourseName(String courseName) { this.courseName = courseName; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/EnrollmentController.java',
        name: 'EnrollmentController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class EnrollmentController {
    private List<Enrollment> enrollments = new ArrayList<>();
    private Long nextId = 1L;

    public EnrollmentController() {
        enrollments.add(new Enrollment(nextId++, 1L, "Java Fundamentals"));
        enrollments.add(new Enrollment(nextId++, 2L, "Database Design"));
    }

    @PostMapping("/enrollments")
    public ResponseEntity<Enrollment> addEnrollment(@RequestBody Enrollment enrollment) {
        // TODO: Assign id, add to enrollments, and return 201 Created
        return ResponseEntity.ok(enrollment);
    }

    @GetMapping("/students/{studentId}/enrollments")
    public List<Enrollment> getByStudent(@PathVariable Long studentId) {
        List<Enrollment> matches = new ArrayList<>();
        // TODO: Filter enrollments belonging to studentId
        return matches;
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'POST /api/enrollments links course to studentId 1',
        description: 'Creates new enrollment with HTTP 201',
        type: 'http',
        method: 'POST',
        endpoint: '/api/enrollments',
        body: { studentId: 1, courseName: 'Spring Boot APIs' },
        expectedStatus: 201,
        expectedContains: ['Spring Boot APIs'],
      },
      {
        id: 'tc-2',
        name: 'GET /api/students/1/enrollments filters by studentId',
        description: 'Returns student 1 courses and excludes student 2',
        type: 'http',
        method: 'GET',
        endpoint: '/api/students/1/enrollments',
        expectedStatus: 200,
        expectedContains: ['Java Fundamentals', 'Spring Boot APIs'],
      },
    ],
    quiz: {
      question: 'Why does the enrollments table store studentId instead of copying the student name and email?',
      options: [
        'To avoid duplicate data and keep one single source of truth via a Foreign Key',
        'Because MySQL cannot store text in two tables',
        'To make passwords stronger',
        'Because JSON does not allow names',
      ],
      correctIndex: 0,
      explanation: 'Storing a foreign key (studentId) prevents stale duplicate data and cleanly links related tables.',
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
