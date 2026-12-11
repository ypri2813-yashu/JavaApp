import type { ProjectItem } from '../types/ide';

export const PROJECTS: ProjectItem[] = [
  {
    id: 'proj-students',
    number: 1,
    title: 'Student Management System',
    subtitle: 'Full CRUD REST API with search filtering',
    difficulty: 'Beginner',
    xp: 350,
    previewAppId: 'students',
    description:
      'The prebuilt Student Management frontend on the right is ready to register, search, edit, and remove students. Implement the missing Spring Boot endpoints so the UI communicates with your real backend.',
    endpointsRequired: [
      { method: 'GET', path: '/api/students', summary: 'List all students (optional ?q= search)' },
      { method: 'POST', path: '/api/students', summary: 'Register a new student' },
      { method: 'PUT', path: '/api/students/{id}', summary: 'Update existing student details' },
      { method: 'DELETE', path: '/api/students/{id}', summary: 'Delete student by id' },
    ],
    hints: [
      'In `getAll`: when `q != null && !q.isBlank()`, filter `students` by name or email containing `q.toLowerCase()`.',
      'In `create`: set `student.setId(nextId++)`, add to `students`, and return `ResponseEntity.status(HttpStatus.CREATED).body(student)`.',
      'In `update` and `delete`: match `s.getId().equals(id)` to update fields or remove from the list.',
    ],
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
    private double gpa;

    public Student() {}

    public Student(Long id, String name, String email, String major, double gpa) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.major = major;
        this.gpa = gpa;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMajor() { return major; }
    public void setMajor(String major) { this.major = major; }
    public double getGpa() { return gpa; }
    public void setGpa(double gpa) { this.gpa = gpa; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StudentController.java',
        name: 'StudentController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.stream.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private List<Student> students = new ArrayList<>();
    private Long nextId = 1L;

    public StudentController() {
        students.add(new Student(nextId++, "Elena Rostova", "elena@javalab.dev", "Computer Science", 3.92));
        students.add(new Student(nextId++, "Marcus Chen", "marcus@javalab.dev", "Distributed Systems", 3.78));
    }

    @GetMapping
    public List<Student> getAll(@RequestParam(required = false) String q) {
        if (q == null || q.isBlank()) {
            return students;
        }
        String term = q.toLowerCase();
        // TODO: Filter students by name, email, or major containing term
        return students;
    }

    // TODO: Implement @PostMapping to register a new student (return 201 Created)
    @PostMapping
    public ResponseEntity<Student> create(@RequestBody Student student) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
    }

    // TODO: Implement @PutMapping("/{id}") to update name, email, major, gpa
    @PutMapping("/{id}")
    public ResponseEntity<Student> update(@PathVariable Long id, @RequestBody Student updated) {
        return ResponseEntity.notFound().build();
    }

    // TODO: Implement @DeleteMapping("/{id}") to remove student by id
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> remove(@PathVariable Long id) {
        return ResponseEntity.notFound().build();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'p1-1',
        name: 'GET /api/students returns seeded students',
        description: 'Lists initial students',
        type: 'http',
        method: 'GET',
        endpoint: '/api/students',
        expectedStatus: 200,
        expectedContains: ['Elena Rostova'],
      },
      {
        id: 'p1-2',
        name: 'POST /api/students registers a student (201)',
        description: 'Creates new student with ID',
        type: 'http',
        method: 'POST',
        endpoint: '/api/students',
        body: { name: 'Maya Lin', email: 'maya@javalab.dev', major: 'AI Systems', gpa: 3.88 },
        expectedStatus: 201,
        expectedContains: ['Maya Lin'],
      },
      {
        id: 'p1-3',
        name: 'PUT /api/students/1 updates student details',
        description: 'Updates student record',
        type: 'http',
        method: 'PUT',
        endpoint: '/api/students/1',
        body: { name: 'Elena Updated', email: 'elena@javalab.dev', major: 'Cloud Architecture', gpa: 3.95 },
        expectedStatus: 200,
        expectedContains: ['Elena Updated'],
      },
      {
        id: 'p1-4',
        name: 'DELETE /api/students/2 removes student',
        description: 'Deletes student 2',
        type: 'http',
        hidden: true,
        method: 'DELETE',
        endpoint: '/api/students/2',
        expectedStatus: 200,
      },
    ],
  },
  {
    id: 'proj-todos',
    number: 2,
    title: 'To-Do REST API',
    subtitle: 'Task creation, completion toggle & deletion',
    difficulty: 'Beginner',
    xp: 300,
    previewAppId: 'todos',
    description:
      'Power the interactive Task Board frontend by implementing GET, POST, PUT (toggle completed), and DELETE endpoints on `/api/todos`.',
    endpointsRequired: [
      { method: 'GET', path: '/api/todos', summary: 'Fetch all tasks' },
      { method: 'POST', path: '/api/todos', summary: 'Create a new task' },
      { method: 'PUT', path: '/api/todos/{id}', summary: 'Update title or completed state' },
      { method: 'DELETE', path: '/api/todos/{id}', summary: 'Delete task' },
    ],
    hints: [
      'In `create`: assign `todo.setId(nextId++)`, add to `todos`, return 201 Created.',
      'In `update`: find the matching `Todo`, update `title` and `completed`, and return `ResponseEntity.ok(t)`.',
      'In `remove`: remove by `id` and return `ResponseEntity.ok(Map.of("deleted", true))`.',
    ],
    files: [
      {
        path: 'src/main/java/com/javalab/Todo.java',
        name: 'Todo.java',
        language: 'java',
        content: `package com.javalab;

public class Todo {
    private Long id;
    private String title;
    private boolean completed;
    private String priority;

    public Todo() {}
    public Todo(Long id, String title, boolean completed, String priority) {
        this.id = id;
        this.title = title;
        this.completed = completed;
        this.priority = priority;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/TodoController.java',
        name: 'TodoController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/todos")
public class TodoController {
    private List<Todo> todos = new ArrayList<>();
    private Long nextId = 1L;

    public TodoController() {
        todos.add(new Todo(nextId++, "Configure Spring Boot @RestController", true, "HIGH"));
        todos.add(new Todo(nextId++, "Implement POST /api/todos endpoint", false, "HIGH"));
    }

    @GetMapping
    public List<Todo> getAll() {
        return todos;
    }

    // TODO: Implement POST /api/todos returning 201 Created
    @PostMapping
    public ResponseEntity<Todo> create(@RequestBody Todo todo) {
        return ResponseEntity.badRequest().build();
    }

    // TODO: Implement PUT /api/todos/{id} to update title, completed, priority
    @PutMapping("/{id}")
    public ResponseEntity<Todo> update(@PathVariable Long id, @RequestBody Todo updated) {
        return ResponseEntity.notFound().build();
    }

    // TODO: Implement DELETE /api/todos/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> delete(@PathVariable Long id) {
        return ResponseEntity.notFound().build();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'p2-1',
        name: 'POST /api/todos creates a task',
        description: 'Returns HTTP 201 with task payload',
        type: 'http',
        method: 'POST',
        endpoint: '/api/todos',
        body: { title: 'Write unit tests', completed: false, priority: 'MEDIUM' },
        expectedStatus: 201,
        expectedContains: ['Write unit tests'],
      },
      {
        id: 'p2-2',
        name: 'PUT /api/todos/1 toggles completion',
        description: 'Updates completed status',
        type: 'http',
        method: 'PUT',
        endpoint: '/api/todos/1',
        body: { title: 'Configure Spring Boot @RestController', completed: false, priority: 'HIGH' },
        expectedStatus: 200,
      },
      {
        id: 'p2-3',
        name: 'DELETE /api/todos/2 deletes task',
        description: 'Removes task 2',
        type: 'http',
        hidden: true,
        method: 'DELETE',
        endpoint: '/api/todos/2',
        expectedStatus: 200,
      },
    ],
  },
  {
    id: 'proj-employees',
    number: 3,
    title: 'Employee Management API',
    subtitle: 'Department filtering & salary management',
    difficulty: 'Intermediate',
    xp: 400,
    previewAppId: 'employees',
    description:
      'Build the HR Employee Directory backend with `@Service` separation, department filtering via `@RequestParam`, and full CRUD endpoints.',
    endpointsRequired: [
      { method: 'GET', path: '/api/employees', summary: 'List employees (optional ?department=)' },
      { method: 'POST', path: '/api/employees', summary: 'Hire / add employee' },
      { method: 'PUT', path: '/api/employees/{id}', summary: 'Update role or salary' },
      { method: 'DELETE', path: '/api/employees/{id}', summary: 'Remove employee record' },
    ],
    hints: [
      'In `getAll`: if `department != null && !department.isBlank()`, filter where `e.getDepartment().equalsIgnoreCase(department)`.',
      'In `create`: assign `id`, validate salary > 0, add to list, and return 201 Created.',
    ],
    files: [
      {
        path: 'src/main/java/com/javalab/Employee.java',
        name: 'Employee.java',
        language: 'java',
        content: `package com.javalab;

public class Employee {
    private Long id;
    private String name;
    private String role;
    private String department;
    private double salary;

    public Employee() {}
    public Employee(Long id, String name, String role, String department, double salary) {
        this.id = id;
        this.name = name;
        this.role = role;
        this.department = department;
        this.salary = salary;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public double getSalary() { return salary; }
    public void setSalary(double salary) { this.salary = salary; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/EmployeeController.java',
        name: 'EmployeeController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.stream.*;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private List<Employee> employees = new ArrayList<>();
    private Long nextId = 1L;

    public EmployeeController() {
        employees.add(new Employee(nextId++, "Sora Takahashi", "Staff Java Engineer", "Engineering", 148000));
        employees.add(new Employee(nextId++, "Devon Brooks", "Product Designer", "Design", 122000));
    }

    @GetMapping
    public List<Employee> getAll(@RequestParam(required = false) String department) {
        // TODO: Filter by department if provided
        return employees;
    }

    // TODO: Implement POST /api/employees (201 Created)
    @PostMapping
    public ResponseEntity<Employee> hire(@RequestBody Employee emp) {
        return ResponseEntity.badRequest().build();
    }

    // TODO: Implement PUT /api/employees/{id}
    @PutMapping("/{id}")
    public ResponseEntity<Employee> update(@PathVariable Long id, @RequestBody Employee updated) {
        return ResponseEntity.notFound().build();
    }

    // TODO: Implement DELETE /api/employees/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> remove(@PathVariable Long id) {
        return ResponseEntity.notFound().build();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'p3-1',
        name: 'Filters employees by ?department=Engineering',
        description: 'Returns Engineering staff',
        type: 'http',
        method: 'GET',
        endpoint: '/api/employees?department=Engineering',
        expectedStatus: 200,
        expectedContains: ['Sora Takahashi'],
      },
      {
        id: 'p3-2',
        name: 'POST /api/employees creates employee',
        description: 'Returns HTTP 201',
        type: 'http',
        method: 'POST',
        endpoint: '/api/employees',
        body: { name: 'Clara Diaz', role: 'Backend Dev', department: 'Engineering', salary: 132000 },
        expectedStatus: 201,
        expectedContains: ['Clara Diaz'],
      },
    ],
  },
  {
    id: 'proj-expenses',
    number: 4,
    title: 'Expense Tracker Backend',
    subtitle: 'Ledger entries, category totals & streams',
    difficulty: 'Intermediate',
    xp: 420,
    previewAppId: 'expenses',
    description:
      'Power the Expense Tracker app using Java Streams to compute category summaries and total spend alongside full expense CRUD endpoints.',
    endpointsRequired: [
      { method: 'GET', path: '/api/expenses', summary: 'List all recorded expenses' },
      { method: 'GET', path: '/api/expenses/summary', summary: 'Return totalAmount and count' },
      { method: 'POST', path: '/api/expenses', summary: 'Record a new expense' },
      { method: 'DELETE', path: '/api/expenses/{id}', summary: 'Delete an expense entry' },
    ],
    hints: [
      'In `/summary`: compute `double total = expenses.stream().mapToDouble(e -> e.getAmount()).sum();`.',
      'Return `Map.of("totalAmount", total, "count", expenses.size())`.',
    ],
    files: [
      {
        path: 'src/main/java/com/javalab/Expense.java',
        name: 'Expense.java',
        language: 'java',
        content: `package com.javalab;

public class Expense {
    private Long id;
    private String title;
    private String category;
    private double amount;
    private String date;

    public Expense() {}
    public Expense(Long id, String title, String category, double amount, String date) {
        this.id = id;
        this.title = title;
        this.category = category;
        this.amount = amount;
        this.date = date;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public double getAmount() { return amount; }
    public void setAmount(double amount) { this.amount = amount; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ExpenseController.java',
        name: 'ExpenseController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {
    private List<Expense> expenses = new ArrayList<>();
    private Long nextId = 1L;

    public ExpenseController() {
        expenses.add(new Expense(nextId++, "Cloud Hosting", "Infrastructure", 42.50, "2026-12-01"));
        expenses.add(new Expense(nextId++, "JetBrains License", "Tools", 24.00, "2026-12-04"));
    }

    @GetMapping
    public List<Expense> list() {
        return expenses;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        // TODO: Calculate sum of amounts using stream().mapToDouble(...)
        return Map.of("totalAmount", 0, "count", expenses.size());
    }

    // TODO: Implement POST /api/expenses (201 Created)
    @PostMapping
    public ResponseEntity<Expense> add(@RequestBody Expense exp) {
        return ResponseEntity.badRequest().build();
    }

    // TODO: Implement DELETE /api/expenses/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> remove(@PathVariable Long id) {
        return ResponseEntity.notFound().build();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'p4-1',
        name: 'GET /api/expenses/summary calculates total',
        description: 'Sums initial expenses (66.5)',
        type: 'http',
        method: 'GET',
        endpoint: '/api/expenses/summary',
        expectedStatus: 200,
        expectedContains: ['66.5'],
      },
      {
        id: 'p4-2',
        name: 'POST /api/expenses records new expense',
        description: 'Returns HTTP 201',
        type: 'http',
        method: 'POST',
        endpoint: '/api/expenses',
        body: { title: 'Domain Renewal', category: 'Infrastructure', amount: 18.0, date: '2026-12-10' },
        expectedStatus: 201,
        expectedContains: ['Domain Renewal'],
      },
    ],
  },
  {
    id: 'proj-auth',
    number: 5,
    title: 'Authentication and Login System',
    subtitle: 'BCrypt hashing, JWT issuance & protected profile',
    difficulty: 'Advanced',
    xp: 480,
    previewAppId: 'auth',
    description:
      'Build a real authentication backend with registration, BCrypt password hashing, JWT token login, and a protected `/api/auth/me` endpoint.',
    endpointsRequired: [
      { method: 'POST', path: '/api/auth/register', summary: 'Hash password & register user' },
      { method: 'POST', path: '/api/auth/login', summary: 'Verify password & issue JWT' },
      { method: 'GET', path: '/api/auth/me', summary: 'Validate Bearer JWT & return profile' },
    ],
    hints: [
      'Hash passwords using `BCrypt.hashpw(password)` before storing in `users`.',
      'Verify login with `BCrypt.checkpw(password, storedHash)` and issue token via `JwtUtil.generateToken(email)`.',
    ],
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
    private Map<String, String> hashes = new HashMap<>();
    private Map<String, String> names = new HashMap<>();

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody Map<String, String> req) {
        String email = req.get("email");
        String password = req.get("password");
        String name = req.get("name");
        if (email == null || password == null || email.isBlank() || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email and password required"));
        }
        // TODO: Store BCrypt.hashpw(password) in hashes and name in names
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("email", email, "name", name));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> req) {
        String email = req.get("email");
        String password = req.get("password");
        // TODO: Check BCrypt.checkpw(password, hashes.get(email)) and return JWT token
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid credentials"));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(@RequestHeader("Authorization") String auth) {
        if (auth == null || !JwtUtil.validateToken(auth)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        String email = JwtUtil.extractUsername(auth);
        return ResponseEntity.ok(Map.of("email", email, "name", names.getOrDefault(email, "Developer"), "authenticated", true));
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'p5-1',
        name: 'POST /api/auth/register creates account',
        description: 'Returns HTTP 201',
        type: 'http',
        method: 'POST',
        endpoint: '/api/auth/register',
        body: { name: 'Ava Patel', email: 'ava@javalab.dev', password: 'Password123!' },
        expectedStatus: 201,
        expectedContains: ['ava@javalab.dev'],
      },
      {
        id: 'p5-2',
        name: 'POST /api/auth/login returns JWT',
        description: 'Verifies BCrypt and returns token',
        type: 'http',
        method: 'POST',
        endpoint: '/api/auth/login',
        body: { email: 'ava@javalab.dev', password: 'Password123!' },
        expectedStatus: 200,
        expectedContains: ['token'],
      },
    ],
  },
  {
    id: 'proj-ecommerce',
    number: 6,
    title: 'E-commerce Backend',
    subtitle: 'Product catalog, stock checks & order checkout',
    difficulty: 'Advanced',
    xp: 520,
    previewAppId: 'ecommerce',
    description:
      'Power an online store frontend with product listing, adding products, and placing orders that verify stock and calculate order totals.',
    endpointsRequired: [
      { method: 'GET', path: '/api/products', summary: 'Browse product catalog' },
      { method: 'POST', path: '/api/products', summary: 'Add new product' },
      { method: 'POST', path: '/api/orders', summary: 'Place order, decrement stock & compute total' },
      { method: 'GET', path: '/api/orders', summary: 'View placed orders' },
    ],
    hints: [
      'In `placeOrder`: look up product by `productId`, check `product.getStock() >= qty`, decrement stock, compute `total = product.getPrice() * qty`.',
      'If stock is insufficient, return `ResponseEntity.badRequest().body(Map.of("error", "Insufficient stock"))`.',
    ],
    files: [
      {
        path: 'src/main/java/com/javalab/Product.java',
        name: 'Product.java',
        language: 'java',
        content: `package com.javalab;

public class Product {
    private Long id;
    private String name;
    private double price;
    private int stock;

    public Product() {}
    public Product(Long id, String name, double price, int stock) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.stock = stock;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/StoreController.java',
        name: 'StoreController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class StoreController {
    private List<Product> products = new ArrayList<>();
    private List<Map<String, Object>> orders = new ArrayList<>();
    private Long nextProdId = 1L;
    private Long nextOrderId = 1L;

    public StoreController() {
        products.add(new Product(nextProdId++, "Mechanical Keyboard", 129.0, 10));
        products.add(new Product(nextProdId++, "USB-C Studio Dock", 89.0, 6));
    }

    @GetMapping("/products")
    public List<Product> listProducts() {
        return products;
    }

    @PostMapping("/products")
    public ResponseEntity<Product> addProduct(@RequestBody Product product) {
        product.setId(nextProdId++);
        products.add(product);
        return ResponseEntity.status(HttpStatus.CREATED).body(product);
    }

    @GetMapping("/orders")
    public List<Map<String, Object>> listOrders() {
        return orders;
    }

    // TODO: Implement POST /api/orders taking { productId, quantity }
    @PostMapping("/orders")
    public ResponseEntity<Map<String, Object>> placeOrder(@RequestBody Map<String, Object> req) {
        return ResponseEntity.badRequest().body(Map.of("error", "Not implemented"));
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'p6-1',
        name: 'GET /api/products lists store catalog',
        description: 'Returns seeded products',
        type: 'http',
        method: 'GET',
        endpoint: '/api/products',
        expectedStatus: 200,
        expectedContains: ['Mechanical Keyboard'],
      },
      {
        id: 'p6-2',
        name: 'POST /api/orders creates order and computes total',
        description: 'Orders 2x Mechanical Keyboard (258.0)',
        type: 'http',
        method: 'POST',
        endpoint: '/api/orders',
        body: { productId: 1, quantity: 2 },
        expectedStatus: 201,
        expectedContains: ['258'],
      },
    ],
  },
  {
    id: 'proj-library',
    number: 7,
    title: 'Library Management System',
    subtitle: 'Book catalog, borrow & return state transitions',
    difficulty: 'Advanced',
    xp: 550,
    previewAppId: 'library',
    description:
      'Implement a Library backend supporting adding books, searching by title/author, borrowing an available book (`PUT /api/books/{id}/borrow`), and returning it (`PUT /api/books/{id}/return`).',
    endpointsRequired: [
      { method: 'GET', path: '/api/books', summary: 'List all books' },
      { method: 'POST', path: '/api/books', summary: 'Add book to library' },
      { method: 'PUT', path: '/api/books/{id}/borrow', summary: 'Mark book borrowed if available' },
      { method: 'PUT', path: '/api/books/{id}/return', summary: 'Mark book returned and available' },
    ],
    hints: [
      'In `borrowBook`: find the book by `id`. If `!book.isAvailable()`, return `400 Bad Request`. Otherwise set `available = false` and `borrower`.',
      'In `returnBook`: set `available = true` and `borrower = null`.',
    ],
    files: [
      {
        path: 'src/main/java/com/javalab/Book.java',
        name: 'Book.java',
        language: 'java',
        content: `package com.javalab;

public class Book {
    private Long id;
    private String title;
    private String author;
    private boolean available;
    private String borrower;

    public Book() {}
    public Book(Long id, String title, String author, boolean available, String borrower) {
        this.id = id;
        this.title = title;
        this.author = author;
        this.available = available;
        this.borrower = borrower;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public String getBorrower() { return borrower; }
    public void setBorrower(String borrower) { this.borrower = borrower; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/LibraryController.java',
        name: 'LibraryController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/books")
public class LibraryController {
    private List<Book> books = new ArrayList<>();
    private Long nextId = 1L;

    public LibraryController() {
        books.add(new Book(nextId++, "Effective Java", "Joshua Bloch", true, null));
        books.add(new Book(nextId++, "Designing Data-Intensive Applications", "Martin Kleppmann", true, null));
    }

    @GetMapping
    public List<Book> list() {
        return books;
    }

    @PostMapping
    public ResponseEntity<Book> add(@RequestBody Book book) {
        book.setId(nextId++);
        book.setAvailable(true);
        books.add(book);
        return ResponseEntity.status(HttpStatus.CREATED).body(book);
    }

    // TODO: Implement PUT /api/books/{id}/borrow
    @PutMapping("/{id}/borrow")
    public ResponseEntity<Book> borrowBook(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.notFound().build();
    }

    // TODO: Implement PUT /api/books/{id}/return
    @PutMapping("/{id}/return")
    public ResponseEntity<Book> returnBook(@PathVariable Long id) {
        return ResponseEntity.notFound().build();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'p7-1',
        name: 'GET /api/books returns library catalog',
        description: 'Lists seeded books',
        type: 'http',
        method: 'GET',
        endpoint: '/api/books',
        expectedStatus: 200,
        expectedContains: ['Effective Java'],
      },
      {
        id: 'p7-2',
        name: 'PUT /api/books/1/borrow checks out book',
        description: 'Marks Effective Java as unavailable',
        type: 'http',
        method: 'PUT',
        endpoint: '/api/books/1/borrow',
        body: { borrower: 'Elena' },
        expectedStatus: 200,
        expectedContains: ['Elena'],
      },
      {
        id: 'p7-3',
        name: 'PUT /api/books/1/return makes book available again',
        description: 'Marks Effective Java as available',
        type: 'http',
        hidden: true,
        method: 'PUT',
        endpoint: '/api/books/1/return',
        expectedStatus: 200,
        expectedContains: ['true'],
      },
    ],
  },
];
