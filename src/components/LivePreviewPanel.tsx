import React, { useState } from 'react';
import { Globe, Send, TerminalSquare, PanelRightClose } from 'lucide-react';
import {
  AuthApp,
  EcommerceApp,
  EmployeeApp,
  ExpenseApp,
  LibraryApp,
  StudentManagementApp,
  TodoApp,
  type SandboxRequestFn,
} from './LivePreviewApps';
import type { ExecutionResult } from '../types/ide';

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
    | 'library';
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
  const [reqMethod, setReqMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [reqPath, setReqPath] = useState('/api/hello');
  const [reqBody, setReqBody] = useState('{\n  "name": "Maya Lin",\n  "email": "maya@javalab.dev",\n  "major": "CS"\n}');
  const [apiResponse, setApiResponse] = useState<{
    status: number;
    latencyMs: number;
    data: unknown;
  } | null>(null);
  const [sending, setSending] = useState(false);

  const handleSendApi = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    let parsedBody: unknown = undefined;
    if (reqMethod === 'POST' || reqMethod === 'PUT') {
      try {
        parsedBody = JSON.parse(reqBody);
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
    const res = await sendRequest(reqMethod, reqPath, parsedBody);
    setApiResponse(res);
    setSending(false);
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
                  className="px-3 py-1.5 rounded text-white font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  Run Backend (mvn spring-boot:run)
                </button>
              )}
              {endpoints.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Mapped Routes (Click to test):
                  </div>
                  {endpoints.map((ep, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setReqMethod(ep.method as 'GET' | 'POST' | 'PUT' | 'DELETE');
                        setReqPath(ep.path);
                        setActiveTab('api');
                      }}
                      className="w-full px-2.5 py-1.5 rounded border text-left font-mono flex items-center justify-between cursor-pointer"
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
                  className="px-2.5 py-1 rounded text-white font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)' }}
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
          <div className="space-y-4 text-xs">
            <form onSubmit={handleSendApi} className="space-y-2.5">
              <div className="flex gap-1.5">
                <select
                  value={reqMethod}
                  onChange={(e) => setReqMethod(e.target.value as 'GET' | 'POST' | 'PUT' | 'DELETE')}
                  className="px-2 py-1.5 rounded-md border font-mono font-semibold outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--accent)',
                  }}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <input
                  type="text"
                  value={reqPath}
                  onChange={(e) => setReqPath(e.target.value)}
                  placeholder="/api/students"
                  className="flex-1 px-2.5 py-1.5 rounded-md border font-mono outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-3 py-1.5 rounded-md text-white font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>

              {(reqMethod === 'POST' || reqMethod === 'PUT') && (
                <div className="space-y-1">
                  <label className="block font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    JSON Request Body
                  </label>
                  <textarea
                    rows={5}
                    value={reqBody}
                    onChange={(e) => setReqBody(e.target.value)}
                    className="w-full p-2.5 rounded-lg border font-mono text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}
            </form>

            {endpoints.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {endpoints.map((ep, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setReqMethod(ep.method as 'GET' | 'POST' | 'PUT' | 'DELETE');
                      setReqPath(ep.path);
                    }}
                    className="px-2 py-1 rounded border font-mono text-[11px] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    {ep.method} {ep.path}
                  </button>
                ))}
              </div>
            )}

            {apiResponse && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono">
                  <span
                    className="font-semibold"
                    style={{
                      color:
                        apiResponse.status >= 200 && apiResponse.status < 300
                          ? 'var(--success)'
                          : 'var(--error)',
                    }}
                  >
                    HTTP {apiResponse.status}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {apiResponse.latencyMs} ms
                  </span>
                </div>
                <pre
                  className="p-3 rounded-lg border font-mono text-[11.5px] overflow-x-auto"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {JSON.stringify(apiResponse.data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
