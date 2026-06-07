import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Search, Filter, CheckCircle, AlertCircle, AlertTriangle, 
  Info, Clock, CheckSquare, Square, ChevronDown, ChevronRight,
  Download, FileText, ArrowRight, RefreshCw, MoreHorizontal,
  ExternalLink, Eye, XCircle
} from 'lucide-react';
import { useAppStore } from '@/store';
import { PageHeader, StepIndicator } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/Select';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/Tooltip';
import { Progress } from '@/components/ui/Progress';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogDescription, DialogFooter 
} from '@/components/ui/Dialog';
import { DIMENSION_NAMES, PLATFORM_NAMES } from '@/data/defaultRules';
import { 
  getSeverityLabel, getSeverityColor, getSeverityBgColor, 
  getStatusLabel, formatDate, highlightText 
} from '@/lib/utils';
import type { CheckResult, Product, ResultStatus, Severity } from '@/types';

export default function CheckResults() {
  const navigate = useNavigate();
  const { taskId } = useParams();

  const { 
    getTask, getTaskStats, getProductResults, 
    updateResultStatus, batchUpdateStatus, isChecking,
    checkProgress, runCheck, selectedProducts,
    toggleProductSelection, clearSelection, selectAll
  } = useAppStore();

  const task = taskId ? getTask(taskId) : undefined;
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);
  const [selectedResults, setSelectedResults] = useState<string[]>([]);
  const [batchAction, setBatchAction] = useState<string | null>(null);
  const [viewingResult, setViewingResult] = useState<{ result: CheckResult; product: Product } | null>(null);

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

  const steps = [
    { label: '任务配置', status: 'completed' as const },
    { label: '规则选择', status: 'completed' as const },
    { label: '执行检查', status: task.status === 'checking' ? 'current' as const : 'completed' as const },
    { label: '查看结果', status: task.status === 'completed' ? 'current' as const : 'pending' as const },
  ];

  const filteredResultsMap = useMemo(() => {
    const map: Record<string, CheckResult[]> = {};
    
    task.products.forEach(product => {
      const allResults = getProductResults(taskId!, product.id);
      const filtered = allResults.filter(result => {
        const matchesSearch = !searchQuery ||
          product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          result.message.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesSeverity = severityFilter === 'all' ||
          result.severity === severityFilter;

        const matchesStatus = statusFilter === 'all' ||
          result.status === statusFilter;

        return matchesSearch && matchesSeverity && matchesStatus;
      });
      
      if (filtered.length > 0 || (severityFilter === 'all' && statusFilter === 'all' && !searchQuery)) {
        map[product.id] = filtered;
      }
    });

    return map;
  }, [task.products, searchQuery, severityFilter, statusFilter, taskId, getProductResults]);

  const filteredProducts = useMemo(() => {
    return task.products.filter(product => filteredResultsMap[product.id] !== undefined);
  }, [task.products, filteredResultsMap]);

  const groupedResults = useMemo(() => {
    const groups: Record<Severity, CheckResult[]> = {
      critical: [],
      warning: [],
      info: [],
      pass: [],
    };

    filteredProducts.forEach(product => {
      const results = filteredResultsMap[product.id] || [];
      results.forEach(result => {
        groups[result.severity].push(result);
      });
    });

    return groups;
  }, [filteredProducts, filteredResultsMap]);

  const getProductByResult = (result: CheckResult) => {
    return task.products.find(p => p.id === result.productId);
  };

  const visibleResultIds = useMemo(() => {
    return filteredProducts.flatMap(p => 
      (filteredResultsMap[p.id] || []).map(r => r.id)
    );
  }, [filteredProducts, filteredResultsMap]);

  useEffect(() => {
    setSelectedResults(prev => {
      const newSelected = prev.filter(id => visibleResultIds.includes(id));
      return newSelected.length === prev.length ? prev : newSelected;
    });
  }, [visibleResultIds]);

  const isAllSelected = visibleResultIds.length > 0 && 
    visibleResultIds.every(id => selectedResults.includes(id));

  const handleSelectAllResults = () => {
    if (isAllSelected) {
      setSelectedResults(prev => prev.filter(id => !visibleResultIds.includes(id)));
    } else {
      const newSelected = [...new Set([...selectedResults, ...visibleResultIds])];
      setSelectedResults(newSelected);
    }
  };

  const handleSelectResult = (resultId: string) => {
    setSelectedResults(prev =>
      prev.includes(resultId)
        ? prev.filter(id => id !== resultId)
        : [...prev, resultId]
    );
  };

  const handleBatchUpdate = async (status: ResultStatus) => {
    if (selectedResults.length === 0) return;
    const visibleSelected = selectedResults.filter(id => visibleResultIds.includes(id));
    if (visibleSelected.length === 0) return;
    batchUpdateStatus(taskId!, visibleSelected, status);
    setSelectedResults(prev => prev.filter(id => !visibleSelected.includes(id)));
    setBatchAction(null);
  };

  const handleRerunCheck = async () => {
    await runCheck(taskId!);
  };

  const renderResultItem = (result: CheckResult, product: Product) => {
    const isSelected = selectedResults.includes(result.id);
    
    return (
      <div
        key={result.id}
        className={`p-4 rounded-lg border mb-2 transition-all ${
          isSelected ? 'border-primary-300 bg-primary-50/50' : 'border-neutral-200 bg-white hover:border-neutral-300'
        }`}
      >
        <div className="flex items-start gap-3">
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => handleSelectResult(result.id)}
            className="mt-1"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <SeverityBadge severity={result.severity} />
              <StatusBadge status={result.status} />
              <span className="text-sm text-neutral-500">{DIMENSION_NAMES[result.dimension]}</span>
            </div>
            
            <p className="text-sm text-neutral-700 mb-2">
              {result.matchedWords && result.matchedWords.length > 0
                ? highlightText(result.message, result.matchedWords)
                : result.message}
            </p>

            {result.actualValue && result.expectedValue && (
              <div className="flex items-center gap-4 text-xs text-neutral-500">
                <span>实际值: <span className="font-medium text-neutral-700">{result.actualValue}</span></span>
                <span>期望值: <span className="font-medium text-success-600">{result.expectedValue}</span></span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewingResult({ result, product })}
                >
                  <Eye className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>查看详情</TooltipContent>
            </Tooltip>
            
            <Select
              value={result.status}
              onValueChange={(val) => updateResultStatus(taskId!, result.id, val as ResultStatus)}
            >
              <SelectTrigger className="w-24 h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">待处理</SelectItem>
                <SelectItem value="confirmed">已确认</SelectItem>
                <SelectItem value="resolved">已解决</SelectItem>
                <SelectItem value="ignored">已忽略</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    );
  };

  const renderProductSection = (product: Product, index: number) => {
    const results = filteredResultsMap[product.id] || [];
    const issues = results.filter(r => r.severity !== 'pass');
    const isExpanded = expandedProduct === product.id;
    
    const criticalCount = issues.filter(r => r.severity === 'critical').length;
    const warningCount = issues.filter(r => r.severity === 'warning').length;
    const infoCount = issues.filter(r => r.severity === 'info').length;

    return (
      <Card key={product.id} className="mb-4 overflow-hidden animate-slide-up" style={{ animationDelay: `${index * 50}ms` }}>
        <div
          className="p-4 cursor-pointer hover:bg-neutral-50 transition-colors"
          onClick={() => setExpandedProduct(isExpanded ? null : product.id)}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 font-semibold">
              {index + 1}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-neutral-900 truncate">{product.title}</h3>
              <p className="text-sm text-neutral-500 truncate">{product.url}</p>
              <div className="flex items-center gap-4 mt-2">
                <a
                  href={product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="w-3 h-3" />
                  查看商品
                </a>
                <span className="text-sm text-neutral-500">
                  价格: ¥{product.price.min}-¥{product.price.max}
                </span>
                <span className="text-sm text-neutral-500">
                  库存: {product.stock}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {criticalCount > 0 && (
                <div className="flex items-center gap-1 text-danger-600">
                  <XCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">{criticalCount}</span>
                </div>
              )}
              {warningCount > 0 && (
                <div className="flex items-center gap-1 text-warning-600">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm font-medium">{warningCount}</span>
                </div>
              )}
              {infoCount > 0 && (
                <div className="flex items-center gap-1 text-info-600">
                  <Info className="w-4 h-4" />
                  <span className="text-sm font-medium">{infoCount}</span>
                </div>
              )}
              {issues.length === 0 && (
                <div className="flex items-center gap-1 text-success-600">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">全部通过</span>
                </div>
              )}
              {isExpanded ? (
                <ChevronDown className="w-5 h-5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-5 h-5 text-neutral-400" />
              )}
            </div>
          </div>
        </div>

        {isExpanded && (
          <div className="px-4 pb-4 border-t border-neutral-100">
            <div className="pt-4">
              {results.length === 0 ? (
                <div className="text-center py-8 text-neutral-500">
                  <CheckCircle className="w-12 h-12 text-success-400 mx-auto mb-2" />
                  <p>该商品尚未检查或无问题</p>
                </div>
              ) : (
                results.map(result => renderResultItem(result, product))
              )}
            </div>
          </div>
        )}
      </Card>
    );
  };

  if (task.status === 'checking' || isChecking) {
    return (
      <div>
        <PageHeader
          title="检查结果"
          description={`正在检查任务「${task.name}」`}
          showBack
          backTo="/tasks"
        />
        <StepIndicator steps={steps} />
        
        <Card>
          <CardContent className="py-16">
            <div className="max-w-md mx-auto text-center">
              <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-6" />
              <h3 className="text-xl font-semibold text-neutral-900 mb-2">正在执行检查</h3>
              <p className="text-neutral-500 mb-6">
                已处理 {checkProgress.processed} / {checkProgress.total} 件商品
              </p>
              <Progress 
                value={checkProgress.total > 0 ? (checkProgress.processed / checkProgress.total) * 100 : 0} 
              />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="检查结果"
        description={`任务「${task.name}」的检查结果`}
        showBack
        backTo="/tasks"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleRerunCheck} disabled={isChecking}>
              <RefreshCw className="w-4 h-4 mr-2" />
              重新检查
            </Button>
            <Button onClick={() => navigate(`/tasks/${taskId}/suggestions`)}>
              <FileText className="w-4 h-4 mr-2" />
              查看整改建议
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        }
      />

      <StepIndicator steps={steps} />

      <div className="grid grid-cols-4 gap-4 mb-6">
        <Card className={`${getSeverityBgColor('critical')} border-none`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">严重问题</p>
                <p className={`text-3xl font-bold ${getSeverityColor('critical')}`}>{stats.critical}</p>
              </div>
              <AlertCircle className={`w-10 h-10 ${getSeverityColor('critical')} opacity-50`} />
            </div>
          </CardContent>
        </Card>
        <Card className={`${getSeverityBgColor('warning')} border-none`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">警告问题</p>
                <p className={`text-3xl font-bold ${getSeverityColor('warning')}`}>{stats.warning}</p>
              </div>
              <AlertTriangle className={`w-10 h-10 ${getSeverityColor('warning')} opacity-50`} />
            </div>
          </CardContent>
        </Card>
        <Card className={`${getSeverityBgColor('info')} border-none`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">提示问题</p>
                <p className={`text-3xl font-bold ${getSeverityColor('info')}`}>{stats.info}</p>
              </div>
              <Info className={`w-10 h-10 ${getSeverityColor('info')} opacity-50`} />
            </div>
          </CardContent>
        </Card>
        <Card className={`${getSeverityBgColor('pass')} border-none`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">通过检查</p>
                <p className={`text-3xl font-bold ${getSeverityColor('pass')}`}>{stats.pass}</p>
              </div>
              <CheckCircle className={`w-10 h-10 ${getSeverityColor('pass')} opacity-50`} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="搜索商品标题、问题描述..."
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
                  <SelectItem value="critical">严重</SelectItem>
                  <SelectItem value="warning">警告</SelectItem>
                  <SelectItem value="info">提示</SelectItem>
                  <SelectItem value="pass">通过</SelectItem>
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

      {visibleResultIds.length > 0 && (
        <Card className={`mb-6 ${selectedResults.filter(id => visibleResultIds.includes(id)).length > 0 ? 'border-primary-300 bg-primary-50/30' : 'border-neutral-200 bg-white'}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={handleSelectAllResults}
                />
                <span className="text-sm font-medium text-neutral-700">
                  已选择 {selectedResults.filter(id => visibleResultIds.includes(id)).length} / {visibleResultIds.length} 条结果
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedResults(prev => prev.filter(id => !visibleResultIds.includes(id)))}
                  disabled={selectedResults.filter(id => visibleResultIds.includes(id)).length === 0}
                >
                  取消选择
                </Button>
                <Select
                  value={batchAction || ''}
                  onValueChange={(val) => {
                    if (val) handleBatchUpdate(val as ResultStatus);
                    setBatchAction(null);
                  }}
                  disabled={selectedResults.filter(id => visibleResultIds.includes(id)).length === 0}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="批量操作" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="confirmed">标记已确认</SelectItem>
                    <SelectItem value="resolved">标记已解决</SelectItem>
                    <SelectItem value="ignored">标记已忽略</SelectItem>
                    <SelectItem value="pending">标记待处理</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="byProduct">
        <TabsList>
          <TabsTrigger value="byProduct">按商品查看</TabsTrigger>
          <TabsTrigger value="bySeverity">按严重程度分组</TabsTrigger>
        </TabsList>

        <TabsContent value="byProduct" className="mt-4">
          {filteredProducts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Filter className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-neutral-600 mb-2">没有找到匹配的商品</h3>
                <p className="text-neutral-400">请调整筛选条件</p>
              </CardContent>
            </Card>
          ) : (
            filteredProducts.map((product, index) => renderProductSection(product, index))
          )}
        </TabsContent>

        <TabsContent value="bySeverity" className="mt-4">
          {(['critical', 'warning', 'info', 'pass'] as Severity[]).map(severity => {
            const results = groupedResults[severity];
            if (results.length === 0) return null;

            return (
              <Card key={severity} className="mb-6">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    {severity === 'critical' && <AlertCircle className="w-5 h-5 text-danger-500" />}
                    {severity === 'warning' && <AlertTriangle className="w-5 h-5 text-warning-500" />}
                    {severity === 'info' && <Info className="w-5 h-5 text-info-500" />}
                    {severity === 'pass' && <CheckCircle className="w-5 h-5 text-success-500" />}
                    <CardTitle>
                      {getSeverityLabel(severity)} ({results.length})
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  {results.map(result => {
                    const product = getProductByResult(result);
                    if (!product) return null;
                    return (
                      <div key={result.id} className="mb-3">
                        <div className="text-sm text-neutral-500 mb-2">{product.title}</div>
                        {renderResultItem(result, product)}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>

      {viewingResult && (
        <Dialog open={!!viewingResult} onOpenChange={() => setViewingResult(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>问题详情</DialogTitle>
              <DialogDescription>
                {viewingResult.product.title}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <SeverityBadge severity={viewingResult.result.severity} />
                <StatusBadge status={viewingResult.result.status} />
                <span className="text-sm text-neutral-500">{DIMENSION_NAMES[viewingResult.result.dimension]}</span>
              </div>
              
              <div className="p-4 bg-neutral-50 rounded-lg">
                <h4 className="text-sm font-medium text-neutral-700 mb-2">问题描述</h4>
                <p className="text-neutral-800">
                  {viewingResult.result.matchedWords
                    ? highlightText(viewingResult.result.message, viewingResult.result.matchedWords)
                    : viewingResult.result.message}
                </p>
              </div>

              {viewingResult.result.actualValue && viewingResult.result.expectedValue && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-danger-50 rounded-lg">
                    <h4 className="text-sm font-medium text-neutral-700 mb-1">实际值</h4>
                    <p className="text-danger-700 font-semibold">{viewingResult.result.actualValue}</p>
                  </div>
                  <div className="p-4 bg-success-50 rounded-lg">
                    <h4 className="text-sm font-medium text-neutral-700 mb-1">期望值</h4>
                    <p className="text-success-700 font-semibold">{viewingResult.result.expectedValue}</p>
                  </div>
                </div>
              )}

              <div className="p-4 bg-primary-50 rounded-lg">
                <h4 className="text-sm font-medium text-neutral-700 mb-2">整改建议</h4>
                <p className="text-neutral-800">{viewingResult.result.suggestion}</p>
              </div>

              {viewingResult.result.matchedWords && viewingResult.result.matchedWords.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-neutral-700 mb-2">匹配的违禁词</h4>
                  <div className="flex flex-wrap gap-2">
                    {viewingResult.result.matchedWords.map((word, i) => (
                      <span key={i} className="px-2 py-1 bg-danger-100 text-danger-700 text-sm rounded">
                        {word}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-xs text-neutral-500">
                检测时间：{formatDate(viewingResult.result.createdAt)}
              </div>
            </div>
            <DialogFooter>
              <Select
                value={viewingResult.result.status}
                onValueChange={(val) => {
                  updateResultStatus(taskId!, viewingResult.result.id, val as ResultStatus);
                  setViewingResult(null);
                }}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">待处理</SelectItem>
                  <SelectItem value="confirmed">已确认</SelectItem>
                  <SelectItem value="resolved">已解决</SelectItem>
                  <SelectItem value="ignored">已忽略</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={() => setViewingResult(null)}>关闭</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
