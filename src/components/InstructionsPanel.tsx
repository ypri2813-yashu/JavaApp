import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  XCircle,
  Lock,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  AlertTriangle,
  PanelLeftClose,
  Code2,
  Layers,
  Copy,
  Check,
  ArrowRight,
  GitBranch,
} from 'lucide-react';
import { ApiFlowChart } from './ApiFlowChart';
import type {
  DiagnosticItem,
  LessonItem,
  ProjectItem,
  TestCaseResult,
} from '../types/ide';

interface InstructionsPanelProps {
  lesson?: LessonItem;
  project?: ProjectItem;
  isCompleted: boolean;
  quizCompleted: boolean;
  onQuizPassed: (lessonId: string) => void;
  testResults: TestCaseResult[] | null;
  diagnostics: DiagnosticItem[];
  suggestions: string[];
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onRunTests: () => void;
  onToggleComplete?: () => void;
  onCollapse: () => void;
  onOpenFlowModal?: () => void;
  isRunningTests: boolean;
}

function renderRichInline(text: string): React.ReactNode[] {
  const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  const parts = text.split(tokenRe);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded text-[12px] font-mono font-medium break-words"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent-text)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const RichText: React.FC<{ text: string; className?: string; color?: string }> = ({
  text,
  className = '',
  color,
}) => {
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  if (lines.length <= 1) {
    return (
      <span className={`leading-[1.6] break-words ${className}`} style={color ? { color } : undefined}>
        {renderRichInline(text)}
      </span>
    );
  }
  return (
    <div className={`space-y-2 ${className}`} style={color ? { color } : undefined}>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ');
        const numMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
        if (isBullet) {
          const cleanLine = trimmed.replace(/^[•-]\s*/, '');
          return (
            <div key={i} className="flex items-start gap-2.5">
              <span
                className="mt-[9px] w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--accent)' }}
              />
              <span className="leading-[1.6] break-words">{renderRichInline(cleanLine)}</span>
            </div>
          );
        }
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-2.5">
              <span
                className="mt-0.5 min-w-[18px] h-[18px] px-1 rounded text-[10.5px] font-bold font-mono flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                }}
              >
                {numMatch[1]}
              </span>
              <span className="leading-[1.6] break-words">{renderRichInline(numMatch[2])}</span>
            </div>
          );
        }
        return (
          <p key={i} className="m-0 leading-[1.6] break-words">
            {renderRichInline(trimmed)}
          </p>
        );
      })}
    </div>
  );
};

