import React, { useState } from 'react';
import { Sun, Moon, Flame, Award, ChevronDown, Terminal } from 'lucide-react';
import type { NavSection, ThemeMode, UserProgress } from '../types/ide';

interface TopNavProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeNav: NavSection;
  onNavigate: (section: NavSection) => void;
  progress: UserProgress;
  onOpenProfileModal: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  theme,
  onToggleTheme,
  activeNav,
  onNavigate,
  progress,
  onOpenProfileModal,
}) => {
  const [imgError, setImgError] = useState(false);

  const navItems: { id: NavSection; label: string }[] = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'roadmap', label: 'Learning Roadmap' },
    { id: 'projects', label: 'Projects' },
    { id: 'progress', label: 'Progress' },
  ];

  return (
    <header
      className="h-13 px-4 flex items-center justify-between gap-8 border-b shrink-0 select-none transition-colors duration-150"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Zone 1: Brand Wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('workspace')}
        className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 rounded-md"
        style={{ outlineColor: 'var(--accent)' }}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="1.5"
            y="1.5"
            width="25"
            height="25"
            rx="7"
            stroke="var(--accent)"
            strokeWidth="2"
            fill="var(--accent-soft)"
          />
          <path
            d="M11 9.5L7.5 14L11 18.5M17 9.5L20.5 14L17 18.5M15 8.5L13 19.5"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[15px] font-bold tracking-tight">JAVA LAB</span>
      </button>

      {/* Zone 2: Primary Navigation Links (Always visible & eye-catching) */}
      <nav aria-label="Primary navigation" className="flex items-center gap-1.5 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="h-8 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer hover:brightness-110"
              style={{
                backgroundColor: isActive ? 'var(--accent)' : 'var(--bg-secondary)',
                borderColor: isActive ? 'var(--accent)' : 'var(--border-color)',
                color: isActive ? 'var(--on-accent)' : 'var(--text-primary)',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Theme Switcher & User Profile */}
      <div className="flex items-center gap-3 shrink-0">
        <div
          className="hidden sm:flex items-center gap-3 text-xs font-medium tabular-nums mr-1"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span className="inline-flex items-center gap-1" title="Daily coding streak">
            <Flame className="w-3.5 h-3.5" style={{ color: 'var(--warning)' }} />
            <span>{progress.streakDays}d</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1" title="Total XP earned">
            <Award className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span>{progress.xp} XP</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="h-8 px-2.5 rounded-lg border flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer hover:brightness-110"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5" style={{ color: 'var(--warning)' }} />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenProfileModal}
          className="h-8 pl-1 pr-2.5 rounded-lg border flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          {!imgError ? (
            <img
              src="/src/assets/images/techy_developer_icon_1797161934403.jpg"
              alt={progress.learnerName}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-6 h-6 rounded-md object-cover shrink-0"
            />
          ) : (
            <span
              className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Terminal className="w-3.5 h-3.5" />
            </span>
          )}
          <span className="max-w-[96px] truncate">{progress.learnerName}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </button>
      </div>
    </header>
  );
};
