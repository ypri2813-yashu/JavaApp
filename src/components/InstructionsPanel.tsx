import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  Lock,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  AlertTriangle,
  PanelLeftClose,
} from 'lucide-react';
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
  onCollapse: () => void;
  isRunningTests: boolean;
}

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
  onCollapse,
  isRunningTests,
}) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'tests' | 'quiz'>('guide');
  const [revealedHints, setRevealedHints] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  // Reset local hint & quiz state when switching lesson/project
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

  return (
    <section
      aria-label="Learning Instructions"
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
            Instructions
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
          title="Collapse instructions panel"
          className="w-7 h-7 rounded-md flex items-center justify-center cursor-pointer hover:opacity-80 shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-[13.5px] leading-relaxed">
        {activeTab === 'guide' && lesson && (
          <>
            {/* Breadcrumb & Title */}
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
                {isCompleted && (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                    style={{ color: 'var(--success)' }}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Passed</span>
                  </span>
                )}
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {lesson.subtitle}
              </p>
            </div>

            <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />

            {/* Concept */}
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                {lesson.conceptTitle}
              </h2>
              <p style={{ color: 'var(--text-primary)' }}>{lesson.conceptExplanation}</p>
            </div>

            {/* Why It Matters */}
            <div
              className="p-3 rounded-lg border space-y-1"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Why this matters in backend engineering
              </div>
              <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                {lesson.whyItMatters}
              </p>
            </div>

            {/* Real-World Analogy */}
            <div className="space-y-1">
              <div
                className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>Real-World Analogy</span>
              </div>
              <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                {lesson.analogy}
              </p>
            </div>

            <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />

            {/* Coding Task */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Your Task
              </h2>
              <p>{lesson.taskDescription}</p>

              <div className="space-y-1">
                <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Expected Output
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
                    <span>Progressive Hints ({revealedHints}/{hints.length})</span>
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
                      Reveal Hint {revealedHints + 1}
                    </button>
                  )}
                </div>

                {hints.slice(0, revealedHints).map((h, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor: 'var(--warning-soft)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span className="font-semibold mr-1.5">Hint {i + 1}:</span>
                    <span>{h}</span>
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
                {isCompleted && (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                    style={{ color: 'var(--success)' }}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Complete</span>
                  </span>
                )}
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {project.subtitle}
              </p>
            </div>

            <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />

            <p>{project.description}</p>

            {/* Required Endpoints Table */}
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                Endpoints to Implement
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
                    <span style={{ color: 'var(--text-secondary)' }}>{ep.summary}</span>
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
                      Reveal Hint {revealedHints + 1}
                    </button>
                  )}
                </div>
                {hints.slice(0, revealedHints).map((h, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor: 'var(--warning-soft)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <span className="font-semibold mr-1.5">Hint {i + 1}:</span>
                    <span>{h}</span>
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
                <h2 className="text-sm font-bold">Automated Test Suite</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Executes visible &amp; hidden assertions against your Java code.
                </p>
              </div>
              <button
                type="button"
                onClick={onRunTests}
                disabled={isRunningTests}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {isRunningTests ? 'Testing...' : 'Run Tests'}
              </button>
            </div>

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
                  <span>Compilation Errors</span>
                </div>
                {diagnostics.map((d, idx) => (
                  <div key={idx} className="font-mono text-[11.5px]">
                    {d.file}:{d.line}: {d.message}
                    {d.suggestion && (
                      <div className="font-sans mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Suggestion: {d.suggestion}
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
                <div className="font-semibold">Suggestions</div>
                {suggestions.map((s, i) => (
                  <div key={i}>{s}</div>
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
                    <p className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                      {spec.hidden ? 'Hidden test case — validates edge behavior.' : spec.description}
                    </p>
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
              <h2 className="text-sm font-bold">Concept Check</h2>
              {quizCompleted && (
                <span className="text-xs font-semibold ml-auto" style={{ color: 'var(--success)' }}>
                  Completed (+20 XP)
                </span>
              )}
            </div>

            <p className="font-medium">{lesson.quiz.question}</p>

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
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={selectedOption === null}
              onClick={handleCheckQuiz}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Check Answer
            </button>

            {quizChecked && selectedOption !== null && (
              <div
                className="p-3 rounded-lg border text-xs"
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
                <p>{lesson.quiz.explanation}</p>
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
