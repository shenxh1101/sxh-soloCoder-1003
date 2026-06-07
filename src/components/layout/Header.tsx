import React from 'react';
import { Bell, User, Search, ChevronDown } from 'lucide-react';
import { useAppStore } from '@/store';
import { PLATFORM_NAMES } from '@/data/defaultRules';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const currentTask = useAppStore((state) => state.getCurrentTask());
  const tasks = useAppStore((state) => state.tasks);

  const totalIssues = tasks.reduce((sum, task) => {
    const issues = task.results.filter(r => r.severity !== 'pass' && r.status !== 'resolved');
    return sum + issues.length;
  }, 0);

  return (
    <header className="h-16 bg-white border-b border-neutral-200 flex items-center justify-between px-6 sticky top-0 z-30">
      <div>
        <h2 className="text-xl font-semibold text-neutral-900">{title}</h2>
        {subtitle && (
          <p className="text-sm text-neutral-500">{subtitle}</p>
        )}
        {currentTask && (
          <p className="text-xs text-primary-600 font-medium mt-0.5">
            当前任务: {currentTask.name} · {PLATFORM_NAMES[currentTask.platform]}
          </p>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <input
            type="text"
            placeholder="搜索任务、商品..."
            className="w-64 pl-10 pr-4 py-2 text-sm bg-neutral-100 border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
        </div>

        <button className="relative p-2 rounded-lg hover:bg-neutral-100 transition-colors">
          <Bell className="w-5 h-5 text-neutral-600" />
          {totalIssues > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-danger-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {totalIssues > 99 ? '99+' : totalIssues}
            </span>
          )}
        </button>

        <div className="h-8 w-px bg-neutral-200" />

        <button className="flex items-center gap-2 p-1 pr-3 rounded-lg hover:bg-neutral-100 transition-colors">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-medium">
            运
          </div>
          <div className="text-left">
            <p className="text-sm font-medium text-neutral-800">运营小王</p>
            <p className="text-xs text-neutral-500">运营专员</p>
          </div>
          <ChevronDown className="w-4 h-4 text-neutral-400" />
        </button>
      </div>
    </header>
  );
}