export const InstructionsPanel: React.FC<InstructionsPanelProps> = ({
  lesson,
  project,
  isCompleted,
  quizCompleted,
  onQuizPassed,
  testResults,
  diagnostics,
  suggestions,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onRunTests,
  onToggleComplete,
  onCollapse,
  onOpenFlowModal,
  isRunningTests,
}) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'tests' | 'quiz'>('guide');
  const [revealedHints, setRevealedHints] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const itemKey = lesson?.id ?? project?.id ?? 'none';
  const [lastKey, setLastKey] = useState(itemKey);
  if (itemKey !== lastKey) {
    setLastKey(itemKey);
    setRevealedHints(0);
    setSelectedOption(null);
    setQuizChecked(false);
    setActiveTab('guide');
  }

  const hints = lesson?.hints ?? project?.hints ?? [];
  const testSpecs = lesson?.testCases ?? project?.testCases ?? [];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRevealHint = () => {
    if (revealedHints < hints.length) {
      setRevealedHints((c) => c + 1);
    }
  };

  const handleCheckQuiz = () => {
    if (!lesson || selectedOption === null) return;
    setQuizChecked(true);
    if (selectedOption === lesson.quiz.correctIndex) {
      onQuizPassed(lesson.id);
    }
  };

  const passedCount = testResults ? testResults.filter((r) => r.passed).length : 0;
  const allTestsPassed = Boolean(
    testResults && testResults.length > 0 && passedCount === testResults.length
  );

  return (
    <section
      aria-label="Side Tutorial and Instructions"
      className="h-full flex flex-col border-r overflow-hidden transition-colors duration-150"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Tabs & Collapse */}
      <div
        className="h-10 px-3 flex items-center justify-between gap-2 border-b shrink-0"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className="px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
            style={{
              backgroundColor: activeTab === 'guide' ? 'var(--accent-soft)' : 'transparent',
              color: activeTab === 'guide' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            Tutorial
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tests')}
            className="px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5"
            style={{
              backgroundColor: activeTab === 'tests' ? 'var(--accent-soft)' : 'transparent',
              color: activeTab === 'tests' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <span>Tests</span>
            {testResults && (
              <span className="font-mono text-[11px] tabular-nums">
                {passedCount}/{testResults.length}
              </span>
            )}
          </button>
          {lesson && (
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className="px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: activeTab === 'quiz' ? 'var(--accent-soft)' : 'transparent',
                color: activeTab === 'quiz' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Quiz
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onCollapse}
          title="Collapse tutorial panel"
          className="w-7 h-7 rounded-md flex items-center justify-center cursor-pointer hover:opacity-80 shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Tutorial Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-[13.5px] leading-relaxed">
        {activeTab === 'guide' && lesson && (
          <>
            {/* Header */}
            <div>
              <div
                className="flex items-center gap-2 text-xs font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>Level {lesson.levelNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.levelTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{lesson.xp} XP</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <h1 className="text-[17px] font-bold tracking-tight leading-snug">
                  {lesson.title}
                </h1>
                <button
                  type="button"
                  onClick={onToggleComplete}
                  title={isCompleted ? 'Mark lesson incomplete' : 'Mark lesson complete'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold shrink-0 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isCompleted ? 'var(--success-soft)' : 'var(--bg-secondary)',
                    borderColor: isCompleted ? 'var(--success)' : 'var(--border-color)',
                    color: isCompleted ? 'var(--success)' : 'var(--text-secondary)',
                  }}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                  <span>{isCompleted ? 'Done' : 'Mark Done'}</span>
                </button>
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {lesson.subtitle}
              </p>
            </div>

            <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />

            {/* 1. Easy Kid-Friendly Idea + Real-Life Example */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                1. Easy Idea — {lesson.conceptTitle}
              </h2>
              <div
                className="p-3.5 rounded-lg border leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <RichText text={lesson.conceptExplanation} color="var(--text-primary)" />
              </div>

              <div
                className="p-3.5 rounded-lg border space-y-2"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                  <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  <span>Real-Life Analogy</span>
                </div>
                <div className="text-[12.5px] leading-relaxed">
                  <RichText text={lesson.analogy} color="var(--text-secondary)" />
                </div>
                <div className="text-[12.5px] pt-1.5 border-t leading-relaxed" style={{ borderColor: 'var(--border-color)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Why it matters: </strong>
                  <RichText text={lesson.whyItMatters} color="var(--text-secondary)" />
                </div>
              </div>
            </div>

            {/* 2. Step-by-Step Flow Before You Code */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                <GitBranch className="w-3.5 h-3.5" />
                <span>2. Step-by-Step Flow (Before You Code)</span>
              </div>
              <ApiFlowChart
                compact
                defaultKind={
                  lesson.id.includes('ai-connect') || lesson.previewAppId === 'ai-assistant'
                    ? 'connect-api'
                    : lesson.mode === 'java'
                      ? 'java-core'
                      : 'rest-api'
                }
                onOpenFullChart={onOpenFlowModal}
              />
            </div>

            {/* 3. Code Pieces Explained */}
            {lesson.codeWalkthrough && lesson.codeWalkthrough.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                  <Code2 className="w-3.5 h-3.5" />
                  <span>3. Code Pieces Explained</span>
                </div>

                <div className="space-y-2.5">
                  {lesson.codeWalkthrough.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border overflow-hidden"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <div
                        className="px-3 py-1.5 border-b flex items-center justify-between gap-2 text-[11px] font-semibold"
                        style={{
                          borderColor: 'var(--border-color)',
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        <span>Use: {item.useLabel}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`guide-${idx}`, item.snippet)}
                          title="Copy snippet"
                          className="inline-flex items-center gap-1 text-[10.5px] font-mono cursor-pointer hover:opacity-80"
                        >
                          {copiedId === `guide-${idx}` ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === `guide-${idx}` ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre
                        className="px-3 py-2 text-[12px] font-mono overflow-x-auto border-b"
                        style={{
                          backgroundColor: 'var(--bg-panel)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {item.snippet}
                      </pre>
                      <div className="px-3 py-2.5 space-y-1.5 text-[12.5px] leading-relaxed">
                        <div>
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            What it does:{' '}
                          </span>
                          <RichText text={item.whatItDoes} color="var(--text-secondary)" />
                        </div>
                        <div>
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Why we need it:{' '}
                          </span>
                          <RichText text={item.whyNeeded} color="var(--text-secondary)" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3b. Why Java Uses Separate Model / DTO Classes (vs FastAPI raw JSON) */}
            {lesson.whySeparateClass && (
              <div
                className="rounded-lg border overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div
                  className="px-3 py-2 border-b flex items-center gap-1.5 text-xs font-bold"
                  style={{
                    borderColor: 'var(--border-color)',
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>{lesson.whySeparateClass.title}</span>
                </div>
                <div className="p-3 space-y-2.5 text-[12.5px] leading-relaxed">
                  <RichText text={lesson.whySeparateClass.fastApiComparison} color="var(--text-primary)" />
                  <ul className="space-y-1.5">
                    {lesson.whySeparateClass.reasons.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: 'var(--accent)' }}
                        />
                        <div>
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {reason.label}:{' '}
                          </span>
                          <RichText text={reason.detail} color="var(--text-secondary)" />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* 4. Your Task */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                4. Your Turn to Code
              </h2>
              <div className="leading-relaxed">
                <RichText text={lesson.taskDescription} color="var(--text-primary)" />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  <span>Expected Result</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('expected-out', lesson.expectedOutput)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono cursor-pointer hover:opacity-80"
                    style={{ color: copiedId === 'expected-out' ? 'var(--success)' : 'var(--text-secondary)' }}
                  >
                    {copiedId === 'expected-out' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'expected-out' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre
                  className="p-2.5 rounded-lg border text-xs font-mono overflow-x-auto"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {lesson.expectedOutput}
                </pre>
              </div>
            </div>

            {/* Progressive Hints */}
            {hints.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" style={{ color: 'var(--warning)' }} />
                    <span>Need Help? ({revealedHints}/{hints.length})</span>
                  </span>
                  {revealedHints < hints.length && (
                    <button
                      type="button"
                      onClick={handleRevealHint}
                      className="px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--accent)',
                      }}
                    >
                      Show Hint {revealedHints + 1}
                    </button>
                  )}
                </div>

                {hints.slice(0, revealedHints).map((h, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg border text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--warning-soft)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span className="font-semibold mr-1.5">Hint {i + 1}:</span>
                    <RichText text={h} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'guide' && project && (
          <>
            <div>
              <div
                className="flex items-center gap-2 text-xs font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>Project {project.number}</span>
                <span aria-hidden="true">·</span>
                <span>{project.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{project.xp} XP</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <h1 className="text-[17px] font-bold tracking-tight">{project.title}</h1>
                <button
                  type="button"
                  onClick={onToggleComplete}
                  title={isCompleted ? 'Mark project incomplete' : 'Mark project complete'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold shrink-0 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isCompleted ? 'var(--success-soft)' : 'var(--bg-secondary)',
                    borderColor: isCompleted ? 'var(--success)' : 'var(--border-color)',
                    color: isCompleted ? 'var(--success)' : 'var(--text-secondary)',
                  }}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                  <span>{isCompleted ? 'Complete' : 'Mark Done'}</span>
                </button>
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {project.subtitle}
              </p>
            </div>

            <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />

            <div
              className="p-3.5 rounded-lg border leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <RichText text={project.description} color="var(--text-primary)" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                <GitBranch className="w-3.5 h-3.5" />
                <span>Step-by-Step Flow (Before You Code)</span>
              </div>
              <ApiFlowChart
                compact
                defaultKind="rest-api"
                onOpenFullChart={onOpenFlowModal}
              />
            </div>

            {project.codeWalkthrough && project.codeWalkthrough.length > 0 && (
              <div className="space-y-2.5">
                <div
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                  style={{ color: 'var(--accent)' }}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Architecture Guide</span>
                </div>
                <div className="space-y-2.5">
                  {project.codeWalkthrough.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border overflow-hidden"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <div
                        className="px-3 py-1.5 border-b flex items-center justify-between gap-2 text-[11px] font-semibold"
                        style={{
                          borderColor: 'var(--border-color)',
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        <span>Use: {item.useLabel}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`proj-guide-${idx}`, item.snippet)}
                          title="Copy snippet"
                          className="inline-flex items-center gap-1 text-[10.5px] font-mono cursor-pointer hover:opacity-80"
                        >
                          {copiedId === `proj-guide-${idx}` ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === `proj-guide-${idx}` ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre
                        className="px-3 py-2 text-[12px] font-mono overflow-x-auto border-b"
                        style={{
                          backgroundColor: 'var(--bg-panel)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {item.snippet}
                      </pre>
                      <div className="px-3 py-2.5 space-y-1.5 text-[12.5px] leading-relaxed">
                        <div>
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            What it does:{' '}
                          </span>
                          <RichText text={item.whatItDoes} color="var(--text-secondary)" />
                        </div>
                        <div>
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Why we need it:{' '}
                          </span>
                          <RichText text={item.whyNeeded} color="var(--text-secondary)" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Required Endpoints Table */}
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                Endpoints to Build
              </h2>
              <div
                className="rounded-lg border divide-y overflow-hidden"
                style={{ borderColor: 'var(--border-color)' }}
              >
                {project.endpointsRequired.map((ep, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2 flex flex-col gap-0.5 text-xs"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <div className="flex items-center gap-2 font-mono font-semibold">
                      <span style={{ color: 'var(--accent)' }}>{ep.method}</span>
                      <span>{ep.path}</span>
                    </div>
                    <RichText text={ep.summary} color="var(--text-secondary)" />
                  </div>
                ))}
              </div>
            </div>

            {/* Progressive Hints */}
            {hints.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" style={{ color: 'var(--warning)' }} />
                    <span>Hints ({revealedHints}/{hints.length})</span>
                  </span>
                  {revealedHints < hints.length && (
                    <button
                      type="button"
                      onClick={handleRevealHint}
                      className="px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--accent)',
                      }}
                    >
                      Show Hint {revealedHints + 1}
                    </button>
                  )}
                </div>
                {hints.slice(0, revealedHints).map((h, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg border text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--warning-soft)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <span className="font-semibold mr-1.5">Hint {i + 1}:</span>
                    <RichText text={h} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* TESTS TAB */}
        {activeTab === 'tests' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Automatic Checks</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Runs visible and hidden checks against your Java code.
                </p>
              </div>
              <button
                type="button"
                onClick={onRunTests}
                disabled={isRunningTests}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {isRunningTests ? 'Testing...' : 'Run Tests'}
              </button>
            </div>

            {allTestsPassed && (
              <div
                className="p-3 rounded-lg border flex items-center justify-between gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--success-soft)',
                  borderColor: 'var(--success)',
                }}
              >
                <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--success)' }}>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>All {testResults?.length} tests passed!</span>
                </div>
                {hasNext && (
                  <button
                    type="button"
                    onClick={onNext}
                    className="px-2.5 py-1 rounded font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    style={{ backgroundColor: 'var(--success)', color: 'var(--on-accent)' }}
                  >
                    <span>Next Lesson</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {diagnostics.length > 0 && (
              <div
                className="p-3 rounded-lg border space-y-1.5 text-xs"
                style={{
                  backgroundColor: 'var(--error-soft)',
                  borderColor: 'var(--error)',
                }}
              >
                <div className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--error)' }}>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Code Errors Found</span>
                </div>
                {diagnostics.map((d, idx) => (
                  <div key={idx} className="font-mono text-[11.5px]">
                    {d.file}:{d.line}: {d.message}
                    {d.suggestion && (
                      <div className="font-sans mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Tip: {d.suggestion}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {suggestions.length > 0 && diagnostics.length === 0 && (
              <div
                className="p-3 rounded-lg border text-xs space-y-1"
                style={{
                  backgroundColor: 'var(--warning-soft)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="font-semibold">Tips</div>
                {suggestions.map((s, i) => (
                  <div key={i}>
                    <RichText text={s} />
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {testSpecs.map((spec) => {
                const res = testResults?.find((r) => r.id === spec.id);
                return (
                  <div
                    key={spec.id}
                    className="p-3 rounded-lg border space-y-1.5"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: res
                        ? res.passed
                          ? 'var(--success)'
                          : 'var(--error)'
                        : 'var(--border-color)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold flex items-center gap-1.5">
                        {spec.hidden && <Lock className="w-3 h-3 opacity-70" />}
                        <span>{spec.name}</span>
                      </span>
                      {res ? (
                        res.passed ? (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-semibold"
                            style={{ color: 'var(--success)' }}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Pass</span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-semibold"
                            style={{ color: 'var(--error)' }}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Fail</span>
                          </span>
                        )
                      ) : (
                        <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          Not run
                        </span>
                      )}
                    </div>
                    <div className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                      {spec.hidden ? (
                        'Hidden check — makes sure your code works for all inputs.'
                      ) : (
                        <RichText text={spec.description} color="var(--text-secondary)" />
                      )}
                    </div>
                    {res && !res.passed && !spec.hidden && (
                      <div className="text-[11px] font-mono pt-1 space-y-0.5" style={{ color: 'var(--error)' }}>
                        <div>Expected: {res.expected}</div>
                        <div>Actual: {res.actual}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* QUIZ TAB */}
        {activeTab === 'quiz' && lesson && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <h2 className="text-sm font-bold">Quick Check</h2>
              {quizCompleted && (
                <span className="text-xs font-semibold ml-auto" style={{ color: 'var(--success)' }}>
                  Passed (+20 XP)
                </span>
              )}
            </div>

            <div className="font-medium leading-relaxed">
              <RichText text={lesson.quiz.question} />
            </div>

            <div className="space-y-2">
              {lesson.quiz.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === lesson.quiz.correctIndex;
                let borderCol = isSelected ? 'var(--accent)' : 'var(--border-color)';
                if (quizChecked && isSelected) {
                  borderCol = isCorrect ? 'var(--success)' : 'var(--error)';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedOption(idx);
                      setQuizChecked(false);
                    }}
                    className="w-full p-3 rounded-lg border text-left text-xs cursor-pointer transition-colors flex items-start gap-2.5"
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-secondary)',
                      borderColor: borderCol,
                    }}
                  >
                    <span className="font-mono font-bold opacity-70">{String.fromCharCode(65 + idx)}.</span>
                    <span className="leading-relaxed">
                      <RichText text={opt} />
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={selectedOption === null}
              onClick={handleCheckQuiz}
              className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              Check Answer
            </button>

            {quizChecked && selectedOption !== null && (
              <div
                className="p-3 rounded-lg border text-xs leading-relaxed"
                style={{
                  backgroundColor:
                    selectedOption === lesson.quiz.correctIndex
                      ? 'var(--success-soft)'
                      : 'var(--error-soft)',
                  borderColor:
                    selectedOption === lesson.quiz.correctIndex ? 'var(--success)' : 'var(--error)',
                }}
              >
                <div className="font-semibold mb-1">
                  {selectedOption === lesson.quiz.correctIndex ? 'Correct!' : 'Not quite — try again'}
                </div>
                <RichText text={lesson.quiz.explanation} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Prev / Next Navigation Footer */}
      <div
        className="h-11 px-3 border-t flex items-center justify-between gap-2 shrink-0"
        style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-panel)' }}
      >
        <button
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          className="px-2.5 py-1.5 rounded-md border text-xs font-medium flex items-center gap-1 cursor-pointer disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          className="px-2.5 py-1.5 rounded-md border text-xs font-medium flex items-center gap-1 cursor-pointer disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
