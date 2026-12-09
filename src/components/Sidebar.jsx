import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  Award,
  FolderGit2,
  Trophy,
  Code2,
  Sparkles,
  ChevronRight,
  X,
} from 'lucide-react';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'academics', label: 'Academics', icon: GraduationCap, path: '/academics' },
  { id: 'certificates', label: 'Certificates', icon: Award, path: '/certificates' },
  { id: 'projects', label: 'Projects', icon: FolderGit2, path: '/projects' },
  { id: 'achievements', label: 'Achievements', icon: Trophy, path: '/achievements' },
  { id: 'hackathons', label: 'Hackathons', icon: Code2, path: '/hackathons' },
];

function getInitials(name) {
  if (!name) return 'U';
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

function SidebarContent({ activePage, onNavigate, userName, onCloseMobile }) {
  return (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-slate-200/80 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">Vestigia</span>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Primary Route Links */}
      <nav className="px-3 py-4 space-y-1 flex-1 overflow-y-auto">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <Link
              key={item.id}
              to={item.path}
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile?.();
              }}
              className={
                isActive
                  ? 'relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-indigo-50/90 text-indigo-700 font-semibold text-sm transition-all before:absolute before:left-0 before:inset-y-2 before:w-1 before:rounded-r-full before:bg-indigo-600'
                  : 'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 font-medium text-sm transition-all'
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Elevated AI Assistant Trigger */}
        <button
          type="button"
          onClick={() => {
            onNavigate('ai-assistant');
            onCloseMobile?.();
          }}
          className="mt-3 w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/80 via-violet-50/70 to-purple-50/80 hover:from-indigo-100/80 hover:to-violet-100/80 text-indigo-700 font-semibold text-sm shadow-2xs transition-all"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>AI Assistant</span>
        </button>
      </nav>

      {/* Pinned Bottom User Profile Tile */}
      <div className="p-3 border-t border-slate-200/80 shrink-0">
        <Link
          to="/profile"
          onClick={() => {
            onNavigate('profile');
            onCloseMobile?.();
          }}
          className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-slate-100/80 transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm flex items-center justify-center shrink-0">
              {getInitials(userName)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {userName || 'Student'}
              </p>
              <p className="text-xs text-slate-500 truncate">View Profile</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </Link>
      </div>
    </div>
  );
}

export default function Sidebar({
  activePage,
  onNavigate,
  userName,
  isMobileOpen = false,
  onCloseMobile,
}) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[240px] lg:shrink-0 h-screen border-r border-slate-200/80 flex-col bg-white">
        <SidebarContent
          activePage={activePage}
          onNavigate={onNavigate}
          userName={userName}
        />
      </aside>

      {/* Mobile Drawer Sidebar (< lg) */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200/80 bg-white shadow-2xl">
            <SidebarContent
              activePage={activePage}
              onNavigate={onNavigate}
              userName={userName}
              onCloseMobile={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  );
}
