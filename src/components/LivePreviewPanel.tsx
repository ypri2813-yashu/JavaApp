import React, { useMemo, useState } from 'react';
import {
  Globe,
  Send,
  TerminalSquare,
  PanelRightClose,
  Plus,
  Trash2,
  Copy,
  Check,
  Clock,
  Play,
  FileUp,
} from 'lucide-react';
import {
  AuthApp,
  EcommerceApp,
  EmployeeApp,
  ExpenseApp,
  LibraryApp,
  StudentManagementApp,
  TodoApp,
  AiAssistantApp,
  MultipartFilesApp,
  type SandboxRequestFn,
} from './LivePreviewApps';
import type { ExecutionResult } from '../types/ide';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type BodyMode = 'none' | 'json' | 'form-data';

interface KeyValueRow {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

interface HistoryEntry {
  id: string;
  method: HttpMethod;
  path: string;
  status: number;
  latencyMs: number;
  bodyMode: BodyMode;
  jsonBody: string;
}

interface ApiResponseState {
  status: number;
  latencyMs: number;
  data: unknown;
  contentType?: string;
  blobUrl?: string;
  textPreview?: string;
  headers?: Record<string, string>;
  sizeBytes?: number;
}

interface LivePreviewPanelProps {
  previewAppId:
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
  mode: 'java' | 'spring-boot' | 'http-concept' | 'sql';
  serverRunning: boolean;
  endpoints: { method: string; path: string; handler: string }[];
  lastExecution: ExecutionResult | null;
  stdinValue: string;
  onChangeStdin: (val: string) => void;
  onRunJava: () => void;
  onStartServer: () => void;
  sendRequest: SandboxRequestFn;
  onCollapse: () => void;
}

function getHttpStatusLabel(status: number): string {
  const map: Record<number, string> = {
    200: 'OK',
    201: 'Created',
    204: 'No Content',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    500: 'Internal Server Error',
  };
  return map[status] || '';
}

function formatBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function parseParamsFromPath(rawPath: string): KeyValueRow[] {
  const qIdx = rawPath.indexOf('?');
  if (qIdx === -1) return [];
  const search = rawPath.slice(qIdx + 1);
  if (!search) return [];
  const sp = new URLSearchParams(search);
  const rows: KeyValueRow[] = [];
  let idx = 0;
  sp.forEach((value, key) => {
    rows.push({ id: `p-${idx++}-${key}`, key, value, enabled: true });
  });
  return rows;
}

function buildPathWithParams(rawPath: string, rows: KeyValueRow[]): string {
  const qIdx = rawPath.indexOf('?');
  const basePath = qIdx === -1 ? rawPath : rawPath.slice(0, qIdx);
  const sp = new URLSearchParams();
  for (const row of rows) {
    if (row.enabled && row.key.trim()) {
      sp.append(row.key.trim(), row.value);
    }
  }
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  previewAppId,
  mode,
  serverRunning,
  endpoints,
  lastExecution,
  stdinValue,
  onChangeStdin,
  onRunJava,
  onStartServer,
  sendRequest,
  onCollapse,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'api'>(
    previewAppId === 'http-inspector' ? 'api' : 'preview'
  );
  const [lastPreviewId, setLastPreviewId] = useState(previewAppId);
  if (previewAppId !== lastPreviewId) {
    setLastPreviewId(previewAppId);
    setActiveTab(previewAppId === 'http-inspector' ? 'api' : 'preview');
  }

  // Postman Workbench state
  const [reqMethod, setReqMethod] = useState<HttpMethod>('GET');
  const [reqPath, setReqPath] = useState('/api/students');
  const [configTab, setConfigTab] = useState<'params' | 'headers' | 'auth' | 'body'>('body');
  const [paramRows, setParamRows] = useState<KeyValueRow[]>([]);
  const [headerRows, setHeaderRows] = useState<KeyValueRow[]>([
    { id: 'h-accept', key: 'Accept', value: 'application/json', enabled: true },
  ]);
  const [authMode, setAuthMode] = useState<'none' | 'bearer'>('none');
  const [bearerToken, setBearerToken] = useState('');
  const [bodyMode, setBodyMode] = useState<BodyMode>('json');
  const [reqBody, setReqBody] = useState(
    '{\n  "name": "Maya Lin",\n  "email": "maya@javalab.dev",\n  "major": "CS"\n}'
  );
  const [formTextRows, setFormTextRows] = useState<KeyValueRow[]>([
    { id: 'fd-desc', key: 'description', value: 'Uploaded from API Tester', enabled: true },
  ]);
  const [formFileField, setFormFileField] = useState('file');
  const [formFile, setFormFile] = useState<File | null>(null);

  const [apiResponse, setApiResponse] = useState<ApiResponseState | null>(null);
  const [respTab, setRespTab] = useState<'body' | 'headers'>('body');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [sending, setSending] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [copiedResp, setCopiedResp] = useState(false);

  const handlePathChange = (nextPath: string) => {
    setReqPath(nextPath);
    setParamRows(parseParamsFromPath(nextPath));
  };

  const syncParamsToPath = (nextRows: KeyValueRow[]) => {
    setParamRows(nextRows);
    setReqPath((prev) => buildPathWithParams(prev, nextRows));
  };

  const compiledHeaders = useMemo(() => {
    const out: Record<string, string> = {};
    for (const h of headerRows) {
      if (h.enabled && h.key.trim()) {
        out[h.key.trim()] = h.value;
      }
    }
    if (authMode === 'bearer' && bearerToken.trim()) {
      out['Authorization'] = `Bearer ${bearerToken.trim()}`;
    }
    return out;
  }, [headerRows, authMode, bearerToken]);

  const activeParamCount = paramRows.filter((p) => p.enabled && p.key.trim()).length;
  const activeHeaderCount = Object.keys(compiledHeaders).length;

  const selectEndpoint = (methodStr: string, pathStr: string) => {
    const upper = methodStr.toUpperCase();
    const validMethod: HttpMethod =
      upper === 'POST' || upper === 'PUT' || upper === 'PATCH' || upper === 'DELETE' ? upper : 'GET';
    setReqMethod(validMethod);
    handlePathChange(pathStr);

    if (pathStr.includes('/upload')) {
      setBodyMode('form-data');
      setConfigTab('body');
    } else if (validMethod === 'POST' || validMethod === 'PUT' || validMethod === 'PATCH') {
      setBodyMode('json');
      setConfigTab('body');
    } else {
      setBodyMode('none');
      if (pathStr.includes('?')) setConfigTab('params');
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(reqBody);
      setReqBody(JSON.stringify(parsed, null, 2));
    } catch {
      // keep user text if invalid JSON
    }
  };

  const handleCopyCurl = async () => {
    const cleanPath = reqPath.startsWith('/') ? reqPath : `/${reqPath}`;
    const parts: string[] = [`curl -X ${reqMethod} "http://localhost:8080${cleanPath}"`];
    for (const [k, v] of Object.entries(compiledHeaders)) {
      parts.push(`-H "${k}: ${v}"`);
    }
    if (reqMethod === 'POST' || reqMethod === 'PUT' || reqMethod === 'PATCH') {
      if (bodyMode === 'json' && reqBody.trim()) {
        parts.push(`-H "Content-Type: application/json"`);
        parts.push(`-d '${reqBody.replace(/\s+/g, ' ').trim()}'`);
      } else if (bodyMode === 'form-data') {
        if (formFile) {
          parts.push(`-F "${formFileField || 'file'}=@${formFile.name}"`);
        }
        for (const row of formTextRows) {
          if (row.enabled && row.key.trim()) {
            parts.push(`-F "${row.key.trim()}=${row.value}"`);
          }
        }
      }
    }
    try {
      await navigator.clipboard.writeText(parts.join(' \\\n  '));
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1600);
    } catch {
      // ignore clipboard unavailability
    }
  };

