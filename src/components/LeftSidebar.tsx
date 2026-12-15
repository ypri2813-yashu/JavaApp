import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Code2,
  Boxes,
  Layers,
  Globe,
  Server,
  Database,
  ShieldCheck,
  FolderGit2,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Circle,
  PanelLeftClose,
  PanelLeftOpen,
  Wrench,
  ChevronsDownUp,
  ChevronsUpDown,
  Cpu,
} from 'lucide-react';
import { ALL_LESSONS, LEVELS_META } from '../data/curriculum';
import { PROJECTS } from '../data/projects';
import type { SidebarCategory, UserProgress } from '../types/ide';

interface LeftSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeItemType: 'dashboard' | 'lesson' | 'project';
  activeItemId: string;
  onSelectDashboard: () => void;
  onSelectLesson: (lessonId: string) => void;
  onSelectProject: (projectId: string) => void;
  onToggleLessonComplete: (lessonId: string, xpReward: number) => void;
  onToggleProjectComplete: (projectId: string, xpReward: number) => void;
  progress: UserProgress;
}

const LEVEL_ICONS: Record<
  SidebarCategory,
  React.FC<{ className?: string; style?: React.CSSProperties }>
> = {
  dashboard: LayoutDashboard,
  'level-1': Code2,
  'level-2': Boxes,
  'level-3': Layers,
  'level-4': Globe,
  'level-5': Server,
  'level-6': Database,
  'level-7': ShieldCheck,
  'crud-practice': Wrench,
  concurrency: Cpu,
  projects: FolderGit2,
};

