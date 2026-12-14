import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  Award,
  Flame,
  FolderGit2,
  BookOpen,
  Printer,
  X,
} from 'lucide-react';
import { ALL_LESSONS, BADGES, LEVELS_META } from '../data/curriculum';
import { PROJECTS } from '../data/projects';
import type { ProjectItem, UserProgress } from '../types/ide';

interface ViewsCommonProps {
  progress: UserProgress;
  onOpenLesson: (lessonId: string) => void;
  onOpenProject: (projectId: string) => void;
  onToggleLessonComplete?: (lessonId: string, xpReward: number) => void;
  onToggleProjectComplete?: (projectId: string, xpReward: number) => void;
}

export const DashboardView: React.FC<ViewsCommonProps> = ({
  progress,
  onOpenLesson,
  onOpenProject,
}) => {
  const nextLesson =
    ALL_LESSONS.find((l) => !progress.completedLessons.includes(l.id)) || ALL_LESSONS[0];
  const completionPct = Math.round(
    (progress.completedLessons.length / ALL_LESSONS.length) * 100
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8" style={{ backgroundColor: 'var(--bg-main)' }}>
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Hero Resume Strip */}
        <div
          className="p-6 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-6"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="space-y-1.5">
            <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Continue learning · Level {nextLesson.levelNumber} · {nextLesson.levelTitle}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{nextLesson.title}</h1>
            <p className="text-sm max-w-xl" style={{ color: 'var(--text-secondary)' }}>
              {nextLesson.subtitle} — Write real Java code, run it in an isolated sandbox, and verify with automated tests.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLesson(nextLesson.id)}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <span>Open in Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Key Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Experience', value: `${progress.xp} XP`, sub: 'Earned from challenges & quizzes' },
            { label: 'Coding Streak', value: `${progress.streakDays} Days`, sub: 'Active daily practice' },
            { label: 'Curriculum Progress', value: `${completionPct}%`, sub: `${progress.completedLessons.length}/${ALL_LESSONS.length} lessons` },
            { label: 'Backend Projects', value: `${progress.completedProjects.length}/${PROJECTS.length}`, sub: 'Spring Boot full-stack builds' },
          ].map((stat, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border space-y-1"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {stat.label}
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums">{stat.value}</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {stat.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Module Completion Table */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
            <h2 className="text-sm font-bold">Learning Modules</h2>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Click any level to jump into its first lesson
            </span>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {LEVELS_META.map((lvl) => {
              const lvlLessons = ALL_LESSONS.filter((l) => l.levelId === lvl.id);
              const done = lvlLessons.filter((l) => progress.completedLessons.includes(l.id)).length;
              const pct = Math.round((done / Math.max(1, lvlLessons.length)) * 100);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => lvlLessons[0] && onOpenLesson(lvlLessons[0].id)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:opacity-90 cursor-pointer transition-colors"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">
                      {lvl.number}. {lvl.title}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {lvl.subtitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-28 h-1.5 rounded-full overflow-hidden hidden sm:block" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                    </div>
                    <span className="text-xs font-mono tabular-nums w-12 text-right">
                      {done}/{lvlLessons.length}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Project Quick Launch */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold">Real-World Spring Boot Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PROJECTS.slice(0, 3).map((proj) => (
              <div
                key={proj.id}
                className="p-4 rounded-xl border flex flex-col justify-between gap-4"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="space-y-1">
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Project {proj.number} · {proj.difficulty} · {proj.xp} XP
                  </div>
                  <h3 className="text-sm font-bold">{proj.title}</h3>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {proj.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenProject(proj.id)}
                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--accent)',
                  }}
                >
                  <span>Build Backend</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const RoadmapView: React.FC<ViewsCommonProps> = ({
  progress,
  onOpenLesson,
  onOpenProject,
  onToggleLessonComplete,
  onToggleProjectComplete,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8" style={{ backgroundColor: 'var(--bg-main)' }}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Java &amp; Spring Boot Learning Roadmap</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Follow the {LEVELS_META.length} progressive levels from core Java syntax and OOP to CRUD drills, AI APIs, and full projects.
          </p>
        </div>

        <div className="space-y-4">
          {LEVELS_META.map((lvl) => {
            const lessons = ALL_LESSONS.filter((l) => l.levelId === lvl.id);
            const doneCount = lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
            const isComplete = doneCount === lessons.length && lessons.length > 0;

            return (
              <div
                key={lvl.id}
                className="p-5 rounded-xl border space-y-4"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: isComplete ? 'var(--success)' : 'var(--border-color)',
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                      Level {lvl.number} · {doneCount}/{lessons.length} completed
                    </div>
                    <h2 className="text-base font-bold mt-0.5">{lvl.title}</h2>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {lvl.subtitle}
                    </p>
                  </div>
                  {isComplete && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--success)' }}>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Completed</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {lessons.map((lesson) => {
                    const done = progress.completedLessons.includes(lesson.id);
                    return (
                      <div
                        key={lesson.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenLesson(lesson.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenLesson(lesson.id);
                          }
                        }}
                        className="p-3 rounded-lg border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: done ? 'var(--success)' : 'var(--border-color)',
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleLessonComplete?.(lesson.id, lesson.xp);
                            }}
                            title={done ? 'Mark incomplete' : 'Mark complete'}
                            className="shrink-0 p-0.5 rounded cursor-pointer hover:opacity-80"
                          >
                            {done ? (
                              <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--success)' }} />
                            ) : (
                              <Circle className="w-4 h-4 opacity-60" style={{ color: 'var(--text-secondary)' }} />
                            )}
                          </button>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{lesson.title}</div>
                            <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                              {lesson.xp} XP · {lesson.estimatedMinutes} min
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Final Capstone Projects Tier */}
          <div
            className="p-5 rounded-xl border space-y-3"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
              Capstone Projects · {progress.completedProjects.length}/{PROJECTS.length} completed
            </div>
            <h2 className="text-base font-bold">7 Real-World Spring Boot Backends</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PROJECTS.map((p) => {
                const done = progress.completedProjects.includes(p.id);
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenProject(p.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProject(p.id);
                      }
                    }}
                    className="p-3 rounded-lg border text-left flex items-center justify-between gap-3 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: done ? 'var(--success)' : 'var(--border-color)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleProjectComplete?.(p.id, p.xp);
                        }}
                        title={done ? 'Mark incomplete' : 'Mark complete'}
                        className="shrink-0 p-0.5 rounded cursor-pointer hover:opacity-80"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--success)' }} />
                        ) : (
                          <Circle className="w-4 h-4 opacity-60" style={{ color: 'var(--text-secondary)' }} />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {p.number}. {p.title}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          {p.difficulty} · {p.xp} XP
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProjectsView: React.FC<{
  progress: UserProgress;
  onOpenProject: (projectId: string) => void;
}> = ({ progress, onOpenProject }) => {
  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8" style={{ backgroundColor: 'var(--bg-main)' }}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Real-World Backend Projects</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Every project ships with a live interactive frontend. Implement the Spring Boot APIs and test your work end-to-end.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PROJECTS.map((proj) => {
            const done = progress.completedProjects.includes(proj.id);
            return (
              <div
                key={proj.id}
                className="p-5 rounded-xl border flex flex-col justify-between gap-4"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: done ? 'var(--success)' : 'var(--border-color)',
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span>
                      Project {proj.number} · {proj.difficulty} · {proj.xp} XP
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--success)' }}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Completed</span>
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold">{proj.title}</h2>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {proj.description}
                  </p>
                  <div className="pt-1 space-y-1">
                    {proj.endpointsRequired.map((ep, i) => (
                      <div key={i} className="text-[11.5px] font-mono">
                        <span style={{ color: 'var(--accent)' }}>{ep.method}</span> {ep.path}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenProject(proj.id)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <FolderGit2 className="w-3.5 h-3.5" />
                  <span>{done ? 'Review in IDE' : 'Open Project in IDE'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ProgressView: React.FC<{
  progress: UserProgress;
  onUpdateLearnerName: (name: string) => void;
}> = ({ progress, onUpdateLearnerName }) => {
  const [certProject, setCertProject] = useState<ProjectItem | null>(null);
  const completedProjectsList = PROJECTS.filter((p) =>
    progress.completedProjects.includes(p.id)
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8" style={{ backgroundColor: 'var(--bg-main)' }}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Progress &amp; Achievements</h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Track XP, daily coding streak, earned badges, and project completion certificates.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="learner-name" style={{ color: 'var(--text-secondary)' }}>
              Certificate Name:
            </label>
            <input
              id="learner-name"
              type="text"
              value={progress.learnerName}
              onChange={(e) => onUpdateLearnerName(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border text-xs font-medium outline-none"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border flex items-center gap-3" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}>
            <Award className="w-6 h-6 shrink-0" style={{ color: 'var(--accent)' }} />
            <div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Total XP</div>
              <div className="text-xl font-bold font-mono tabular-nums">{progress.xp}</div>
            </div>
          </div>
          <div className="p-4 rounded-xl border flex items-center gap-3" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}>
            <Flame className="w-6 h-6 shrink-0" style={{ color: 'var(--warning)' }} />
            <div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Daily Streak</div>
              <div className="text-xl font-bold font-mono tabular-nums">{progress.streakDays} Days</div>
            </div>
          </div>
          <div className="p-4 rounded-xl border flex items-center gap-3" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}>
            <BookOpen className="w-6 h-6 shrink-0" style={{ color: 'var(--success)' }} />
            <div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Quizzes Mastered</div>
              <div className="text-xl font-bold font-mono tabular-nums">{progress.completedQuizzes.length}</div>
            </div>
          </div>
        </div>

        {/* Badges */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold">Achievement Badges</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BADGES.map((b) => {
              const earned = progress.earnedBadges.includes(b.id);
              return (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border space-y-1.5"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: earned ? 'var(--accent)' : 'var(--border-color)',
                    opacity: earned ? 1 : 0.65,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{b.title}</span>
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: earned ? 'var(--success)' : 'var(--text-secondary)' }}
                    >
                      {earned ? 'Earned' : 'Locked'}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {b.description}
                  </p>
                  <div className="text-[11px] font-mono" style={{ color: 'var(--text-secondary)' }}>
                    Requirement: {b.conditionText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Project Completion Certificates */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold">Project Completion Certificates</h2>
          {completedProjectsList.length === 0 ? (
            <div
              className="p-5 rounded-xl border text-xs"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              Complete any of the 7 real-world Spring Boot projects (pass all tests) to unlock its verified completion certificate.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {completedProjectsList.map((proj) => (
                <div
                  key={proj.id}
                  className="p-4 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--success)',
                  }}
                >
                  <div>
                    <div className="text-sm font-bold">{proj.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Verified Spring Boot Backend Build
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCertProject(proj)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    View Certificate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Certificate Modal */}
      {certProject && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div
            className="max-w-xl w-full rounded-xl border p-8 space-y-6 relative"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--accent)',
              color: 'var(--text-primary)',
            }}
          >
            <button
              type="button"
              onClick={() => setCertProject(null)}
              className="absolute top-4 right-4 p-1.5 rounded cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-3">
              <div className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                JAVA LAB · Certificate of Completion
              </div>
              <h2 className="text-2xl font-bold">{progress.learnerName}</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                has successfully designed, compiled, and passed all integration tests for the real-world Spring Boot backend project:
              </p>
              <div className="text-lg font-bold">{certProject.title}</div>
              <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                Issued {new Date().toISOString().slice(0, 10)} · {certProject.xp} XP Earned
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Certificate</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
