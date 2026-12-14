import React, { useEffect, useMemo, useRef, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker?worker';
import {
  Play,
  Square,
  FlaskConical,
  Save,
  RotateCcw,
  Lock,
  FileCode2,
  FolderTree,
  FolderOpen,
  Folder,
  FilePlus,
  Pencil,
  Trash2,
  Check,
  X,
  ChevronRight,
  ChevronDown,
  Database,
  FileText,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import type { DiagnosticItem, ProjectFile, ThemeMode } from '../types/ide';

if (typeof window !== 'undefined') {
  (window as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
    getWorker() {
      return new editorWorker();
    },
  };
  loader.config({ monaco });
}

let themesAndCompletionRegistered = false;

function registerMonacoEnhancements() {
  if (themesAndCompletionRegistered) return;
  themesAndCompletionRegistered = true;

  monaco.editor.defineTheme('javalab-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '2563EB', fontStyle: 'bold' },
      { token: 'annotation', foreground: 'D97706' },
      { token: 'string', foreground: '16A34A' },
      { token: 'comment', foreground: '64748B', fontStyle: 'italic' },
      { token: 'number', foreground: '0284C7' },
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#172B4D',
      'editorLineNumber.foreground': '#94A3B8',
      'editorLineNumber.activeForeground': '#2563EB',
      'editor.lineHighlightBackground': '#F1F5FD',
      'editor.lineHighlightBorder': '#E2E8F0',
      'editor.selectionBackground': '#BFDBFE',
      'editorCursor.foreground': '#2563EB',
    },
  });

  monaco.editor.defineTheme('javalab-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '38BDF8', fontStyle: 'bold' },
      { token: 'annotation', foreground: 'FBBF24' },
      { token: 'string', foreground: '4ADE80' },
      { token: 'comment', foreground: '64748B', fontStyle: 'italic' },
      { token: 'number', foreground: '7DD3FC' },
    ],
    colors: {
      'editor.background': '#111827',
      'editor.foreground': '#E5EDF8',
      'editorLineNumber.foreground': '#475569',
      'editorLineNumber.activeForeground': '#38BDF8',
      'editor.lineHighlightBackground': '#172033',
      'editor.lineHighlightBorder': '#273449',
      'editor.selectionBackground': '#1E3A5F',
      'editorCursor.foreground': '#38BDF8',
    },
  });

  monaco.languages.registerCompletionItemProvider('java', {
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const suggestions: monaco.languages.CompletionItem[] = [
        {
          label: 'sout',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'System.out.println(${1:value});',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Print line to System.out',
          range,
        },
        {
          label: '@RestController',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: '@RestController',
          documentation: 'Marks class as a Spring REST controller',
          range,
        },
        {
          label: '@GetMapping',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            '@GetMapping("${1:/path}")\npublic ${2:ResponseEntity<?>} ${3:handleGet}() {\n\t${4}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Spring HTTP GET endpoint handler',
          range,
        },
        {
          label: '@PostMapping',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            '@PostMapping("${1}")\npublic ${2:Student} ${3:create}(@RequestBody ${2:Student} ${4:body}) {\n\t${5}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Spring HTTP POST endpoint handler',
          range,
        },
        {
          label: '@PutMapping',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            '@PutMapping("/{id}")\npublic ${1:ResponseEntity<?>} ${2:update}(@PathVariable Long id, @RequestBody ${3:Object} body) {\n\t${4}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Spring HTTP PUT endpoint handler',
          range,
        },
        {
          label: '@DeleteMapping',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: '@DeleteMapping("/{id}")',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Spring HTTP DELETE endpoint handler',
          range,
        },
        {
          label: '@RequestBody',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: '@RequestBody ',
          documentation: 'Reads JSON body into a Java object',
          range,
        },
        {
          label: '@PathVariable',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: '@PathVariable ',
          documentation: 'Reads value from URL path',
          range,
        },
        {
          label: '@RequestParam',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: '@RequestParam(required = false) ',
          documentation: 'Reads URL query parameter',
          range,
        },
        {
          label: 'ResponseEntity.ok',
          kind: monaco.languages.CompletionItemKind.Method,
          insertText: 'ResponseEntity.ok(${1:body})',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Return HTTP 200 OK with body',
          range,
        },
        {
          label: 'ArrayDeque (Queue/Stack)',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'Queue<${1:String}> ${2:queue} = new ArrayDeque<>();',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Fast FIFO queue or LIFO stack',
          range,
        },
        {
          label: 'TreeMap (Sorted Map)',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'Map<${1:String}, ${2:Integer}> ${3:map} = new TreeMap<>();',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Sorted key-value map',
          range,
        },
        {
          label: 'Comparator.comparingInt',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: '${1:list}.sort(Comparator.comparingInt(${2:Item}::${3:getPriority}));',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Sort list of objects by int getter',
          range,
        },
        {
          label: 'Thread + Runnable',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            'Thread ${1:worker} = new Thread(() -> {\n\t${2}\n}, "${3:Worker-1}");\n${1:worker}.start();\n${1:worker}.join();',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Create, start, and join a Thread',
          range,
        },
        {
          label: 'AtomicInteger',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'AtomicInteger ${1:counter} = new AtomicInteger(0);',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Thread-safe atomic counter',
          range,
        },
        {
          label: 'ExecutorService (Thread Pool)',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            'ExecutorService ${1:pool} = Executors.newFixedThreadPool(${2:2});\n${3}\n${1:pool}.shutdown();',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Reusable fixed thread pool',
          range,
        },
        {
          label: 'CompletableFuture.supplyAsync',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            'CompletableFuture<${1:String}> ${2:future} = CompletableFuture.supplyAsync(() -> ${3:"value"}, ${4:pool});',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Run async computation and return CompletableFuture',
          range,
        },
        {
          label: 'ConcurrentHashMap',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'Map<${1:String}, ${2:Integer}> ${3:cache} = new ConcurrentHashMap<>();',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Thread-safe hash map',
          range,
        },
      ];
      return { suggestions };
    },
  });
}

