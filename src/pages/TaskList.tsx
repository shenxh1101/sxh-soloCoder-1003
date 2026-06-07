import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Search, Filter, Trash2, Play, Eye, MoreHorizontal, Calendar, Package, AlertCircle } from 'lucide-react';
import { useAppStore } from '@/store';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TaskStatusBadge, SeverityBadge } from '@/components/ui/Badge';
import { PLATFORM_NAMES } from '@/data/defaultRules';
import { formatDate, formatNumber } from '@/lib/utils';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import type { TaskStatus } from '@/types';

export default function TaskList() {
  const navigate = useNavigate();
  const { tasks, deleteTask, getTaskStats, runCheck, isChecking } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || task.status === activeTab;
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
    return matchesSearch && matchesTab && matchesStatus;
  });

  const statusCounts = {
    all: tasks.length,
    draft: tasks.filter(t => t.status === 'draft').length,
    checking: tasks.filter(t => t.status === 'checking').length,
    completed: tasks.filter(t => t.status === 'completed').length,
  };

  const handleDelete = (taskId: string) => {
    deleteTask(taskId);
    setDeleteConfirm(null);
  };

  const handleRunCheck = async (taskId: string) => {
    await runCheck(taskId);
    navigate(`/tasks/${taskId}/results`);
  };

  const sortedTasks = [...filteredTasks].sort((a, b) => 
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return (
    <div>
      <PageHeader
        title="任务列表"
        description="管理和查看所有商品检查任务"
        actions={
          <Button onClick={() => navigate('/tasks/new')}>
            <PlusCircle className="w-4 h-4" />
            新建任务
          </Button>
        }
      />

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="搜索任务名称、类目..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-4 h-4" />}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">全部 ({statusCounts.all})</TabsTrigger>
          <TabsTrigger value="draft">草稿 ({statusCounts.draft})</TabsTrigger>
          <TabsTrigger value="checking">检查中 ({statusCounts.checking})</TabsTrigger>
          <TabsTrigger value="completed">已完成 ({statusCounts.completed})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          {sortedTasks.length === 0 ? (
            <div className="text-center py-16">
              <Package className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-neutral-600 mb-2">暂无任务</h3>
              <p className="text-neutral-400 mb-6">创建您的第一个商品检查任务</p>
              <Button onClick={() => navigate('/tasks/new')}>
                <PlusCircle className="w-4 h-4" />
                创建任务
              </Button>
            </div>
          ) : (
            <div className="grid gap-4">
              {sortedTasks.map((task, index) => {
                const stats = getTaskStats(task.id);
                return (
                  <Card
                    key={task.id}
                    className="animate-slide-up hover:card-hover cursor-pointer"
                    style={{ animationDelay: `${index * 50}ms` }}
                    onClick={() => navigate(`/tasks/${task.id}/results`)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-neutral-900">{task.name}</h3>
                            <TaskStatusBadge status={task.status} />
                          </div>
                          <p className="text-sm text-neutral-500 mb-3">
                            {task.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {formatDate(task.createdAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Package className="w-4 h-4" />
                              {task.products.length} 件商品
                            </span>
                            <span>{PLATFORM_NAMES[task.platform]}</span>
                            <span className="text-neutral-400">·</span>
                            <span>{task.category}</span>
                          </div>
                          {stats.total > 0 && (
                            <div className="flex items-center gap-3 mt-4 pt-4 border-t border-neutral-100">
                              <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-danger-500" />
                                <span className="text-sm font-medium text-danger-600">{stats.critical} 严重</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-warning-500" />
                                <span className="text-sm font-medium text-warning-600">{stats.warning} 警告</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-info-500" />
                                <span className="text-sm font-medium text-info-600">{stats.info} 提示</span>
                              </div>
                              <div className="flex items-center gap-2 ml-auto">
                                <span className="text-sm text-success-600">{stats.resolved}/{stats.total} 已解决</span>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          {task.status === 'draft' && task.products.length > 0 && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleRunCheck(task.id)}
                              disabled={isChecking}
                            >
                              <Play className="w-4 h-4" />
                              执行检查
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/tasks/${task.id}/results`)}
                          >
                            <Eye className="w-4 h-4" />
                            查看
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteConfirm(task.id)}
                            className="text-danger-500 hover:text-danger-600 hover:bg-danger-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除任务</DialogTitle>
            <DialogDescription>
              此操作将永久删除该任务及其所有检查结果，无法恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>
              取消
            </Button>
            <Button
              variant="danger"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
