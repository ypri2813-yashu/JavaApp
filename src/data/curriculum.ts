import { CURRICULUM_PART_1 } from './curriculumPart1';
import { CURRICULUM_PART_2 } from './curriculumPart2';
import type { LessonItem, SidebarCategory } from '../types/ide';

export const ALL_LESSONS: LessonItem[] = [...CURRICULUM_PART_1, ...CURRICULUM_PART_2];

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
    subtitle: 'Classes, constructors, inheritance, encapsulation & interfaces',
    topics: ['Classes & Constructors', 'Encapsulation & Inheritance', 'Polymorphism & Interfaces'],
  },
  {
    id: 'level-3',
    number: 3,
    title: 'Intermediate Java',
    subtitle: 'Collections, exception handling, files, lambdas & streams',
    topics: ['ArrayList, HashMap & HashSet', 'Exceptions & File I/O', 'Generics, Lambdas & Streams'],
  },
  {
    id: 'level-4',
    number: 4,
    title: 'Backend Foundations',
    subtitle: 'Client-server architecture, HTTP verbs, JSON & status codes',
    topics: ['Client-Server & HTTP', 'REST Verbs & API Testing'],
  },
  {
    id: 'level-5',
    number: 5,
    title: 'Spring Boot',
    subtitle: 'Controllers, mappings, dependency injection, services & repositories',
    topics: ['@RestController & @GetMapping', '@PostMapping & @RequestBody', '@PutMapping & @DeleteMapping', '@Service & @Repository DI'],
  },
  {
    id: 'level-6',
    number: 6,
    title: 'Database Integration',
    subtitle: 'MySQL queries, JDBC & Spring Data JPA entities',
    topics: ['MySQL & SQL Queries', 'Spring Data JPA CRUD'],
  },
  {
    id: 'level-7',
    number: 7,
    title: 'Advanced Backend',
    subtitle: 'DTO validation, global exceptions, BCrypt security & JWT',
    topics: ['DTOs & @Valid Validation', 'Spring Security & JWT'],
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
];
