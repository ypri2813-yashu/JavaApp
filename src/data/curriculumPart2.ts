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
    subtitle: 'How frontends talk to Java backends',
    xp: 120,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'HTTP Methods, JSON & Status Codes',
    conceptExplanation:
      'A frontend (browser) sends HTTP requests over the network to a backend server. REST uses standard verbs: GET (read), POST (create), PUT (update), DELETE (remove). Responses include a numeric status code (200 OK, 201 Created, 404 Not Found) and a JSON body.',
    whyItMatters:
      'Before writing complex Spring services, you need to see how an endpoint URL, HTTP verb, and JSON payload line up between React and Java.',
    analogy:
      'The frontend is a restaurant diner reading the menu; HTTP is the waiter carrying the order slip to the kitchen (the backend), which cooks the data and returns a plate (JSON) with a status note.',
    taskDescription:
      'Complete `StatusController.java` with a `@GetMapping("/api/status")` endpoint returning a `Map<String, Object>` containing `"status": "UP"` and `"protocol": "HTTP/1.1"`. Run the server and inspect it in the Live HTTP Panel!',
    expectedOutput: '{\n  "status": "UP",\n  "protocol": "HTTP/1.1"\n}',
    hints: [
      'Add `@RestController` right above `public class StatusController`.',
      'Annotate the method with `@GetMapping("/api/status")`.',
      'Return `Map.of("status", "UP", "protocol", "HTTP/1.1")`.',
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

// TODO: Add @RestController annotation
public class StatusController {

    // TODO: Map GET /api/status to return {"status": "UP", "protocol": "HTTP/1.1"}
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
      question: 'Which HTTP status code indicates a new resource was successfully created via POST?',
      options: ['200 OK', '201 Created', '400 Bad Request', '404 Not Found'],
      correctIndex: 1,
      explanation: '201 Created specifically signals that a POST request succeeded in creating a new record.',
    },
  },
  {
    id: 'l4-api-testing-methods',
    levelId: 'level-4',
    levelNumber: 4,
    levelTitle: 'Backend Foundations',
    order: 2,
    title: 'HTTP Verbs & API Testing',
    subtitle: 'GET, POST, PUT, DELETE in action',
    xp: 130,
    estimatedMinutes: 14,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Mapping CRUD Operations to HTTP Verbs',
    conceptExplanation:
      'REST APIs map each action to a clear verb: GET `/api/items` reads, POST `/api/items` creates, PUT `/api/items/{id}` updates, and DELETE `/api/items/{id}` deletes.',
    whyItMatters:
      'Following REST conventions makes your backend immediately understandable to any frontend developer or mobile app.',
    analogy:
      'Think of a library card catalog: GET reads a book card, POST files a new card, PUT updates a card, and DELETE removes an old card.',
    taskDescription:
      'Implement `GET /api/ping` returning `Map.of("ok", true)` and `POST /api/echo` taking `@RequestBody Map<String, Object> payload` and returning it back.',
    expectedOutput: 'GET /api/ping -> {"ok": true}\nPOST /api/echo -> echoes JSON body',
    hints: [
      'Use `@GetMapping("/api/ping")` for the GET endpoint.',
      'Use `@PostMapping("/api/echo")` and `@RequestBody Map<String, Object> payload` for POST.',
      'Return `payload` directly from the echo method.',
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
      question: 'Which HTTP method is designed to remove a resource at /api/students/5?',
      options: ['GET', 'POST', 'DELETE', 'HEAD'],
      correctIndex: 2,
      explanation: 'DELETE requests target a specific resource URI to remove it.',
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
    subtitle: 'Build /api/hello from scratch',
    xp: 140,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: '@SpringBootApplication, @RestController & @GetMapping',
    conceptExplanation:
      '`@SpringBootApplication` bootstraps the Spring container and embedded Tomcat web server. `@RestController` tells Spring this class handles HTTP requests and converts returned Java objects straight into JSON. `@GetMapping("/api/hello")` routes GET requests to your method.',
    whyItMatters:
      'Without `@RestController`, Spring treats a return value as an HTML template filename instead of JSON!',
    analogy:
      '`@RestController` is a receptionist desk sign: it tells Spring Boot "send incoming web visitors to these methods and hand them JSON responses."',
    taskDescription:
      'Open `HelloController.java`, add `@RestController`, and implement `@GetMapping("/api/hello")` returning `Map.of("message", "Hello, Backend Developer!")`. Start the backend with `mvn spring-boot:run` and test `/api/hello`!',
    expectedOutput: '{\n  "message": "Hello, Backend Developer!"\n}',
    hints: [
      'Put `@RestController` above `public class HelloController`.',
      'Put `@GetMapping("/api/hello")` above `public Map<String, String> sayHello()`.',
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

// TODO: Annotate with @RestController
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
      question: 'Why do we use @RestController instead of @Controller for JSON APIs?',
      options: [
        '@RestController automatically serializes return values into JSON (@ResponseBody)',
        '@RestController connects to MySQL',
        '@Controller cannot handle GET requests',
        '@RestController only works on port 3000',
      ],
      correctIndex: 0,
      explanation: '@RestController combines @Controller and @ResponseBody so returned objects serialize straight to JSON.',
    },
  },
  {
    id: 'l5-post-requestbody',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 2,
    title: '@PostMapping & @RequestBody',
    subtitle: 'Receive JSON forms from the frontend',
    xp: 160,
    estimatedMinutes: 15,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Deserializing Frontend Forms with @RequestBody',
    conceptExplanation:
      '`@PostMapping` handles HTTP POST requests. `@RequestBody` instructs Spring to read the JSON body sent by the React form and automatically populate your Java `Student` object.',
    whyItMatters:
      'Without `@RequestBody`, Spring leaves the `Student` parameter empty (`null` fields) because it looks in URL query parameters instead of the JSON payload.',
    analogy:
      '`@RequestBody` is a translator at customs: it unpacks the JSON parcel from the browser and hands your Java method a ready-to-use `Student` object.',
    taskDescription:
      'In `StudentController.java`, implement `GET /api/students` (returning the list) and `POST /api/students` using `@RequestBody Student student` to assign an auto-incremented `id`, add it to `students`, and return the created student. Then test it directly in the Live Student Frontend on the right!',
    expectedOutput: 'Submitting the registration form adds the student to the live list.',
    hints: [
      'Annotate `getAll()` with `@GetMapping` (since class already has `@RequestMapping("/api/students")`).',
      'Annotate `addStudent(@RequestBody Student student)` with `@PostMapping`.',
      'Inside `addStudent`: `student.setId(nextId++); students.add(student); return student;`',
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
        // TODO: Assign id, add to students list, and return student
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
      question: 'What happens if you forget @RequestBody on a POST endpoint parameter?',
      options: [
        'Spring fails to compile',
        'Fields in the Java object stay null because Spring does not parse the JSON body',
        'Spring converts it to a GET request',
        'The database deletes the table',
      ],
      correctIndex: 1,
      explanation: 'Without @RequestBody, Spring tries to bind form/query parameters instead of reading the JSON request body.',
    },
  },
  {
    id: 'l5-put-delete-path-param',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 3,
    title: '@PathVariable, @PutMapping, @DeleteMapping & @RequestParam',
    subtitle: 'Full REST CRUD + search filtering',
    xp: 180,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Dynamic URL Parameters & Search Queries',
    conceptExplanation:
      '`@PathVariable` extracts values embedded in the URL path like `/api/students/{id}`. `@RequestParam` reads optional query strings like `/api/students?q=maya`. `@PutMapping` updates an existing record and `@DeleteMapping` removes it.',
    whyItMatters:
      'With GET (with search), POST, PUT, and DELETE wired up, your Student Management frontend becomes 100% functional end-to-end.',
    analogy:
      '`@PathVariable` is like a street house number (`/houses/42`), whereas `@RequestParam` is like adding filter instructions (`?color=blue`).',
    taskDescription:
      'Complete `getStudents(@RequestParam(required = false) String q)`, `updateStudent(@PathVariable Long id, @RequestBody Student updated)`, and `deleteStudent(@PathVariable Long id)` in `StudentController.java`.',
    expectedOutput: 'Search, Update, and Delete work live in the Student Management UI.',
    hints: [
      'In `getStudents`: if `q != null && !q.isBlank()`, filter `students` where `s.getName().toLowerCase().contains(q.toLowerCase())`.',
      'In `updateStudent`: loop through `students`, find `s.getId().equals(id)`, update name/email/major, and return `s`.',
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
      question: 'Which annotation extracts `{id}` from `@GetMapping("/students/{id}")`?',
      options: ['@RequestParam', '@RequestBody', '@PathVariable', '@Autowired'],
      correctIndex: 2,
      explanation: '@PathVariable binds the URI template placeholder `{id}` to the method parameter.',
    },
  },
  {
    id: 'l5-di-service-repository',
    levelId: 'level-5',
    levelNumber: 5,
    levelTitle: 'Spring Boot',
    order: 4,
    title: 'Dependency Injection, @Service & @Repository',
    subtitle: 'Clean 3-layer Spring Boot architecture',
    xp: 180,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: 'Controller → Service → Repository',
    conceptExplanation:
      'Production Spring Boot apps separate responsibilities: Controllers handle HTTP, `@Service` classes hold business rules, and `@Repository` classes manage data storage. Spring wires them together automatically via Dependency Injection (constructor injection or `@Autowired`).',
    whyItMatters:
      'Keeping business logic out of controllers makes your codebase maintainable, modular, and easy to unit-test.',
    analogy:
      'In a hospital: Reception (Controller) checks you in, the Doctor (Service) diagnoses and applies medical rules, and Medical Records (Repository) stores your chart.',
    taskDescription:
      'Annotate `StudentService` with `@Service` and inject `StudentRepository` via constructor. Implement `createStudent` in `StudentService` so it rejects blank names (`throw new IllegalArgumentException("Name is required")`), and wire `StudentController` to delegate to `StudentService`.',
    expectedOutput: 'Layered Controller → Service → Repository executes cleanly.',
    hints: [
      'Add `@Service` above `public class StudentService`.',
      'In `StudentService` constructor: `public StudentService(StudentRepository repository) { this.repository = repository; }`.',
      'In `StudentController`, inject `StudentService` via constructor and call `studentService.getAll()` and `studentService.create(student)`.',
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
      question: 'Why is constructor injection preferred in modern Spring Boot?',
      options: [
        'Dependencies can be marked final and are guaranteed to exist when the class is constructed',
        'It skips compilation checks',
        'It automatically exposes REST endpoints',
        'It avoids needing @Service or @Repository',
      ],
      correctIndex: 0,
      explanation: 'Constructor injection makes dependencies explicit, immutable (`final`), and easy to test.',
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
    subtitle: 'Structured tables and SQL queries',
    xp: 150,
    estimatedMinutes: 14,
    mode: 'sql',
    previewAppId: 'console',
    conceptTitle: 'Relational Tables & SQL Fundamentals',
    conceptExplanation:
      'Relational databases like MySQL store data in tables with typed columns and primary keys (`id`). JDBC sends SQL statements (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) from Java to the database.',
    whyItMatters:
      'In-memory lists disappear when a server restarts. Relational databases persist your records safely on disk and allow fast indexed lookups.',
    analogy:
      'A relational table is like a strict spreadsheet where every row is a record and every column enforces a specific data type.',
    taskDescription:
      'Write SQL statements in `queries.sql` to insert a new student `(name, email, major, gpa)` with name `"Sofia Patel"`, email `"sofia@javalab.dev"`, major `"Data Engineering"`, gpa `3.95`, and then `SELECT * FROM students WHERE name = \'Sofia Patel\';`.',
    expectedOutput: 'Query returns row for Sofia Patel with major Data Engineering.',
    hints: [
      'Use `INSERT INTO students (name, email, major, gpa) VALUES (\'Sofia Patel\', \'sofia@javalab.dev\', \'Data Engineering\', 3.95);`.',
      'Follow with `SELECT * FROM students WHERE name = \'Sofia Patel\';`.',
    ],
    suggestedCommand: 'mvn test',
    files: [
      {
        path: 'queries.sql',
        name: 'queries.sql',
        language: 'sql',
        content: `-- Existing table: students(id, name, email, major, gpa)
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
      question: 'Why must JDBC queries use PreparedStatement placeholders (?) instead of string concatenation?',
      options: [
        'To prevent SQL injection attacks and safely escape parameters',
        'Because Java does not support Strings in SQL',
        'To automatically create JSON responses',
        'To skip database authentication',
      ],
      correctIndex: 0,
      explanation: 'Parameterized queries separate SQL structure from user data, preventing SQL injection.',
    },
  },
  {
    id: 'l6-spring-data-jpa',
    levelId: 'level-6',
    levelNumber: 6,
    levelTitle: 'Database Integration',
    order: 2,
    title: 'Spring Data JPA & Entity CRUD',
    subtitle: 'Zero-boilerplate database persistence',
    xp: 180,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: '@Entity, @Id & JpaRepository<Entity, Long>',
    conceptExplanation:
      'Spring Data JPA maps a Java `@Entity` class directly to a MySQL table. By defining an interface that extends `JpaRepository<Student, Long>`, Spring automatically generates `findAll()`, `findById()`, `save()`, and `deleteById()` at runtime—no SQL boilerplate required!',
    whyItMatters:
      '90% of enterprise Java backend services use Spring Data JPA so developers focus on domain logic instead of writing repetitive SQL CRUD.',
    analogy:
      'Instead of writing raw assembly instructions for every row, `JpaRepository` gives you an automatic translator that turns Java method calls straight into SQL.',
    taskDescription:
      'In `StudentRepository.java`, extend `JpaRepository<Student, Long>`. In `StudentController.java`, use `repository.findAll()`, `repository.save(student)`, and `repository.deleteById(id)` to power the Student Management UI!',
    expectedOutput: 'Database CRUD endpoints work with JpaRepository.',
    hints: [
      'In `StudentRepository.java`: `public interface StudentRepository extends JpaRepository<Student, Long> { }`.',
      'In `StudentController.getAll()`: `return repository.findAll();`.',
      'In `StudentController.create()`: `return repository.save(student);`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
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
      question: 'What does @GeneratedValue(strategy = GenerationType.IDENTITY) do on an @Entity @Id field?',
      options: [
        'Hashes the user password',
        'Lets the database auto-increment the primary key ID on insert',
        'Exposes the entity as a REST endpoint',
        'Validates email format',
      ],
      correctIndex: 1,
      explanation: 'IDENTITY delegates primary key generation to the database auto-increment column.',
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
    subtitle: 'Bulletproof API input contracts',
    xp: 200,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'students',
    conceptTitle: '@Valid, @NotBlank, @Email & ResponseEntity',
    conceptExplanation:
      'Never trust raw user input. Bean Validation annotations (`@NotBlank`, `@Email`) combined with `@Valid` on `@RequestBody` automatically reject malformed payloads with HTTP `400 Bad Request`. Using `ResponseEntity` gives you exact control over HTTP status codes like `201 Created` and `404 Not Found`.',
    whyItMatters:
      'Professional APIs return crisp, predictable error messages when clients send bad data rather than crashing with 500 Internal Server Error.',
    analogy:
      '`@Valid` is a bouncer checking IDs at the door before anyone reaches the VIP lounge (`Controller` logic).',
    taskDescription:
      'In `StudentRequest.java`, add `@NotBlank` on `name` and `@Email` on `email`. In `StudentController.java`, add `@Valid` before `@RequestBody StudentRequest req` and return `ResponseEntity.status(HttpStatus.CREATED).body(saved)`.',
    expectedOutput: 'Invalid payloads return 400 Bad Request; valid payloads return 201 Created.',
    hints: [
      'Put `@NotBlank` above `private String name;` and `@Email` above `private String email;`.',
      'In `create(...)`, change parameter to `@Valid @RequestBody StudentRequest req`.',
      'Return `ResponseEntity.status(HttpStatus.CREATED).body(saved);`.',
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
        // TODO: Add @Valid next to @RequestBody above, then return 201 Created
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
      question: 'Which annotation triggers Bean Validation checks on a @RequestBody parameter?',
      options: ['@Checked', '@Valid', '@Verify', '@NotNull'],
      correctIndex: 1,
      explanation: '@Valid tells Spring MVC to validate constraints like @NotBlank and @Email before invoking the controller method.',
    },
  },
  {
    id: 'l7-security-jwt-pagination',
    levelId: 'level-7',
    levelNumber: 7,
    levelTitle: 'Advanced Backend',
    order: 2,
    title: 'Spring Security, Password Hashing & JWT',
    subtitle: 'Stateless token authentication',
    xp: 220,
    estimatedMinutes: 18,
    mode: 'spring-boot',
    previewAppId: 'auth',
    conceptTitle: 'BCrypt Hashing & Stateless JWT Tokens',
    conceptExplanation:
      'Never store plain-text passwords—always hash them with `BCrypt.hashpw(password)` and verify logins with `BCrypt.checkpw(raw, hash)`. Upon login, issue a signed JWT token (`JwtUtil.generateToken(email)`) that clients send in the `Authorization: Bearer <token>` header.',
    whyItMatters:
      'Stateless JWT authentication scales across distributed microservices without storing session state in server memory.',
    analogy:
      'A JWT is like a tamper-proof concert wristband stamped at the gate: you show your ID once at login, get the signed wristband, and every stage inside trusts it.',
    taskDescription:
      'In `AuthController.java`, hash the password on `POST /api/auth/register` with `BCrypt.hashpw(req.getPassword())`. On `POST /api/auth/login`, verify with `BCrypt.checkpw(...)` and return `Map.of("token", JwtUtil.generateToken(email))`.',
    expectedOutput: 'Register + Login flow works in the Live Auth Preview.',
    hints: [
      'In `register`: store `BCrypt.hashpw(body.get("password"))` in `userHashes`.',
      'In `login`: check `BCrypt.checkpw(password, storedHash)`. If false, return `ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid credentials"))`.',
      'If valid, return `ResponseEntity.ok(Map.of("token", JwtUtil.generateToken(email), "email", email))`.',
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
        // TODO: Verify BCrypt.checkpw(password, storedHash) and return JWT token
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
        description: 'POST /api/auth/login verifies BCrypt hash and issues JWT',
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
      question: 'Why should passwords be hashed with BCrypt instead of encrypted or stored as plain text?',
      options: [
        'BCrypt is a slow, salted one-way hash resistant to rainbow tables and brute-force attacks',
        'BCrypt compresses the database size by 90%',
        'BCrypt allows admins to read user passwords in plain text',
        'JWT tokens cannot contain email addresses without BCrypt',
      ],
      correctIndex: 0,
      explanation: 'BCrypt is a salted, intentionally slow one-way hashing function designed specifically for password security.',
    },
  },
];