type FileTemplateKind =
  | 'class'
  | 'controller'
  | 'service'
  | 'repository'
  | 'entity'
  | 'sql'
  | 'empty';

function detectFileLanguage(fileName: string): ProjectFile['language'] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.xml')) return 'xml';
  if (lower.endsWith('.properties')) return 'properties';
  if (lower.endsWith('.sql')) return 'sql';
  if (lower.endsWith('.json')) return 'json';
  return 'java';
}

function detectJavaPackageBase(files: ProjectFile[], mode: string): string {
  const javaWithSrc = files.find((f) => f.path.startsWith('src/main/java/'));
  if (javaWithSrc) {
    const parts = javaWithSrc.path.split('/');
    parts.pop();
    return parts.join('/');
  }
  if (mode === 'spring-boot') {
    return 'src/main/java/com/javalab';
  }
  return '';
}

function buildNewProjectFile(
  rawInput: string,
  template: FileTemplateKind,
  existingFiles: ProjectFile[],
  mode: string
): { file?: ProjectFile; error?: string } {
  const trimmed = rawInput.trim().replace(/^\/+/, '').replace(/\\/g, '/');
  if (!trimmed) {
    return { error: 'Enter a file name.' };
  }
  if (trimmed.includes('..')) {
    return { error: 'Invalid path.' };
  }

  let normalizedPath = trimmed;
  const hasSlash = normalizedPath.includes('/');
  const baseName = normalizedPath.split('/').pop() || normalizedPath;
  const hasExt = /\.[a-zA-Z0-9]+$/.test(baseName);

  if (!hasExt) {
    normalizedPath += template === 'sql' ? '.sql' : '.java';
  }

  const finalName = normalizedPath.split('/').pop() || normalizedPath;
  const language = detectFileLanguage(finalName);

  if (!hasSlash) {
    if (language === 'java') {
      const javaBase = detectJavaPackageBase(existingFiles, mode);
      if (javaBase) {
        normalizedPath = `${javaBase}/${finalName}`;
      }
    } else if (language === 'properties') {
      const hasResources = existingFiles.some((f) =>
        f.path.startsWith('src/main/resources/')
      );
      if (hasResources || mode === 'spring-boot') {
        normalizedPath = `src/main/resources/${finalName}`;
      }
    }
  }

  if (existingFiles.some((f) => f.path.toLowerCase() === normalizedPath.toLowerCase())) {
    return { error: 'File already exists.' };
  }

  const stem = finalName.replace(/\.[^.]+$/, '');
  const className =
    stem.charAt(0).toUpperCase() + stem.slice(1).replace(/[^a-zA-Z0-9_]/g, '');

  let packageHeader = '';
  if (normalizedPath.startsWith('src/main/java/')) {
    const folder = normalizedPath.slice('src/main/java/'.length);
    const segs = folder.split('/');
    segs.pop();
    if (segs.length > 0) {
      packageHeader = `package ${segs.join('.')};\n\n`;
    }
  }

  let content = '';
  if (language === 'sql' || template === 'sql') {
    content = [
      '-- MySQL Table / Query Script',
      'CREATE TABLE IF NOT EXISTS courses (',
      '    id BIGINT AUTO_INCREMENT PRIMARY KEY,',
      '    title VARCHAR(120) NOT NULL,',
      '    credits INT NOT NULL',
      ');',
      '',
    ].join('\n');
  } else if (language === 'java') {
    if (template === 'controller') {
      const routeBase =
        stem
          .replace(/Controller$/i, '')
          .replace(/[^a-zA-Z0-9]/g, '')
          .toLowerCase() || 'items';
      const plural = routeBase.endsWith('s') ? routeBase : `${routeBase}s`;
      content = [
        packageHeader.trimEnd(),
        packageHeader ? '' : null,
        'import org.springframework.web.bind.annotation.*;',
        'import java.util.*;',
        '',
        '@RestController',
        `@RequestMapping("/api/${plural}")`,
        `public class ${className} {`,
        '',
        '    @GetMapping',
        '    public List<String> getAll() {',
        `        return List.of("Hello from ${className}");`,
        '    }',
        '}',
        '',
      ]
        .filter((x) => x !== null)
        .join('\n');
    } else if (template === 'service') {
      content = [
        packageHeader.trimEnd(),
        packageHeader ? '' : null,
        'import org.springframework.stereotype.Service;',
        '',
        '@Service',
        `public class ${className} {`,
        '',
        '    public String getInfo() {',
        `        return "${className} is active";`,
        '    }',
        '}',
        '',
      ]
        .filter((x) => x !== null)
        .join('\n');
    } else if (template === 'repository') {
      const entityGuess = stem.replace(/Repository$/i, '') || 'Student';
      const entityCap = entityGuess.charAt(0).toUpperCase() + entityGuess.slice(1);
      content = [
        packageHeader.trimEnd(),
        packageHeader ? '' : null,
        'import org.springframework.data.jpa.repository.JpaRepository;',
        'import org.springframework.stereotype.Repository;',
        '',
        '@Repository',
        `public interface ${className} extends JpaRepository<${entityCap}, Long> {`,
        '}',
        '',
      ]
        .filter((x) => x !== null)
        .join('\n');
    } else if (template === 'entity') {
      const tableGuess = (stem.toLowerCase() || 'item') + 's';
      content = [
        packageHeader.trimEnd(),
        packageHeader ? '' : null,
        'import jakarta.persistence.*;',
        '',
        '@Entity',
        `@Table(name = "${tableGuess}")`,
        `public class ${className} {`,
        '',
        '    @Id',
        '    @GeneratedValue(strategy = GenerationType.IDENTITY)',
        '    private Long id;',
        '',
        '    private String name;',
        '',
        `    public ${className}() {}`,
        '',
        `    public ${className}(Long id, String name) {`,
        '        this.id = id;',
        '        this.name = name;',
        '    }',
        '',
        '    public Long getId() { return id; }',
        '    public void setId(Long id) { this.id = id; }',
        '',
        '    public String getName() { return name; }',
        '    public void setName(String name) { this.name = name; }',
        '}',
        '',
      ]
        .filter((x) => x !== null)
        .join('\n');
    } else if (template === 'class') {
      content = [
        packageHeader.trimEnd(),
        packageHeader ? '' : null,
        `public class ${className} {`,
        '    private Long id;',
        '    private String name;',
        '',
        `    public ${className}() {}`,
        '',
        `    public ${className}(Long id, String name) {`,
        '        this.id = id;',
        '        this.name = name;',
        '    }',
        '',
        '    public Long getId() { return id; }',
        '    public void setId(Long id) { this.id = id; }',
        '',
        '    public String getName() { return name; }',
        '    public void setName(String name) { this.name = name; }',
        '}',
        '',
      ]
        .filter((x) => x !== null)
        .join('\n');
    } else {
      content = [
        packageHeader.trimEnd(),
        packageHeader ? '' : null,
        `public class ${className} {`,
        '    ',
        '}',
        '',
      ]
        .filter((x) => x !== null)
        .join('\n');
    }
  }

  return {
    file: {
      path: normalizedPath,
      name: finalName,
      language,
      content,
    },
  };
}

