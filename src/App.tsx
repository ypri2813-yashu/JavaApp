import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Globe, GitBranch, Terminal as TerminalIcon, X, CheckCircle2, Circle, AlertCircle, Info } from 'lucide-react';
import { TopNav } from './components/TopNav';
import { LeftSidebar } from './components/LeftSidebar';
import { InstructionsPanel } from './components/InstructionsPanel';
import { CodeEditorPanel } from './components/CodeEditorPanel';
import { TerminalPanel } from './components/TerminalPanel';
import { LivePreviewPanel } from './components/LivePreviewPanel';
import { ApiFlowChart } from './components/ApiFlowChart';
import {
  DashboardView,
  ProgressView,
  ProjectsView,
  RoadmapView,
} from './components/WorkspaceViews';
import { ALL_LESSONS } from './data/curriculum';
import { PROJECTS } from './data/projects';
import type {
  DiagnosticItem,
  ExecutionResult,
  NavSection,
  ProjectFile,
  TerminalLine,
  TestCaseResult,
  ThemeMode,
  UserProgress,
} from './types/ide';

const INITIAL_PROGRESS: UserProgress = {
  xp: 0,
  streakDays: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  completedLessons: [],
  completedProjects: [],
  completedQuizzes: [],
  earnedBadges: [],
  learnerName: 'Developer',
};

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('javalab-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

function getOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem('javalab-session-id');
    if (existing) return existing;
    const created = `u_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('javalab-session-id', created);
    return created;
  } catch {
    return 'local';
  }
}

function loadInitialProgress(): UserProgress {
  try {
    const raw = localStorage.getItem('javalab-progress');
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as UserProgress;
    const today = new Date().toISOString().slice(0, 10);
    if (parsed.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      parsed.streakDays =
        parsed.lastActiveDate === yesterday ? parsed.streakDays + 1 : 1;
      parsed.lastActiveDate = today;
    }
    return { ...INITIAL_PROGRESS, ...parsed };
  } catch {
    return INITIAL_PROGRESS;
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [sessionId] = useState<string>(getOrCreateSessionId);
  const [progress, setProgress] = useState<UserProgress>(loadInitialProgress);
  const [activeNav, setActiveNav] = useState<NavSection>('workspace');
  const [workspaceMode, setWorkspaceMode] = useState<'dashboard' | 'lesson' | 'project'>('lesson');
  const [activeLessonId, setActiveLessonId] = useState<string>(ALL_LESSONS[0].id);
  const [activeProjectId, setActiveProjectId] = useState<string>(PROJECTS[0].id);

  // IDE Panels Layout State (Tutorial & Live Preview hidden by default for a clean workspace)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [instructionsCollapsed, setInstructionsCollapsed] = useState(true);
  const [previewCollapsed, setPreviewCollapsed] = useState(true);
  const [flowModalOpen, setFlowModalOpen] = useState(false);
  const [terminalCollapsed, setTerminalCollapsed] = useState(true);
  const [terminalExpanded, setTerminalExpanded] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const preFocusRef = useRef<{
    sidebarCollapsed: boolean;
    instructionsCollapsed: boolean;
    previewCollapsed: boolean;
  } | null>(null);

  const [instructionsWidth, setInstructionsWidth] = useState(330);
  const [previewWidth, setPreviewWidth] = useState(360);
  const [terminalHeight, setTerminalHeight] = useState(210);

  // Active Files & Execution State
  const [files, setFiles] = useState<ProjectFile[]>(ALL_LESSONS[0].files);
  const [activeFilePath, setActiveFilePath] = useState<string>(ALL_LESSONS[0].files[0].path);
  const [dirtyFiles, setDirtyFiles] = useState<Record<string, boolean>>({});
  const [diagnostics, setDiagnostics] = useState<DiagnosticItem[]>([]);
  const [testResults, setTestResults] = useState<TestCaseResult[] | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [lastExecution, setLastExecution] = useState<ExecutionResult | null>(null);
  const [serverRunning, setServerRunning] = useState(false);
  const [endpoints, setEndpoints] = useState<{ method: string; path: string; handler: string }[]>([]);
  const [stdinValue, setStdinValue] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState<{
    id: number;
    kind: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [tutorialHoverPos, setTutorialHoverPos] = useState<{ top: number; left: number } | null>(null);
  const tutorialHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openTutorialFlyout = useCallback((el: HTMLElement) => {
    if (tutorialHoverTimerRef.current) {
      clearTimeout(tutorialHoverTimerRef.current);
      tutorialHoverTimerRef.current = null;
    }
    const rect = el.getBoundingClientRect();
    const maxTop = typeof window !== 'undefined' ? Math.max(56, window.innerHeight - 380) : rect.top;
    setTutorialHoverPos({
      top: Math.max(52, Math.min(rect.top, maxTop)),
      left: rect.right + 4,
    });
  }, []);

  const scheduleCloseTutorialFlyout = useCallback(() => {
    if (tutorialHoverTimerRef.current) {
      clearTimeout(tutorialHoverTimerRef.current);
    }
    tutorialHoverTimerRef.current = setTimeout(() => {
      setTutorialHoverPos(null);
    }, 180);
  }, []);

  const showToast = useCallback((kind: 'success' | 'error' | 'info', message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), kind, message });
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    {
      id: 'init-1',
      type: 'info',
      text: 'JAVA LAB isolated execution environment ready. Type `help` for available commands.',
    },
  ]);

  // Sync theme to <html> and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('javalab-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist user progress
  useEffect(() => {
    try {
      localStorage.setItem('javalab-progress', JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  const currentLesson = useMemo(
    () =>
      workspaceMode === 'lesson'
        ? ALL_LESSONS.find((l) => l.id === activeLessonId) || ALL_LESSONS[0]
        : undefined,
    [workspaceMode, activeLessonId]
  );

  const currentProject = useMemo(
    () =>
      workspaceMode === 'project'
        ? PROJECTS.find((p) => p.id === activeProjectId) || PROJECTS[0]
        : undefined,
    [workspaceMode, activeProjectId]
  );

  const activeItemId = currentLesson?.id ?? currentProject?.id ?? 'dashboard';
  const activeMode = currentLesson?.mode ?? 'spring-boot';
  const activePreviewId =
    currentLesson?.previewAppId ?? currentProject?.previewAppId ?? 'console';
  const activeTestCases = currentLesson?.testCases ?? currentProject?.testCases ?? [];

  const isBusyRef = useRef(false);
  const activeItemIdRef = useRef(activeItemId);
  const dirtyFilesRef = useRef(dirtyFiles);
  activeItemIdRef.current = activeItemId;
  dirtyFilesRef.current = dirtyFiles;

  // Load persisted files when switching lesson/project
  useEffect(() => {
    if (workspaceMode === 'dashboard') return;
    const starterFiles = currentLesson?.files ?? currentProject?.files ?? [];
    const targetItemId = activeItemId;
    setFiles(starterFiles);
    setActiveFilePath(
      starterFiles.find((f) => !f.readOnly)?.path || starterFiles[0]?.path || ''
    );
    setDirtyFiles({});
    setDiagnostics([]);
    setTestResults(null);
    setSuggestions([]);
    setLastExecution(null);
    setServerRunning(false);
    setEndpoints([]);

    let cancelled = false;
    fetch('/api/workspace/load', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, itemId: targetItemId, starterFiles }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (
          cancelled ||
          activeItemIdRef.current !== targetItemId ||
          !data?.ok ||
          !Array.isArray(data.files)
        ) {
          return;
        }
        const loadedFiles = data.files as ProjectFile[];
        setFiles((currentFiles) => {
          const currentByPath = new Map(currentFiles.map((f) => [f.path, f]));
          const dirtyMap = dirtyFilesRef.current;
          if (Object.values(dirtyMap).some(Boolean)) {
            return loadedFiles.map((lf) =>
              dirtyMap[lf.path] && currentByPath.has(lf.path)
                ? currentByPath.get(lf.path)!
                : lf
            );
          }
          return loadedFiles;
        });
        setActiveFilePath((prevPath) =>
          loadedFiles.some((f) => f.path === prevPath)
            ? prevPath
            : loadedFiles.find((f) => !f.readOnly)?.path || loadedFiles[0]?.path || ''
        );
      })
      .catch(() => {});

    fetch(
      `/api/execute/spring/status?sessionId=${encodeURIComponent(sessionId)}&itemId=${encodeURIComponent(targetItemId)}`
    )
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && activeItemIdRef.current === targetItemId && data) {
          setServerRunning(Boolean(data.running));
          setEndpoints(Array.isArray(data.endpoints) ? data.endpoints : []);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeItemId, workspaceMode, sessionId]);

  const appendTerminal = useCallback(
    (entries: Omit<TerminalLine, 'id'>[]) => {
      setTerminalLines((prev) => [
        ...prev.slice(-200),
        ...entries.map((e, i) => ({
          ...e,
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        })),
      ]);
    },
    []
  );

  // Badge evaluation helper
  const computeBadges = useCallback((next: UserProgress): string[] => {
    const badges = new Set(next.earnedBadges);
    if (next.completedLessons.length >= 1) badges.add('first-compile');
    if (
      ALL_LESSONS.filter((l) => l.levelId === 'level-2').every((l) =>
        next.completedLessons.includes(l.id)
      )
    ) {
      badges.add('oop-architect');
    }
    if (
      ALL_LESSONS.filter((l) => l.levelId === 'level-5' && next.completedLessons.includes(l.id))
        .length >= 2
    ) {
      badges.add('spring-ignition');
    }
    if (
      ALL_LESSONS.filter((l) => l.levelId === 'level-6').every((l) =>
        next.completedLessons.includes(l.id)
      )
    ) {
      badges.add('data-persistence');
    }
    if (next.completedProjects.length >= 1) badges.add('fullstack-builder');
    if (next.completedQuizzes.length >= 5) badges.add('quiz-scholar');
    if (
      ALL_LESSONS.filter((l) => l.levelId === 'concurrency').every((l) =>
        next.completedLessons.includes(l.id)
      )
    ) {
      badges.add('concurrency-builder');
    }
    return [...badges];
  }, []);

  const awardCompletion = useCallback(
    (kind: 'lesson' | 'project' | 'quiz', id: string, xpReward: number) => {
      setProgress((prev) => {
        const next = { ...prev };
        if (kind === 'lesson' && !next.completedLessons.includes(id)) {
          next.completedLessons = [...next.completedLessons, id];
          next.xp += xpReward;
        } else if (kind === 'project' && !next.completedProjects.includes(id)) {
          next.completedProjects = [...next.completedProjects, id];
          next.xp += xpReward;
        } else if (kind === 'quiz' && !next.completedQuizzes.includes(id)) {
          next.completedQuizzes = [...next.completedQuizzes, id];
          next.xp += xpReward;
        }
        next.earnedBadges = computeBadges(next);
        return next;
      });
    },
    [computeBadges]
  );

  const toggleCompletion = useCallback(
    (kind: 'lesson' | 'project', id: string, xpReward: number) => {
      setProgress((prev) => {
        const next = { ...prev };
        if (kind === 'lesson') {
          const exists = next.completedLessons.includes(id);
          next.completedLessons = exists
            ? next.completedLessons.filter((item) => item !== id)
            : [...next.completedLessons, id];
          next.xp = exists ? Math.max(0, next.xp - xpReward) : next.xp + xpReward;
        } else {
          const exists = next.completedProjects.includes(id);
          next.completedProjects = exists
            ? next.completedProjects.filter((item) => item !== id)
            : [...next.completedProjects, id];
          next.xp = exists ? Math.max(0, next.xp - xpReward) : next.xp + xpReward;
        }
        next.earnedBadges = computeBadges(next);
        return next;
      });
    },
    [computeBadges]
  );

  const handleToggleFocusMode = useCallback(() => {
    setFocusMode((prev) => {
      if (!prev) {
        preFocusRef.current = {
          sidebarCollapsed,
          instructionsCollapsed,
          previewCollapsed,
        };
        setSidebarCollapsed(true);
        setInstructionsCollapsed(true);
        setPreviewCollapsed(true);
        return true;
      } else {
        const saved = preFocusRef.current;
        setSidebarCollapsed(saved?.sidebarCollapsed ?? false);
        setInstructionsCollapsed(saved?.instructionsCollapsed ?? false);
        setPreviewCollapsed(saved?.previewCollapsed ?? false);
        return false;
      }
    });
  }, [sidebarCollapsed, instructionsCollapsed, previewCollapsed]);

  const handleSaveFiles = useCallback(async () => {
    await fetch('/api/workspace/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, itemId: activeItemId, files }),
    });
    setDirtyFiles({});
    appendTerminal([{ type: 'info', text: `Saved ${files.length} workspace file(s).` }]);
    showToast('info', `Saved ${files.length} file(s)`);
  }, [sessionId, activeItemId, files, appendTerminal, showToast]);

  const handleCreateFile = useCallback(
    async (newFile: ProjectFile) => {
      const nextFiles = [...files, newFile];
      setFiles(nextFiles);
      setActiveFilePath(newFile.path);
      setDirtyFiles((prev) => ({ ...prev, [newFile.path]: false }));
      await fetch('/api/workspace/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, itemId: activeItemId, files: nextFiles }),
      }).catch(() => {});
      appendTerminal([{ type: 'info', text: `Created ${newFile.path}` }]);
    },
    [files, sessionId, activeItemId, appendTerminal]
  );

  const handleDeleteFile = useCallback(
    async (targetPath: string) => {
      if (files.length <= 1) return;
      const nextFiles = files.filter((f) => f.path !== targetPath);
      setFiles(nextFiles);
      if (activeFilePath === targetPath) {
        setActiveFilePath(nextFiles[0]?.path || '');
      }
      setDirtyFiles((prev) => {
        const copy = { ...prev };
        delete copy[targetPath];
        return copy;
      });
      await fetch('/api/workspace/delete-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, itemId: activeItemId, filePath: targetPath }),
      }).catch(() => {});
      appendTerminal([{ type: 'info', text: `Deleted ${targetPath}` }]);
    },
    [files, activeFilePath, sessionId, activeItemId, appendTerminal]
  );

  const handleRenameFile = useCallback(
    async (oldPath: string, newPath: string) => {
      const newName = newPath.split('/').pop() || newPath;
      const lower = newName.toLowerCase();
      const nextLang: ProjectFile['language'] = lower.endsWith('.xml')
        ? 'xml'
        : lower.endsWith('.properties')
        ? 'properties'
        : lower.endsWith('.sql')
        ? 'sql'
        : lower.endsWith('.json')
        ? 'json'
        : 'java';

      const nextFiles = files.map((f) =>
        f.path === oldPath ? { ...f, path: newPath, name: newName, language: nextLang } : f
      );
      setFiles(nextFiles);
      if (activeFilePath === oldPath) {
        setActiveFilePath(newPath);
      }
      await fetch('/api/workspace/rename-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, itemId: activeItemId, oldPath, newPath }),
      }).catch(() => {});
      await fetch('/api/workspace/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, itemId: activeItemId, files: nextFiles }),
      }).catch(() => {});
      appendTerminal([{ type: 'info', text: `Renamed ${oldPath} -> ${newPath}` }]);
    },
    [files, activeFilePath, sessionId, activeItemId, appendTerminal]
  );

  const handleResetFiles = useCallback(async () => {
    const starterFiles = currentLesson?.files ?? currentProject?.files ?? [];
    await fetch('/api/workspace/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, itemId: activeItemId }),
    });
    setFiles(starterFiles);
    setActiveFilePath(starterFiles[0]?.path || '');
    setDirtyFiles({});
    setDiagnostics([]);
    setTestResults(null);
    setServerRunning(false);
    setEndpoints([]);
    appendTerminal([{ type: 'info', text: 'Workspace reset to starter template.' }]);
  }, [currentLesson, currentProject, sessionId, activeItemId, appendTerminal]);

  const handleRunCode = useCallback(async () => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setIsBusy(true);
    setTerminalCollapsed(false);
    const primarySqlFile =
      files.find((f) => f.language === 'sql' && !f.readOnly)?.name || 'queries.sql';
    const cmd =
      activeMode === 'spring-boot'
        ? 'mvn spring-boot:run'
        : activeMode === 'sql'
        ? `mysql < ${primarySqlFile}`
        : 'java Main.java';
    appendTerminal([{ type: 'command', text: `$ ${cmd}` }]);

    try {
      if (activeMode === 'spring-boot') {
        const res = await fetch('/api/execute/spring/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, itemId: activeItemId, files }),
        });
        const data = (await res.json()) as ExecutionResult;
        setLastExecution(data);
        setDiagnostics(data.diagnostics || []);
        setSuggestions(data.suggestions || []);
        setServerRunning(Boolean(data.serverStarted));
        setEndpoints(data.endpoints || []);
        setDirtyFiles({});
        appendTerminal([
          {
            type: data.success ? 'success' : 'stderr',
            text: data.success ? data.stdout : data.stderr,
          },
        ]);
        showToast(
          data.success ? 'success' : 'error',
          data.success ? 'Spring Boot running on :8080' : 'Spring Boot startup failed'
        );
      } else if (activeMode === 'sql') {
        const res = await fetch('/api/execute/sql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            itemId: activeItemId,
            files,
          }),
        });
        const data = (await res.json()) as ExecutionResult;
        setLastExecution(data);
        setDiagnostics(data.diagnostics || []);
        setSuggestions(data.suggestions || []);
        setDirtyFiles({});
        appendTerminal([
          {
            type: data.success ? 'success' : 'stderr',
            text: data.success
              ? data.stdout
              : `${data.stdout ? data.stdout + '\n' : ''}${data.stderr}`.trim(),
          },
        ]);
        showToast(
          data.success ? 'success' : 'error',
          data.success ? 'MySQL queries executed' : 'MySQL query error'
        );
      } else {
        const res = await fetch('/api/execute/java', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, itemId: activeItemId, files, stdin: stdinValue }),
        });
        const data = (await res.json()) as ExecutionResult;
        setLastExecution(data);
        setDiagnostics(data.diagnostics || []);
        setSuggestions(data.suggestions || []);
        setDirtyFiles({});
        appendTerminal([
          {
            type: data.success ? 'stdout' : 'stderr',
            text: data.success
              ? data.stdout || '(program exited with code 0)'
              : data.stderr,
          },
        ]);
        showToast(
          data.success ? 'success' : 'error',
          data.success ? `Executed in ${data.runTimeMs}ms` : 'Java compilation or runtime error'
        );
      }
    } finally {
      isBusyRef.current = false;
      setIsBusy(false);
    }
  }, [activeMode, sessionId, activeItemId, files, stdinValue, appendTerminal, showToast]);

  const handleStopServer = useCallback(async () => {
    await fetch('/api/execute/spring/stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, itemId: activeItemId }),
    });
    setServerRunning(false);
    appendTerminal([{ type: 'info', text: 'Stopped Spring Boot server on port 8080.' }]);
  }, [sessionId, activeItemId, appendTerminal]);

  const handleRunTests = useCallback(async () => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setIsBusy(true);
    setTerminalCollapsed(false);
    appendTerminal([{ type: 'command', text: '$ mvn test' }]);

    try {
      const res = await fetch('/api/execute/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          itemId: activeItemId,
          mode: activeMode,
          files,
          testCases: activeTestCases,
        }),
      });
      const data = (await res.json()) as ExecutionResult;
      setLastExecution(data);
      setDiagnostics(data.diagnostics || []);
      setTestResults(data.testResults || null);
      setSuggestions(data.suggestions || []);
      setDirtyFiles({});

      appendTerminal([
        {
          type: data.success ? 'success' : 'stderr',
          text: data.success ? data.stdout : `${data.stdout}\n${data.stderr}`.trim(),
        },
      ]);

      if (data.success) {
        if (currentLesson) {
          awardCompletion('lesson', currentLesson.id, currentLesson.xp);
          showToast('success', `All tests passed! +${currentLesson.xp} XP`);
        } else if (currentProject) {
          awardCompletion('project', currentProject.id, currentProject.xp);
          showToast('success', `Project tests passed! +${currentProject.xp} XP`);
        }
      } else {
        showToast('error', 'Some test assertions failed — check Test Cases');
      }
    } finally {
      isBusyRef.current = false;
      setIsBusy(false);
    }
  }, [
    sessionId,
    activeItemId,
    activeMode,
    files,
    activeTestCases,
    currentLesson,
    currentProject,
    awardCompletion,
    appendTerminal,
    showToast,
  ]);

  const handleTerminalCommand = useCallback(
    async (command: string) => {
      if (command === 'clear') {
        setTerminalLines([]);
        return;
      }
      if (isBusyRef.current) return;
      isBusyRef.current = true;
      setIsBusy(true);
      setTerminalCollapsed(false);
      appendTerminal([{ type: 'command', text: `$ ${command}` }]);
      try {
        const res = await fetch('/api/execute/terminal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            itemId: activeItemId,
            command,
            mode: activeMode,
            files,
            testCases: activeTestCases,
            stdin: stdinValue,
          }),
        });
        const data = await res.json();
        if (data.diagnostics) setDiagnostics(data.diagnostics);
        if (data.serverStarted) {
          setServerRunning(true);
          setEndpoints(data.endpoints || []);
        }
        if (data.serverStopped) {
          setServerRunning(false);
          setEndpoints([]);
        }
        if (data.executionResult) {
          setLastExecution(data.executionResult);
          if (data.executionResult.testResults) {
            setTestResults(data.executionResult.testResults);
            if (data.executionResult.success) {
              if (currentLesson) awardCompletion('lesson', currentLesson.id, currentLesson.xp);
              if (currentProject) awardCompletion('project', currentProject.id, currentProject.xp);
            }
          }
        }
        if (data.output) {
          appendTerminal([{ type: data.kind || 'stdout', text: data.output }]);
        }
      } finally {
        isBusyRef.current = false;
        setIsBusy(false);
      }
    },
    [
      sessionId,
      activeItemId,
      activeMode,
      files,
      activeTestCases,
      stdinValue,
      currentLesson,
      currentProject,
      awardCompletion,
      appendTerminal,
    ]
  );

  const sendSandboxRequest = useCallback(
    async (
      method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
      targetPath: string,
      body?: unknown,
      headers: Record<string, string> = {}
    ) => {
      const cleanPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
      const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
      const reqHeaders: Record<string, string> = { ...headers };
      const hasBodyMethod = method === 'POST' || method === 'PUT' || method === 'PATCH';
      if (!isFormData && hasBodyMethod) {
        reqHeaders['Content-Type'] = reqHeaders['Content-Type'] || 'application/json';
      }

      const res = await fetch(
        `/api/sandbox/${encodeURIComponent(sessionId)}/${encodeURIComponent(activeItemId)}${cleanPath}`,
        {
          method,
          headers: reqHeaders,
          body: hasBodyMethod
            ? isFormData
              ? (body as FormData)
              : JSON.stringify(body ?? {})
            : undefined,
        }
      );
      const latencyMs = Number(res.headers.get('X-JavaLab-Latency-Ms') || 0);
      const logLine = res.headers.get('X-JavaLab-Log');
      const contentType = res.headers.get('content-type') || 'application/json';
      const respHeaders: Record<string, string> = {};
      res.headers.forEach((value, key) => {
        if (!key.toLowerCase().startsWith('x-javalab-')) {
          respHeaders[key] = value;
        }
      });

      let data: unknown = null;
      let blobUrl: string | undefined;
      let textPreview: string | undefined;
      let sizeBytes = 0;

      if (contentType.includes('application/json')) {
        try {
          const rawText = await res.text();
          sizeBytes = new TextEncoder().encode(rawText).length;
          data = rawText ? JSON.parse(rawText) : null;
        } catch {
          data = null;
        }
      } else {
        try {
          const blob = await res.blob();
          sizeBytes = blob.size;
          blobUrl = URL.createObjectURL(blob);
          if (
            contentType.startsWith('text/') ||
            contentType.includes('svg') ||
            contentType.includes('xml')
          ) {
            textPreview = await blob.text();
            data = textPreview;
          } else {
            data = `[Binary payload: ${blob.size} bytes (${contentType})]`;
          }
        } catch {
          data = null;
        }
      }

      if (logLine) {
        appendTerminal([
          {
            type: res.status >= 200 && res.status < 300 ? 'http' : 'stderr',
            text: `[Tomcat :8080] ${logLine}`,
          },
        ]);
      }
      return {
        status: res.status,
        data,
        latencyMs,
        contentType,
        blobUrl,
        textPreview,
        headers: respHeaders,
        sizeBytes,
      };
    },
    [sessionId, activeItemId, appendTerminal]
  );

  // Global IDE keyboard shortcuts (skip Monaco targets because editor.addCommand handles them)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || workspaceMode === 'dashboard' || activeNav !== 'workspace') {
        return;
      }
      if ((e.target as HTMLElement | null)?.closest?.('.monaco-editor')) {
        return;
      }
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveFiles();
      } else if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault();
        if (!isBusyRef.current) handleRunTests();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!isBusyRef.current) handleRunCode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspaceMode, activeNav, handleSaveFiles, handleRunCode, handleRunTests]);

  // Drag resize handlers for IDE panels
  const draggingRef = useRef<'left' | 'right' | 'bottom' | null>(null);

  const startPanelDrag = useCallback((axis: 'left' | 'right' | 'bottom') => {
    draggingRef.current = axis;
    document.body.classList.remove('javalab-resizing-col', 'javalab-resizing-row');
    document.body.classList.add(axis === 'bottom' ? 'javalab-resizing-row' : 'javalab-resizing-col');
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      if (draggingRef.current === 'left') {
        const offset = sidebarCollapsed ? 52 : 256;
        setInstructionsWidth(Math.max(250, Math.min(520, e.clientX - offset)));
      } else if (draggingRef.current === 'right') {
        setPreviewWidth(Math.max(280, Math.min(560, window.innerWidth - e.clientX)));
      } else if (draggingRef.current === 'bottom') {
        setTerminalHeight(Math.max(120, Math.min(440, window.innerHeight - e.clientY)));
      }
    };
    const onUp = () => {
      draggingRef.current = null;
      document.body.classList.remove('javalab-resizing-col', 'javalab-resizing-row');
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.classList.remove('javalab-resizing-col', 'javalab-resizing-row');
    };
  }, [sidebarCollapsed]);

  const currentLessonIdx = currentLesson
    ? ALL_LESSONS.findIndex((l) => l.id === currentLesson.id)
    : -1;
  const currentProjectIdx = currentProject
    ? PROJECTS.findIndex((p) => p.id === currentProject.id)
    : -1;

  const handlePrev = () => {
    if (workspaceMode === 'lesson' && currentLessonIdx > 0) {
      setActiveLessonId(ALL_LESSONS[currentLessonIdx - 1].id);
    } else if (workspaceMode === 'project' && currentProjectIdx > 0) {
      setActiveProjectId(PROJECTS[currentProjectIdx - 1].id);
    }
  };

  const handleNext = () => {
    if (workspaceMode === 'lesson' && currentLessonIdx < ALL_LESSONS.length - 1) {
      setActiveLessonId(ALL_LESSONS[currentLessonIdx + 1].id);
    } else if (workspaceMode === 'project' && currentProjectIdx < PROJECTS.length - 1) {
      setActiveProjectId(PROJECTS[currentProjectIdx + 1].id);
    }
  };

  const openLessonInWorkspace = (lessonId: string) => {
    setActiveLessonId(lessonId);
    setWorkspaceMode('lesson');
    setActiveNav('workspace');
  };

  const openProjectInWorkspace = (projectId: string) => {
    setActiveProjectId(projectId);
    setWorkspaceMode('project');
    setActiveNav('workspace');
  };

  const quickCommands =
    activeMode === 'spring-boot'
      ? ['mvn spring-boot:run', 'mvn test', 'curl http://localhost:8080/api/students', 'help']
      : activeMode === 'sql'
      ? ['sql "SHOW TABLES"', 'sql "SELECT * FROM students"', 'sql "DESC students"', 'mvn test']
      : ['java Main.java', 'javac Main.java', 'mvn test', 'help'];

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-main)',
        color: 'var(--text-primary)',
      }}
    >
      <TopNav
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        activeNav={activeNav}
        onNavigate={(sec) => {
          setActiveNav(sec);
          if (sec === 'workspace' && workspaceMode === 'dashboard') {
            setWorkspaceMode('lesson');
          }
        }}
        progress={progress}
        onOpenProfileModal={() => setProfileOpen(true)}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Global Left Curriculum Sidebar */}
        <LeftSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => {
            setSidebarCollapsed((c) => !c);
            setFocusMode(false);
          }}
          activeItemType={
            activeNav === 'workspace' ? workspaceMode : 'dashboard'
          }
          activeItemId={activeItemId}
          onSelectDashboard={() => {
            setWorkspaceMode('dashboard');
            setActiveNav('workspace');
          }}
          onSelectLesson={openLessonInWorkspace}
          onSelectProject={openProjectInWorkspace}
          onToggleLessonComplete={(lid, xp) => toggleCompletion('lesson', lid, xp)}
          onToggleProjectComplete={(pid, xp) => toggleCompletion('project', pid, xp)}
          progress={progress}
        />

        {/* Main Content Switcher */}
        {activeNav === 'roadmap' && (
          <RoadmapView
            progress={progress}
            onOpenLesson={openLessonInWorkspace}
            onOpenProject={openProjectInWorkspace}
            onToggleLessonComplete={(lid, xp) => toggleCompletion('lesson', lid, xp)}
            onToggleProjectComplete={(pid, xp) => toggleCompletion('project', pid, xp)}
          />
        )}

        {activeNav === 'projects' && (
          <ProjectsView
            progress={progress}
            onOpenProject={openProjectInWorkspace}
          />
        )}

        {activeNav === 'progress' && (
          <ProgressView
            progress={progress}
            onUpdateLearnerName={(name) =>
              setProgress((p) => ({ ...p, learnerName: name }))
            }
          />
        )}

        {activeNav === 'workspace' && workspaceMode === 'dashboard' && (
          <DashboardView
            progress={progress}
            onOpenLesson={openLessonInWorkspace}
            onOpenProject={openProjectInWorkspace}
          />
        )}

        {activeNav === 'workspace' && workspaceMode !== 'dashboard' && (
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Eye-Catching Workspace Bar — clear toggles for Tutorial, Flow Chart & Live Preview */}
            <div
              className="min-h-11 px-3 py-1.5 border-b flex items-center justify-between gap-3 flex-wrap shrink-0 select-none"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0 text-xs">
                <span className="text-[13px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                  {currentLesson?.title ?? currentProject?.title}
                </span>
                <span className="hidden sm:inline shrink-0 font-medium" style={{ color: 'var(--text-secondary)' }}>
                  · {currentLesson ? `Level ${currentLesson.levelNumber}` : `Project ${currentProject?.number}`}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setInstructionsCollapsed((c) => !c);
                    setFocusMode(false);
                  }}
                  className="h-8 px-3 rounded-lg border-[1.5px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
                  style={{
                    backgroundColor: !instructionsCollapsed ? 'var(--accent)' : 'var(--accent-soft)',
                    borderColor: 'var(--accent)',
                    color: !instructionsCollapsed ? 'var(--on-accent)' : 'var(--accent-text)',
                  }}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{instructionsCollapsed ? 'Show Tutorial' : 'Hide Tutorial'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFlowModalOpen(true)}
                  className="h-8 px-3 rounded-lg border-[1.5px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
                  style={{
                    backgroundColor: flowModalOpen ? 'var(--warning)' : 'var(--warning-soft)',
                    borderColor: 'var(--warning)',
                    color: flowModalOpen ? '#081224' : 'var(--warning)',
                  }}
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>API Flow Chart</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewCollapsed((c) => !c);
                    setFocusMode(false);
                  }}
                  className="h-8 px-3 rounded-lg border-[1.5px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
                  style={{
                    backgroundColor: !previewCollapsed ? 'var(--success)' : 'var(--success-soft)',
                    borderColor: 'var(--success)',
                    color: !previewCollapsed ? '#081224' : 'var(--success)',
                  }}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{previewCollapsed ? 'Show Live Preview' : 'Hide Live Preview'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTerminalCollapsed((c) => !c);
                    setFocusMode(false);
                  }}
                  className="h-8 px-3 rounded-lg border-[1.5px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
                  style={{
                    backgroundColor: !terminalCollapsed ? 'var(--accent)' : 'var(--bg-secondary)',
                    borderColor: !terminalCollapsed ? 'var(--accent)' : 'var(--border-color)',
                    color: !terminalCollapsed ? 'var(--on-accent)' : 'var(--text-primary)',
                  }}
                >
                  <TerminalIcon className="w-3.5 h-3.5" />
                  <span>{terminalCollapsed ? 'Show Terminal' : 'Hide Terminal'}</span>
                </button>
              </div>
            </div>

            <main className="flex-1 min-h-0 flex overflow-hidden relative">
              {/* LEFT PANEL — Learning Instructions or Collapsed Visible Tutorial Side Button */}
              {instructionsCollapsed ? (
                <div
                  className="w-10 border-r flex flex-col items-center py-2.5 shrink-0 select-none"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <button
                    type="button"
                    aria-label="Open Tutorial panel (hover to browse lessons)"
                    title="Click to expand Tutorial · Hover to browse lessons"
                    onMouseEnter={(e) => openTutorialFlyout(e.currentTarget)}
                    onMouseLeave={scheduleCloseTutorialFlyout}
                    onFocus={(e) => openTutorialFlyout(e.currentTarget)}
                    onClick={() => {
                      setTutorialHoverPos(null);
                      setInstructionsCollapsed(false);
                      setFocusMode(false);
                    }}
                    className="w-8 py-3 rounded-lg border-[1.5px] flex flex-col items-center gap-2 cursor-pointer transition-all hover:brightness-110 shadow-xs"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span
                      className="text-[10px] font-bold tracking-wider uppercase"
                      style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                    >
                      Tutorial
                    </span>
                  </button>

                  {tutorialHoverPos && (
                    <div
                      role="menu"
                      onMouseEnter={() => {
                        if (tutorialHoverTimerRef.current) {
                          clearTimeout(tutorialHoverTimerRef.current);
                          tutorialHoverTimerRef.current = null;
                        }
                      }}
                      onMouseLeave={scheduleCloseTutorialFlyout}
                      style={{
                        top: tutorialHoverPos.top,
                        left: tutorialHoverPos.left,
                        backgroundColor: 'var(--bg-panel)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                      className="fixed z-50 w-[300px] max-h-[370px] rounded-xl border shadow-2xl flex flex-col overflow-hidden select-none"
                    >
                      <div
                        className="px-3.5 py-2.5 border-b flex items-center justify-between gap-2 shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: 'var(--border-color)',
                        }}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                            {currentLesson ? `Level ${currentLesson.levelNumber} Lessons` : 'Capstone Projects'}
                          </div>
                          <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                            {currentLesson ? currentLesson.levelTitle : 'Real-World Projects'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setTutorialHoverPos(null);
                            setInstructionsCollapsed(false);
                            setFocusMode(false);
                          }}
                          className="px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer shrink-0 hover:brightness-110"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--on-accent)',
                          }}
                        >
                          Open Guide
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
                        {currentLesson
                          ? ALL_LESSONS.filter((l) => l.levelId === currentLesson.levelId).map((l, idx) => {
                              const isAct = l.id === currentLesson.id;
                              const isDone = progress.completedLessons.includes(l.id);
                              return (
                                <button
                                  key={l.id}
                                  type="button"
                                  onClick={() => {
                                    openLessonInWorkspace(l.id);
                                    setTutorialHoverPos(null);
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-left cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                                  style={{
                                    backgroundColor: isAct ? 'var(--accent-soft)' : undefined,
                                  }}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--success)' }} />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5 shrink-0 opacity-60" style={{ color: 'var(--text-secondary)' }} />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div
                                      className="text-xs font-semibold truncate"
                                      style={{ color: isAct ? 'var(--accent)' : 'var(--text-primary)' }}
                                    >
                                      {idx + 1}. {l.title}
                                    </div>
                                    <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                                      {l.xp} XP · {l.estimatedMinutes} min
                                    </div>
                                  </div>
                                </button>
                              );
                            })
                          : PROJECTS.map((proj) => {
                              const isAct = proj.id === currentProject?.id;
                              const isDone = progress.completedProjects.includes(proj.id);
                              return (
                                <button
                                  key={proj.id}
                                  type="button"
                                  onClick={() => {
                                    openProjectInWorkspace(proj.id);
                                    setTutorialHoverPos(null);
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-left cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                                  style={{
                                    backgroundColor: isAct ? 'var(--accent-soft)' : undefined,
                                  }}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--success)' }} />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5 shrink-0 opacity-60" style={{ color: 'var(--text-secondary)' }} />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div
                                      className="text-xs font-semibold truncate"
                                      style={{ color: isAct ? 'var(--accent)' : 'var(--text-primary)' }}
                                    >
                                      {proj.number}. {proj.title}
                                    </div>
                                    <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                                      {proj.difficulty} · {proj.xp} XP
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                      </div>

                      <div
                        className="px-3 py-1.5 border-t text-[10.5px] shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Click a lesson to switch — Tutorial stays shrunk
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div
                    style={{ width: instructionsWidth }}
                    className="shrink-0 min-w-[240px] h-full overflow-hidden"
                  >
                    <InstructionsPanel
                      lesson={currentLesson}
                      project={currentProject}
                      isCompleted={
                        currentLesson
                          ? progress.completedLessons.includes(currentLesson.id)
                          : currentProject
                          ? progress.completedProjects.includes(currentProject.id)
                          : false
                      }
                      quizCompleted={
                        currentLesson
                          ? progress.completedQuizzes.includes(currentLesson.id)
                          : false
                      }
                      onQuizPassed={(lid) => awardCompletion('quiz', lid, 20)}
                      testResults={testResults}
                      diagnostics={diagnostics}
                      suggestions={suggestions}
                      hasPrev={
                        workspaceMode === 'lesson'
                          ? currentLessonIdx > 0
                          : currentProjectIdx > 0
                      }
                      hasNext={
                        workspaceMode === 'lesson'
                          ? currentLessonIdx < ALL_LESSONS.length - 1
                          : currentProjectIdx < PROJECTS.length - 1
                      }
                      onPrev={handlePrev}
                      onNext={handleNext}
                      onRunTests={handleRunTests}
                      onToggleComplete={() => {
                        if (currentLesson) {
                          toggleCompletion('lesson', currentLesson.id, currentLesson.xp);
                        } else if (currentProject) {
                          toggleCompletion('project', currentProject.id, currentProject.xp);
                        }
                      }}
                      onCollapse={() => setInstructionsCollapsed(true)}
                      onOpenFlowModal={() => setFlowModalOpen(true)}
                      isRunningTests={isBusy}
                    />
                  </div>
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    onMouseDown={() => startPanelDrag('left')}
                    className="w-1.5 cursor-col-resize shrink-0 hover:bg-blue-500/40 transition-colors"
                  />
                </>
              )}

            {/* CENTER COLUMN — Monaco Editor + Theme-Aware Terminal (Hidden until execution or toggled) */}
            <div className="flex-1 min-w-[300px] flex flex-col overflow-hidden">
              <div className="flex-1 min-h-[180px] flex flex-col overflow-hidden">
                <CodeEditorPanel
                  workspaceId={activeItemId}
                  theme={theme}
                  files={files}
                  activeFilePath={activeFilePath}
                  dirtyFiles={dirtyFiles}
                  diagnostics={diagnostics}
                  mode={activeMode}
                  serverRunning={serverRunning}
                  isBusy={isBusy}
                  focusMode={focusMode}
                  onToggleFocusMode={handleToggleFocusMode}
                  onSelectFile={setActiveFilePath}
                  onChangeFile={(filePath, content) => {
                    setFiles((prev) =>
                      prev.map((f) => (f.path === filePath ? { ...f, content } : f))
                    );
                    setDirtyFiles((prev) => ({ ...prev, [filePath]: true }));
                  }}
                  onCreateFile={handleCreateFile}
                  onDeleteFile={handleDeleteFile}
                  onRenameFile={handleRenameFile}
                  onSave={handleSaveFiles}
                  onRun={handleRunCode}
                  onStopServer={handleStopServer}
                  onRunTests={handleRunTests}
                  onReset={handleResetFiles}
                />
              </div>

              {!terminalCollapsed && (
                <>
                  <div
                    role="separator"
                    aria-orientation="horizontal"
                    onMouseDown={() => {
                      setTerminalExpanded(false);
                      startPanelDrag('bottom');
                    }}
                    className="h-1.5 cursor-row-resize shrink-0 hover:bg-blue-500/40 transition-colors"
                  />

                  <div
                    style={{
                      height: terminalExpanded
                        ? Math.min(460, Math.round((typeof window !== 'undefined' ? window.innerHeight : 800) * 0.52))
                        : terminalHeight,
                    }}
                    className="shrink-0 overflow-hidden transition-[height] duration-150"
                  >
                    <TerminalPanel
                      theme={theme}
                      lines={terminalLines}
                      cwdLabel={`/workspace/${activeItemId}`}
                      collapsed={terminalCollapsed}
                      expanded={terminalExpanded}
                      onToggleCollapse={() => setTerminalCollapsed((c) => !c)}
                      onToggleExpand={() => {
                        setTerminalCollapsed(false);
                        setTerminalExpanded((e) => !e);
                      }}
                      onExecuteCommand={handleTerminalCommand}
                      onClear={() => setTerminalLines([])}
                      isBusy={isBusy}
                      quickCommands={quickCommands}
                    />
                  </div>
                </>
              )}
            </div>

            {/* RIGHT PANEL — Live Frontend Preview & API Tester (Hidden by default) */}
            {!previewCollapsed && (
              <>
                <div
                  role="separator"
                  aria-orientation="vertical"
                  onMouseDown={() => startPanelDrag('right')}
                  className="w-1.5 cursor-col-resize shrink-0 hover:bg-blue-500/40 transition-colors"
                />
                <div
                  style={{ width: previewWidth }}
                  className="shrink-0 min-w-[260px] h-full overflow-hidden"
                >
                  <LivePreviewPanel
                    previewAppId={activePreviewId}
                    mode={activeMode}
                    serverRunning={serverRunning}
                    endpoints={endpoints}
                    lastExecution={lastExecution}
                    stdinValue={stdinValue}
                    onChangeStdin={setStdinValue}
                    onRunJava={handleRunCode}
                    onStartServer={handleRunCode}
                    sendRequest={sendSandboxRequest}
                    onCollapse={() => setPreviewCollapsed(true)}
                  />
                </div>
              </>
            )}
            </main>
          </div>
        )}
      </div>

      {/* Step-by-Step API & REST Flow Chart Modal */}
      {flowModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">
                  How APIs Work — Step-by-Step Flow Before You Code
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Click any step below to see what happens from clicking a button to getting JSON back.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFlowModalOpen(false)}
                className="p-1.5 rounded-md border cursor-pointer hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-secondary)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ApiFlowChart
              defaultKind={
                currentLesson?.id.includes('ai-connect') || activePreviewId === 'ai-assistant'
                  ? 'connect-api'
                  : activeMode === 'java'
                    ? 'java-core'
                    : 'rest-api'
              }
            />
          </div>
        </div>
      )}

      {/* User Profile Popover Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div
            className="w-full max-w-sm rounded-xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Developer Profile</h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1 rounded cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block font-medium" style={{ color: 'var(--text-secondary)' }}>
                Display Name
              </label>
              <input
                type="text"
                value={progress.learnerName}
                onChange={(e) =>
                  setProgress((p) => ({ ...p, learnerName: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border outline-none"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <div className="font-bold font-mono text-sm">{progress.xp}</div>
                <div style={{ color: 'var(--text-secondary)' }}>XP</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <div className="font-bold font-mono text-sm">{progress.streakDays}d</div>
                <div style={{ color: 'var(--text-secondary)' }}>Streak</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <div className="font-bold font-mono text-sm">{progress.completedLessons.length}</div>
                <div style={{ color: 'var(--text-secondary)' }}>Lessons</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                setActiveNav('progress');
              }}
              className="w-full py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              View Full Progress &amp; Certificates
            </button>
          </div>
        </div>
      )}

      {/* Non-intrusive Workspace Toast Feedback */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="javalab-toast fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg border shadow-lg flex items-center gap-2 text-xs font-medium pointer-events-auto"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor:
              toast.kind === 'success'
                ? 'var(--success)'
                : toast.kind === 'error'
                ? 'var(--error)'
                : 'var(--border-color)',
            color:
              toast.kind === 'success'
                ? 'var(--success)'
                : toast.kind === 'error'
                ? 'var(--error)'
                : 'var(--text-primary)',
          }}
        >
          {toast.kind === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          {toast.kind === 'error' && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
          {toast.kind === 'info' && <Info className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
