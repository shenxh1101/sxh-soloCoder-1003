import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Package,
  PlusCircle,
  FileText,
  Zap,
} from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useAppStore } from '@/store';
import { StatCard, EmptyState, PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TaskStatusBadge } from '@/components/ui/Badge';
import { PLATFORM_NAMES, DIMENSION_NAMES } from '@/data/defaultRules';
import { formatDate, formatNumber } from '@/lib/utils';
import type { Severity } from '@/types';

const COLORS: Record<Severity, string> = {
  critical: '#E63946',
  warning: '#FFB703',
  info: '#219EBC',
  pass: '#2A9D8F',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { tasks, initializeMockData } = useAppStore();

  useEffect(() => {
    if (tasks.length === 0) {
      initializeMockData();
    }
  }, [tasks.length, initializeMockData]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const pendingTasks = tasks.filter(t => t.status === 'draft' || t.status === 'checking').length;

  const allResults = tasks.flatMap(t => t.results);
  const totalIssues = allResults.filter(r => r.severity !== 'pass').length;
  const criticalIssues = allResults.filter(r => r.severity === 'critical' && r.status !== 'resolved').length;
  const warningIssues = allResults.filter(r => r.severity === 'warning' && r.status !== 'resolved').length;
  const resolvedIssues = allResults.filter(r => r.status === 'resolved').length;
  const totalProducts = tasks.reduce((sum, t) => sum + t.products.length, 0);

  const severityData = [
    { name: '严重问题', value: criticalIssues, color: COLORS.critical },
    { name: '警告问题', value: warningIssues, color: COLORS.warning },
    { name: '提示问题', value: allResults.filter(r => r.severity === 'info' && r.status !== 'resolved').length, color: COLORS.info },
    { name: '检查通过', value: allResults.filter(r => r.severity === 'pass').length, color: COLORS.pass },
  ];

  const platformData = ['taobao', 'jd', 'pdd', 'douyin'].map(platform => {
    const platformTasks = tasks.filter(t => t.platform === platform);
    const platformResults = platformTasks.flatMap(t => t.results);
    return {
      name: PLATFORM_NAMES[platform as keyof typeof PLATFORM_NAMES],
      严重: platformResults.filter(r => r.severity === 'critical').length,
      警告: platformResults.filter(r => r.severity === 'warning').length,
      提示: platformResults.filter(r => r.severity === 'info').length,
    };
  });

  const recentTasks = [...tasks]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const dimensionData = Object.entries(DIMENSION_NAMES).map(([key, name]) => ({
    name,
    问题数: allResults.filter(r => r.dimension === key && r.severity !== 'pass').length,
  })).sort((a, b) => b.问题数 - a.问题数).slice(0, 6);

  if (tasks.length === 0) {
    return (
      <div>
        <PageHeader title="概览仪表板" description="查看检查统计和最近任务" />
        <EmptyState
          icon={<ClipboardList className="w-12 h-12" />}
          title="暂无数据"
          description="创建您的第一个商品检查任务，开始自动化合规检测"
          action={{
            label: '创建检查任务',
            onClick: () => navigate('/tasks/new'),
          }}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="概览仪表板"
        description="查看检查统计和最近任务"
        actions={
          <Button onClick={() => navigate('/tasks/new')}>
            <PlusCircle className="w-4 h-4" />
            新建任务
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="总任务数"
          value={totalTasks}
          icon={<ClipboardList className="w-6 h-6" />}
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard
          label="待处理问题"
          value={totalIssues - resolvedIssues}
          icon={<AlertTriangle className="w-6 h-6" />}
          color="warning"
          trend={{ value: 5, isPositive: false }}
        />
        <StatCard
          label="已解决问题"
          value={resolvedIssues}
          icon={<CheckCircle2 className="w-6 h-6" />}
          color="success"
          trend={{ value: 23, isPositive: true }}
        />
        <StatCard
          label="检查商品"
          value={formatNumber(totalProducts)}
          icon={<Package className="w-6 h-6" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card className="animate-slide-up stagger-2">
          <CardHeader>
            <CardTitle className="text-base">问题分布</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 animate-slide-up stagger-3">
          <CardHeader>
            <CardTitle className="text-base">平台问题分布</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformData}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="严重" fill="#E63946" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="警告" fill="#FFB703" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="提示" fill="#219EBC" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="animate-slide-up stagger-4">
          <CardHeader>
            <CardTitle className="text-base">最近任务</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentTasks.map((task, index) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/tasks/${task.id}/results`)}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-neutral-800 truncate">{task.name}</p>
                    <p className="text-xs text-neutral-500">
                      {PLATFORM_NAMES[task.platform]} · {task.products.length}件商品
                    </p>
                  </div>
                  <TaskStatusBadge status={task.status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 animate-slide-up stagger-5">
          <CardHeader>
            <CardTitle className="text-base">问题类型排行</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dimensionData} layout="vertical">
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip />
                  <Bar dataKey="问题数" fill="#1E3A5F" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