interface CodeEditorPanelProps {
  workspaceId: string;
  theme: ThemeMode;
  files: ProjectFile[];
  activeFilePath: string;
  dirtyFiles: Record<string, boolean>;
  diagnostics: DiagnosticItem[];
  mode: 'java' | 'spring-boot' | 'http-concept' | 'sql';
  serverRunning: boolean;
  isBusy: boolean;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onSelectFile: (path: string) => void;
  onChangeFile: (path: string, content: string) => void;
  onCreateFile: (file: ProjectFile) => void;
  onDeleteFile: (path: string) => void;
  onRenameFile: (oldPath: string, newPath: string) => void;
  onSave: () => void;
  onRun: () => void;
  onStopServer: () => void;
  onRunTests: () => void;
  onReset: () => void;
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  workspaceId,
  theme,
  files,
  activeFilePath,
  dirtyFiles,
  diagnostics,
  mode,
  serverRunning,
  isBusy,
  focusMode,
  onToggleFocusMode,
  onSelectFile,
  onChangeFile,
  onCreateFile,
  onDeleteFile,
  onRenameFile,
  onSave,
  onRun,
  onStopServer,
  onRunTests,
  onReset,
}) => {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const onSaveRef = useRef(onSave);
  const onRunRef = useRef(onRun);
  const onRunTestsRef = useRef(onRunTests);
  onSaveRef.current = onSave;
  onRunRef.current = onRun;
  onRunTestsRef.current = onRunTests;
  const activeFile = files.find((f) => f.path === activeFilePath) || files[0];

  const [explorerOpen, setExplorerOpen] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [creatingNew, setCreatingNew] = useState(false);
  const [newFileTemplate, setNewFileTemplate] = useState<FileTemplateKind>('class');
  const [newFileName, setNewFileName] = useState('');
  const [createError, setCreateError] = useState('');

  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeletePath, setConfirmDeletePath] = useState<string | null>(null);

  // Group files by folder like IntelliJ Compact Middle Packages
  const groupedFolders = useMemo(() => {
    const groups = new Map<string, ProjectFile[]>();
    for (const file of files) {
      const idx = file.path.lastIndexOf('/');
      const folder = idx === -1 ? '/' : file.path.slice(0, idx);
      const list = groups.get(folder) ?? [];
      list.push(file);
      groups.set(folder, list);
    }
    const entries = [...groups.entries()].sort(([a], [b]) => {
      if (a === '/') return 1;
      if (b === '/') return -1;
      return a.localeCompare(b);
    });
    return entries;
  }, [files]);

  const allFoldersCollapsed = useMemo(() => {
    const nonRoot = groupedFolders.filter(([f]) => f !== '/');
    return nonRoot.length > 0 && nonRoot.every(([f]) => Boolean(collapsedFolders[f]));
  }, [groupedFolders, collapsedFolders]);

  const toggleAllFolders = () => {
    const nextState = !allFoldersCollapsed;
    const next: Record<string, boolean> = {};
    for (const [f] of groupedFolders) {
      if (f !== '/') next[f] = nextState;
    }
    setCollapsedFolders(next);
  };

  const prevFocusModeRef = useRef(focusMode);
  useEffect(() => {
    if (prevFocusModeRef.current !== focusMode) {
      prevFocusModeRef.current = focusMode;
      setExplorerOpen(!focusMode);
    }
  }, [focusMode]);

  // Focus editor cleanly when switching file tabs
  useEffect(() => {
    if (creatingNew || renamingPath) return;
    const timer = setTimeout(() => {
      editorRef.current?.focus();
    }, 30);
    return () => clearTimeout(timer);
  }, [activeFilePath, creatingNew, renamingPath]);

  // Sync error markers into Monaco editor
  useEffect(() => {
    const ed = editorRef.current;
    if (!ed || !activeFile) return;
    const model = ed.getModel();
    if (!model) return;
    const fileDiags = diagnostics.filter((d) => d.file === activeFile.name);
    const markers: monaco.editor.IMarkerData[] = fileDiags.map((d) => ({
      severity:
        d.severity === 'error'
          ? monaco.MarkerSeverity.Error
          : monaco.MarkerSeverity.Warning,
      message: d.message + (d.suggestion ? ` — ${d.suggestion}` : ''),
      startLineNumber: Math.max(1, d.line),
      startColumn: Math.max(1, d.column),
      endLineNumber: Math.max(1, d.line),
      endColumn: Math.max(2, d.column + 8),
    }));
    monaco.editor.setModelMarkers(model, 'javalab', markers);
  }, [diagnostics, activeFile]);

  const mapLanguage = (lang: ProjectFile['language']) => {
    if (lang === 'properties') return 'ini';
    return lang;
  };

  const renderFileIcon = (file: ProjectFile, isActive: boolean) => {
    const color = isActive ? 'var(--accent)' : 'var(--text-secondary)';
    if (file.language === 'sql') {
      return <Database className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
    }
    if (file.language === 'xml' || file.language === 'properties') {
      return <FileText className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
    }
    return <FileCode2 className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  };

  const handleConfirmCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const { file, error } = buildNewProjectFile(
      newFileName,
      newFileTemplate,
      files,
      mode
    );
    if (error || !file) {
      setCreateError(error || 'Invalid file name.');
      return;
    }
    onCreateFile(file);
    setCreatingNew(false);
    setNewFileName('');
    setCreateError('');
  };

  const handleConfirmRename = (oldPath: string) => {
    const cleaned = renameValue.trim().replace(/^\/+/, '').replace(/\\/g, '/');
    if (!cleaned || cleaned.includes('..')) {
      setRenamingPath(null);
      return;
    }
    const idx = oldPath.lastIndexOf('/');
    const parent = idx === -1 ? '' : oldPath.slice(0, idx);
    const nextPath = cleaned.includes('/')
      ? cleaned
      : parent
      ? `${parent}/${cleaned}`
      : cleaned;

    if (
      nextPath !== oldPath &&
      !files.some((f) => f.path.toLowerCase() === nextPath.toLowerCase())
    ) {
      onRenameFile(oldPath, nextPath);
    }
    setRenamingPath(null);
  };

  return (
    <section
      aria-label="Code Editor"
      className="flex-1 min-w-0 flex flex-col overflow-hidden transition-colors duration-150"
      style={{
        backgroundColor: 'var(--bg-panel)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Primary Action Toolbar (Always clear & eye-catching) */}
      <div
        className="min-h-10 px-2.5 py-1.5 flex items-center justify-between gap-2 flex-wrap border-b shrink-0 select-none"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExplorerOpen((o) => !o)}
            title={explorerOpen ? 'Hide Project Files' : 'Show Project Files'}
            className="h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            style={{
              backgroundColor: explorerOpen ? 'var(--accent-soft)' : 'var(--bg-panel)',
              borderColor: explorerOpen ? 'var(--accent)' : 'var(--border-color)',
              color: explorerOpen ? 'var(--accent)' : 'var(--text-primary)',
            }}
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>Files ({files.length})</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            title="Save files (Ctrl/Cmd+S)"
            className="h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all duration-100 active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <Save className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset starter code"
            className="h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all duration-100 active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onToggleFocusMode}
            title={focusMode ? 'Exit full editor view' : 'Expand editor view'}
            className="h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all duration-100 active:scale-[0.98]"
            style={{
              backgroundColor: focusMode ? 'var(--accent-soft)' : 'var(--bg-panel)',
              borderColor: focusMode ? 'var(--accent)' : 'var(--border-color)',
              color: focusMode ? 'var(--accent)' : 'var(--text-primary)',
            }}
          >
            {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{focusMode ? 'Compress' : 'Expand'}</span>
          </button>
        </div>

        {/* High-Visibility Execution Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRunTests}
            disabled={isBusy}
            title="Run automated tests (Ctrl/Cmd+Shift+Enter)"
            className="h-8 px-3 rounded-lg border-[1.5px] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 transition-all duration-100 hover:brightness-110 active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--success-soft)',
              borderColor: 'var(--success)',
              color: 'var(--success)',
            }}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Run Tests</span>
          </button>

          {mode === 'spring-boot' && serverRunning && (
            <button
              type="button"
              onClick={onStopServer}
              className="h-8 px-3 rounded-lg border-[1.5px] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all duration-100 active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--error-soft)',
                borderColor: 'var(--error)',
                color: 'var(--error)',
              }}
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRun}
            disabled={isBusy}
            title="Run / Compile (Ctrl/Cmd+Enter)"
            className="h-8 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 transition-all duration-100 active:scale-[0.98] hover:brightness-110 shadow-sm"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--on-accent)',
            }}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              {mode === 'spring-boot'
                ? serverRunning
                  ? 'Restart Backend'
                  : 'Run Backend'
                : mode === 'sql'
                ? 'Run SQL'
                : 'Run Code'}
            </span>
          </button>
        </div>
      </div>

      {/* File Tabs Bar */}
      <div
        className="h-9 px-2 flex items-center gap-1 overflow-x-auto border-b shrink-0 select-none"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-color)',
        }}
      >
        {files.map((file) => {
          const isActive = activeFile?.path === file.path;
          const isDirty = Boolean(dirtyFiles[file.path]);
          const hasErr = diagnostics.some((d) => d.file === file.name);
          return (
            <button
              key={file.path}
              type="button"
              onClick={() => onSelectFile(file.path)}
              title={file.path}
              className="h-7 px-2.5 rounded-md flex items-center gap-1.5 text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                color: hasErr
                  ? 'var(--error)'
                  : isActive
                  ? 'var(--accent)'
                  : 'var(--text-secondary)',
                border: isActive ? '1px solid var(--accent)' : '1px solid transparent',
              }}
            >
              {renderFileIcon(file, isActive)}
              <span>{file.name}</span>
              {file.readOnly && <Lock className="w-3 h-3 opacity-60" />}
              {isDirty && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--accent)' }}
                  title="Unsaved changes"
                />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setExplorerOpen(true);
            setCreatingNew(true);
            setCreateError('');
            setNewFileTemplate(mode === 'sql' ? 'sql' : 'class');
          }}
          title="Create new Java / SQL file"
          className="h-7 px-2 rounded-md border flex items-center gap-1 text-[11px] font-semibold shrink-0 cursor-pointer hover:brightness-110"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--accent)',
          }}
        >
          <FilePlus className="w-3.5 h-3.5" />
          <span>New File</span>
        </button>
      </div>

      {/* Main Split: IntelliJ / VS Code Project Explorer + Monaco Editor */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {explorerOpen && (
          <aside
            aria-label="Project File Explorer"
            className="w-52 shrink-0 border-r flex flex-col overflow-hidden select-none"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div
              className="h-8 px-2 border-b flex items-center justify-between gap-1 shrink-0"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <span
                className="text-[11px] font-bold uppercase tracking-wider truncate"
                style={{ color: 'var(--text-secondary)' }}
              >
                Project Files
              </span>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingNew((c) => !c);
                    setCreateError('');
                    setNewFileTemplate(mode === 'sql' ? 'sql' : 'class');
                  }}
                  title="New File"
                  className="px-1.5 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  <FilePlus className="w-3 h-3" />
                  <span>New</span>
                </button>
                {groupedFolders.some(([f]) => f !== '/') && (
                  <button
                    type="button"
                    onClick={toggleAllFolders}
                    title={allFoldersCollapsed ? 'Expand all folders' : 'Compress all folders'}
                    className="p-1 rounded cursor-pointer hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {allFoldersCollapsed ? (
                      <ChevronsUpDown className="w-3 h-3" />
                    ) : (
                      <ChevronsDownUp className="w-3 h-3" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setExplorerOpen(false)}
                  title="Compress Project Files panel"
                  className="p-1 rounded cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <PanelLeftClose className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Inline New File Form */}
            {creatingNew && (
              <form
                onSubmit={handleConfirmCreate}
                className="p-2 border-b space-y-1.5 text-xs shrink-0"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[11px]">Create New File</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingNew(false);
                      setCreateError('');
                    }}
                    className="p-0.5 cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>

                <select
                  value={newFileTemplate}
                  onChange={(e) => setNewFileTemplate(e.target.value as FileTemplateKind)}
                  aria-label="File template"
                  className="w-full px-2 py-1 rounded border text-[11.5px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="class">Java Class (Model / POJO)</option>
                  <option value="controller">Spring @RestController</option>
                  <option value="service">Spring @Service</option>
                  <option value="repository">JPA @Repository</option>
                  <option value="entity">JPA @Entity (MySQL Table)</option>
                  <option value="sql">MySQL Script (.sql)</option>
                  <option value="empty">Blank File</option>
                </select>

                <input
                  type="text"
                  autoFocus
                  value={newFileName}
                  onChange={(e) => {
                    setNewFileName(e.target.value);
                    setCreateError('');
                  }}
                  placeholder={
                    newFileTemplate === 'sql'
                      ? 'queries.sql'
                      : newFileTemplate === 'controller'
                      ? 'CourseController.java'
                      : 'Course.java'
                  }
                  className="w-full px-2 py-1 rounded border text-[11.5px] font-mono outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: createError ? 'var(--error)' : 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />

                {createError && (
                  <div className="text-[11px]" style={{ color: 'var(--error)' }}>
                    {createError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-1 rounded text-[11.5px] font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  Create File
                </button>
              </form>
            )}

            {/* Folder & File Tree */}
            <div className="flex-1 overflow-y-auto py-1.5 px-1 space-y-1">
              {groupedFolders.map(([folder, folderFiles]) => {
                const isRoot = folder === '/';
                const isCollapsed = Boolean(collapsedFolders[folder]);
                return (
                  <div key={folder} className="space-y-0.5">
                    {!isRoot && (
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedFolders((prev) => ({
                            ...prev,
                            [folder]: !prev[folder],
                          }))
                        }
                        className="w-full px-1.5 py-1 rounded flex items-center gap-1 text-left text-[11px] font-mono cursor-pointer hover:opacity-80"
                        style={{ color: 'var(--text-secondary)' }}
                        title={folder}
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-3 h-3 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3 h-3 shrink-0" />
                        )}
                        {isCollapsed ? (
                          <Folder className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                        ) : (
                          <FolderOpen className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                        )}
                        <span className="truncate">{folder}</span>
                      </button>
                    )}

                    {!isCollapsed && (
                      <div className={isRoot ? 'space-y-0.5' : 'pl-3 space-y-0.5'}>
                        {folderFiles.map((file) => {
                          const isActive = activeFile?.path === file.path;
                          const isRenaming = renamingPath === file.path;
                          const isConfirmDelete = confirmDeletePath === file.path;
                          const hasErr = diagnostics.some((d) => d.file === file.name);
                          const canModify = !file.readOnly;
                          const canDelete = !file.readOnly && files.length > 1;

                          if (isRenaming) {
                            return (
                              <div key={file.path} className="px-1 py-0.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={renameValue}
                                  onChange={(e) => setRenameValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleConfirmRename(file.path);
                                    if (e.key === 'Escape') setRenamingPath(null);
                                  }}
                                  onBlur={() => handleConfirmRename(file.path)}
                                  className="w-full px-1.5 py-0.5 rounded border text-[11.5px] font-mono outline-none"
                                  style={{
                                    backgroundColor: 'var(--bg-panel)',
                                    borderColor: 'var(--accent)',
                                    color: 'var(--text-primary)',
                                  }}
                                />
                              </div>
                            );
                          }

                          return (
                            <div
                              key={file.path}
                              className="group flex items-center justify-between gap-1 px-1.5 py-1 rounded text-[11.5px] font-mono transition-colors"
                              style={{
                                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                                color: hasErr
                                  ? 'var(--error)'
                                  : isActive
                                  ? 'var(--accent)'
                                  : 'var(--text-primary)',
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeletePath(null);
                                  onSelectFile(file.path);
                                }}
                                className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
                                title={file.path}
                              >
                                {renderFileIcon(file, isActive)}
                                <span className="truncate">{file.name}</span>
                              </button>

                              {file.readOnly ? (
                                <Lock className="w-3 h-3 opacity-50 shrink-0" />
                              ) : isConfirmDelete ? (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    title="Confirm delete"
                                    onClick={() => {
                                      setConfirmDeletePath(null);
                                      onDeleteFile(file.path);
                                    }}
                                    className="p-0.5 rounded cursor-pointer"
                                    style={{ color: 'var(--error)' }}
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Cancel"
                                    onClick={() => setConfirmDeletePath(null)}
                                    className="p-0.5 rounded cursor-pointer"
                                    style={{ color: 'var(--text-secondary)' }}
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                                  {canModify && (
                                    <button
                                      type="button"
                                      title="Rename file"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setRenamingPath(file.path);
                                        setRenameValue(file.name);
                                      }}
                                      className="p-0.5 rounded cursor-pointer hover:opacity-80"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      type="button"
                                      title="Delete file"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmDeletePath(file.path);
                                      }}
                                      className="p-0.5 rounded cursor-pointer hover:opacity-80"
                                      style={{ color: 'var(--error)' }}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Monaco Editor Canvas */}
        <div
          className={`flex-1 min-w-0 h-full relative flex flex-col ${
            activeFile?.readOnly ? 'javalab-editor-readonly' : ''
          }`}
        >
          {activeFile?.readOnly && (
            <div
              className="px-3 py-1 border-b text-[11px] font-medium flex items-center gap-1.5 shrink-0 select-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              <Lock className="w-3 h-3 shrink-0" />
              <span>Read-only reference file — choose an editable tab above to write code.</span>
            </div>
          )}
          <div className="flex-1 min-h-0 relative">
            {activeFile && (
              <Editor
                key={`${workspaceId}::${activeFile.path}`}
                height="100%"
                path={`javalab://${workspaceId}/${activeFile.path}`}
                language={mapLanguage(activeFile.language)}
                value={activeFile.content}
                theme={theme === 'dark' ? 'javalab-dark' : 'javalab-light'}
                beforeMount={registerMonacoEnhancements}
                onMount={(editor) => {
                  editorRef.current = editor;
                  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
                    onSaveRef.current();
                  });
                  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
                    onRunRef.current();
                  });
                  editor.addCommand(
                    monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
                    () => {
                      onRunTestsRef.current();
                    }
                  );
                  const model = editor.getModel();
                  if (model) {
                    const fileDiags = diagnostics.filter((d) => d.file === activeFile.name);
                    const markers: monaco.editor.IMarkerData[] = fileDiags.map((d) => ({
                      severity:
                        d.severity === 'error'
                          ? monaco.MarkerSeverity.Error
                          : monaco.MarkerSeverity.Warning,
                      message: d.message + (d.suggestion ? ` — ${d.suggestion}` : ''),
                      startLineNumber: Math.max(1, d.line),
                      startColumn: Math.max(1, d.column),
                      endLineNumber: Math.max(1, d.line),
                      endColumn: Math.max(2, d.column + 8),
                    }));
                    monaco.editor.setModelMarkers(model, 'javalab', markers);
                  }
                  if (!activeFile.readOnly) {
                    editor.focus();
                  }
                }}
                onChange={(val) => {
                  if (activeFile.readOnly || val === undefined) return;
                  const modelUri = editorRef.current?.getModel()?.uri?.toString() || '';
                  const expectedUri = `javalab://${workspaceId}/${activeFile.path}`;
                  if (modelUri && modelUri !== expectedUri && !modelUri.endsWith('/' + activeFile.path)) {
                    return;
                  }
                  onChangeFile(activeFile.path, val);
                }}
                options={{
                  readOnly: Boolean(activeFile.readOnly),
                  domReadOnly: Boolean(activeFile.readOnly),
                  readOnlyMessage: {
                    value: 'This reference file is read-only. Switch to an editable file tab to write code.',
                  },
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13.5,
                  lineHeight: 22,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4,
                  insertSpaces: true,
                  autoIndent: 'full',
                  smoothScrolling: true,
                  padding: { top: 12, bottom: 12 },
                  renderLineHighlight: 'all',
                  cursorStyle: 'line',
                  cursorWidth: 2,
                  cursorBlinking: 'blink',
                  cursorSmoothCaretAnimation: 'off',
                  quickSuggestions: true,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
