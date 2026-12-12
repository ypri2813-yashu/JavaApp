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
import type { TerminalLine } from '../types/ide';

interface TerminalPanelProps {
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
 * STRICT RULE: Always remains dark (#080D16) regardless of global Light/Dark mode.
 */
export const TerminalPanel: React.FC<TerminalPanelProps> = ({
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

  // Keep prompt focusable after terminal expands or finishes a command
  useEffect(() => {
    if (!collapsed && !isBusy) {
      // Only refocus if user is already interacting with terminal or just expanded it
      const active = document.activeElement;
      if (!active || active === document.body || active === inputRef.current) {
        inputRef.current?.focus();
      }
    }
  }, [collapsed, isBusy]);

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
                onClick={() => {
                  if (!isBusy) {
                    onExecuteCommand(cmd);
                    requestAnimationFrame(() => inputRef.current?.focus());
                  }
                }}
                className="px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap shrink-0 border transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: '#111A2B',
                  borderColor: '#273449',
                  color: '#7DD3FC',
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
            style={{ color: copiedOutput ? '#4ADE80' : '#94A3B8' }}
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
            style={{ color: '#94A3B8' }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'Compress terminal' : 'Expand terminal'}
            className="px-1.5 h-6 rounded flex items-center gap-1 text-[11px] hover:opacity-90 cursor-pointer shrink-0 border"
            style={{
              backgroundColor: expanded ? '#1E293B' : 'transparent',
              borderColor: '#273449',
              color: expanded ? '#7DD3FC' : '#94A3B8',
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
          onClick={handleContainerClick}
          className="flex-1 overflow-y-auto px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed cursor-default"
          style={{ backgroundColor: '#080D16', color: '#D1FAE5' }}
        >
          {lines.map((line) => (
            <pre
              key={line.id}
              className="whitespace-pre-wrap break-words m-0 font-mono select-text"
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
            <span className="shrink-0 font-semibold select-none" style={{ color: '#4ADE80' }}>
              javalab
            </span>
            <span className="shrink-0 select-none" style={{ color: '#7DD3FC' }}>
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
              style={{ color: '#7DD3FC', caretColor: '#4ADE80' }}
            />
          </form>
        </div>
      )}
    </section>
  );
};
