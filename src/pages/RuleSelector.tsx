import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowRight, ArrowLeft, Settings, RefreshCw, 
  AlertTriangle, Info, CheckCircle, AlertCircle,
  ChevronDown, ChevronUp, SlidersHorizontal
} from 'lucide-react';
import { useAppStore } from '@/store';
import { PageHeader, StepIndicator } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { Input } from '@/components/ui/Input';
import { SeverityBadge } from '@/components/ui/Badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/Select';
import { DIMENSION_NAMES, PLATFORM_NAMES } from '@/data/defaultRules';
import type { CheckRule, Severity } from '@/types';

export default function RuleSelector() {
  const navigate = useNavigate();
  const { taskId } = useParams();

  const { 
    getTask, updateRules, toggleRule, 
    updateRuleThreshold, resetRulesToDefault, runCheck, isChecking 
  } = useAppStore();

  const task = taskId ? getTask(taskId) : undefined;
  const [expandedRule, setExpandedRule] = useState<string | null>(null);
  const [localRules, setLocalRules] = useState<CheckRule[]>(task?.rules || []);

  if (!task) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-neutral-600 mb-2">任务不存在</h3>
        <p className="text-neutral-400 mb-6">请先创建任务再配置规则</p>
        <Button onClick={() => navigate('/tasks/new')}>创建任务</Button>
      </div>
    );
  }

  const steps = [
    { label: '任务配置', status: 'completed' as const },
    { label: '规则选择', status: 'current' as const },
    { label: '执行检查', status: 'pending' as const },
    { label: '查看结果', status: 'pending' as const },
  ];

  const handleToggleRule = (ruleId: string) => {
    setLocalRules(prev =>
      prev.map(r =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r
      )
    );
    toggleRule(taskId!, ruleId);
  };

  const handleSeverityChange = (ruleId: string, severity: Exclude<Severity, 'pass'>) => {
    setLocalRules(prev =>
      prev.map(r =>
        r.id === ruleId ? { ...r, severity } : r
      )
    );
    updateRules(taskId!, localRules.map(r =>
      r.id === ruleId ? { ...r, severity } : r
    ));
  };

  const handleThresholdChange = (ruleId: string, key: string, value: number) => {
    setLocalRules(prev =>
      prev.map(r =>
        r.id === ruleId
          ? { ...r, threshold: { ...r.threshold, [key]: value } }
          : r
      )
    );
    updateRuleThreshold(taskId!, ruleId, { [key]: value });
  };

  const handleReset = () => {
    resetRulesToDefault(taskId!);
    const freshTask = getTask(taskId!);
    if (freshTask) {
      setLocalRules(freshTask.rules);
    }
  };

  const handleSaveAndCheck = async () => {
    updateRules(taskId!, localRules);
    await runCheck(taskId!);
    navigate(`/tasks/${taskId}/results`);
  };

  const handleSaveAndBack = () => {
    updateRules(taskId!, localRules);
    navigate(`/tasks/${taskId}/config`);
  };

  const enabledCount = localRules.filter(r => r.enabled).length;

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertCircle className="w-5 h-5 text-danger-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-warning-500" />;
      case 'info':
        return <Info className="w-5 h-5 text-info-500" />;
      default:
        return <CheckCircle className="w-5 h-5 text-success-500" />;
    }
  };

  const renderThresholdInputs = (rule: CheckRule) => {
    if (!rule.threshold) return null;

    const inputs = [];

    if (rule.threshold.minTitleLength !== undefined) {
      inputs.push(
        <div key="minTitleLength" className="flex items-center gap-3">
          <label className="text-sm text-neutral-600 w-24">最小长度</label>
          <Input
            type="number"
            value={rule.threshold.minTitleLength}
            onChange={(e) => handleThresholdChange(rule.id, 'minTitleLength', parseInt(e.target.value) || 0)}
            className="w-24"
            min={0}
            max={100}
          />
          <span className="text-sm text-neutral-500">字符</span>
        </div>
      );
    }

    if (rule.threshold.maxTitleLength !== undefined) {
      inputs.push(
        <div key="maxTitleLength" className="flex items-center gap-3">
          <label className="text-sm text-neutral-600 w-24">最大长度</label>
          <Input
            type="number"
            value={rule.threshold.maxTitleLength}
            onChange={(e) => handleThresholdChange(rule.id, 'maxTitleLength', parseInt(e.target.value) || 0)}
            className="w-24"
            min={0}
            max={200}
          />
          <span className="text-sm text-neutral-500">字符</span>
        </div>
      );
    }

    if (rule.threshold.minMainImages !== undefined) {
      inputs.push(
        <div key="minMainImages" className="flex items-center gap-3">
          <label className="text-sm text-neutral-600 w-24">最少数量</label>
          <Input
            type="number"
            value={rule.threshold.minMainImages}
            onChange={(e) => handleThresholdChange(rule.id, 'minMainImages', parseInt(e.target.value) || 0)}
            className="w-24"
            min={0}
            max={20}
          />
          <span className="text-sm text-neutral-500">张</span>
        </div>
      );
    }

    if (rule.threshold.maxPriceRatio !== undefined) {
      inputs.push(
        <div key="maxPriceRatio" className="flex items-center gap-3">
          <label className="text-sm text-neutral-600 w-24">最大差价</label>
          <Input
            type="number"
            value={rule.threshold.maxPriceRatio}
            onChange={(e) => handleThresholdChange(rule.id, 'maxPriceRatio', parseFloat(e.target.value) || 1)}
            className="w-24"
            min={1}
            max={10}
            step={0.1}
          />
          <span className="text-sm text-neutral-500">倍</span>
        </div>
      );
    }

    if (rule.threshold.minStock !== undefined) {
      inputs.push(
        <div key="minStock" className="flex items-center gap-3">
          <label className="text-sm text-neutral-600 w-24">最低库存</label>
          <Input
            type="number"
            value={rule.threshold.minStock}
            onChange={(e) => handleThresholdChange(rule.id, 'minStock', parseInt(e.target.value) || 0)}
            className="w-24"
            min={0}
            max={10000}
          />
          <span className="text-sm text-neutral-500">件</span>
        </div>
      );
    }

    if (rule.threshold.duplicateTitleSimilarity !== undefined) {
      inputs.push(
        <div key="duplicateTitleSimilarity" className="flex items-center gap-3">
          <label className="text-sm text-neutral-600 w-24">相似度阈值</label>
          <Input
            type="number"
            value={Math.round(rule.threshold.duplicateTitleSimilarity * 100)}
            onChange={(e) => handleThresholdChange(rule.id, 'duplicateTitleSimilarity', (parseInt(e.target.value) || 0) / 100)}
            className="w-24"
            min={50}
            max={100}
          />
          <span className="text-sm text-neutral-500">%</span>
        </div>
      );
    }

    return inputs.length > 0 ? (
      <div className="mt-4 pt-4 border-t border-neutral-100 space-y-3">
        <p className="text-sm font-medium text-neutral-700 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4" />
          阈值设置
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {inputs}
        </div>
      </div>
    ) : null;
  };

  return (
    <div>
      <PageHeader
        title="规则配置"
        description={`为任务「${task.name}」配置检查规则`}
        showBack
        backTo={`/tasks/${taskId}/config`}
      />

      <StepIndicator steps={steps} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>检查规则</CardTitle>
                  <CardDescription>
                    平台：{PLATFORM_NAMES[task.platform]} · 类目：{task.category}
                  </CardDescription>
                </div>
                <Button variant="ghost" onClick={handleReset} size="sm">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  恢复默认
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {localRules.map((rule, index) => (
                <div
                  key={rule.id}
                  className={`border rounded-xl overflow-hidden transition-all ${
                    rule.enabled ? 'border-primary-200 bg-primary-50/30' : 'border-neutral-200 bg-neutral-50'
                  }`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div
                    className="flex items-center gap-4 p-4 cursor-pointer"
                    onClick={() => setExpandedRule(expandedRule === rule.id ? null : rule.id)}
                  >
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={() => handleToggleRule(rule.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {getSeverityIcon(rule.severity)}
                        <span className="font-medium text-neutral-900">{rule.name}</span>
                        <SeverityBadge severity={rule.severity} />
                      </div>
                      <p className="text-sm text-neutral-500 mt-1 ml-8">
                        {rule.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="hidden md:block"
                      >
                        <Select
                          value={rule.severity}
                          onValueChange={(val) => handleSeverityChange(rule.id, val as Exclude<Severity, 'pass'>)}
                        >
                          <SelectTrigger className="w-28 h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="critical">严重</SelectItem>
                            <SelectItem value="warning">警告</SelectItem>
                            <SelectItem value="info">提示</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {rule.threshold && Object.keys(rule.threshold).length > 0 ? (
                        expandedRule === rule.id ? (
                          <ChevronUp className="w-5 h-5 text-neutral-400" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-neutral-400" />
                        )
                      ) : (
                        <div className="w-5" />
                      )}
                    </div>
                  </div>

                  {expandedRule === rule.id && (
                    <div className="px-4 pb-4">
                      {renderThresholdInputs(rule)}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>规则统计</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-primary-50 rounded-lg">
                  <p className="text-2xl font-bold text-primary-600">{enabledCount}</p>
                  <p className="text-sm text-neutral-500">已启用</p>
                </div>
                <div className="text-center p-3 bg-neutral-50 rounded-lg">
                  <p className="text-2xl font-bold text-neutral-600">{localRules.length - enabledCount}</p>
                  <p className="text-sm text-neutral-500">已禁用</p>
                </div>
              </div>

              <div className="h-px bg-neutral-100" />

              <div className="space-y-2">
                <p className="text-sm font-medium text-neutral-700">严重程度分布</p>
                <div className="space-y-2">
                  {(['critical', 'warning', 'info'] as const).map(severity => {
                    const count = localRules.filter(r => r.severity === severity && r.enabled).length;
                    return (
                      <div key={severity} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getSeverityIcon(severity)}
                          <span className="text-sm text-neutral-600">
                            {severity === 'critical' ? '严重' : severity === 'warning' ? '警告' : '提示'}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-neutral-700">{count} 项</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-neutral-100" />

              <div className="space-y-2">
                <p className="text-sm font-medium text-neutral-700">待检查商品</p>
                <p className="text-3xl font-bold text-neutral-900">{task.products.length} 件</p>
                <p className="text-xs text-neutral-500">
                  预计检查时间：{Math.ceil(task.products.length * 0.5)} 秒
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>检查维度说明</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {localRules.map(rule => (
                <div key={rule.key} className="flex items-start gap-2">
                  <CheckCircle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${rule.enabled ? 'text-success-500' : 'text-neutral-300'}`} />
                  <div>
                    <p className={`font-medium ${rule.enabled ? 'text-neutral-700' : 'text-neutral-400'}`}>
                      {DIMENSION_NAMES[rule.key]}
                    </p>
                    <p className="text-neutral-500 text-xs">{rule.description}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Button
              className="w-full"
              onClick={handleSaveAndCheck}
              disabled={task.products.length === 0 || isChecking}
            >
              {isChecking ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  检查中...
                </>
              ) : (
                <>
                  <Settings className="w-4 h-4 mr-2" />
                  开始检查
                </>
              )}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={handleSaveAndBack}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回修改商品
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
