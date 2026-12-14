import { CURRICULUM_PART_1 } from './curriculumPart1';
import { CURRICULUM_PART_2 } from './curriculumPart2';
import { CRUD_AND_AI_LESSONS } from './crudExercises';
import { CONCURRENCY_LESSONS } from './concurrencyCurriculum';
import type { LessonItem, SidebarCategory } from '../types/ide';

export const ALL_LESSONS: LessonItem[] = [
  ...CURRICULUM_PART_1,
  ...CURRICULUM_PART_2,
  ...CRUD_AND_AI_LESSONS,
  ...CONCURRENCY_LESSONS,
];

export interface LevelMeta {
  id: SidebarCategory;
  number: number;
  title: string;
  subtitle: string;
  topics: string[];
}

export const LEVELS_META: LevelMeta[] = [
  {
    id: 'level-1',
    number: 1,
    title: 'Java Foundations',
    subtitle: 'Syntax, control flow, methods, arrays & Scanner input',
    topics: ['Variables & Data Types', 'Operators & Conditions', 'Loops & Arrays', 'Methods, Strings & Input'],
  },
  {
    id: 'level-2',
    number: 2,
    title: 'Object-Oriented Programming',
    subtitle: 'Classes, constructors, super(), inheritance, encapsulation & interfaces',
    topics: ['Classes & Constructors', 'Encapsulation & Inheritance', 'super() & super.method()', 'Polymorphism & Interfaces'],
  },
  {
    id: 'level-3',
    number: 3,
    title: 'Intermediate Java',
    subtitle: 'Collections Framework (List, Map, Set, Queue, TreeMap, Comparator), exceptions & streams',
    topics: ['ArrayList, HashMap & HashSet', 'Queue, Stack & TreeMap', 'Comparable & Comparator Sorting', 'Exceptions, File I/O & Streams'],
  },
  {
    id: 'level-4',
    number: 4,
    title: 'Backend Foundations',
    subtitle: 'Client-server architecture, HTTP verbs, JSON, status codes & Postman',
    topics: ['Client-Server & HTTP', 'REST Verbs & API Testing', 'Postman Workflow & Headers'],
  },
  {
    id: 'level-5',
    number: 5,
    title: 'Spring Boot',
    subtitle: 'Controllers, DI, multipart uploads, global errors & CORS config',
    topics: ['@RestController & CRUD Mappings', '@Service & @Repository DI', 'multipart/form-data Upload & Fetch', '@RestControllerAdvice Errors', 'CORS & application.properties'],
  },
  {
    id: 'level-6',
    number: 6,
    title: 'Database Integration',
    subtitle: 'MySQL queries, Spring Data JPA entities & foreign-key relationships',
    topics: ['MySQL & SQL Queries', 'Spring Data JPA CRUD', 'Foreign Keys & @ManyToOne'],
  },
  {
    id: 'level-7',
    number: 7,
    title: 'Advanced Backend',
    subtitle: 'DTO validation, global exceptions, BCrypt security & JWT',
    topics: ['DTOs & @Valid Validation', 'Spring Security & JWT'],
  },
  {
    id: 'crud-practice',
    number: 8,
    title: 'CRUD Drills & AI API',
    subtitle: '10 CRUD drills + Gemini AI backend + real multipart file storage',
    topics: ['CRUD Basics (1-3)', 'Layers, DTOs & Validation (4-6)', 'MySQL, JPA & Pagination (7-10)', 'AI API & Multipart Files'],
  },
  {
    id: 'concurrency',
    number: 9,
    title: 'Multithreading & Concurrency',
    subtitle: 'Threads, Runnable, synchronized, AtomicInteger, ExecutorService & CompletableFuture',
    topics: ['Thread & Runnable Basics', 'Thread Safety & AtomicInteger', 'Thread Pools & CompletableFuture'],
  },
];

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  conditionText: string;
}

export const BADGES: BadgeDef[] = [
  {
    id: 'first-compile',
    title: 'First Bytecode',
    description: 'Compiled and passed your first Java coding challenge.',
    conditionText: 'Complete 1 lesson',
  },
  {
    id: 'oop-architect',
    title: 'OOP Architect',
    description: 'Mastered classes, inheritance, encapsulation, and interfaces.',
    conditionText: 'Complete all Level 2 OOP lessons',
  },
  {
    id: 'spring-ignition',
    title: 'Spring Ignition',
    description: 'Booted a Spring Boot server and served live JSON endpoints.',
    conditionText: 'Complete 2 Spring Boot lessons',
  },
  {
    id: 'data-persistence',
    title: 'Schema Guardian',
    description: 'Queried relational tables and persisted JPA entities.',
    conditionText: 'Complete Database Integration',
  },
  {
    id: 'fullstack-builder',
    title: 'Production Builder',
    description: 'Shipped a complete Spring Boot backend connected to a live frontend.',
    conditionText: 'Complete 1 real-world project',
  },
  {
    id: 'quiz-scholar',
    title: 'Concept Mastery',
    description: 'Answered 5 lesson knowledge checks accurately.',
    conditionText: 'Pass 5 quizzes',
  },
  {
    id: 'concurrency-builder',
    title: 'Parallel Thinker',
    description: 'Completed all Multithreading & Concurrency lessons safely.',
    conditionText: 'Complete Multithreading & Concurrency',
  },
];
