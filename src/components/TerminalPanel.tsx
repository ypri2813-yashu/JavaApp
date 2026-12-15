import React, { useEffect, useRef, useState } from 'react';
import {
  Terminal as TerminalIcon,
  Trash2,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Copy,
  Check,
} from 'lucide-react';
import type { TerminalLine, ThemeMode } from '../types/ide';

interface TerminalPanelProps {
  theme: ThemeMode;
  lines: TerminalLine[];
  cwdLabel: string;
  collapsed: boolean;
  expanded: boolean;
  onToggleCollapse: () => void;
  onToggleExpand: () => void;
  onExecuteCommand: (command: string) => void;
  onClear: () => void;
  isBusy: boolean;
  quickCommands: string[];
}

/**
 * Integrated Terminal Component
 * Matches the active Light (white) or Dark IDE theme.
 */
export const TerminalPanel: React.FC<TerminalPanelProps> = ({
  theme,
  lines,
  cwdLabel,
  collapsed,
  expanded,
  onToggleCollapse,
  onToggleExpand,
  onExecuteCommand,
  onClear,
  isBusy,
  quickCommands,
}) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleCopyOutput = async () => {
    const text = lines.map((l) => l.text).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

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
    requestAnimationFrame(() => inputRef.current?.focus());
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

  const handleContainerClick = () => {
    const selectedText = window.getSelection()?.toString();
    if (!selectedText) {
      inputRef.current?.focus();
    }
  };

  const isLight = theme === 'light';

  const palette = isLight
    ? {
        bg: '#FFFFFF',
        headerBg: '#F8FAFC',
        border: '#E2E8F0',
        text: '#0F172A',
        muted: '#64748B',
        chipBg: '#F1F5F9',
        chipText: '#0369A1',
        expandActiveBg: '#EFF6FF',
        expandActiveText: '#2563EB',
        command: '#0369A1',
        success: '#15803D',
        stderr: '#DC2626',
        http: '#1D4ED8',
        info: '#475569',
        promptDollar: '#0284C7',
        inputText: '#0F172A',
        caret: '#2563EB',
      }
    : {
        bg: '#080D16',
        headerBg: '#0B121F',
        border: '#273449',
        text: '#D1FAE5',
        muted: '#94A3B8',
        chipBg: '#111A2B',
        chipText: '#7DD3FC',
        expandActiveBg: '#1E293B',
        expandActiveText: '#7DD3FC',
        command: '#7DD3FC',
        success: '#4ADE80',
        stderr: '#F87171',
        http: '#7DD3FC',
        info: '#94A3B8',
        promptDollar: '#7DD3FC',
        inputText: '#7DD3FC',
        caret: '#4ADE80',
      };

  const getLineColor = (type: TerminalLine['type']) => {
    switch (type) {
      case 'command':
        return palette.command;
      case 'success':
        return palette.success;
      case 'stderr':
        return palette.stderr;
      case 'http':
        return palette.http;
      case 'info':
        return palette.info;
      default:
        return palette.text;
    }
  };

  return (
    <section
      aria-label="Integrated Terminal"
      className="javalab-terminal-isolated flex flex-col border-t h-full select-text"
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        borderColor: palette.border,
      }}
    >
      {/* Terminal Toolbar */}
      <div
        className="h-9 px-3 flex items-center justify-between gap-3 border-b shrink-0 select-none"
        style={{
          backgroundColor: palette.headerBg,
          borderColor: palette.border,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <TerminalIcon className="w-3.5 h-3.5 shrink-0" style={{ color: palette.command }} />
          <span className="text-xs font-semibold tracking-tight whitespace-nowrap" style={{ color: palette.text }}>
            Terminal
          </span>
          <span className="text-[11px] font-mono truncate hidden sm:inline" style={{ color: palette.muted }}>
            {cwdLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {!collapsed &&
            quickCommands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  if (!isBusy) {
                    onExecuteCommand(cmd);
                    requestAnimationFrame(() => inputRef.current?.focus());
                  }
                }}
                className="px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap shrink-0 border transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: palette.chipBg,
                  borderColor: palette.border,
                  color: palette.chipText,
                  opacity: isBusy ? 0.5 : 1,
                }}
              >
                {cmd}
              </button>
            ))}

          <button
            type="button"
            onClick={handleCopyOutput}
            title="Copy terminal output"
            className="w-6 h-6 rounded flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: copiedOutput ? palette.success : palette.muted }}
          >
            {copiedOutput ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onClear();
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
            title="Clear terminal"
            className="w-6 h-6 rounded flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: palette.muted }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'Compress terminal' : 'Expand terminal'}
            className="px-1.5 h-6 rounded flex items-center gap-1 text-[11px] hover:opacity-90 cursor-pointer shrink-0 border"
            style={{
              backgroundColor: expanded ? palette.expandActiveBg : 'transparent',
              borderColor: palette.border,
              color: expanded ? palette.expandActiveText : palette.muted,
            }}
          >
            {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span className="hidden md:inline">{expanded ? 'Compress' : 'Expand'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Open terminal' : 'Hide terminal'}
            className="w-6 h-6 rounded flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: palette.muted }}
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Terminal Output & Prompt */}
      {!collapsed && (
        <div
          ref={scrollRef}
          onClick={handleContainerClick}
          className="flex-1 overflow-y-auto px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed cursor-default"
          style={{ backgroundColor: palette.bg, color: palette.text }}
        >
          {lines.map((line) => (
            <pre
              key={line.id}
              className="whitespace-pre-wrap break-words m-0 font-mono select-text cursor-text"
              style={{ color: getLineColor(line.type) }}
            >
              {line.text}
            </pre>
          ))}

          <form
            onSubmit={handleSubmit}
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.focus();
            }}
            className="flex items-center gap-2 mt-1.5 py-1 cursor-text"
          >
            <span className="shrink-0 font-semibold select-none" style={{ color: palette.success }}>
              javalab
            </span>
            <span className="shrink-0 select-none" style={{ color: palette.promptDollar }}>
              $
            </span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              readOnly={isBusy}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isBusy ? 'Running command...' : 'Type command: java Main.java'}
              spellCheck={false}
              autoComplete="off"
              aria-label="Terminal command input"
              className="flex-1 bg-transparent border-none outline-none font-mono text-[12.5px] cursor-text"
              style={{ color: palette.inputText, caretColor: palette.caret }}
            />
          </form>
        </div>
      )}
    </section>
  );
};
