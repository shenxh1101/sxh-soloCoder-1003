import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle, CheckCircle, AlertTriangle, Info, XCircle,
  FileText, Calendar, User, Tag, BarChart3,
  ChevronDown, ChevronRight, ExternalLink,
  Download, ArrowLeft, Clock, CheckSquare, Square
} from 'lucide-react';
import { useAppStore } from '@/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Progress } from '@/components/ui/Progress';
import { DIMENSION_NAMES, PLATFORM_NAMES } from '@/data/defaultRules';
import {
  getSeverityLabel, getSeverityColor, getSeverityBgColor,
  getStatusLabel, formatDate, decodeShareData
} from '@/lib/utils';
import type { CheckResult, Product, ResultStatus, Severity, Task, ShareLink } from '@/types';

function isValidTaskData(data: any): data is Task {
  return (
    data &&
    typeof data === 'object' &&
    Array.isArray(data.products) &&
    Array.isArray(data.results) &&
    typeof data.name === 'string' &&
    typeof data.platform === 'string'
  );
}

export default function SharePage() {
  const navigate = useNavigate();
  const { taskId } = useParams();
  const [searchParams] = useSearchParams();

  const { getTask, getTaskStats, getProductResults, shareLinks } = useAppStore();
  
  const [decodedData, setDecodedData] = useState<{
    task: Task;
    expiresAt: string;
    assignee?: string;
    note?: string;
  } | null>(null);
  const [dataLoadError, setDataLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const dataParam = searchParams.get('d');
    const localTask = taskId ? getTask(taskId) : undefined;
    
    if (localTask) {
      setIsLoading(false);
      return;
    }
    
    if (dataParam) {
      try {
        const decoded = decodeShareData(dataParam) as any;
        if (decoded && decoded.task && isValidTaskData(decoded.task)) {
          setDecodedData({
            ...decoded,
            task: decoded.task,
          });
        } else {
          setDataLoadError('数据解析失败，链接可能已损坏');
        }
      } catch (e) {
        setDataLoadError('数据解析失败，链接可能已损坏');
      }
    } else if (!localTask) {
      setDataLoadError('无效的分享链接');
    }
    
    setIsLoading(false);
  }, [searchParams, taskId, getTask]);

  const localTask = taskId ? getTask(taskId) : undefined;
  const task = localTask || decodedData?.task;
  const localShareLink = taskId ? shareLinks.find(s => s.taskId === taskId) : undefined;
  
  const shareLink: ShareLink | undefined = localShareLink || (decodedData ? {
    id: taskId || '',
    taskId: taskId || '',
    url: window.location.href,
    expiresAt: decodedData.expiresAt,
    assignee: decodedData.assignee,
    note: decodedData.note,
  } : undefined);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-neutral-50 flex items-center justify-center p-8">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-neutral-600">加载中...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!task || dataLoadError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-neutral-50 flex items-center justify-center p-8">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-neutral-800 mb-2">链接无效或已过期</h3>
            <p className="text-neutral-500 mb-6">
              {dataLoadError || '该分享链接不存在或已过期，请联系分享人获取最新链接。'}
            </p>
            <Button onClick={() => navigate('/dashboard')}>
              返回首页
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [activeTab, setActiveTab] = useState<'overview' | 'issues' | 'suggestions'>('overview');
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const safeTaskResults = task?.results || [];

  const localGetProductResults = (productId: string) => {
    return safeTaskResults.filter(r => r.productId === productId);
  };

  const localGetTaskStats = () => {
    const results = safeTaskResults;
    const issues = results.filter(r => r.severity !== 'pass');
    
    return {
      total: issues.length,
      critical: results.filter(r => r.severity === 'critical').length,
      warning: results.filter(r => r.severity === 'warning').length,
      info: results.filter(r => r.severity === 'info').length,
      pass: results.filter(r => r.severity === 'pass').length,
      resolved: issues.filter(r => r.status === 'resolved').length,
      pending: issues.filter(r => r.status === 'pending' || r.status === 'confirmed').length,
    };
  };

  const getTaskResults = (productId: string) => localTask 
    ? getProductResults(taskId!, productId)
    : localGetProductResults(productId);

  const stats = localTask ? (getTaskStats(taskId!) || localGetTaskStats()) : localGetTaskStats();

  const filteredResultsMap = useMemo(() => {
    const map: Record<string, CheckResult[]> = {};
    
    task.products.forEach(product => {
      const allResults = getTaskResults(product.id);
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

  const isExpired = shareLink?.expiresAt ? new Date(shareLink.expiresAt) < new Date() : false;

  if (shareLink && isExpired) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-neutral-50 flex items-center justify-center p-8">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <Clock className="w-16 h-16 text-warning-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-neutral-800 mb-2">分享链接已过期</h3>
            <p className="text-neutral-500 mb-2">
              该分享链接已于 {formatDate(shareLink!.expiresAt)} 过期
            </p>
            <p className="text-neutral-400 text-sm mb-6">
              请联系分享人重新生成分享链接
            </p>
            <Button onClick={() => navigate('/dashboard')}>
              返回首页
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-neutral-50">
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                返回
              </Button>
              <div>
                <h1 className="text-xl font-bold text-neutral-900">{task.name}</h1>
                <p className="text-sm text-neutral-500">商品检查报告 · 分享视图</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {shareLink?.assignee && (
                <Badge variant="info">
                  <User className="w-3 h-3 mr-1" />
                  负责人: {shareLink.assignee}
                </Badge>
              )}
              <Badge variant="neutral">
                <Calendar className="w-3 h-3 mr-1" />
                有效期至 {formatDate(shareLink?.expiresAt || task.updatedAt)}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {shareLink?.note && (
          <Card className="mb-6 border-primary-200 bg-primary-50/50">
            <CardContent className="py-4">
              <div className="flex items-start gap-3">
                <Tag className="w-5 h-5 text-primary-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-primary-900 mb-1">分享备注</p>
                  <p className="text-sm text-primary-700">{shareLink.note}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-500 mb-1">总问题数</p>
                  <p className="text-2xl font-bold text-neutral-900">{stats.total}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-neutral-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-500 mb-1">严重问题</p>
                  <p className="text-2xl font-bold text-danger-600">{stats.critical}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-danger-50 flex items-center justify-center">
                  <XCircle className="w-6 h-6 text-danger-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-500 mb-1">待处理</p>
                  <p className="text-2xl font-bold text-warning-600">{stats.pending}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-warning-50 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-warning-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-500 mb-1">已解决</p>
                  <p className="text-2xl font-bold text-success-600">{stats.resolved}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-success-50 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-success-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardContent className="py-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-neutral-700">整改进度</span>
              <span className="text-sm text-neutral-500">
                {stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0}%
              </span>
            </div>
            <Progress value={stats.total > 0 ? (stats.resolved / stats.total) * 100 : 0} className="h-2" />
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">任务信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">平台</span>
                <span className="font-medium text-neutral-800">{PLATFORM_NAMES[task.platform as keyof typeof PLATFORM_NAMES] || task.platform}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">类目</span>
                <span className="font-medium text-neutral-800">{task.category}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">商品数量</span>
                <span className="font-medium text-neutral-800">{task.products.length} 件</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">创建时间</span>
                <span className="font-medium text-neutral-800">{formatDate(task.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">检查时间</span>
                <span className="font-medium text-neutral-800">{formatDate(task.updatedAt)}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">问题分布</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-3">
                {(['critical', 'warning', 'info', 'pass'] as Severity[]).map((severity) => (
                  <div
                    key={severity}
                    className={`p-4 rounded-xl ${getSeverityBgColor(severity)}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {severity === 'critical' && <XCircle className={`w-5 h-5 ${getSeverityColor(severity)}`} />}
                      {severity === 'warning' && <AlertTriangle className={`w-5 h-5 ${getSeverityColor(severity)}`} />}
                      {severity === 'info' && <Info className={`w-5 h-5 ${getSeverityColor(severity)}`} />}
                      {severity === 'pass' && <CheckCircle className={`w-5 h-5 ${getSeverityColor(severity)}`} />}
                      <span className={`text-sm font-medium ${getSeverityColor(severity)}`}>
                        {getSeverityLabel(severity)}
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-neutral-900">
                      {groupedResults[severity].length}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-0">
            <div className="flex items-center justify-between">
              <CardTitle>详细检查结果</CardTitle>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="搜索商品或问题..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">全部严重程度</option>
                  <option value="critical">严重</option>
                  <option value="warning">警告</option>
                  <option value="info">提示</option>
                  <option value="pass">通过</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">全部状态</option>
                  <option value="pending">待处理</option>
                  <option value="confirmed">已确认</option>
                  <option value="resolved">已解决</option>
                  <option value="ignored">已忽略</option>
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
              <TabsList className="mb-6">
                <TabsTrigger value="overview">按商品查看</TabsTrigger>
                <TabsTrigger value="issues">按严重程度</TabsTrigger>
                <TabsTrigger value="suggestions">整改建议</TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <div className="space-y-3">
                  {filteredProducts.map((product) => {
                    const results = filteredResultsMap[product.id] || [];
                    const issues = results.filter(r => r.severity !== 'pass');
                    const isExpanded = expandedProduct === product.id;

                    return (
                      <div
                        key={product.id}
                        className="border border-neutral-200 rounded-xl overflow-hidden"
                      >
                        <div
                          className="flex items-center gap-4 p-4 bg-neutral-50 cursor-pointer hover:bg-neutral-100 transition-colors"
                          onClick={() => setExpandedProduct(isExpanded ? null : product.id)}
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-5 h-5 text-neutral-400" />
                          ) : (
                            <ChevronRight className="w-5 h-5 text-neutral-400" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-neutral-900 truncate">{product.title}</p>
                            <p className="text-sm text-neutral-500 truncate">{product.url}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {issues.length > 0 ? (
                              <>
                                <Badge variant="critical">{issues.filter(i => i.severity === 'critical').length} 严重</Badge>
                                <Badge variant="warning">{issues.filter(i => i.severity === 'warning').length} 警告</Badge>
                                <Badge variant="info">{issues.filter(i => i.severity === 'info').length} 提示</Badge>
                              </>
                            ) : (
                              <Badge variant="success">全部通过</Badge>
                            )}
                          </div>
                          <a
                            href={product.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-neutral-400 hover:text-primary-600"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                        {isExpanded && (
                          <div className="p-4 border-t border-neutral-200 bg-white">
                            <div className="space-y-3">
                              {results.map((result) => (
                                <div
                                  key={result.id}
                                  className={`p-3 rounded-lg ${getSeverityBgColor(result.severity)}`}
                                >
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <SeverityBadge severity={result.severity} />
                                        <span className="text-sm text-neutral-600">
                                          {DIMENSION_NAMES[result.dimension]}
                                        </span>
                                        <StatusBadge status={result.status} />
                                      </div>
                                      <p className="text-sm text-neutral-800 mb-2">{result.message}</p>
                                      {result.suggestion && (
                                        <p className="text-sm text-neutral-600">
                                          <span className="font-medium">整改建议：</span>
                                          {result.suggestion}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="issues">
                <div className="space-y-6">
                  {(['critical', 'warning', 'info', 'pass'] as Severity[]).map((severity) => {
                    const results = groupedResults[severity];

                    if (results.length === 0) return null;

                    return (
                      <div key={severity}>
                        <h4 className={`text-sm font-semibold mb-3 flex items-center gap-2 ${getSeverityColor(severity)}`}>
                          {severity === 'critical' && <XCircle className="w-4 h-4" />}
                          {severity === 'warning' && <AlertTriangle className="w-4 h-4" />}
                          {severity === 'info' && <Info className="w-4 h-4" />}
                          {severity === 'pass' && <CheckCircle className="w-4 h-4" />}
                          {getSeverityLabel(severity)} ({results.length})
                        </h4>
                        <div className="space-y-2">
                          {results.map((result) => {
                            const product = getProductByResult(result);
                            return (
                              <div
                                key={result.id}
                                className={`p-4 rounded-xl border ${getSeverityBgColor(result.severity)} border-neutral-200`}
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-sm font-medium text-neutral-700">
                                        {DIMENSION_NAMES[result.dimension]}
                                      </span>
                                      <StatusBadge status={result.status} />
                                    </div>
                                    <p className="text-sm text-neutral-800 mb-1">{result.message}</p>
                                    <p className="text-xs text-neutral-500">
                                      商品：{product?.title || '未知商品'}
                                    </p>
                                    {result.suggestion && (
                                      <p className="text-sm text-neutral-600 mt-2">
                                        <span className="font-medium">整改建议：</span>
                                        {result.suggestion}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="suggestions">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">整改清单</CardTitle>
                    <CardDescription>
                      共 {stats.total} 项问题需要处理，已完成 {stats.resolved} 项
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {safeTaskResults
                        .filter(r => r.severity !== 'pass')
                        .sort((a, b) => {
                          const severityOrder = { critical: 0, warning: 1, info: 2 };
                          return severityOrder[a.severity as keyof typeof severityOrder] - 
                                 severityOrder[b.severity as keyof typeof severityOrder];
                        })
                        .filter(r => {
                          const product = getProductByResult(r);
                          if (!product) return false;
                          
                          const matchesSearch = !searchQuery ||
                            product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            r.message.toLowerCase().includes(searchQuery.toLowerCase());
                          
                          const matchesSeverity = severityFilter === 'all' || r.severity === severityFilter;
                          const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
                          
                          return matchesSearch && matchesSeverity && matchesStatus;
                        })
                        .map((result, index) => {
                          const product = getProductByResult(result);
                          return (
                            <div
                              key={result.id}
                              className="flex items-start gap-4 p-4 border border-neutral-200 rounded-xl hover:bg-neutral-50 transition-colors"
                            >
                              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-sm font-medium text-neutral-600">
                                {index + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <SeverityBadge severity={result.severity} />
                                  <StatusBadge status={result.status} />
                                  <span className="text-xs text-neutral-500">
                                    {DIMENSION_NAMES[result.dimension]}
                                  </span>
                                </div>
                                <p className="text-sm text-neutral-800 mb-1">{result.message}</p>
                                <p className="text-sm text-primary-700 bg-primary-50 p-2 rounded-lg">
                                  {result.suggestion}
                                </p>
                                <p className="text-xs text-neutral-500 mt-2">
                                  商品：{product?.title || '未知商品'}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="mt-8 text-center text-sm text-neutral-400">
          <p>本报告由电商商品检查工具自动生成</p>
          <p className="mt-1">生成时间：{formatDate(new Date().toISOString())}</p>
        </div>
      </div>
    </div>
  );
}
