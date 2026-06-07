import React, { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Download, FileText, FileSpreadsheet, File, 
  Share2, Copy, CheckCircle, AlertCircle, ArrowLeft,
  Users, Clock, Link, Mail, Send, Settings,
  ChevronDown, ChevronUp, Filter, Eye, Check
} from 'lucide-react';
import { useAppStore } from '@/store';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SeverityBadge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogDescription, DialogFooter 
} from '@/components/ui/Dialog';
import { PLATFORM_NAMES, DIMENSION_NAMES } from '@/data/defaultRules';
import { formatDate, getSeverityLabel, getSeverityColor } from '@/lib/utils';
import type { ExportConfig, ShareLink } from '@/types';

export default function ReportExport() {
  const navigate = useNavigate();
  const { taskId } = useParams();

  const { 
    getTask, getTaskStats, exportReport, generateShareLink, shareLinks, updateTask
  } = useAppStore();

  const task = taskId ? getTask(taskId) : undefined;
  const [exportFormat, setExportFormat] = useState<'excel' | 'pdf' | 'csv'>('excel');
  const [includeResolved, setIncludeResolved] = useState(false);
  const [includeSuggestions, setIncludeSuggestions] = useState(true);
  const [groupBy, setGroupBy] = useState<'product' | 'severity' | 'dimension'>('severity');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [assignee, setAssignee] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [generatedLink, setGeneratedLink] = useState<ShareLink | null>(null);
  const [copied, setCopied] = useState(false);

  const [taskAssignee, setTaskAssignee] = useState(task?.assignee || '');
  const [showAdvanced, setShowAdvanced] = useState(false);

  if (!task) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-neutral-600 mb-2">任务不存在</h3>
        <p className="text-neutral-400 mb-6">请先创建任务</p>
        <Button onClick={() => navigate('/tasks/new')}>创建任务</Button>
      </div>
    );
  }

  const stats = getTaskStats(taskId!);
  const taskShareLinks = shareLinks.filter(s => s.taskId === taskId);

  const exportConfig: ExportConfig = useMemo(() => ({
    format: exportFormat,
    includeResolved,
    includeSuggestions,
    groupBy,
  }), [exportFormat, includeResolved, includeSuggestions, groupBy]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportReport(taskId!, exportConfig, exportFormat);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleGenerateShareLink = () => {
    const link = generateShareLink(taskId!, assignee || undefined, shareNote || undefined);
    setGeneratedLink(link);
    setAssignee('');
    setShareNote('');
  };

  const handleCopyLink = async () => {
    if (generatedLink) {
      await navigator.clipboard.writeText(generatedLink.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAssignTask = () => {
    updateTask(taskId!, { assignee: taskAssignee });
  };

  const formatOptions = [
    { value: 'excel', label: 'Excel', icon: FileSpreadsheet, desc: '.xlsx格式，包含多个工作表' },
    { value: 'pdf', label: 'PDF', icon: FileText, desc: '.pdf格式，精美排版适合打印' },
    { value: 'csv', label: 'CSV', icon: File, desc: '.csv格式，适合数据处理' },
  ];

  const groupByOptions = [
    { value: 'product', label: '按商品分组', desc: '每件商品的所有问题汇总' },
    { value: 'severity', label: '按严重程度分组', desc: '严重/警告/提示/通过分类' },
    { value: 'dimension', label: '按检查维度分组', desc: '按11项检查维度分类' },
  ];

  return (
    <div>
      <PageHeader
        title="报告导出"
        description={`导出任务「${task.name}」的检查报告并进行协作跟进`}
        showBack
        backTo={`/tasks/${taskId}/suggestions`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>导出报告</CardTitle>
              <CardDescription>选择导出格式和内容配置</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-3">
                  选择导出格式
                </label>
                <div className="grid grid-cols-3 gap-4">
                  {formatOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setExportFormat(option.value as any)}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        exportFormat === option.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${
                        exportFormat === option.value ? 'bg-primary-100 text-primary-600' : 'bg-neutral-100 text-neutral-500'
                      }`}>
                        <option.icon className="w-5 h-5" />
                      </div>
                      <p className={`font-medium ${
                        exportFormat === option.value ? 'text-primary-700' : 'text-neutral-900'
                      }`}>
                        {option.label}
                      </p>
                      <p className="text-xs text-neutral-500 mt-1">{option.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div 
                  className="flex items-center justify-between cursor-pointer mb-3"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                >
                  <label className="text-sm font-medium text-neutral-700 flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    高级设置
                  </label>
                  {showAdvanced ? (
                    <ChevronUp className="w-4 h-4 text-neutral-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-neutral-400" />
                  )}
                </div>
                
                {showAdvanced && (
                  <div className="space-y-4 p-4 bg-neutral-50 rounded-xl animate-fade-in">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-3">
                        报告分组方式
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {groupByOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => setGroupBy(option.value as any)}
                            className={`p-3 rounded-lg border-2 text-left transition-all ${
                              groupBy === option.value
                                ? 'border-primary-500 bg-white'
                                : 'border-neutral-200 bg-white hover:border-neutral-300'
                            }`}
                          >
                            <p className={`text-sm font-medium ${
                              groupBy === option.value ? 'text-primary-700' : 'text-neutral-700'
                            }`}>
                              {option.label}
                            </p>
                            <p className="text-xs text-neutral-500 mt-1">{option.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-neutral-700">包含已解决的问题</p>
                        <p className="text-xs text-neutral-500">在报告中显示已标记为已解决的问题</p>
                      </div>
                      <Switch
                        checked={includeResolved}
                        onCheckedChange={setIncludeResolved}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-neutral-700">包含整改建议</p>
                        <p className="text-xs text-neutral-500">在报告中显示每条问题的整改建议</p>
                      </div>
                      <Switch
                        checked={includeSuggestions}
                        onCheckedChange={setIncludeSuggestions}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                <div className="text-sm text-neutral-500">
                  报告将包含 <span className="font-medium text-neutral-900">{task.products.length}</span> 件商品，
                  <span className="font-medium text-neutral-900">{includeResolved ? stats.total : stats.pending}</span> 条问题记录
                </div>
                <Button
                  onClick={handleExport}
                  disabled={isExporting}
                >
                  {isExporting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                      导出中...
                    </>
                  ) : exportSuccess ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      导出成功
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      导出报告
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>协作跟进</CardTitle>
              <CardDescription>指派负责人并生成分享链接给同事</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  指派负责人
                </label>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <Input
                      placeholder="输入负责人姓名或邮箱"
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                      icon={<Users className="w-4 h-4" />}
                    />
                  </div>
                  <Button onClick={handleAssignTask} variant="outline">
                    <Send className="w-4 h-4 mr-2" />
                    指派
                  </Button>
                </div>
                {task.assignee && (
                  <div className="mt-3 flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-primary-500" />
                    <span className="text-neutral-600">当前负责人：</span>
                    <span className="font-medium text-primary-700">{task.assignee}</span>
                  </div>
                )}
              </div>

              <div className="h-px bg-neutral-100" />

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-neutral-700">
                    生成分享链接
                  </label>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShareDialogOpen(true)}
                  >
                    <Share2 className="w-4 h-4 mr-2" />
                    生成链接
                  </Button>
                </div>

                {taskShareLinks.length > 0 ? (
                  <div className="space-y-3">
                    {taskShareLinks.map((link) => (
                      <div
                        key={link.id}
                        className="p-3 bg-neutral-50 rounded-lg flex items-center justify-between"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Link className="w-4 h-4 text-primary-500" />
                            <span className="text-sm font-medium text-neutral-700 truncate">
                              {link.url}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-neutral-500">
                            {link.assignee && (
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {link.assignee}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              有效期至 {formatDate(link.expiresAt)}
                            </span>
                          </div>
                          {link.note && (
                            <p className="text-xs text-neutral-500 mt-1">{link.note}</p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await navigator.clipboard.writeText(link.url);
                          }}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-neutral-500">
                    <Share2 className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
                    <p className="text-sm">暂无分享链接</p>
                    <p className="text-xs">生成链接后可分享给同事查看</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>报告预览</CardTitle>
              <CardDescription>报告将包含以下内容</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-success-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-neutral-900">任务概览</p>
                    <p className="text-sm text-neutral-500">任务名称、创建时间、平台、类目、商品数量等基本信息</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-success-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-neutral-900">统计摘要</p>
                    <p className="text-sm text-neutral-500">严重/警告/提示/通过数量统计，处理进度，问题类型分布</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-success-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-neutral-900">问题详情</p>
                    <p className="text-sm text-neutral-500">
                      按{groupBy === 'product' ? '商品' : groupBy === 'severity' ? '严重程度' : '检查维度'}分组的问题列表，
                      包含问题描述、实际值、期望值{includeSuggestions ? '、整改建议' : ''}
                    </p>
                  </div>
                </div>
                {includeSuggestions && (
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-success-500 mt-0.5" />
                    <div>
                      <p className="font-medium text-neutral-900">整改建议</p>
                      <p className="text-sm text-neutral-500">每条问题对应的具体整改措施和建议</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>任务信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">任务名称</span>
                <span className="font-medium text-neutral-900">{task.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">平台</span>
                <span className="font-medium text-neutral-900">{PLATFORM_NAMES[task.platform]}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">类目</span>
                <span className="font-medium text-neutral-900">{task.category}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">商品数量</span>
                <span className="font-medium text-neutral-900">{task.products.length} 件</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">创建时间</span>
                <span className="font-medium text-neutral-900">{formatDate(task.createdAt)}</span>
              </div>
              {task.assignee && (
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600">负责人</span>
                  <span className="font-medium text-primary-600">{task.assignee}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>问题统计</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {(['critical', 'warning', 'info', 'pass'] as const).map((severity) => {
                  const count = stats[severity];
                  const total = stats.total + stats.pass;
                  const percentage = total > 0 ? (count / total) * 100 : 0;
                  
                  return (
                    <div key={severity}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <SeverityBadge severity={severity} />
                          <span className="text-sm text-neutral-600">{getSeverityLabel(severity)}</span>
                        </div>
                        <span className={`text-sm font-medium ${getSeverityColor(severity)}`}>
                          {count} ({percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            severity === 'critical' ? 'bg-danger-500' :
                            severity === 'warning' ? 'bg-warning-500' :
                            severity === 'info' ? 'bg-info-500' : 'bg-success-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="h-px bg-neutral-100" />

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-success-50 rounded-lg">
                  <p className="text-2xl font-bold text-success-600">{stats.resolved}</p>
                  <p className="text-xs text-neutral-500">已解决</p>
                </div>
                <div className="text-center p-3 bg-warning-50 rounded-lg">
                  <p className="text-2xl font-bold text-warning-600">{stats.pending}</p>
                  <p className="text-xs text-neutral-500">待处理</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>快捷操作</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate(`/tasks/${taskId}/results`)}
              >
                <Eye className="w-4 h-4 mr-2" />
                查看检查结果
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate(`/tasks/${taskId}/suggestions`)}
              >
                <FileText className="w-4 h-4 mr-2" />
                查看整改建议
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate(`/tasks/${taskId}/rules`)}
              >
                <Filter className="w-4 h-4 mr-2" />
                修改检查规则
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/tasks')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                返回任务列表
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent>
          {!generatedLink ? (
            <>
              <DialogHeader>
                <DialogTitle>生成分享链接</DialogTitle>
                <DialogDescription>
                  创建一个可分享的链接，让同事查看此任务的检查结果
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    指派给（可选）
                  </label>
                  <Input
                    placeholder="输入负责人姓名或邮箱"
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                    icon={<Users className="w-4 h-4" />}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    添加备注（可选）
                  </label>
                  <Input
                    placeholder="例如：请优先处理严重问题"
                    value={shareNote}
                    onChange={(e) => setShareNote(e.target.value)}
                    icon={<Mail className="w-4 h-4" />}
                  />
                </div>
                <div className="p-3 bg-neutral-50 rounded-lg text-sm text-neutral-500">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="w-4 h-4" />
                    <span>链接有效期为 7 天</span>
                  </div>
                  <p>分享后对方无需登录即可查看检查结果和整改建议</p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setShareDialogOpen(false)}>
                  取消
                </Button>
                <Button onClick={handleGenerateShareLink}>
                  <Share2 className="w-4 h-4 mr-2" />
                  生成链接
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>链接已生成</DialogTitle>
                <DialogDescription>
                  复制下方链接分享给同事
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="p-3 bg-primary-50 rounded-lg border border-primary-200">
                  <div className="flex items-center gap-2">
                    <Link className="w-4 h-4 text-primary-500 flex-shrink-0" />
                    <code className="text-sm text-primary-700 flex-1 break-all">
                      {generatedLink.url}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopyLink}
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 mr-1" />
                          已复制
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-1" />
                          复制
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                <div className="text-sm text-neutral-500">
                  <p>有效期至：{formatDate(generatedLink.expiresAt)}</p>
                  {generatedLink.assignee && (
                    <p className="mt-1">指派给：{generatedLink.assignee}</p>
                  )}
                  {generatedLink.note && (
                    <p className="mt-1">备注：{generatedLink.note}</p>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => {
                  setGeneratedLink(null);
                  setShareDialogOpen(false);
                }}>
                  关闭
                </Button>
                <Button onClick={() => {
                  setGeneratedLink(null);
                  handleGenerateShareLink();
                }}>
                  <Share2 className="w-4 h-4 mr-2" />
                  再生成一个
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
