import type { LessonItem } from '../types/ide';

export const CRUD_AND_AI_LESSONS: LessonItem[] = [
  // 1. BEGINNER CRUD: CREATE & READ LIST
  {
    id: 'crud-01-create-list',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 1,
    title: 'CRUD 1: Create & Read List (Beginner)',
    subtitle: 'Build POST and GET endpoints to add and view notes',
    xp: 100,
    estimatedMinutes: 10,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'The C & R of CRUD (Create & Read)',
    conceptExplanation:
      'Every backend app starts with Create (`POST`) and Read (`GET`). When a user types a note and clicks Save, the browser sends JSON to `@PostMapping`. When the page loads, it asks `@GetMapping` for the list of saved notes.',
    whyItMatters:
      'Almost every feature—tweets, orders, comments, tasks—starts with these exact two routes.',
    analogy:
      'Think of a clipboard on a reception desk: `POST` writes a new sticky note and clips it on; `GET` reads the whole clipboard back to you.',
    codeWalkthrough: [
      {
        snippet: '@PostMapping\npublic Note create(@RequestBody Note input)',
        useLabel: 'Create a record',
        whatItDoes: 'Turns incoming JSON into a `Note` object, assigns an ID, and adds it to the list.',
        whyNeeded: 'Without `@RequestBody`, Spring will not read the JSON sent by the frontend.',
      },
      {
        snippet: '@GetMapping\npublic List<Note> getAll()',
        useLabel: 'Read all records',
        whatItDoes: 'Returns the full `ArrayList<Note>` as a JSON array.',
        whyNeeded: 'Lets the frontend show every saved item on screen.',
      },
    ],
    taskDescription:
      'In `NoteController.java`, complete `getAll()` to return `notes`, and complete `create(Note input)` so it gives `input` a new ID (`input.setId(nextId++)`), adds it to `notes`, and returns `input`.',
    expectedOutput: 'POST /api/notes returns note with id 1; GET /api/notes lists all notes.',
    hints: [
      'In `getAll()`: `return notes;`',
      'In `create(...)`: `input.setId(nextId++); notes.add(input); return input;`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/Note.java',
        name: 'Note.java',
        language: 'java',
        content: `package com.javalab;

public class Note {
    private Long id;
    private String title;
    private String tag;

    public Note() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTag() { return tag; }
    public void setTag(String tag) { this.tag = tag; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/NoteController.java',
        name: 'NoteController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/notes")
public class NoteController {
    private List<Note> notes = new ArrayList<>();
    private Long nextId = 1L;

    @GetMapping
    public List<Note> getAll() {
        // TODO: Return the notes list
        return new ArrayList<>();
    }

    @PostMapping
    public Note create(@RequestBody Note input) {
        // TODO: Set id with nextId++, add input to notes, and return input
        return input;
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'POST /api/notes creates note with id 1',
        description: 'Assigns ID and saves note',
        type: 'http',
        method: 'POST',
        endpoint: '/api/notes',
        body: { title: 'Learn Spring CRUD', tag: 'java' },
        expectedStatus: 200,
        expectedJsonMatch: { id: 1, title: 'Learn Spring CRUD' },
      },
      {
        id: 'tc-2',
        name: 'GET /api/notes lists created notes',
        description: 'Returns saved notes array',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/notes',
        expectedStatus: 200,
        expectedContains: ['Learn Spring CRUD'],
      },
    ],
    quiz: {
      question: 'Which annotation reads JSON from a POST request into a Java Note object?',
      options: ['@PathVariable', '@RequestParam', '@RequestBody', '@GetMapping'],
      correctIndex: 2,
      explanation: '`@RequestBody` tells Spring to turn the JSON body into your Java class.',
    },
  },

  // 2. BEGINNER CRUD: READ ONE BY ID & SEARCH FILTER
  {
    id: 'crud-02-read-one-filter',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 2,
    title: 'CRUD 2: Read by ID & Filter (Beginner)',
    subtitle: 'Fetch one record with @PathVariable or filter with @RequestParam',
    xp: 110,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Finding One Exact Item vs Searching Many',
    conceptExplanation:
      'Use `@PathVariable` when you want one exact item by its ID (`/api/notes/2`). If that ID does not exist, return `404 Not Found` instead of crashing. Use `@RequestParam` when the user optionally filters a list (`/api/notes?tag=work`).',
    whyItMatters:
      'Every detail page needs a `GET /{id}` route with a proper `404` when an item is missing.',
    analogy:
      '`@PathVariable` is asking for Apartment #2 (either it exists or 404 Not Found). `@RequestParam` is asking "show me all apartments with 2 bedrooms".',
    codeWalkthrough: [
      {
        snippet: '@GetMapping("/{id}")\npublic ResponseEntity<Note> getById(@PathVariable Long id)',
        useLabel: 'Read one by ID',
        whatItDoes: 'Reads `{id}` from the URL and returns 200 OK if found, or `ResponseEntity.notFound().build()` (404).',
        whyNeeded: 'Frontends rely on 404 to show "Item not found" cleanly.',
      },
      {
        snippet: '@RequestParam(required = false) String tag',
        useLabel: 'Optional search filter',
        whatItDoes: 'Reads `?tag=...` if provided, or `null` if skipped.',
        whyNeeded: 'One endpoint serves both the full list and filtered searches.',
      },
    ],
    taskDescription:
      'In `NoteController.java`, finish `getAll(@RequestParam(required = false) String tag)` to filter notes by matching `tag` when `tag` is provided, and finish `getById(@PathVariable Long id)` to return `ResponseEntity.ok(n)` if found or `ResponseEntity.notFound().build()`.',
    expectedOutput: 'GET /api/notes/1 returns note 1; missing ID returns HTTP 404.',
    hints: [
      'In `getById`: loop `for (Note n : notes)` and `if (n.getId().equals(id)) return ResponseEntity.ok(n);`. After loop: `return ResponseEntity.notFound().build();`.',
      'In `getAll`: if `tag == null || tag.isBlank()` return `notes`; otherwise filter `notes.stream().filter(n -> tag.equalsIgnoreCase(n.getTag())).toList()`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/Note.java',
        name: 'Note.java',
        language: 'java',
        content: `package com.javalab;

public class Note {
    private Long id;
    private String title;
    private String tag;

    public Note() {}
    public Note(Long id, String title, String tag) {
        this.id = id;
        this.title = title;
        this.tag = tag;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTag() { return tag; }
    public void setTag(String tag) { this.tag = tag; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/NoteController.java',
        name: 'NoteController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/notes")
public class NoteController {
    private List<Note> notes = new ArrayList<>(List.of(
        new Note(1L, "Buy Milk", "home"),
        new Note(2L, "Finish Spring API", "work")
    ));

    @GetMapping
    public List<Note> getAll(@RequestParam(required = false) String tag) {
        // TODO: If tag is provided and not blank, return only matching notes
        return notes;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Note> getById(@PathVariable Long id) {
        // TODO: Find note by id and return ResponseEntity.ok(note), else notFound()
        return ResponseEntity.notFound().build();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'GET /api/notes/2 returns Finish Spring API',
        description: 'Finds existing note by @PathVariable',
        type: 'http',
        method: 'GET',
        endpoint: '/api/notes/2',
        expectedStatus: 200,
        expectedContains: ['Finish Spring API'],
      },
      {
        id: 'tc-2',
        name: 'GET /api/notes?tag=work filters correctly',
        description: 'Filters by @RequestParam tag',
        type: 'http',
        method: 'GET',
        endpoint: '/api/notes?tag=work',
        expectedStatus: 200,
        expectedContains: ['Finish Spring API'],
      },
      {
        id: 'tc-3',
        name: 'Missing ID returns 404 Not Found',
        description: 'GET /api/notes/999 returns HTTP 404',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/notes/999',
        expectedStatus: 404,
      },
    ],
    quiz: {
      question: 'When `GET /api/notes/999` finds no note, what HTTP status should you return?',
      options: ['200 OK', '201 Created', '404 Not Found', '500 Internal Error'],
      correctIndex: 2,
      explanation: '404 Not Found clearly tells the client that no record exists with ID 999.',
    },
  },

  // 3. BEGINNER-MID CRUD: UPDATE & DELETE
  {
    id: 'crud-03-update-delete',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 3,
    title: 'CRUD 3: Update & Delete (Beginner)',
    subtitle: 'Edit records with @PutMapping and remove with @DeleteMapping',
    xp: 120,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'todos',
    conceptTitle: 'The U & D of CRUD (Update & Delete)',
    conceptExplanation:
      '`@PutMapping("/{id}")` updates an existing record in place using the ID from the URL and the new values from `@RequestBody`. `@DeleteMapping("/{id}")` removes the matching record from the list.',
    whyItMatters:
      'Editing a profile, marking a todo complete, or removing a cart item all rely on PUT and DELETE.',
    analogy:
      'PUT is erasing and rewriting a line on your clipboard; DELETE is tearing that sticky note off.',
    codeWalkthrough: [
      {
        snippet: '@PutMapping("/{id}")\npublic ResponseEntity<Todo> update(@PathVariable Long id, @RequestBody Todo body)',
        useLabel: 'Update existing item',
        whatItDoes: 'Finds the matching Todo by `id`, updates its title and `completed` flag, and returns 200 OK (or 404).',
        whyNeeded: 'Keeps the same ID while changing its fields.',
      },
      {
        snippet: 'boolean removed = todos.removeIf(t -> t.getId().equals(id));',
        useLabel: 'Safe remove by ID',
        whatItDoes: 'Deletes the matching Todo and tells you `true` if one was removed, or `false` if not found.',
        whyNeeded: 'Lets you return 200/204 when deleted, or 404 when the ID did not exist.',
      },
    ],
    taskDescription:
      'In `TodoController.java`, implement `update(@PathVariable Long id, @RequestBody Todo body)` to update `title` and `completed` on the matching Todo, and implement `delete(@PathVariable Long id)` using `removeIf` (returning `ResponseEntity.ok(Map.of("deleted", id))` or `404`).',
    expectedOutput: 'PUT /api/todos/1 updates task; DELETE /api/todos/1 removes it.',
    hints: [
      'In `update`: find `t` where `t.getId().equals(id)`, call `t.setTitle(body.getTitle())` and `t.setCompleted(body.isCompleted())`, return `ResponseEntity.ok(t)`.',
      'In `delete`: `boolean removed = todos.removeIf(t -> t.getId().equals(id)); if (!removed) return ResponseEntity.notFound().build(); return ResponseEntity.ok(Map.of("deleted", id));`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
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

    public Todo() {}
    public Todo(Long id, String title, boolean completed) {
        this.id = id;
        this.title = title;
        this.completed = completed;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/TodoController.java',
        name: 'TodoController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/todos")
public class TodoController {
    private List<Todo> todos = new ArrayList<>(List.of(
        new Todo(1L, "Practice Java PUT", false)
    ));
    private Long nextId = 2L;

    @GetMapping
    public List<Todo> list() {
        return todos;
    }

    @PostMapping
    public Todo create(@RequestBody Todo t) {
        t.setId(nextId++);
        todos.add(t);
        return t;
    }

    @PutMapping("/{id}")
    public ResponseEntity<Todo> update(@PathVariable Long id, @RequestBody Todo body) {
        // TODO: Find todo by id, update title & completed, return ResponseEntity.ok(t)
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> delete(@PathVariable Long id) {
        // TODO: Remove matching todo with removeIf; return 200 if deleted, else 404
        return ResponseEntity.notFound().build();
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'PUT /api/todos/1 updates todo',
        description: 'Updates title and completed flag',
        type: 'http',
        method: 'PUT',
        endpoint: '/api/todos/1',
        body: { title: 'Updated Java PUT', completed: true },
        expectedStatus: 200,
        expectedJsonMatch: { title: 'Updated Java PUT', completed: true },
      },
      {
        id: 'tc-2',
        name: 'DELETE /api/todos/1 removes todo',
        description: 'Deletes todo 1 cleanly',
        type: 'http',
        hidden: true,
        method: 'DELETE',
        endpoint: '/api/todos/1',
        expectedStatus: 200,
      },
    ],
    quiz: {
      question: 'Why does `todos.removeIf(t -> t.getId().equals(id))` work well for DELETE?',
      options: [
        'It prints all items',
        'It safely removes matching items and returns true/false if anything was deleted',
        'It updates the item title',
        'It restarts Tomcat',
      ],
      correctIndex: 1,
      explanation: '`removeIf` safely deletes matching items in one line and returns whether a match existed.',
    },
  },

  // 4. INTERMEDIATE CRUD: 3-LAYER ARCHITECTURE
  {
    id: 'crud-04-three-layers',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 4,
    title: 'CRUD 4: 3-Layer Backend Architecture (Intermediate)',
    subtitle: 'Split Controller, @Service, and @Repository cleanly',
    xp: 140,
    estimatedMinutes: 15,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Controller -> Service -> Repository Ideology',
    conceptExplanation:
      'In real Java backends, a Controller should NEVER hold lists or SQL logic directly. Instead, split work into 3 calm layers: Controller handles HTTP, `@Service` handles business rules (like checking price >= 0), and `@Repository` saves/reads data.',
    whyItMatters:
      'When apps grow to 50 endpoints, keeping HTTP, rules, and storage separate makes bugs easy to find and code easy to test.',
    analogy:
      'Think of a restaurant: Controller = Waiter (takes orders at the door), Service = Chef (checks ingredients & cooks), Repository = Pantry Clerk (gets and stores items).',
    codeWalkthrough: [
      {
        snippet: 'public ProductController(ProductService service) {\n    this.service = service;\n}',
        useLabel: 'Constructor Injection',
        whatItDoes: 'Spring automatically creates `ProductService` and hands it to `ProductController`.',
        whyNeeded: 'Cleanly wires layers together without typing `new ProductService()` everywhere.',
      },
      {
        snippet: 'if (p.getPrice() < 0) throw new IllegalArgumentException("Price cannot be negative");',
        useLabel: 'Business rule in @Service',
        whatItDoes: 'Blocks invalid negative prices before saving.',
        whyNeeded: 'Business rules belong in `@Service` so any controller or scheduled job reuses the same check.',
      },
    ],
    taskDescription:
      'In `ProductService.java`, inject `ProductRepository`, block negative prices with `IllegalArgumentException`, and call `repository.save(p)`. In `ProductController.java`, delegate `getAll()` and `create(...)` to `service`.',
    expectedOutput: 'Negative prices return HTTP 400; valid products save through Service -> Repository.',
    hints: [
      'In `ProductService.addProduct(Product p)`: check `if (p.getPrice() < 0) throw new IllegalArgumentException("Price must be >= 0"); return repository.save(p);`.',
      'In `ProductController`: return `service.listAll()` in `getAll()` and `service.addProduct(p)` in `create(p)`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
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

    public Product() {}
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ProductRepository.java',
        name: 'ProductRepository.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class ProductRepository {
    private List<Product> store = new ArrayList<>();
    private Long nextId = 1L;

    public List<Product> findAll() {
        return store;
    }

    public Product save(Product p) {
        p.setId(nextId++);
        store.add(p);
        return p;
    }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ProductService.java',
        name: 'ProductService.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class ProductService {
    private ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    public List<Product> listAll() {
        return repository.findAll();
    }

    public Product addProduct(Product p) {
        // TODO: Throw IllegalArgumentException if p.getPrice() < 0, then return repository.save(p)
        return p;
    }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ProductController.java',
        name: 'ProductController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping
    public List<Product> getAll() {
        // TODO: Return service.listAll()
        return List.of();
    }

    @PostMapping
    public Product create(@RequestBody Product p) {
        // TODO: Return service.addProduct(p)
        return p;
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Rejects negative price via Service rule',
        description: 'POST /api/products with price -5 returns 400',
        type: 'http',
        method: 'POST',
        endpoint: '/api/products',
        body: { name: 'Broken Item', price: -5 },
        expectedStatus: 400,
      },
      {
        id: 'tc-2',
        name: 'Saves valid product through 3 layers',
        description: 'POST /api/products saves Mechanical Keyboard',
        type: 'http',
        hidden: true,
        method: 'POST',
        endpoint: '/api/products',
        body: { name: 'Mechanical Keyboard', price: 89.0 },
        expectedStatus: 200,
        expectedJsonMatch: { id: 1, name: 'Mechanical Keyboard' },
      },
    ],
    quiz: {
      question: 'In the 3-layer backend model, where should business checks like `price >= 0` live?',
      options: ['In the HTML frontend only', 'In @Service', 'In pom.xml', 'In application.properties'],
      correctIndex: 1,
      explanation: 'Keeping business rules in `@Service` keeps Controllers small and storage repositories focused.',
    },
  },

  // 5. INTERMEDIATE CRUD: SAFE DTO SEPARATION
  {
    id: 'crud-05-dtos',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 5,
    title: 'CRUD 5: Request & Response DTOs (Intermediate)',
    subtitle: 'Hide internal fields with separate input & output classes',
    xp: 145,
    estimatedMinutes: 14,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Why Real Backends Use Request & Response DTOs',
    conceptExplanation:
      'Your internal database model often has private fields like `supplierCost` or `internalNotes` that customers must never see or overwrite. A Request DTO (`ProductRequest`) controls what users can send, and a Response DTO (`ProductResponse`) controls what users see back.',
    whyItMatters:
      'Protects private company fields and lets you change your database shape without breaking mobile/web clients.',
    analogy:
      'A restaurant menu (Response DTO) shows dish name and price—never the restaurant’s secret supplier cost or staff notes from the back-office sheet (Entity).',
    whySeparateClass: {
      title: 'Why create ProductRequest + ProductResponse instead of raw JSON like FastAPI?',
      fastApiComparison:
        'In Python FastAPI you might accept a raw `dict` or write Pydantic models. In Java Spring Boot, DTO classes act just like Pydantic schemas:',
      reasons: [
        {
          label: 'Block extra hacker fields',
          detail: 'Even if someone sends `{"supplierCost": 0.01}` in JSON, `ProductRequest` simply ignores it.',
        },
        {
          label: 'Never leak secrets in responses',
          detail: 'Returning `ProductResponse` guarantees `supplierCost` is never serialized into JSON.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: 'public ProductResponse create(@RequestBody ProductRequest req)',
        useLabel: 'Clean input/output contract',
        whatItDoes: 'Accepts only `name` and `price`, builds internal `Product`, and returns safe `ProductResponse`.',
        whyNeeded: 'Completely hides `supplierCost` from the public API.',
      },
    ],
    taskDescription:
      'In `ProductController.java`, update `create(@RequestBody ProductRequest req)` to create a `Product` with `req.getName()`, `req.getPrice()`, internal `supplierCost = req.getPrice() * 0.5`, add it to `db`, and return `new ProductResponse(p.getId(), p.getName(), p.getPrice())`. Update `list()` to return `List<ProductResponse>` without `supplierCost`.',
    expectedOutput: 'API returns id, name, price ONLY — never supplierCost.',
    hints: [
      'In `create`: `Product p = new Product(nextId++, req.getName(), req.getPrice(), req.getPrice() * 0.5); db.add(p); return new ProductResponse(p.getId(), p.getName(), p.getPrice());`',
      'In `list()`: `return db.stream().map(p -> new ProductResponse(p.getId(), p.getName(), p.getPrice())).toList();`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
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
    private double supplierCost;

    public Product() {}
    public Product(Long id, String name, double price, double supplierCost) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.supplierCost = supplierCost;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public double getPrice() { return price; }
    public double getSupplierCost() { return supplierCost; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ProductRequest.java',
        name: 'ProductRequest.java',
        language: 'java',
        content: `package com.javalab;

public class ProductRequest {
    private String name;
    private double price;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ProductResponse.java',
        name: 'ProductResponse.java',
        language: 'java',
        content: `package com.javalab;

public class ProductResponse {
    private Long id;
    private String name;
    private double price;

    public ProductResponse(Long id, String name, double price) {
        this.id = id;
        this.name = name;
        this.price = price;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public double getPrice() { return price; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ProductController.java',
        name: 'ProductController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private List<Product> db = new ArrayList<>();
    private Long nextId = 1L;

    @GetMapping
    public List<ProductResponse> list() {
        // TODO: Map db items to ProductResponse so supplierCost is never returned
        return List.of();
    }

    @PostMapping
    public ProductResponse create(@RequestBody ProductRequest req) {
        // TODO: Save new Product into db and return ProductResponse
        return new ProductResponse(0L, "", 0.0);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'POST returns ProductResponse with id & name',
        description: 'Creates product using Request DTO',
        type: 'http',
        method: 'POST',
        endpoint: '/api/products',
        body: { name: 'Desk Lamp', price: 40.0 },
        expectedStatus: 200,
        expectedJsonMatch: { id: 1, name: 'Desk Lamp', price: 40 },
      },
      {
        id: 'tc-2',
        name: 'GET lists ProductResponse DTOs',
        description: 'Returns saved products safely',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/products',
        expectedStatus: 200,
        expectedContains: ['Desk Lamp'],
      },
    ],
    quiz: {
      question: 'What is the main benefit of returning `ProductResponse` instead of the database `Product` class?',
      options: [
        'It makes Java compile faster',
        'It hides internal/sensitive database fields like supplierCost from API callers',
        'It deletes rows from MySQL',
        'It avoids using HTTP',
      ],
      correctIndex: 1,
      explanation: 'DTOs let you control the exact JSON fields users can send in and receive out.',
    },
  },

  // 6. INTERMEDIATE CRUD: INPUT VALIDATION & STATUS CODES
  {
    id: 'crud-06-validation',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 6,
    title: 'CRUD 6: Input Validation & Status Codes (Intermediate)',
    subtitle: 'Protect CRUD routes with @Valid, @NotBlank, and @Min',
    xp: 150,
    estimatedMinutes: 14,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Validate Inputs at the Front Door',
    conceptExplanation:
      'Good backends reject bad data immediately with `400 Bad Request` and create good records with `201 Created`. Add `@NotBlank` and `@Min(1)` to your Request DTO, then put `@Valid` in your controller parameter.',
    whyItMatters:
      'Saves you from writing nested `if/else` checks in every controller method.',
    analogy:
      'Validation annotations are bouncers checking IDs at the club door before anyone gets inside.',
    codeWalkthrough: [
      {
        snippet: '@NotBlank\nprivate String title;\n\n@Min(1)\nprivate int stock;',
        useLabel: 'Field rules on DTO',
        whatItDoes: 'Requires a non-empty `title` and `stock >= 1`.',
        whyNeeded: 'Catches blank forms or negative numbers automatically.',
      },
      {
        snippet: 'public ResponseEntity<Item> create(@Valid @RequestBody ItemRequest req)',
        useLabel: 'Trigger validation + 201',
        whatItDoes: 'Runs validation before method body and lets you return `ResponseEntity.status(201).body(item)`.',
        whyNeeded: 'Gives frontends exact `400` on invalid input and `201 Created` on success.',
      },
    ],
    taskDescription:
      'In `ItemRequest.java`, add `@NotBlank` on `title` and `@Min(1)` on `stock`. In `ItemController.java`, add `@Valid` before `@RequestBody ItemRequest req` and return `ResponseEntity.status(HttpStatus.CREATED).body(item)`.',
    expectedOutput: 'Blank title or stock 0 returns 400; valid item returns 201 Created.',
    hints: [
      'In `ItemRequest.java`, add `@NotBlank` above `title` and `@Min(1)` above `stock`.',
      'In `ItemController.java`, change `@RequestBody ItemRequest req` to `@Valid @RequestBody ItemRequest req` and return `ResponseEntity.status(HttpStatus.CREATED).body(item)`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/ItemRequest.java',
        name: 'ItemRequest.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.validation.constraints.*;

public class ItemRequest {
    // TODO: Add @NotBlank
    private String title;

    // TODO: Add @Min(1)
    private int stock;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/ItemController.java',
        name: 'ItemController.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/items")
public class ItemController {
    private List<Map<String, Object>> items = new ArrayList<>();
    private Long nextId = 1L;

    @GetMapping
    public List<Map<String, Object>> list() {
        return items;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(@RequestBody ItemRequest req) {
        // TODO: Add @Valid above and return HttpStatus.CREATED (201) below
        Map<String, Object> item = Map.of("id", nextId++, "title", req.getTitle(), "stock", req.getStock());
        items.add(item);
        return ResponseEntity.ok(item);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Blocks blank title or zero stock with 400',
        description: 'Validation rejects invalid payload',
        type: 'http',
        method: 'POST',
        endpoint: '/api/items',
        body: { title: '   ', stock: 0 },
        expectedStatus: 400,
      },
      {
        id: 'tc-2',
        name: 'Creates valid item with 201 Created',
        description: 'Valid payload returns HTTP 201',
        type: 'http',
        hidden: true,
        method: 'POST',
        endpoint: '/api/items',
        body: { title: 'USB-C Hub', stock: 12 },
        expectedStatus: 201,
        expectedContains: ['USB-C Hub'],
      },
    ],
    quiz: {
      question: 'Which HTTP status code means a new resource was created successfully?',
      options: ['200 OK', '201 Created', '400 Bad Request', '404 Not Found'],
      correctIndex: 1,
      explanation: 'POST endpoints that save a new record ideally return `201 Created`.',
    },
  },

  // 7. MID-ADVANCED CRUD: MYSQL TABLE & RAW SQL CRUD
  {
    id: 'crud-07-mysql-sql',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 7,
    title: 'CRUD 7: MySQL Table & SQL CRUD (Mid-Advanced)',
    subtitle: 'Create, Insert, Update, Delete, and Select rows in MySQL',
    xp: 160,
    estimatedMinutes: 14,
    mode: 'sql',
    previewAppId: 'console',
    conceptTitle: 'Full CRUD in MySQL',
    conceptExplanation:
      'Before Spring Data JPA writes SQL for you, knowing the 4 MySQL CRUD commands makes debugging easy: `INSERT INTO` (Create), `SELECT` (Read), `UPDATE ... SET ... WHERE` (Update), and `DELETE FROM ... WHERE` (Delete).',
    whyItMatters:
      'Every Spring Data JPA query (`findAll`, `save`, `deleteById`) turns into these exact MySQL commands.',
    analogy:
      'MySQL is a structured ledger book: `INSERT` writes a new line, `UPDATE` corrects a line, `DELETE` crosses a line out, and `SELECT` reads the page.',
    codeWalkthrough: [
      {
        snippet: 'UPDATE books SET price = 35 WHERE title = \'Clean Code\';',
        useLabel: 'Update a row in MySQL',
        whatItDoes: 'Changes the `price` column only for rows matching the `WHERE` condition.',
        whyNeeded: 'Always include `WHERE`, or MySQL would update every row in the table!',
      },
    ],
    taskDescription:
      'In `crud.sql`, insert `"Clean Code"` (author `"Robert Martin"`, price `40`), update its `price` to `35` using `UPDATE books SET price = 35 WHERE title = \'Clean Code\';`, and end with `SELECT * FROM books;` so MySQL returns the updated row.',
    expectedOutput: 'MySQL returns Clean Code with price 35.',
    hints: [
      'First run `INSERT INTO books (title, author, price) VALUES (\'Clean Code\', \'Robert Martin\', 40);`',
      'Next run `UPDATE books SET price = 35 WHERE title = \'Clean Code\';`',
      'Finally run `SELECT * FROM books;`',
    ],
    suggestedCommand: 'mvn test',
    files: [
      {
        path: 'schema.sql',
        name: 'schema.sql',
        language: 'sql',
        readOnly: true,
        content: `-- MySQL Table Definition
CREATE TABLE IF NOT EXISTS books (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    author VARCHAR(120) NOT NULL,
    price DOUBLE NOT NULL
);
`,
      },
      {
        path: 'crud.sql',
        name: 'crud.sql',
        language: 'sql',
        content: `-- Run all MySQL CRUD steps in order:
INSERT INTO books (title, author, price) VALUES ('Clean Code', 'Robert Martin', 40);

-- TODO: Update price to 35 where title = 'Clean Code'

-- TODO: Select all rows from books
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Inserts, updates price to 35, and selects Clean Code',
        description: 'MySQL returns updated book row with price 35',
        type: 'sql',
        expectedContains: ['Clean Code', '35'],
      },
    ],
    quiz: {
      question: 'What happens if you run `UPDATE books SET price = 35;` without a `WHERE` clause in MySQL?',
      options: [
        'Nothing changes',
        'Every single book row in the table gets updated to price 35',
        'Only the first row updates',
        'MySQL deletes the table',
      ],
      correctIndex: 1,
      explanation: 'Always filter `UPDATE` and `DELETE` with `WHERE` so you only touch the intended row.',
    },
  },

  // 8. ADVANCED CRUD: MYSQL + SPRING DATA JPA FULL CRUD
  {
    id: 'crud-08-jpa-mysql',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 8,
    title: 'CRUD 8: MySQL + Spring Data JPA CRUD (Advanced)',
    subtitle: 'Wire @Entity + JpaRepository for full database CRUD',
    xp: 180,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'library',
    conceptTitle: 'Zero-Boilerplate MySQL Persistence',
    conceptExplanation:
      'With `@Entity` on `Book.java`, MySQL configuration in `application.properties`, and `BookRepository extends JpaRepository<Book, Long>`, Spring generates all MySQL CRUD operations automatically (`findAll`, `save`, `findById`, `deleteById`).',
    whyItMatters:
      'This is the exact pattern used in almost every production Spring Boot microservice.',
    analogy:
      '`JpaRepository` is a smart warehouse robot wired directly to MySQL—you just give it a `Book` object and say `.save(book)`.',
    whySeparateClass: {
      title: 'Why does @Entity Book need @Id and a no-arg constructor?',
      fastApiComparison:
        'Unlike raw JSON dicts, MySQL rows need a unique primary key (`id`), and JPA uses the empty `public Book() {}` constructor to rebuild Java objects from MySQL rows.',
      reasons: [
        {
          label: 'Primary key tracking',
          detail: '`@Id` + `@GeneratedValue` lets MySQL auto-number each new book.',
        },
        {
          label: 'Same code, real MySQL storage',
          detail: 'Switching from test DB to production MySQL only changes `application.properties` URL & password.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: 'public interface BookRepository extends JpaRepository<Book, Long> {}',
        useLabel: 'MySQL repository interface',
        whatItDoes: 'Unlocks `findAll()`, `findById(id)`, `save(book)`, and `deleteById(id)`.',
        whyNeeded: 'You get full MySQL CRUD without writing manual SQL strings.',
      },
    ],
    taskDescription:
      'In `BookRepository.java`, extend `JpaRepository<Book, Long>`. In `BookController.java`, implement `list()` (`repository.findAll()`), `create(@RequestBody Book b)` (`repository.save(b)`), and `remove(@PathVariable Long id)` (`repository.deleteById(id)`).',
    expectedOutput: 'Library UI lists, adds, and deletes books backed by MySQL + JPA.',
    hints: [
      'In `BookRepository.java`: `public interface BookRepository extends JpaRepository<Book, Long> {}`',
      'In `BookController.java`: call `repository.findAll()`, `repository.save(b)`, and `repository.deleteById(id)`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/resources/application.properties',
        name: 'application.properties',
        language: 'properties',
        readOnly: true,
        content: `spring.datasource.url=jdbc:mysql://localhost:3306/javalab_db
spring.datasource.username=root
spring.datasource.password=javalab
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
spring.jpa.hibernate.ddl-auto=update
`,
      },
      {
        path: 'src/main/java/com/javalab/Book.java',
        name: 'Book.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.persistence.*;

@Entity
@Table(name = "books")
public class Book {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String author;
    private boolean available = true;

    public Book() {}
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/BookRepository.java',
        name: 'BookRepository.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
// TODO: Extend JpaRepository<Book, Long>
public interface BookRepository {
}
`,
      },
      {
        path: 'src/main/java/com/javalab/BookController.java',
        name: 'BookController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/books")
public class BookController {
    private BookRepository repository;

    public BookController(BookRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Book> list() {
        // TODO: Return repository.findAll()
        return List.of();
    }

    @PostMapping
    public Book create(@RequestBody Book b) {
        // TODO: Return repository.save(b)
        return b;
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> remove(@PathVariable Long id) {
        // TODO: Call repository.deleteById(id)
        return Map.of("deleted", id);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'POST /api/books saves entity to MySQL/JPA',
        description: 'Persists book and assigns auto-increment ID',
        type: 'http',
        method: 'POST',
        endpoint: '/api/books',
        body: { title: 'Effective Java', author: 'Joshua Bloch', available: true },
        expectedStatus: 200,
        expectedContains: ['Effective Java'],
      },
      {
        id: 'tc-2',
        name: 'GET /api/books returns saved books',
        description: 'Reads books via findAll()',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/books',
        expectedStatus: 200,
        expectedContains: ['Effective Java'],
      },
    ],
    quiz: {
      question: 'Which Spring interface gives you save(), findAll(), and deleteById() for a MySQL entity?',
      options: ['RestController', 'JpaRepository<Entity, IdType>', 'Serializable', 'ArrayList'],
      correctIndex: 1,
      explanation: 'Extending `JpaRepository<Book, Long>` tells Spring to generate full MySQL CRUD automatically.',
    },
  },

  // 9. ADVANCED CRUD: SEARCH, SORTING & PAGINATION
  {
    id: 'crud-09-pagination-sorting',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 9,
    title: 'CRUD 9: Search, Sorting & Pagination (Advanced)',
    subtitle: 'Handle large lists with ?search=, ?sortBy=, ?page=, ?size=',
    xp: 190,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Never Return 100,000 Rows at Once',
    conceptExplanation:
      'Production APIs filter, sort, and slice results into small pages (`page=0&size=2`) using query parameters. Java Streams let you chain `.filter()`, `.sorted()`, `.skip(page * size)`, and `.limit(size)` cleanly in one pipeline.',
    whyItMatters:
      'Pagination keeps API responses fast and stops browsers or mobile apps from freezing on big datasets.',
    analogy:
      'Just like Google search shows 10 results per page instead of 10 million links all at once.',
    codeWalkthrough: [
      {
        snippet: '.skip(page * size).limit(size)',
        useLabel: 'Page slicing',
        whatItDoes: 'Skips earlier pages and takes at most `size` items for the requested page.',
        whyNeeded: 'Page 0 takes items 0..size-1; Page 1 skips `size` items and takes the next chunk.',
      },
    ],
    taskDescription:
      'In `CatalogController.java`, finish `searchProducts` using a Stream pipeline: filter by `search` (case-insensitive contains on `getName()`) if provided, sort ascending by `price` when `"price".equalsIgnoreCase(sortBy)`, then apply `.skip(page * size).limit(size).toList()`.',
    expectedOutput: 'GET /api/catalog?search=pro&sortBy=price&page=0&size=2 returns sorted page.',
    hints: [
      'Start with `var stream = catalog.stream();`',
      'If `search != null && !search.isBlank()`, filter `p -> p.getName().toLowerCase().contains(search.toLowerCase())`.',
      'If `"price".equalsIgnoreCase(sortBy)`, call `stream = stream.sorted((a, b) -> Double.compare(a.getPrice(), b.getPrice()));`. Then `return stream.skip(page * size).limit(size).toList();`.',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/CatalogItem.java',
        name: 'CatalogItem.java',
        language: 'java',
        content: `package com.javalab;

public class CatalogItem {
    private Long id;
    private String name;
    private double price;

    public CatalogItem(Long id, String name, double price) {
        this.id = id;
        this.name = name;
        this.price = price;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public double getPrice() { return price; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/CatalogController.java',
        name: 'CatalogController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/catalog")
public class CatalogController {
    private List<CatalogItem> catalog = List.of(
        new CatalogItem(1L, "Laptop Pro 16", 1999.0),
        new CatalogItem(2L, "USB Mouse", 25.0),
        new CatalogItem(3L, "Keyboard Pro", 120.0),
        new CatalogItem(4L, "Webcam Pro HD", 85.0)
    );

    @GetMapping
    public List<CatalogItem> searchProducts(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "2") int size) {
        // TODO: Filter by search, sort by price if sortBy equals "price", then skip(page * size).limit(size)
        return catalog;
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Filters "pro", sorts by price, limits size=2',
        description: 'Webcam Pro HD (85) appears before Keyboard Pro (120)',
        type: 'http',
        method: 'GET',
        endpoint: '/api/catalog?search=pro&sortBy=price&page=0&size=2',
        expectedStatus: 200,
        expectedContains: ['Webcam Pro HD', 'Keyboard Pro'],
      },
      {
        id: 'tc-2',
        name: 'Page 1 skips first page items',
        description: 'GET /api/catalog?search=pro&sortBy=price&page=1&size=2 returns Laptop Pro 16',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/catalog?search=pro&sortBy=price&page=1&size=2',
        expectedStatus: 200,
        expectedContains: ['Laptop Pro 16'],
      },
    ],
    quiz: {
      question: 'If `page = 2` and `size = 10`, how many records should `.skip(...)` pass over?',
      options: ['2', '10', '20', '30'],
      correctIndex: 2,
      explanation: 'Page 0 is items 0–9, Page 1 is 10–19, so Page 2 skips `page * size = 20` items.',
    },
  },

  // 10. CAPSTONE ADVANCED CRUD: PROTECTED CRUD + ERROR HANDLING
  {
    id: 'crud-10-protected-capstone',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 10,
    title: 'CRUD 10: Protected CRUD & Errors (Capstone)',
    subtitle: 'Secure write routes with JWT tokens and clean 401/404 handling',
    xp: 210,
    estimatedMinutes: 18,
    mode: 'spring-boot',
    previewAppId: 'http-inspector',
    conceptTitle: 'Production Backend Guardrails',
    conceptExplanation:
      'In production CRUD APIs, anyone can read public announcements (`GET`), while creating or deleting (`POST`, `DELETE`) requires a valid `Authorization: Bearer <token>` header. Missing items throw `ResourceNotFoundException` (`404`) instead of returning null.',
    whyItMatters:
      'Combines authentication, CRUD, and clean HTTP error codes—the core skills for backend developer interviews.',
    analogy:
      'Anyone can read the notice board outside a library (`GET`), but you need a staff badge (`Bearer token`) to pin or remove notices (`POST`/`DELETE`).',
    codeWalkthrough: [
      {
        snippet: 'if (!JwtUtil.validateToken(authHeader)) {\n    return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));\n}',
        useLabel: 'Guard write routes',
        whatItDoes: 'Checks the JWT signature before allowing `POST` or `DELETE` to touch data.',
        whyNeeded: 'Stops unauthenticated visitors from editing or wiping your database.',
      },
    ],
    taskDescription:
      'In `PostController.java`: (1) `getById` throws `new ResourceNotFoundException("Post not found")` when no post matches `id`. (2) `create` checks `JwtUtil.validateToken(auth)` and returns `401` if missing/invalid, otherwise saves the post and returns `201 Created`.',
    expectedOutput: 'POST without token returns 401; POST with Bearer token creates post (201); missing ID returns 404.',
    hints: [
      'In `getById`: throw `new ResourceNotFoundException("Post " + id + " not found");` after the loop.',
      'In `create`: `if (auth == null || !JwtUtil.validateToken(auth)) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));`',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/java/com/javalab/PostController.java',
        name: 'PostController.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/posts")
public class PostController {
    private List<Map<String, Object>> posts = new ArrayList<>();
    private Long nextId = 1L;

    @GetMapping
    public List<Map<String, Object>> list() {
        return posts;
    }

    @GetMapping("/{id}")
    public Map<String, Object> getById(@PathVariable Long id) {
        for (Map<String, Object> p : posts) {
            if (p.get("id").equals(id)) return p;
        }
        // TODO: Throw new ResourceNotFoundException("Post not found")
        return Map.of();
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody Map<String, String> body) {
        // TODO: Check JwtUtil.validateToken(auth); if invalid return 401
        Map<String, Object> post = new HashMap<>();
        post.put("id", nextId++);
        post.put("title", body.get("title"));
        post.put("author", JwtUtil.extractUsername(auth));
        posts.add(post);
        return ResponseEntity.status(201).body(post);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'Blocks unauthenticated POST with 401',
        description: 'Rejects missing Authorization header',
        type: 'http',
        method: 'POST',
        endpoint: '/api/posts',
        body: { title: 'Unauthorized Try' },
        expectedStatus: 401,
      },
      {
        id: 'tc-2',
        name: 'Returns 404 when post ID is missing',
        description: 'Throws ResourceNotFoundException -> 404',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/posts/999',
        expectedStatus: 404,
      },
    ],
    quiz: {
      question: 'Why should write operations (`POST`, `PUT`, `DELETE`) verify a JWT token on the server?',
      options: [
        'Because frontend checks alone can be bypassed with curl or Postman',
        'Because Java does not allow GET requests',
        'To make the terminal dark',
        'To convert SQL into JSON',
      ],
      correctIndex: 0,
      explanation: 'Anyone can send requests directly with `curl`, so security checks must always live on the backend server.',
    },
  },

  // 11. READY-MADE AI API INTEGRATION GUIDE & LIVE DEMO
  {
    id: 'crud-11-ai-connect',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 11,
    title: 'Connect AI API to Spring Boot (Ready-Made)',
    subtitle: 'Complete working Java backend calling Gemini AI safely',
    xp: 220,
    estimatedMinutes: 12,
    mode: 'spring-boot',
    previewAppId: 'ai-assistant',
    conceptTitle: 'How a Java Backend Connects to an AI API',
    conceptExplanation:
      'This problem is 100% ready-made so you can study the pattern and run it right away! Your browser sends a question to your Spring Boot endpoint `POST /api/ai/ask`. Then `AiService.java` attaches a clear system instruction, calls `GeminiClient.generate(...)` securely on the server (so your API key stays secret), and returns an `AiResponse` DTO.',
    whyItMatters:
      'Never put an AI API key inside frontend React/HTML code where anyone can copy it. Always route AI requests through your Spring Boot backend first so you can validate prompts, track users, and keep secrets hidden.',
    analogy:
      'Think of your API key like your house key: you keep it safely inside your backend server (`AiService`), never taped to the front window (browser)!',
    whySeparateClass: {
      title: 'Why AiRequest.java + AiResponse.java + AiService.java?',
      fastApiComparison:
        'Each file has one simple job so your AI feature stays clean and production-ready:',
      reasons: [
        {
          label: 'AiRequest.java (Input DTO)',
          detail: 'Checks `@NotBlank` so blank questions are blocked with `400 Bad Request` before wasting AI quota.',
        },
        {
          label: 'AiService.java (AI Logic)',
          detail: 'Holds the `systemInstruction` and calls `GeminiClient.generate(...)` on the server.',
        },
        {
          label: 'AiResponse.java (Output DTO)',
          detail: 'Returns clean JSON (`answer` + `model`) back to the frontend UI.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: '@PostMapping("/ask")\npublic ResponseEntity<AiResponse> ask(@Valid @RequestBody AiRequest req)',
        useLabel: 'AI endpoint entry',
        whatItDoes: 'Validates the user prompt and passes it to `aiService.askTutor(req.getPrompt())`.',
        whyNeeded: 'Gives your React frontend a single safe endpoint (`POST /api/ai/ask`) to call.',
      },
      {
        snippet: 'String reply = GeminiClient.generate(systemPrompt, userPrompt);',
        useLabel: 'Server-side AI call',
        whatItDoes: 'Sends your system instructions + user prompt to the Gemini model using the server secret key.',
        whyNeeded: 'Keeps `GEMINI_API_KEY` locked on the backend server.',
      },
    ],
    taskDescription:
      'All files are already written and ready to run! Inspect `AiRequest.java`, `AiResponse.java`, `AiService.java`, and `AiController.java`, click **Run Backend** (or type `mvn spring-boot:run`), run **Test** to verify prompt validation, then ask any Java question in the **Live Preview** AI Tutor on the right!',
    expectedOutput: 'Live AI Tutor answers questions via POST /api/ai/ask; blank prompts return 400.',
    hints: [
      'Click Run Backend, then switch to the Live Preview panel on the right and type a question like "What is super() in Java?".',
      'Try editing `systemPrompt` in `AiService.java` and clicking Restart Backend to customize the AI persona!',
    ],
    suggestedCommand: 'mvn spring-boot:run',
    files: [
      {
        path: 'src/main/resources/application.properties',
        name: 'application.properties',
        language: 'properties',
        readOnly: true,
        content: `# Spring Boot AI Config (Key is loaded safely from server environment, never in browser)
ai.gemini.model=gemini-4-hydrogen
ai.gemini.api-key=\${GEMINI_API_KEY}
`,
      },
      {
        path: 'src/main/java/com/javalab/AiRequest.java',
        name: 'AiRequest.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.validation.constraints.NotBlank;

public class AiRequest {
    @NotBlank
    private String prompt;

    public AiRequest() {}

    public String getPrompt() { return prompt; }
    public void setPrompt(String prompt) { this.prompt = prompt; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/AiResponse.java',
        name: 'AiResponse.java',
        language: 'java',
        content: `package com.javalab;

public class AiResponse {
    private String answer;
    private String model;

    public AiResponse(String answer, String model) {
        this.answer = answer;
        this.model = model;
    }

    public String getAnswer() { return answer; }
    public String getModel() { return model; }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/AiService.java',
        name: 'AiService.java',
        language: 'java',
        content: `package com.javalab;

import org.springframework.stereotype.Service;

@Service
public class AiService {
    public AiResponse askTutor(String userPrompt) {
        String systemPrompt = "You are a friendly Java & Spring Boot mentor. Answer in 2-3 clear, simple sentences.";
        String answer = GeminiClient.generate(systemPrompt, userPrompt);
        return new AiResponse(answer, "gemini-4-hydrogen");
    }
}
`,
      },
      {
        path: 'src/main/java/com/javalab/AiController.java',
        name: 'AiController.java',
        language: 'java',
        content: `package com.javalab;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {
    private AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("AI Gateway Ready");
    }

    @PostMapping("/ask")
    public ResponseEntity<AiResponse> ask(@Valid @RequestBody AiRequest req) {
        AiResponse result = aiService.askTutor(req.getPrompt());
        return ResponseEntity.ok(result);
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'GET /api/ai/health confirms AI backend is wired',
        description: 'Returns AI Gateway Ready',
        type: 'http',
        method: 'GET',
        endpoint: '/api/ai/health',
        expectedStatus: 200,
        expectedContains: ['AI Gateway Ready'],
      },
      {
        id: 'tc-2',
        name: 'Rejects blank AI prompt with 400 Bad Request',
        description: '@Valid blocks empty prompts before calling Gemini',
        type: 'http',
        method: 'POST',
        endpoint: '/api/ai/ask',
        body: { prompt: '   ' },
        expectedStatus: 400,
      },
      {
        id: 'tc-3',
        name: 'POST /api/ai/ask builds AiResponse DTO cleanly',
        description: 'Service returns structured AiResponse with model name',
        type: 'http',
        hidden: true,
        method: 'POST',
        endpoint: '/api/ai/ask',
        body: { prompt: 'Explain Spring Boot @Service simply' },
        expectedStatus: 200,
        expectedContains: ['gemini-4-hydrogen'],
      },
    ],
    quiz: {
      question: 'Why should your Spring Boot backend call the AI API instead of your frontend JavaScript?',
      options: [
        'Browsers cannot make HTTP POST requests',
        'It keeps your secret API key hidden on the server and lets you validate prompts',
        'Java runs slower than browsers',
        'MySQL requires AI keys',
      ],
      correctIndex: 1,
      explanation: 'Keeping AI calls on your backend server protects your API key and enforces validation & rate limits.',
    },
  },

  // 12. REAL MULTIPART FILE UPLOAD & BINARY RETRIEVAL
  {
    id: 'crud-12-multipart-files',
    levelId: 'crud-practice',
    levelNumber: 8,
    levelTitle: 'CRUD Mastery & AI API',
    order: 12,
    title: 'Multipart Upload & File Download (Real Backend)',
    subtitle: 'Accept multipart/form-data files and send real files back to the browser',
    xp: 230,
    estimatedMinutes: 16,
    mode: 'spring-boot',
    previewAppId: 'multipart-files',
    conceptTitle: 'Sending & Downloading Real Files with multipart/form-data',
    conceptExplanation:
      'JSON is great for simple text and numbers, like a name or price. But pictures, PDFs, and CSV files are made of raw bytes, not plain JSON text. So browsers send files inside `multipart/form-data`—a request split into labeled pockets (`MultipartFile` for the file, `@RequestParam` for notes). When the user wants the file back, your backend returns `ResponseEntity<byte[]>` with its name and file type so the browser can show or download it.',
    whyItMatters:
      'Almost every real app needs file upload and download—profile photos, receipts, resumes, and attachments.',
    analogy:
      'JSON is a plain postcard where you can only write words. `multipart/form-data` is a shipping box with two labeled pockets: Pocket 1 holds your photo (`MultipartFile`), and Pocket 2 holds a note (`description`). Later, `ResponseEntity<byte[]>` mails that exact photo back with a sticky label telling the browser its filename.',
    whySeparateClass: {
      title: 'Why store a StoredFile.java class instead of returning file bytes everywhere?',
      fastApiComparison:
        'Instead of mixing big raw file bytes and file details in messy maps, `StoredFile.java` keeps `filename`, `contentType`, `size`, `description`, and `byte[] data` in one clean Java box.',
      reasons: [
        {
          label: 'Fast file list on screen (GET /api/files)',
          detail: 'You can send a small list of file names and sizes first without sending heavy file bytes until someone clicks Download.',
        },
        {
          label: 'Right preview in the browser (GET /api/files/{id}/download)',
          detail: 'Because `StoredFile` remembers the file type (like `text/plain` or `image/png`), the browser knows whether to show an image or download a file.',
        },
      ],
    },
    codeWalkthrough: [
      {
        snippet: '@PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)\npublic Map<String, Object> upload(@RequestParam("file") MultipartFile file, ...)',
        useLabel: 'Open the uploaded file pocket',
        whatItDoes: 'Reads the uploaded file bytes with `file.getBytes()` plus its original name (`file.getOriginalFilename()`) and size (`file.getSize()`).',
        whyNeeded: 'Normal `@RequestBody` only understands text JSON—`MultipartFile` is required for real files.',
      },
      {
        snippet: 'return ResponseEntity.ok()\n    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\\"" + stored.getFilename() + "\\"")\n    .contentType(MediaType.parseMediaType(stored.getContentType()))\n    .body(stored.getData());',
        useLabel: 'Send the real file back',
        whatItDoes: 'Attaches the filename and file type labels, then sends the raw bytes (`byte[]`) back to the browser.',
        whyNeeded: 'Lets the browser preview images/text cleanly or save the exact original file to disk.',
      },
    ],
    taskDescription:
      'In `FileController.java`: (1) Finish `upload(...)` so if `file.isEmpty()` it throws `new IllegalArgumentException("File cannot be empty")`, otherwise saves a new `StoredFile` with `file.getBytes()` and returns `toSummary(saved)`. (2) Finish `download(@PathVariable Long id)` to find the file (or throw `ResourceNotFoundException` if missing) and return `ResponseEntity.ok().header(...).contentType(...).body(found.getData())`.',
    expectedOutput: 'Upload files in Live Preview, see them in GET /api/files, and preview or download the real file via GET /api/files/{id}/download.',
    hints: [
      'In `upload`: `StoredFile saved = new StoredFile(nextId++, file.getOriginalFilename(), file.getContentType(), file.getSize(), description, file.getBytes()); files.add(saved);`',
      'Return `toSummary(saved)` from `upload`.',
      'In `download`: loop over `files`, find matching `id`, and return `ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\\"" + f.getFilename() + "\\"").contentType(MediaType.parseMediaType(f.getContentType())).body(f.getData());`. Throw `new ResourceNotFoundException("File not found")` after the loop.',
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
        Map<String, Object> meta = new HashMap<>();
        meta.put("id", f.getId());
        meta.put("filename", f.getFilename());
        meta.put("contentType", f.getContentType());
        meta.put("size", f.getSize());
        meta.put("description", f.getDescription());
        return meta;
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        List<Map<String, Object>> summaries = new ArrayList<>();
        for (StoredFile f : files) {
            summaries.add(toSummary(f));
        }
        return summaries;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "description", defaultValue = "") String description) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File cannot be empty");
        }
        // TODO: Create StoredFile with file.getBytes(), add to files, and return toSummary(saved)
        return Map.of("status", "todo");
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(@PathVariable Long id) {
        // TODO: Find StoredFile by id, return ResponseEntity.ok() with Content-Disposition + Content-Type + body(f.getData())
        throw new ResourceNotFoundException("File not found");
    }
}
`,
      },
    ],
    testCases: [
      {
        id: 'tc-1',
        name: 'POST /api/files/upload accepts multipart/form-data file',
        description: 'Stores MultipartFile filename, size, description, and bytes',
        type: 'http',
        method: 'POST',
        endpoint: '/api/files/upload',
        multipart: {
          fileField: 'file',
          fileName: 'hello-backend.txt',
          contentType: 'text/plain',
          content: 'Spring Boot Multipart Storage Works!',
          fields: { description: 'Starter test file' },
        },
        expectedStatus: 200,
        expectedContains: ['hello-backend.txt', 'Starter test file'],
      },
      {
        id: 'tc-2',
        name: 'GET /api/files/1/download retrieves original file bytes',
        description: 'Returns stored binary payload with original file content',
        type: 'http',
        hidden: true,
        method: 'GET',
        endpoint: '/api/files/1/download',
        expectedStatus: 200,
        expectedContains: ['Spring Boot Multipart Storage Works!'],
      },
    ],
    quiz: {
      question: 'Which Spring Boot type represents an uploaded file inside a `multipart/form-data` request?',
      options: ['@RequestBody String', 'MultipartFile', 'ResultSet', 'HashSet'],
      correctIndex: 1,
      explanation: 'Spring Boot binds uploaded form-data binary files to `MultipartFile` via `@RequestParam("file")`.',
    },
  },
];
