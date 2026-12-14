export type ThemeMode = 'light' | 'dark';

export type NavSection = 'workspace' | 'roadmap' | 'projects' | 'progress';

export type SidebarCategory =
  | 'dashboard'
  | 'level-1'
  | 'level-2'
  | 'level-3'
  | 'level-4'
  | 'level-5'
  | 'level-6'
  | 'level-7'
  | 'crud-practice'
  | 'concurrency'
  | 'projects';

export interface ProjectFile {
  path: string;
  name: string;
  language: 'java' | 'xml' | 'properties' | 'sql' | 'json';
  content: string;
  readOnly?: boolean;
}

export interface TestCaseSpec {
  id: string;
  name: string;
  description: string;
  hidden?: boolean;
  type: 'stdout' | 'http' | 'unit' | 'sql';
  stdin?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  endpoint?: string;
  body?: unknown;
  multipart?: {
    fileField?: string;
    fileName: string;
    contentType: string;
    content: string;
    fields?: Record<string, string>;
  };
  headers?: Record<string, string>;
  expectedStatus?: number;
  expectedContains?: string[];
  expectedHeaders?: Record<string, string>;
  expectedJsonMatch?: Record<string, unknown>;
  assertExpression?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CodeHighlightItem {
  snippet: string;
  useLabel: string;
  whatItDoes: string;
  whyNeeded: string;
}

export interface LessonItem {
  id: string;
  levelId: SidebarCategory;
  levelNumber: number;
  levelTitle: string;
  order: number;
  title: string;
  subtitle: string;
  xp: number;
  estimatedMinutes: number;
  mode: 'java' | 'spring-boot' | 'http-concept' | 'sql';
  previewAppId?:
    | 'console'
    | 'http-inspector'
    | 'students'
    | 'todos'
    | 'employees'
    | 'expenses'
    | 'auth'
    | 'ecommerce'
    | 'library'
    | 'ai-assistant'
    | 'multipart-files';
  conceptTitle: string;
  conceptExplanation: string;
  whyItMatters: string;
  analogy: string;
  whySeparateClass?: {
    title: string;
    fastApiComparison: string;
    reasons: { label: string; detail: string }[];
  };
  codeWalkthrough: CodeHighlightItem[];
  taskDescription: string;
  expectedOutput: string;
  hints: string[];
  files: ProjectFile[];
  testCases: TestCaseSpec[];
  quiz: QuizQuestion;
  suggestedCommand: string;
}

export interface ProjectItem {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  xp: number;
  previewAppId:
    | 'students'
    | 'todos'
    | 'employees'
    | 'expenses'
    | 'auth'
    | 'ecommerce'
    | 'library';
  description: string;
  codeWalkthrough?: CodeHighlightItem[];
  endpointsRequired: {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    summary: string;
  }[];
  hints: string[];
  files: ProjectFile[];
  testCases: TestCaseSpec[];
}

export interface DiagnosticItem {
  file: string;
  line: number;
  column: number;
  severity: 'error' | 'warning';
  message: string;
  suggestion?: string;
}

export interface TestCaseResult {
  id: string;
  name: string;
  hidden: boolean;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface ExecutionResult {
  success: boolean;
  stdout: string;
  stderr: string;
  diagnostics: DiagnosticItem[];
  compileTimeMs: number;
  runTimeMs: number;
  serverStarted?: boolean;
  serverPort?: number;
  endpoints?: { method: string; path: string; handler: string }[];
  testResults?: TestCaseResult[];
  suggestions?: string[];
}

export interface TerminalLine {
  id: string;
  type: 'command' | 'stdout' | 'stderr' | 'success' | 'info' | 'http';
  text: string;
  timestamp?: string;
}

export interface UserProgress {
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  completedLessons: string[];
  completedProjects: string[];
  completedQuizzes: string[];
  earnedBadges: string[];
  learnerName: string;
}
