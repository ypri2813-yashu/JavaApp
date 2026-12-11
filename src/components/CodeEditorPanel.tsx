import React, { useEffect, useRef } from 'react';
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
} from 'lucide-react';
import type { DiagnosticItem, ProjectFile, ThemeMode } from '../types/ide';

// Configure Monaco locally with zero external CDN requests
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
      'editor.lineHighlightBackground': '#F5F8FC',
      'editor.selectionBackground': '#DBEAFE',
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
      'editor.selectionBackground': '#1E3A5F',
      'editorCursor.foreground': '#38BDF8',
    },
  });

  // Register Java & Spring Boot code completion items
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
          insertText: '@GetMapping("${1:/path}")\npublic ${2:ResponseEntity<?>} ${3:handleGet}() {\n\t${4}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Spring HTTP GET endpoint handler',
          range,
        },
        {
          label: '@PostMapping',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: '@PostMapping("${1}")\npublic ${2:Student} ${3:create}(@RequestBody ${2:Student} ${4:body}) {\n\t${5}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Spring HTTP POST endpoint handler',
          range,
        },
        {
          label: '@PutMapping',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: '@PutMapping("/{id}")\npublic ${1:ResponseEntity<?>} ${2:update}(@PathVariable Long id, @RequestBody ${3:Object} body) {\n\t${4}\n}',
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
          documentation: 'Deserializes HTTP JSON body into Java object',
          range,
        },
        {
          label: '@PathVariable',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: '@PathVariable ',
          documentation: 'Binds URI template variable',
          range,
        },
        {
          label: '@RequestParam',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: '@RequestParam(required = false) ',
          documentation: 'Binds URL query parameter',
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
      ];
      return { suggestions };
    },
  });
}

interface CodeEditorPanelProps {
  theme: ThemeMode;
  files: ProjectFile[];
  activeFilePath: string;
  dirtyFiles: Record<string, boolean>;
  diagnostics: DiagnosticItem[];
  mode: 'java' | 'spring-boot' | 'http-concept' | 'sql';
  serverRunning: boolean;
  isBusy: boolean;
  onSelectFile: (path: string) => void;
  onChangeFile: (path: string, content: string) => void;
  onSave: () => void;
  onRun: () => void;
  onStopServer: () => void;
  onRunTests: () => void;
  onReset: () => void;
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  theme,
  files,
  activeFilePath,
  dirtyFiles,
  diagnostics,
  mode,
  serverRunning,
  isBusy,
  onSelectFile,
  onChangeFile,
  onSave,
  onRun,
  onStopServer,
  onRunTests,
  onReset,
}) => {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const activeFile = files.find((f) => f.path === activeFilePath) || files[0];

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

  return (
    <section
      aria-label="Code Editor"
      className="flex-1 min-w-0 flex flex-col overflow-hidden transition-colors duration-150"
      style={{
        backgroundColor: 'var(--bg-panel)',
        color: 'var(--text-primary)',
      }}
    >
      {/* File Tabs & Action Toolbar */}
      <div
        className="h-10 px-2 flex items-center justify-between gap-2 border-b shrink-0"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        {/* Multi-file Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto min-w-0">
          {files.map((file) => {
            const isActive = activeFile?.path === file.path;
            const isDirty = Boolean(dirtyFiles[file.path]);
            const hasErr = diagnostics.some((d) => d.file === file.name);
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => onSelectFile(file.path)}
                className="h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--bg-panel)' : 'transparent',
                  color: hasErr
                    ? 'var(--error)'
                    : isActive
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
                  border: isActive ? '1px solid var(--border-color)' : '1px solid transparent',
                }}
              >
                <FileCode2
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: isActive ? 'var(--accent)' : 'var(--text-secondary)' }}
                />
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
        </div>

        {/* Editor Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onSave}
            title="Save files (Ctrl+S)"
            className="h-7 px-2 rounded-md border text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset starter code"
            className="h-7 px-2 rounded-md border text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={onRunTests}
            disabled={isBusy}
            className="h-7 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <FlaskConical className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span>Test</span>
          </button>

          {mode === 'spring-boot' && serverRunning && (
            <button
              type="button"
              onClick={onStopServer}
              className="h-7 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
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
            className="h-7 px-3 rounded-md text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              {mode === 'spring-boot'
                ? serverRunning
                  ? 'Restart Backend'
                  : 'Run Backend'
                : mode === 'sql'
                ? 'Run SQL'
                : 'Run'}
            </span>
          </button>
        </div>
      </div>

      {/* Monaco Editor Canvas */}
      <div className="flex-1 min-h-0 relative">
        {activeFile && (
          <Editor
            height="100%"
            path={activeFile.path}
            language={mapLanguage(activeFile.language)}
            value={activeFile.content}
            theme={theme === 'dark' ? 'javalab-dark' : 'javalab-light'}
            beforeMount={registerMonacoEnhancements}
            onMount={(editor) => {
              editorRef.current = editor;
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
                onSave();
              });
            }}
            onChange={(val) => {
              if (!activeFile.readOnly && val !== undefined) {
                onChangeFile(activeFile.path, val);
              }
            }}
            options={{
              readOnly: Boolean(activeFile.readOnly),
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
              renderLineHighlight: 'line',
              quickSuggestions: true,
            }}
          />
        )}
      </div>
    </section>
  );
};