  const handleCopyResponse = async () => {
    if (!apiResponse) return;
    const text =
      typeof apiResponse.data === 'string'
        ? apiResponse.data
        : JSON.stringify(apiResponse.data, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedResp(true);
      setTimeout(() => setCopiedResp(false), 1600);
    } catch {
      // ignore
    }
  };

  const attachSampleText = () => {
    const sample = new File(
      [`Spring Boot Multipart API Test\nTimestamp: ${new Date().toISOString()}`],
      'notes.txt',
      { type: 'text/plain' }
    );
    setFormFile(sample);
  };

  const handleSendApi = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    let payload: unknown = undefined;
    const hasBodyMethod = reqMethod === 'POST' || reqMethod === 'PUT' || reqMethod === 'PATCH';

    if (hasBodyMethod && bodyMode === 'json') {
      if (reqBody.trim()) {
        try {
          payload = JSON.parse(reqBody);
        } catch {
          setApiResponse({
            status: 400,
            latencyMs: 0,
            data: { error: 'Invalid JSON syntax in request body' },
          });
          setSending(false);
          return;
        }
      }
    } else if (hasBodyMethod && bodyMode === 'form-data') {
      const fd = new FormData();
      if (formFile) {
        fd.append(formFileField.trim() || 'file', formFile);
      }
      for (const row of formTextRows) {
        if (row.enabled && row.key.trim()) {
          fd.append(row.key.trim(), row.value);
        }
      }
      payload = fd;
    }

