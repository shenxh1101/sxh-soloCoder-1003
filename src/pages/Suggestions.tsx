import React, { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  AlertCircle, AlertTriangle, Info, CheckCircle,
  ArrowRight, ArrowLeft, Download, FileText, 
  Clock, CheckSquare, Square, Filter, Search,
  ChevronDown, ChevronUp, Zap, Target, ListTodo,
  Copy, Share2, TrendingUp, ExternalLink
} from 'lucide-react';
import { useAppStore } from '@/store';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/Select';
import { Progress } from '@/components/ui/Progress';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/Tooltip';
import { DIMENSION_NAMES } from '@/data/defaultRules';
import { 
  getSeverityLabel, getSeverityColor, getSeverityBgColor,
  formatDate, highlightText 
} from '@/lib/utils';
import type { CheckResult, Product, ResultStatus, Severity } from '@/types';

interface SuggestionItem {
  id: string;
  result: CheckResult;
  product: Product;
  priority: number;
}

export default function Suggestions() {
  const navigate = useNavigate();
  const { taskId } = useParams();

  const { 
    getTask, getTaskStats, updateResultStatus, batchUpdateStatus 
  } = useAppStore();

  const task = taskId ? getTask(taskId) : undefined;
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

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
  const issues = task.results.filter(r => r.severity !== 'pass');

  const suggestions = useMemo((): SuggestionItem[] => {
    return issues
      .map(result => {
        const product = task.products.find(p => p.id === result.productId);
        if (!product) return null;

        let priority = 0;
        if (result.severity === 'critical') priority += 100;
        else if (result.severity === 'warning') priority += 50;
        else if (result.severity === 'info') priority += 10;

        if (result.status === 'pending') priority += 30;
        else if (result.status === 'confirmed') priority += 20;

        return {
          id: result.id,
          result,
          product,
          priority,
        };
      })
      .filter((item): item is SuggestionItem => item !== null)
      .sort((a, b) => b.priority - a.priority);
  }, [issues, task.products]);

  const filteredSuggestions = useMemo(() => {
    return suggestions.filter(item => {
      const matchesSearch = !searchQuery ||
        item.product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.result.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.result.suggestion.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesSeverity = severityFilter === 'all' ||
        item.result.severity === severityFilter;

      const matchesStatus = statusFilter === 'all' ||
        item.result.status === statusFilter;

      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [suggestions, searchQuery, severityFilter, statusFilter]);

  const pendingCount = suggestions.filter(s => s.result.status === 'pending' || s.result.status === 'confirmed').length;
  const resolvedCount = suggestions.filter(s => s.result.status === 'resolved').length;
  const progress = suggestions.length > 0 ? (resolvedCount / suggestions.length) * 100 : 0;

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    if (selectedItems.size === filteredSuggestions.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(filteredSuggestions.map(s => s.id)));
    }
  };

  const handleBatchMark = (status: ResultStatus) => {
    const ids = Array.from(selectedItems);
    if (ids.length === 0) return;
    batchUpdateStatus(taskId!, ids, status);
    setSelectedItems(new Set());
  };

  const generateChecklist = () => {
    const pendingItems = suggestions.filter(
      s => s.result.status === 'pending' || s.result.status === 'confirmed'
    );

    let text = `# ${task.name} - 整改清单\n\n`;
    text += `生成时间：${formatDate(new Date().toISOString())}\n`;
    text += `待整改项目：${pendingItems.length} 项\n\n`;
    text += `---\n\n`;

    pendingItems.forEach((item, index) => {
      text += `## ${index + 1}. [${getSeverityLabel(item.result.severity)}] ${DIMENSION_NAMES[item.result.dimension]}\n\n`;
      text += `**商品**：${item.product.title}\n`;
      text += `**问题描述**：${item.result.message}\n`;
      text += `**整改建议**：${item.result.suggestion}\n`;
      if (item.result.actualValue && item.result.expectedValue) {
        text += `**实际值**：${item.result.actualValue} → **期望值**：${item.result.expectedValue}\n`;
      }
      text += `**优先级**：${item.result.severity === 'critical' ? 'P0 - 紧急' : item.result.severity === 'warning' ? 'P1 - 高' : 'P2 - 中'}\n\n`;
      text += `- [ ] 已整改\n\n`;
    });

    return text;
  };

  const copyChecklist = async () => {
    const text = generateChecklist();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getPriorityIcon = (severity: Severity) => {
    switch (severity) {
      case 'critical':
        return <Zap className="w-5 h-5 text-danger-500" />;
      case 'warning':
        return <Target className="w-5 h-5 text-warning-500" />;
      default:
        return <Info className="w-5 h-5 text-info-500" />;
    }
  };

  const getPriorityLabel = (severity: Severity) => {
    switch (severity) {
      case 'critical':
        return 'P0 - 紧急';
      case 'warning':
        return 'P1 - 高';
      default:
        return 'P2 - 中';
    }
  };

  return (
    <div>
      <PageHeader
        title="整改建议"
        description={`任务「${task.name}」的整改建议清单`}
        showBack
        backTo={`/tasks/${taskId}/results`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={copyChecklist}>
              <Copy className="w-4 h-4 mr-2" />
              {copied ? '已复制' : '复制清单'}
            </Button>
            <Button onClick={() => navigate(`/tasks/${taskId}/export`)}>
              <FileText className="w-4 h-4 mr-2" />
              导出报告
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-danger-50 to-danger-100/50 border-none">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">紧急整改</p>
                <p className="text-3xl font-bold text-danger-600">
                  {suggestions.filter(s => s.result.severity === 'critical' && s.result.status !== 'resolved').length}
                </p>
              </div>
              <Zap className="w-10 h-10 text-danger-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-warning-50 to-warning-100/50 border-none">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">高优先级</p>
                <p className="text-3xl font-bold text-warning-600">
                  {suggestions.filter(s => s.result.severity === 'warning' && s.result.status !== 'resolved').length}
                </p>
              </div>
              <Target className="w-10 h-10 text-warning-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-info-50 to-info-100/50 border-none">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">待处理</p>
                <p className="text-3xl font-bold text-info-600">{pendingCount}</p>
              </div>
              <ListTodo className="w-10 h-10 text-info-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-success-50 to-success-100/50 border-none">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">已完成</p>
                <p className="text-3xl font-bold text-success-600">{resolvedCount}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-success-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-neutral-700">整改进度</span>
            <span className="text-sm text-neutral-500">{resolvedCount} / {suggestions.length}</span>
          </div>
          <Progress value={progress} />
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="搜索商品、问题描述、整改建议..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={severityFilter}
                onValueChange={setSeverityFilter}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="严重程度" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="critical">紧急</SelectItem>
                  <SelectItem value="warning">高优</SelectItem>
                  <SelectItem value="info">普通</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="处理状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="pending">待处理</SelectItem>
                  <SelectItem value="confirmed">已确认</SelectItem>
                  <SelectItem value="resolved">已解决</SelectItem>
                  <SelectItem value="ignored">已忽略</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedItems.size > 0 && (
        <Card className="mb-6 border-primary-300 bg-primary-50/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={selectedItems.size === filteredSuggestions.length && filteredSuggestions.length > 0}
                  onCheckedChange={selectAll}
                />
                <span className="text-sm font-medium text-neutral-700">
                  已选择 {selectedItems.size} 项
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelectedItems(new Set())}>
                  取消
                </Button>
                <Button size="sm" onClick={() => handleBatchMark('resolved')}>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  标记已解决
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list">
            <ListTodo className="w-4 h-4 mr-2" />
            整改清单
          </TabsTrigger>
          <TabsTrigger value="byDimension">
            <Filter className="w-4 h-4 mr-2" />
            按维度分组
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-4">
          {filteredSuggestions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="w-12 h-12 text-success-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-neutral-600 mb-2">
                  {statusFilter === 'resolved' ? '暂无已解决的问题' : '太棒了！没有待整改的问题'}
                </h3>
                <p className="text-neutral-400">
                  {statusFilter === 'resolved' ? '请调整筛选条件查看其他问题' : '所有检查项均已通过或已解决'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredSuggestions.map((item, index) => {
                const isExpanded = expandedItems.has(item.id);
                const isSelected = selectedItems.has(item.id);

                return (
                  <Card
                    key={item.id}
                    className={`overflow-hidden transition-all ${
                      item.result.status === 'resolved' ? 'opacity-60' : ''
                    }`}
                  >
                    <div
                      className={`p-4 cursor-pointer transition-colors hover:bg-neutral-50 ${
                        isSelected ? 'bg-primary-50/50' : ''
                      }`}
                      onClick={() => toggleExpand(item.id)}
                    >
                      <div className="flex items-start gap-4">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelect(item.id)}
                          className="mt-1"
                          onClick={(e) => e.stopPropagation()}
                        />
                        
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{
                            backgroundColor: item.result.severity === 'critical' ? '#fef2f2' :
                              item.result.severity === 'warning' ? '#fffbeb' : '#eff6ff'
                          }}
                        >
                          {getPriorityIcon(item.result.severity)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className={`text-xs font-medium ${
                              item.result.severity === 'critical' ? 'text-danger-600' :
                              item.result.severity === 'warning' ? 'text-warning-600' : 'text-info-600'
                            }`}>
                              {getPriorityLabel(item.result.severity)}
                            </span>
                            <SeverityBadge severity={item.result.severity} />
                            <StatusBadge status={item.result.status} />
                            <span className="text-xs text-neutral-500">
                              {DIMENSION_NAMES[item.result.dimension]}
                            </span>
                          </div>
                          
                          <h4 className="font-medium text-neutral-900 mb-1 truncate">
                            {item.product.title}
                          </h4>
                          
                          <p className="text-sm text-neutral-600 line-clamp-1">
                            {item.result.message}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <a
                                href={item.product.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 text-neutral-400 hover:text-primary-600"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </TooltipTrigger>
                            <TooltipContent>查看商品</TooltipContent>
                          </Tooltip>
                          
                          <Select
                            value={item.result.status}
                            onValueChange={(val) => {
                              updateResultStatus(taskId!, item.result.id, val as ResultStatus);
                            }}
                          >
                            <SelectTrigger className="w-24 h-8" onClick={(e) => e.stopPropagation()}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">待处理</SelectItem>
                              <SelectItem value="confirmed">已确认</SelectItem>
                              <SelectItem value="resolved">已解决</SelectItem>
                              <SelectItem value="ignored">已忽略</SelectItem>
                            </SelectContent>
                          </Select>

                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5 text-neutral-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-neutral-400" />
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 border-t border-neutral-100">
                        <div className="pt-4 space-y-4">
                          <div className="p-4 bg-neutral-50 rounded-lg">
                            <h5 className="text-sm font-medium text-neutral-700 mb-2">问题描述</h5>
                            <p className="text-neutral-800">
                              {item.result.matchedWords
                                ? highlightText(item.result.message, item.result.matchedWords)
                                : item.result.message}
                            </p>
                            {item.result.actualValue && item.result.expectedValue && (
                              <div className="mt-3 flex items-center gap-4 text-sm">
                                <span className="text-neutral-600">
                                  实际值: <span className="font-medium text-danger-600">{item.result.actualValue}</span>
                                </span>
                                <span className="text-neutral-600">
                                  期望值: <span className="font-medium text-success-600">{item.result.expectedValue}</span>
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="p-4 bg-primary-50 rounded-lg border border-primary-100">
                            <h5 className="text-sm font-medium text-primary-700 mb-2 flex items-center gap-2">
                              <Zap className="w-4 h-4" />
                              整改建议
                            </h5>
                            <p className="text-neutral-800">{item.result.suggestion}</p>
                          </div>

                          {item.result.matchedWords && item.result.matchedWords.length > 0 && (
                            <div className="p-4 bg-danger-50 rounded-lg">
                              <h5 className="text-sm font-medium text-danger-700 mb-2">违规词语</h5>
                              <div className="flex flex-wrap gap-2">
                                {item.result.matchedWords.map((word, i) => (
                                  <span key={i} className="px-2 py-1 bg-danger-100 text-danger-700 text-sm rounded">
                                    {word}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="text-xs text-neutral-500">
                            检测时间：{formatDate(item.result.createdAt)}
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="byDimension" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.keys(DIMENSION_NAMES).map(dimension => {
              const dimensionItems = filteredSuggestions.filter(
                s => s.result.dimension === dimension
              );
              if (dimensionItems.length === 0) return null;

              const unresolved = dimensionItems.filter(
                s => s.result.status !== 'resolved'
              ).length;

              return (
                <Card key={dimension}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">
                        {DIMENSION_NAMES[dimension]}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-danger-600 font-medium">
                          {unresolved} 待处理
                        </span>
                        <span className="text-sm text-neutral-400">/</span>
                        <span className="text-sm text-neutral-500">
                          {dimensionItems.length} 项
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                      {dimensionItems.map(item => (
                        <div
                          key={item.id}
                          className={`p-3 rounded-lg border text-sm ${
                            item.result.status === 'resolved'
                              ? 'bg-success-50 border-success-200'
                              : getSeverityBgColor(item.result.severity) + ' border-transparent'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-neutral-700 flex-1 line-clamp-2">
                              {item.product.title}
                            </p>
                            <SeverityBadge severity={item.result.severity} size="sm" />
                          </div>
                          <p className="text-xs text-neutral-500 mt-1 line-clamp-1">
                            {item.result.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <div className="mt-6 flex justify-between">
        <Button variant="outline" onClick={() => navigate(`/tasks/${taskId}/results`)}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回检查结果
        </Button>
        <Button onClick={() => navigate(`/tasks/${taskId}/export`)}>
          下一步：导出报告
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
