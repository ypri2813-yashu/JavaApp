import React, { useEffect, useRef, useState } from 'react';
import { Terminal as TerminalIcon, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import type { TerminalLine } from '../types/ide';

interface TerminalPanelProps {
  lines: TerminalLine[];
  cwdLabel: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onExecuteCommand: (command: string) => void;
  onClear: () => void;
  isBusy: boolean;
  quickCommands: string[];
}

/**
 * Integrated Terminal Component
 * STRICT RULE: Always remains dark (#080D16) regardless of global Light/Dark mode.
 */
export const TerminalPanel: React.FC<TerminalPanelProps> = ({
  lines,
  cwdLabel,
  collapsed,
  onToggleCollapse,
  onExecuteCommand,
  onClear,
  isBusy,
  quickCommands,
}) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines, collapsed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd || isBusy) return;
    setHistory((prev) => [cmd, ...prev.slice(0, 49)]);
    setHistIdx(-1);
    setInput('');
    onExecuteCommand(cmd);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(histIdx + 1, history.length - 1);
      setHistIdx(next);
      setInput(history[next] ?? '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx <= 0) {
        setHistIdx(-1);
        setInput('');
      } else {
        const next = histIdx - 1;
        setHistIdx(next);
        setInput(history[next] ?? '');
      }
    }
  };

  const getLineColor = (type: TerminalLine['type']) => {
    switch (type) {
      case 'command':
        return '#7DD3FC';
      case 'success':
        return '#4ADE80';
      case 'stderr':
        return '#F87171';
      case 'http':
        return '#7DD3FC';
      case 'info':
        return '#94A3B8';
      default:
        return '#D1FAE5';
    }
  };

  return (
    <section
      aria-label="Integrated Terminal"
      className="javalab-terminal-isolated flex flex-col border-t h-full select-text"
      style={{
        backgroundColor: '#080D16',
        color: '#D1FAE5',
        borderColor: '#273449',
      }}
    >
      {/* Terminal Toolbar (Permanently Dark) */}
      <div
        className="h-9 px-3 flex items-center justify-between gap-3 border-b shrink-0"
        style={{
          backgroundColor: '#0B121F',
          borderColor: '#273449',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <TerminalIcon className="w-3.5 h-3.5 shrink-0" style={{ color: '#7DD3FC' }} />
          <span className="text-xs font-semibold tracking-tight whitespace-nowrap" style={{ color: '#D1FAE5' }}>
            Terminal
          </span>
          <span className="text-[11px] font-mono truncate hidden sm:inline" style={{ color: '#64748B' }}>
            {cwdLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {!collapsed &&
            quickCommands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={isBusy}
                onClick={() => onExecuteCommand(cmd)}
                className="px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap shrink-0 border transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-40"
                style={{
                  backgroundColor: '#111A2B',
                  borderColor: '#273449',
                  color: '#7DD3FC',
                }}
              >
                {cmd}
              </button>
            ))}

          <button
            type="button"
            onClick={onClear}
            title="Clear terminal"
            className="w-6 h-6 rounded flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: '#94A3B8' }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand terminal' : 'Collapse terminal'}
            className="w-6 h-6 rounded flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: '#94A3B8' }}
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Terminal Output & Prompt */}
      {!collapsed && (
        <div
          ref={scrollRef}
          onClick={() => inputRef.current?.focus()}
          className="flex-1 overflow-y-auto px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed cursor-text"
          style={{ backgroundColor: '#080D16', color: '#D1FAE5' }}
        >
          {lines.map((line) => (
            <pre
              key={line.id}
              className="whitespace-pre-wrap break-words m-0 font-mono"
              style={{ color: getLineColor(line.type) }}
            >
              {line.text}
            </pre>
          ))}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 mt-1">
            <span className="shrink-0 font-semibold" style={{ color: '#4ADE80' }}>
              javalab
            </span>
            <span className="shrink-0" style={{ color: '#7DD3FC' }}>
              $
            </span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isBusy}
              placeholder={isBusy ? 'Executing...' : 'Type command (e.g. java Main.java, mvn spring-boot:run, mvn test, help)'}
              spellCheck={false}
              autoComplete="off"
              className="flex-1 bg-transparent border-none outline-none font-mono text-[12.5px]"
              style={{ color: '#7DD3FC', caretColor: '#4ADE80' }}
            />
          </form>
        </div>
      )}
    </section>
  );
};
