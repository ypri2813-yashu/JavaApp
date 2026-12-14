import React, { useState } from 'react';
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
    return (
      <aside
        className="w-12 border-r flex flex-col items-center py-2.5 gap-2 shrink-0 transition-colors duration-150"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-color)',
        }}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand sidebar"
          className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
          style={{ color: 'var(--text-secondary)' }}
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onSelectDashboard}
          title="Dashboard"
          className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
          style={{
            backgroundColor: activeItemType === 'dashboard' ? 'var(--accent-soft)' : 'transparent',
            color: activeItemType === 'dashboard' ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          <LayoutDashboard className="w-4 h-4" />
        </button>

        {LEVELS_META.map((lvl) => {
          const Icon = LEVEL_ICONS[lvl.id];
          const lessonsInLvl = ALL_LESSONS.filter((l) => l.levelId === lvl.id);
          const hasActive =
            activeItemType === 'lesson' && lessonsInLvl.some((l) => l.id === activeItemId);
          return (
            <button
              key={lvl.id}
              type="button"
              title={`${lvl.number}. ${lvl.title}`}
              onClick={() => {
                onToggleCollapse();
                setExpandedModules((prev) => ({ ...prev, [lvl.id]: true }));
                if (lessonsInLvl[0]) onSelectLesson(lessonsInLvl[0].id);
              }}
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
              style={{
                backgroundColor: hasActive ? 'var(--accent-soft)' : 'transparent',
                color: hasActive ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        <button
          type="button"
          title="Projects"
          onClick={() => {
            onToggleCollapse();
            setExpandedModules((prev) => ({ ...prev, projects: true }));
            if (PROJECTS[0]) onSelectProject(PROJECTS[0].id);
          }}
          className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
          style={{
            backgroundColor: activeItemType === 'project' ? 'var(--accent-soft)' : 'transparent',
            color: activeItemType === 'project' ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          <FolderGit2 className="w-4 h-4" />
        </button>
      </aside>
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
            title="Compress topics sidebar"
            className="w-7 h-7 rounded-md flex items-center justify-center cursor-pointer hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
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

        {/* 7 Learning Levels */}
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
