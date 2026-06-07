import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  Search,
  CheckSquare,
  Lightbulb,
  FileOutput,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  end?: boolean;
}

const navItems: NavItem[] = [
  { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: '概览', end: true },
  { to: '/tasks', icon: <ClipboardList className="w-5 h-5" />, label: '任务列表' },
  { to: '/tasks/new', icon: <PlusCircle className="w-5 h-5" />, label: '新建任务' },
];

interface SidebarProps {
  taskId?: string;
}

export function Sidebar({ taskId }: SidebarProps) {
  const location = useLocation();

  const taskNavItems: NavItem[] = taskId
    ? [
        { to: `/tasks/${taskId}/config`, icon: <PlusCircle className="w-5 h-5" />, label: '任务配置' },
        { to: `/tasks/${taskId}/rules`, icon: <Search className="w-5 h-5" />, label: '规则选择' },
        { to: `/tasks/${taskId}/results`, icon: <CheckSquare className="w-5 h-5" />, label: '检查结果' },
        { to: `/tasks/${taskId}/suggestions`, icon: <Lightbulb className="w-5 h-5" />, label: '修正建议' },
        { to: `/tasks/${taskId}/export`, icon: <FileOutput className="w-5 h-5" />, label: '报告导出' },
      ]
    : [];

  const isActive = (to: string, end?: boolean) => {
    if (end) return location.pathname === to;
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  return (
    <aside className="w-64 h-screen bg-white border-r border-neutral-200 flex flex-col fixed left-0 top-0 z-40">
      <div className="p-6 border-b border-neutral-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-neutral-900">商品检查</h1>
            <p className="text-xs text-neutral-500">自动化合规检测</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 overflow-y-auto scrollbar-thin">
        <div className="space-y-1">
          <p className="px-4 py-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
            主菜单
          </p>
          {navItems.map((item, index) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                'sidebar-link',
                isActive(item.to, item.end) && 'sidebar-link-active',
                `animate-slide-in stagger-${(index % 8) + 1}`
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        {taskNavItems.length > 0 && (
          <div className="mt-6 space-y-1">
            <p className="px-4 py-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
              当前任务
            </p>
            {taskNavItems.map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={cn(
                  'sidebar-link',
                  isActive(item.to) && 'sidebar-link-active',
                  `animate-slide-in stagger-${(index % 8) + 1}`
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-neutral-100">
        <button className="sidebar-link w-full">
          <Settings className="w-5 h-5" />
          <span>系统设置</span>
        </button>
      </div>
    </aside>
  );
}