    try {
      const res = await sendRequest(reqMethod, reqPath, payload, compiledHeaders);
      setApiResponse(res);
      setRespTab('body');
      setHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          method: reqMethod,
          path: reqPath,
          status: res.status,
          latencyMs: res.latencyMs,
          bodyMode,
          jsonBody: reqBody,
        },
        ...prev.slice(0, 5),
      ]);
    } finally {
      setSending(false);
    }
  };

  const renderLiveApp = () => {
    const props = { serverRunning, onStartServer, sendRequest };
    switch (previewAppId) {
      case 'students':
        return <StudentManagementApp {...props} />;
      case 'todos':
        return <TodoApp {...props} />;
      case 'employees':
        return <EmployeeApp {...props} />;
      case 'expenses':
        return <ExpenseApp {...props} />;
      case 'auth':
        return <AuthApp {...props} />;
      case 'ecommerce':
        return <EcommerceApp {...props} />;
      case 'library':
        return <LibraryApp {...props} />;
      case 'ai-assistant':
        return <AiAssistantApp {...props} />;
      case 'multipart-files':
        return <MultipartFilesApp {...props} />;
      case 'http-inspector':
        return (
          <div className="space-y-4 text-xs">
            <div
              className="p-3 rounded-lg border space-y-2"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold">Spring Boot Server Status</span>
                <span
                  className="font-mono font-semibold"
                  style={{ color: serverRunning ? 'var(--success)' : 'var(--warning)' }}
                >
                  {serverRunning ? 'RUNNING :8080' : 'STOPPED'}
                </span>
              </div>
              {!serverRunning && (
                <button
                  type="button"
                  onClick={onStartServer}
                  className="px-3 py-1.5 rounded font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <Play className="w-3 h-3" />
                  <span>Run Backend (mvn spring-boot:run)</span>
                </button>
              )}
              {endpoints.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Mapped Routes (Click to test in Workbench):
                  </div>
                  {endpoints.map((ep, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        selectEndpoint(ep.method, ep.path);
                        setActiveTab('api');
                      }}
                      className="w-full px-2.5 py-1.5 rounded border text-left font-mono flex items-center justify-between cursor-pointer hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--bg-panel)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <span>
                        <strong style={{ color: 'var(--accent)' }}>{ep.method}</strong> {ep.path}
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {ep.handler}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      default:
        return (
          <div className="space-y-4 text-xs">
            <div
              className="p-3 rounded-lg border space-y-2"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5">
                  <TerminalSquare className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <span>Program Output Preview</span>
                </span>
                <button
                  type="button"
                  onClick={onRunJava}
                  className="px-2.5 py-1 rounded font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  Execute
                </button>
              </div>
              {lastExecution ? (
                <pre
                  className="p-2.5 rounded border font-mono text-[12px] overflow-x-auto"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: lastExecution.success ? 'var(--border-color)' : 'var(--error)',
                    color: lastExecution.success ? 'var(--text-primary)' : 'var(--error)',
                  }}
                >
                  {lastExecution.success
                    ? lastExecution.stdout || '(No stdout)'
                    : lastExecution.stderr}
                </pre>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>
                  Click Execute or run `java Main.java` in the terminal to inspect output here.
                </p>
              )}
            </div>

            {mode === 'java' && (
              <div className="space-y-1.5">
                <label className="block font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Custom Scanner Input (stdin lines)
                </label>
                <textarea
                  rows={3}
                  value={stdinValue}
                  onChange={(e) => onChangeStdin(e.target.value)}
                  placeholder="Optional lines passed to Scanner(System.in)..."
                  className="w-full p-2.5 rounded-lg border font-mono text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <section
      aria-label="Live Frontend Preview and API Tester"
      className="h-full flex flex-col border-l overflow-hidden transition-colors duration-150"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Header Tabs */}
      <div
        className="h-10 px-3 flex items-center justify-between gap-2 border-b shrink-0"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className="px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: activeTab === 'preview' ? 'var(--accent-soft)' : 'transparent',
              color: activeTab === 'preview' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Live Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('api')}
            className="px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: activeTab === 'api' ? 'var(--accent-soft)' : 'transparent',
              color: activeTab === 'api' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            API Tester
          </button>
        </div>

        <button
          type="button"
          onClick={onCollapse}
          title="Collapse preview panel"
          className="w-7 h-7 rounded-md flex items-center justify-center cursor-pointer hover:opacity-80 shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          <PanelRightClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'preview' ? (
          renderLiveApp()
        ) : (
          <div className="space-y-3.5 text-xs">
            {/* Server Quick Start */}
            {!serverRunning && mode !== 'java' && (
              <div
                className="px-3 py-2 rounded-lg border flex items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--warning-soft)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <span className="font-medium">Backend is stopped on :8080</span>
                <button
                  type="button"
                  onClick={onStartServer}
                  className="px-2.5 py-1 rounded font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <Play className="w-3 h-3" />
                  <span>Start Server</span>
                </button>
              </div>
            )}

            {/* Mapped Endpoints Bar */}
            {endpoints.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Mapped Endpoints
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {endpoints.map((ep, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectEndpoint(ep.method, ep.path)}
                      className="px-2 py-1 rounded border font-mono text-[11px] cursor-pointer hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor:
                          reqMethod === ep.method && reqPath.split('?')[0] === ep.path
                            ? 'var(--accent)'
                            : 'var(--border-color)',
                      }}
                    >
                      <strong style={{ color: 'var(--accent)' }}>{ep.method}</strong> {ep.path}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Postman Request Bar */}
            <form onSubmit={handleSendApi} className="space-y-2.5">
              <div className="flex gap-1.5">
                <select
                  value={reqMethod}
                  onChange={(e) => {
                    const next = e.target.value as HttpMethod;
                    setReqMethod(next);
                    if (next === 'GET' || next === 'DELETE') {
                      setBodyMode('none');
                    } else if (bodyMode === 'none') {
                      setBodyMode('json');
                    }
                  }}
                  aria-label="HTTP Method"
                  className="px-2 py-1.5 rounded-md border font-mono font-semibold outline-none cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--accent)',
                  }}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <input
                  type="text"
                  value={reqPath}
                  onChange={(e) => handlePathChange(e.target.value)}
                  placeholder="/api/students"
                  aria-label="Endpoint path"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border font-mono outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? '...' : 'Send'}</span>
                </button>
              </div>

              {/* Request Builder Tabs (Params / Headers / Auth / Body) */}
              <div
                className="rounded-lg border overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div
                  className="px-2.5 py-1.5 border-b flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-panel)' }}
                >
                  <div className="flex items-center gap-1">
                    {(['params', 'headers', 'auth', 'body'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setConfigTab(tab)}
                        className="px-2 py-1 rounded text-[11px] font-medium capitalize cursor-pointer"
                        style={{
                          backgroundColor: configTab === tab ? 'var(--accent-soft)' : 'transparent',
                          color: configTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                      >
                        {tab === 'params' && activeParamCount > 0
                          ? `Params (${activeParamCount})`
                          : tab === 'headers' && activeHeaderCount > 0
                            ? `Headers (${activeHeaderCount})`
                            : tab === 'auth' && authMode === 'bearer'
                              ? 'Auth (Bearer)'
                              : tab}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="px-2 py-0.5 rounded border text-[10.5px] font-mono flex items-center gap-1 cursor-pointer hover:opacity-80"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: copiedCurl ? 'var(--success)' : 'var(--text-secondary)',
                    }}
                  >
                    {copiedCurl ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCurl ? 'Copied' : 'curl'}</span>
                  </button>
                </div>

                <div className="p-2.5">
                  {/* PARAMS TAB */}
                  {configTab === 'params' && (
                    <div className="space-y-1.5">
                      {paramRows.length === 0 ? (
                        <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          No query parameters yet (e.g. ?name=alice&amp;role=admin).
                        </p>
                      ) : (
                        paramRows.map((row) => (
                          <div key={row.id} className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={row.enabled}
                              onChange={(e) =>
                                syncParamsToPath(
                                  paramRows.map((r) =>
                                    r.id === row.id ? { ...r, enabled: e.target.checked } : r
                                  )
                                )
                              }
                            />
                            <input
                              type="text"
                              value={row.key}
                              placeholder="key"
                              onChange={(e) =>
                                syncParamsToPath(
                                  paramRows.map((r) =>
                                    r.id === row.id ? { ...r, key: e.target.value } : r
                                  )
                                )
                              }
                              className="w-1/2 px-2 py-1 rounded border font-mono text-[11px] outline-none"
                              style={{
                                backgroundColor: 'var(--bg-panel)',
                                borderColor: 'var(--border-color)',
                              }}
                            />
                            <input
                              type="text"
                              value={row.value}
                              placeholder="value"
                              onChange={(e) =>
                                syncParamsToPath(
                                  paramRows.map((r) =>
                                    r.id === row.id ? { ...r, value: e.target.value } : r
                                  )
                                )
                              }
                              className="w-1/2 px-2 py-1 rounded border font-mono text-[11px] outline-none"
                              style={{
                                backgroundColor: 'var(--bg-panel)',
                                borderColor: 'var(--border-color)',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                syncParamsToPath(paramRows.filter((r) => r.id !== row.id))
                              }
                              className="p-1 cursor-pointer hover:opacity-80"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          syncParamsToPath([
                            ...paramRows,
                            { id: `p-${Date.now()}`, key: '', value: '', enabled: true },
                          ])
                        }
                        className="px-2 py-1 rounded border text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-panel)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--accent)',
                        }}
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Param</span>
                      </button>
                    </div>
                  )}

                  {/* HEADERS TAB */}
                  {configTab === 'headers' && (
                    <div className="space-y-1.5">
                      {headerRows.map((row) => (
                        <div key={row.id} className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={row.enabled}
                            onChange={(e) =>
                              setHeaderRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, enabled: e.target.checked } : r
                                )
                              )
                            }
                          />
                          <input
                            type="text"
                            value={row.key}
                            placeholder="Header name"
                            onChange={(e) =>
                              setHeaderRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, key: e.target.value } : r
                                )
                              )
                            }
                            className="w-1/2 px-2 py-1 rounded border font-mono text-[11px] outline-none"
                            style={{
                              backgroundColor: 'var(--bg-panel)',
                              borderColor: 'var(--border-color)',
                            }}
                          />
                          <input
                            type="text"
                            value={row.value}
                            placeholder="Value"
                            onChange={(e) =>
                              setHeaderRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, value: e.target.value } : r
                                )
                              )
                            }
                            className="w-1/2 px-2 py-1 rounded border font-mono text-[11px] outline-none"
                            style={{
                              backgroundColor: 'var(--bg-panel)',
                              borderColor: 'var(--border-color)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setHeaderRows((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            className="p-1 cursor-pointer hover:opacity-80"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            setHeaderRows((prev) => [
                              ...prev,
                              { id: `h-${Date.now()}`, key: '', value: '', enabled: true },
                            ])
                          }
                          className="px-2 py-1 rounded border text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-panel)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--accent)',
                          }}
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Header</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHeaderRows((prev) => [
                              ...prev,
                              {
                                id: `h-key-${Date.now()}`,
                                key: 'X-Api-Key',
                                value: 'javalab-secret',
                                enabled: true,
                              },
                            ])
                          }
                          className="px-2 py-1 rounded border text-[11px] font-mono cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-panel)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          + X-Api-Key
                        </button>
                      </div>
                    </div>
                  )}

                  {/* AUTH TAB */}
                  {configTab === 'auth' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAuthMode('none')}
                          className="px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor:
                              authMode === 'none' ? 'var(--accent-soft)' : 'var(--bg-panel)',
                            borderColor:
                              authMode === 'none' ? 'var(--accent)' : 'var(--border-color)',
                            color: authMode === 'none' ? 'var(--accent)' : 'var(--text-secondary)',
                          }}
                        >
                          No Auth
                        </button>
                        <button
                          type="button"
                          onClick={() => setAuthMode('bearer')}
                          className="px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor:
                              authMode === 'bearer' ? 'var(--accent-soft)' : 'var(--bg-panel)',
                            borderColor:
                              authMode === 'bearer' ? 'var(--accent)' : 'var(--border-color)',
                            color:
                              authMode === 'bearer' ? 'var(--accent)' : 'var(--text-secondary)',
                          }}
                        >
                          Bearer Token
                        </button>
                      </div>
                      {authMode === 'bearer' && (
                        <input
                          type="text"
                          value={bearerToken}
                          onChange={(e) => setBearerToken(e.target.value)}
                          placeholder="Paste JWT or token (sent as Authorization: Bearer ...)"
                          className="w-full px-2.5 py-1.5 rounded border font-mono text-[11px] outline-none"
                          style={{
                            backgroundColor: 'var(--bg-panel)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      )}
                    </div>
                  )}

                  {/* BODY TAB */}
                  {configTab === 'body' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {(['none', 'json', 'form-data'] as const).map((bm) => (
                            <button
                              key={bm}
                              type="button"
                              onClick={() => setBodyMode(bm)}
                              className="px-2 py-0.5 rounded border text-[11px] font-mono cursor-pointer"
                              style={{
                                backgroundColor:
                                  bodyMode === bm ? 'var(--accent-soft)' : 'var(--bg-panel)',
                                borderColor:
                                  bodyMode === bm ? 'var(--accent)' : 'var(--border-color)',
                                color:
                                  bodyMode === bm ? 'var(--accent)' : 'var(--text-secondary)',
                              }}
                            >
                              {bm}
                            </button>
                          ))}
                        </div>
                        {bodyMode === 'json' && (
                          <button
                            type="button"
                            onClick={handleFormatJson}
                            className="text-[11px] font-mono cursor-pointer hover:underline"
                            style={{ color: 'var(--accent)' }}
                          >
                            Format JSON
                          </button>
                        )}
                      </div>

                      {bodyMode === 'none' && (
                        <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          This request sends no body payload. Switch to JSON or form-data for POST/PUT/PATCH.
                        </p>
                      )}

                      {bodyMode === 'json' && (
                        <textarea
                          rows={5}
                          value={reqBody}
                          onChange={(e) => setReqBody(e.target.value)}
                          className="w-full p-2.5 rounded border font-mono text-[11.5px] outline-none"
                          style={{
                            backgroundColor: 'var(--bg-panel)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      )}

                      {bodyMode === 'form-data' && (
                        <div className="space-y-2">
                          <div
                            className="p-2 rounded border space-y-1.5"
                            style={{
                              backgroundColor: 'var(--bg-panel)',
                              borderColor: 'var(--border-color)',
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] flex items-center gap-1">
                                <FileUp className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                                <span>File Part</span>
                              </span>
                              <button
                                type="button"
                                onClick={attachSampleText}
                                className="px-2 py-0.5 rounded border text-[10.5px] font-mono cursor-pointer"
                                style={{
                                  backgroundColor: 'var(--bg-secondary)',
                                  borderColor: 'var(--border-color)',
                                  color: 'var(--accent)',
                                }}
                              >
                                + Sample .txt
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={formFileField}
                                onChange={(e) => setFormFileField(e.target.value)}
                                placeholder="file"
                                className="w-20 px-2 py-1 rounded border font-mono text-[11px] outline-none"
                                style={{
                                  backgroundColor: 'var(--bg-secondary)',
                                  borderColor: 'var(--border-color)',
                                }}
                              />
                              <input
                                type="file"
                                onChange={(e) => setFormFile(e.target.files?.[0] ?? null)}
                                className="flex-1 min-w-0 text-[11px]"
                              />
                            </div>
                            {formFile && (
                              <div className="text-[10.5px] font-mono" style={{ color: 'var(--success)' }}>
                                Attached: {formFile.name} ({formFile.size} B)
                              </div>
                            )}
                          </div>

                          {formTextRows.map((row) => (
                            <div key={row.id} className="flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                checked={row.enabled}
                                onChange={(e) =>
                                  setFormTextRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id ? { ...r, enabled: e.target.checked } : r
                                    )
                                  )
                                }
                              />
                              <input
                                type="text"
                                value={row.key}
                                placeholder="field"
                                onChange={(e) =>
                                  setFormTextRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id ? { ...r, key: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-1/2 px-2 py-1 rounded border font-mono text-[11px] outline-none"
                                style={{
                                  backgroundColor: 'var(--bg-panel)',
                                  borderColor: 'var(--border-color)',
                                }}
                              />
                              <input
                                type="text"
                                value={row.value}
                                placeholder="value"
                                onChange={(e) =>
                                  setFormTextRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id ? { ...r, value: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-1/2 px-2 py-1 rounded border font-mono text-[11px] outline-none"
                                style={{
                                  backgroundColor: 'var(--bg-panel)',
                                  borderColor: 'var(--border-color)',
                                }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setFormTextRows((prev) => prev.filter((r) => r.id !== row.id))
                                }
                                className="p-1 cursor-pointer hover:opacity-80"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              setFormTextRows((prev) => [
                                ...prev,
                                { id: `fd-${Date.now()}`, key: '', value: '', enabled: true },
                              ])
                            }
                            className="px-2 py-1 rounded border text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--bg-panel)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--accent)',
                            }}
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Text Field</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </form>

            {/* Recent Request History */}
            {history.length > 0 && (
              <div className="space-y-1">
                <div
                  className="text-[11px] font-semibold flex items-center gap-1"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Clock className="w-3 h-3" />
                  <span>Recent Requests</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setReqMethod(h.method);
                        handlePathChange(h.path);
                        setBodyMode(h.bodyMode);
                        setReqBody(h.jsonBody);
                      }}
                      className="px-2 py-0.5 rounded border font-mono text-[10.5px] flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <span style={{ color: 'var(--accent)' }}>{h.method}</span>
                      <span className="max-w-[120px] truncate">{h.path}</span>
                      <span
                        style={{
                          color:
                            h.status >= 200 && h.status < 300 ? 'var(--success)' : 'var(--error)',
                        }}
                      >
                        {h.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Response Inspector */}
            {apiResponse && (
              <div
                className="rounded-lg border overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div
                  className="px-3 py-2 border-b flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span
                      className="font-bold"
                      style={{
                        color:
                          apiResponse.status >= 200 && apiResponse.status < 300
                            ? 'var(--success)'
                            : 'var(--error)',
                      }}
                    >
                      {apiResponse.status} {getHttpStatusLabel(apiResponse.status)}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {apiResponse.latencyMs} ms
                    </span>
                    {typeof apiResponse.sizeBytes === 'number' && apiResponse.sizeBytes > 0 && (
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {formatBytes(apiResponse.sizeBytes)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRespTab('body')}
                      className="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: respTab === 'body' ? 'var(--accent-soft)' : 'transparent',
                        color: respTab === 'body' ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      Body
                    </button>
                    <button
                      type="button"
                      onClick={() => setRespTab('headers')}
                      className="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor:
                          respTab === 'headers' ? 'var(--accent-soft)' : 'transparent',
                        color: respTab === 'headers' ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      Headers
                      {apiResponse.headers ? ` (${Object.keys(apiResponse.headers).length})` : ''}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyResponse}
                      title="Copy response"
                      className="p-1 rounded cursor-pointer hover:opacity-80"
                      style={{ color: copiedResp ? 'var(--success)' : 'var(--text-secondary)' }}
                    >
                      {copiedResp ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div className="p-3">
                  {respTab === 'body' ? (
                    apiResponse.contentType?.startsWith('image/') && apiResponse.blobUrl ? (
                      <img
                        src={apiResponse.blobUrl}
                        alt="Response preview"
                        className="max-h-40 rounded border"
                        style={{ borderColor: 'var(--border-color)' }}
                      />
                    ) : (
                      <pre
                        className="font-mono text-[11.5px] overflow-x-auto whitespace-pre-wrap m-0"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {typeof apiResponse.data === 'string'
                          ? apiResponse.data
                          : JSON.stringify(apiResponse.data, null, 2)}
                      </pre>
                    )
                  ) : (
                    <div className="space-y-1 font-mono text-[11px]">
                      {apiResponse.headers && Object.keys(apiResponse.headers).length > 0 ? (
                        Object.entries(apiResponse.headers).map(([k, v]) => (
                          <div
                            key={k}
                            className="flex items-start justify-between gap-2 py-1 border-b last:border-b-0"
                            style={{ borderColor: 'var(--border-color)' }}
                          >
                            <span className="font-semibold shrink-0" style={{ color: 'var(--accent)' }}>
                              {k}
                            </span>
                            <span className="text-right break-all" style={{ color: 'var(--text-secondary)' }}>
                              {v}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p style={{ color: 'var(--text-secondary)' }}>No response headers returned.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