interface HoverFlyoutState {
  id: string;
  top: number;
  left: number;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  activeItemType,
  activeItemId,
  onSelectDashboard,
  onSelectLesson,
  onSelectProject,
  onToggleLessonComplete,
  onToggleProjectComplete,
  progress,
}) => {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    'level-1': true,
    'level-3': true,
    'level-5': true,
    concurrency: true,
    projects: true,
  });

  const [flyout, setFlyout] = useState<HoverFlyoutState | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openFlyoutFor = (id: string, el: HTMLElement) => {
    clearCloseTimer();
    const rect = el.getBoundingClientRect();
    const maxTop = typeof window !== 'undefined' ? Math.max(56, window.innerHeight - 376) : rect.top;
    setFlyout({
      id,
      top: Math.max(52, Math.min(rect.top, maxTop)),
      left: rect.right + 4,
    });
  };

  const scheduleCloseFlyout = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setFlyout(null);
    }, 180);
  };

  useEffect(() => {
    if (!collapsed) {
      setFlyout(null);
    }
    return () => clearCloseTimer();
  }, [collapsed]);

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const anyExpanded =
    LEVELS_META.some((l) => Boolean(expandedModules[l.id])) ||
    Boolean(expandedModules['projects']);

  const toggleAllModules = () => {
    const nextState = !anyExpanded;
    const map: Record<string, boolean> = { projects: nextState };
    for (const l of LEVELS_META) {
      map[l.id] = nextState;
    }
    setExpandedModules(map);
  };

  if (collapsed) {
    const flyoutLevel = flyout ? LEVELS_META.find((l) => l.id === flyout.id) : undefined;
    const flyoutLessons = flyoutLevel
      ? ALL_LESSONS.filter((l) => l.levelId === flyoutLevel.id)
      : [];
    const isFlyoutProjects = flyout?.id === 'projects';

    return (
      <>
        <aside
          aria-label="Collapsed Topics Rail"
          className="w-[52px] border-r flex flex-col items-center py-2.5 gap-2 shrink-0 select-none transition-colors duration-150 overflow-y-auto"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand topics sidebar"
            aria-label="Expand topics sidebar"
            className="w-9 h-9 rounded-lg border-[1.5px] flex items-center justify-center cursor-pointer transition-all hover:brightness-110 shrink-0 shadow-xs"
            style={{
              backgroundColor: 'var(--accent)',
              borderColor: 'var(--accent)',
              color: 'var(--on-accent)',
            }}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setFlyout(null);
              onSelectDashboard();
            }}
            title="Dashboard"
            className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors shrink-0"
            style={{
              backgroundColor:
                activeItemType === 'dashboard' ? 'var(--accent-soft)' : 'var(--bg-secondary)',
              borderColor:
                activeItemType === 'dashboard' ? 'var(--accent)' : 'var(--border-color)',
              color:
                activeItemType === 'dashboard' ? 'var(--accent)' : 'var(--text-primary)',
            }}
          >
            <LayoutDashboard className="w-4 h-4" />
          </button>

          <div
            className="w-6 border-t my-0.5 shrink-0"
            style={{ borderColor: 'var(--border-color)' }}
          />

          {LEVELS_META.map((lvl) => {
            const Icon = LEVEL_ICONS[lvl.id];
            const lessonsInLvl = ALL_LESSONS.filter((l) => l.levelId === lvl.id);
            const hasActive =
              activeItemType === 'lesson' && lessonsInLvl.some((l) => l.id === activeItemId);
            const isHovered = flyout?.id === lvl.id;
            const allDone =
              lessonsInLvl.length > 0 &&
              lessonsInLvl.every((l) => progress.completedLessons.includes(l.id));

            return (
              <button
                key={lvl.id}
                type="button"
                aria-label={`${lvl.number}. ${lvl.title}`}
                onMouseEnter={(e) => openFlyoutFor(lvl.id, e.currentTarget)}
                onMouseLeave={scheduleCloseFlyout}
                onFocus={(e) => openFlyoutFor(lvl.id, e.currentTarget)}
                onClick={(e) => {
                  // Toggle flyout on click WITHOUT expanding the sidebar
                  if (isHovered) {
                    setFlyout(null);
                  } else {
                    openFlyoutFor(lvl.id, e.currentTarget);
                  }
                }}
                className="relative w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-all shrink-0"
                style={{
                  backgroundColor:
                    hasActive || isHovered ? 'var(--accent-soft)' : 'var(--bg-secondary)',
                  borderColor:
                    hasActive || isHovered
                      ? 'var(--accent)'
                      : allDone
                      ? 'var(--success)'
                      : 'var(--border-color)',
                  color:
                    hasActive || isHovered
                      ? 'var(--accent)'
                      : allDone
                      ? 'var(--success)'
                      : 'var(--text-primary)',
                }}
              >
                <Icon className="w-4 h-4" />
                <span
                  className="absolute -bottom-1 -right-1 px-1 min-w-[15px] h-[15px] rounded-full text-[9.5px] font-bold font-mono leading-[15px] text-center border"
                  style={{
                    backgroundColor: hasActive ? 'var(--accent)' : 'var(--bg-panel)',
                    borderColor: hasActive ? 'var(--accent)' : 'var(--border-color)',
                    color: hasActive ? 'var(--on-accent)' : 'var(--text-secondary)',
                  }}
                >
                  {lvl.number}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            aria-label="Real-World Projects"
            onMouseEnter={(e) => openFlyoutFor('projects', e.currentTarget)}
            onMouseLeave={scheduleCloseFlyout}
            onFocus={(e) => openFlyoutFor('projects', e.currentTarget)}
            onClick={(e) => {
              if (flyout?.id === 'projects') {
                setFlyout(null);
              } else {
                openFlyoutFor('projects', e.currentTarget);
              }
            }}
            className="relative w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-all shrink-0"
            style={{
              backgroundColor:
                activeItemType === 'project' || flyout?.id === 'projects'
                  ? 'var(--accent-soft)'
                  : 'var(--bg-secondary)',
              borderColor:
                activeItemType === 'project' || flyout?.id === 'projects'
                  ? 'var(--accent)'
                  : 'var(--border-color)',
              color:
                activeItemType === 'project' || flyout?.id === 'projects'
                  ? 'var(--accent)'
                  : 'var(--text-primary)',
            }}
          >
            <FolderGit2 className="w-4 h-4" />
            <span
              className="absolute -bottom-1 -right-1 px-1 min-w-[15px] h-[15px] rounded-full text-[9.5px] font-bold font-mono leading-[15px] text-center border"
              style={{
                backgroundColor:
                  activeItemType === 'project' ? 'var(--accent)' : 'var(--bg-panel)',
                borderColor:
                  activeItemType === 'project' ? 'var(--accent)' : 'var(--border-color)',
                color:
                  activeItemType === 'project' ? 'var(--on-accent)' : 'var(--text-secondary)',
              }}
            >
              P
            </span>
          </button>
        </aside>

        {/* Hover Popover Flyout showing clickable lessons WITHOUT expanding the sidebar */}
        {flyout && (flyoutLevel || isFlyoutProjects) && (
          <div
            role="menu"
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleCloseFlyout}
            style={{
              top: flyout.top,
              left: flyout.left,
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
            className="fixed z-50 w-[300px] max-h-[360px] rounded-xl border shadow-2xl flex flex-col overflow-hidden select-none"
          >
            <div
              className="px-3.5 py-2.5 border-b flex items-center justify-between gap-2 shrink-0"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                  {flyoutLevel ? `Level ${flyoutLevel.number}` : 'Capstone Builds'}
                </div>
                <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                  {flyoutLevel ? flyoutLevel.title : 'Real-World Projects'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-md border"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {flyoutLevel
                    ? `${flyoutLessons.filter((l) => progress.completedLessons.includes(l.id)).length}/${flyoutLessons.length}`
                    : `${progress.completedProjects.length}/${PROJECTS.length}`}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
              {flyoutLevel &&
                flyoutLessons.map((lesson, idx) => {
                  const isActive =
                    activeItemType === 'lesson' && activeItemId === lesson.id;
                  const isDone = progress.completedLessons.includes(lesson.id);

                  return (
                    <div
                      key={lesson.id}
                      className="w-full px-2 py-1.5 rounded-lg flex items-center gap-2 transition-colors hover:bg-[var(--bg-hover)]"
                      style={{
                        backgroundColor: isActive ? 'var(--accent-soft)' : undefined,
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLessonComplete(lesson.id, lesson.xp);
                        }}
                        title={isDone ? 'Completed (click to toggle)' : 'Mark completed'}
                        className="p-0.5 rounded cursor-pointer shrink-0 hover:opacity-80"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--success)' }} />
                        ) : (
                          <Circle className="w-3.5 h-3.5 opacity-60" style={{ color: 'var(--text-secondary)' }} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectLesson(lesson.id);
                          setFlyout(null);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div
                          className="text-xs font-semibold truncate"
                          style={{ color: isActive ? 'var(--accent)' : 'var(--text-primary)' }}
                        >
                          {idx + 1}. {lesson.title}
                        </div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {lesson.xp} XP · {lesson.estimatedMinutes} min
                        </div>
                      </button>
                    </div>
                  );
                })}

              {isFlyoutProjects &&
                PROJECTS.map((proj) => {
                  const isActive =
                    activeItemType === 'project' && activeItemId === proj.id;
                  const isDone = progress.completedProjects.includes(proj.id);

                  return (
                    <div
                      key={proj.id}
                      className="w-full px-2 py-1.5 rounded-lg flex items-center gap-2 transition-colors hover:bg-[var(--bg-hover)]"
                      style={{
                        backgroundColor: isActive ? 'var(--accent-soft)' : undefined,
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleProjectComplete(proj.id, proj.xp);
                        }}
                        title={isDone ? 'Completed (click to toggle)' : 'Mark completed'}
                        className="p-0.5 rounded cursor-pointer shrink-0 hover:opacity-80"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--success)' }} />
                        ) : (
                          <Circle className="w-3.5 h-3.5 opacity-60" style={{ color: 'var(--text-secondary)' }} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(proj.id);
                          setFlyout(null);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div
                          className="text-xs font-semibold truncate"
                          style={{ color: isActive ? 'var(--accent)' : 'var(--text-primary)' }}
                        >
                          {proj.number}. {proj.title}
                        </div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {proj.difficulty} · {proj.xp} XP
                        </div>
                      </button>
                    </div>
                  );
                })}
            </div>

            <div
              className="px-3 py-1.5 border-t text-[10.5px] shrink-0"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              Click any item to open — sidebar stays compact
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <aside
      className="w-64 border-r flex flex-col shrink-0 select-none transition-colors duration-150 overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Sidebar Header */}
      <div
        className="h-10 px-3 flex items-center justify-between border-b shrink-0"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <span
          className="text-xs font-semibold tracking-tight"
          style={{ color: 'var(--text-secondary)' }}
        >
          Topics &amp; Exercises
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleAllModules}
            title={anyExpanded ? 'Compress all topics' : 'Expand all topics'}
            className="w-7 h-7 rounded-md flex items-center justify-center cursor-pointer hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
          >
            {anyExpanded ? (
              <ChevronsDownUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronsUpDown className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Shrink topics sidebar"
            className="w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <PanelLeftClose className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Tree */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {/* Dashboard Link */}
        <button
          type="button"
          onClick={onSelectDashboard}
          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-[13px] font-medium cursor-pointer transition-colors duration-150"
          style={{
            backgroundColor: activeItemType === 'dashboard' ? 'var(--accent-soft)' : 'transparent',
            color: activeItemType === 'dashboard' ? 'var(--accent)' : 'var(--text-primary)',
          }}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span className="truncate">Dashboard</span>
        </button>

        <div
          className="my-1.5 border-t"
          style={{ borderColor: 'var(--border-color)' }}
        />

        {/* Learning Levels */}
        {LEVELS_META.map((lvl) => {
          const Icon = LEVEL_ICONS[lvl.id];
          const lessons = ALL_LESSONS.filter((l) => l.levelId === lvl.id);
          const completedCount = lessons.filter((l) =>
            progress.completedLessons.includes(l.id)
          ).length;
          const isExpanded = Boolean(expandedModules[lvl.id]);

          return (
            <div key={lvl.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleModule(lvl.id)}
                className="w-full px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[12.5px] font-semibold cursor-pointer transition-colors"
                style={{ color: 'var(--text-primary)' }}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  )}
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="truncate">{lvl.title}</span>
                </span>
                <span
                  className="text-[11px] font-mono tabular-nums shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {completedCount}/{lessons.length}
                </span>
              </button>

              {isExpanded && (
                <div className="pl-5 space-y-0.5">
                  {lessons.map((lesson) => {
                    const isActive =
                      activeItemType === 'lesson' && activeItemId === lesson.id;
                    const isDone = progress.completedLessons.includes(lesson.id);

                    return (
                      <div
                        key={lesson.id}
                        className="w-full px-2 py-1 rounded-md flex items-center gap-1.5 text-[12.5px] transition-colors duration-150"
                        style={{
                          backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                          color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                          fontWeight: isActive ? 600 : 400,
                        }}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleLessonComplete(lesson.id, lesson.xp);
                          }}
                          title={isDone ? 'Completed (click to toggle)' : 'Mark lesson completed'}
                          className="p-0.5 rounded cursor-pointer shrink-0 hover:opacity-80"
                        >
                          {isDone ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: 'var(--success)' }}
                            />
                          ) : (
                            <Circle className="w-3.5 h-3.5 shrink-0 opacity-65" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectLesson(lesson.id)}
                          className="flex-1 min-w-0 text-left truncate cursor-pointer py-0.5"
                        >
                          {lesson.title}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <div
          className="my-1.5 border-t"
          style={{ borderColor: 'var(--border-color)' }}
        />

        {/* Projects Module */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => toggleModule('projects')}
            className="w-full px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[12.5px] font-semibold cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="flex items-center gap-2 min-w-0">
              {expandedModules['projects'] ? (
                <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-70" />
              )}
              <FolderGit2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <span className="truncate">Projects</span>
            </span>
            <span
              className="text-[11px] font-mono tabular-nums shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              {progress.completedProjects.length}/{PROJECTS.length}
            </span>
          </button>

          {expandedModules['projects'] && (
            <div className="pl-5 space-y-0.5">
              {PROJECTS.map((proj) => {
                const isActive =
                  activeItemType === 'project' && activeItemId === proj.id;
                const isDone = progress.completedProjects.includes(proj.id);
                return (
                  <div
                    key={proj.id}
                    className="w-full px-2 py-1 rounded-md flex items-center gap-1.5 text-[12.5px] transition-colors duration-150"
                    style={{
                      backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                      color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleProjectComplete(proj.id, proj.xp);
                      }}
                      title={isDone ? 'Completed (click to toggle)' : 'Mark project completed'}
                      className="p-0.5 rounded cursor-pointer shrink-0 hover:opacity-80"
                    >
                      {isDone ? (
                        <CheckCircle2
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: 'var(--success)' }}
                        />
                      ) : (
                        <Circle className="w-3.5 h-3.5 shrink-0 opacity-65" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProject(proj.id)}
                      className="flex-1 min-w-0 text-left truncate cursor-pointer py-0.5"
                    >
                      {proj.number}. {proj.title}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
