import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Upload, Link, FileText, Plus, Trash2, ArrowRight, 
  FileSpreadsheet, AlertCircle, CheckCircle2, X 
} from 'lucide-react';
import { useAppStore } from '@/store';
import { PageHeader, StepIndicator } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, TextArea } from '@/components/ui/Input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { PLATFORM_NAMES, PLATFORM_CATEGORIES } from '@/data/defaultRules';
import { parseExcelFile, parseUrls, type ImportedProduct } from '@/utils/excel';
import type { Platform, Product } from '@/types';
import { generateId, createPlaceholderProduct, parseSpecsString, parsePromotionsString } from '@/lib/utils';

export default function TaskConfig() {
  const navigate = useNavigate();
  const { taskId } = useParams();
  const isEdit = !!taskId;

  const { 
    tasks, createTask, updateTask, addProducts, 
    clearProducts, getCurrentTask, setCurrentTask 
  } = useAppStore();

  const existingTask = taskId ? tasks.find(t => t.id === taskId) : getCurrentTask();

  const [taskName, setTaskName] = useState(existingTask?.name || '');
  const [platform, setPlatform] = useState<Platform>(existingTask?.platform || 'taobao');
  const [category, setCategory] = useState(existingTask?.category || '');
  const [importedProducts, setImportedProducts] = useState<Product[]>(existingTask?.products || []);
  const [activeTab, setActiveTab] = useState('url');
  const [urlInput, setUrlInput] = useState('');
  const [bulkUrls, setBulkUrls] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const steps = [
    { label: '任务配置', status: 'current' as const },
    { label: '规则选择', status: 'pending' as const },
    { label: '执行检查', status: 'pending' as const },
    { label: '查看结果', status: 'pending' as const },
  ];

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;

    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExt = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));

    if (!validExtensions.includes(fileExt)) {
      setUploadError('请上传Excel (.xlsx, .xls) 或 CSV 文件');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const imported = await parseExcelFile(file);
      const products: Product[] = imported.map((item, index) => {
        const product = createPlaceholderProduct(
          platform,
          item.url,
          item.category || category,
          item.title
        );
        product.id = generateId();

        if (item.title) {
          product.title = item.title;
          product.fieldSources.title = 'real';
        } else {
          product.title = `导入商品 ${index + 1}`;
          product.fieldSources.title = 'placeholder';
        }

        if (item.sku) {
          product.sku = item.sku;
          product.fieldSources.sku = 'real';
        }

        if (item.price !== undefined && item.price !== null) {
          product.price = { min: item.price, max: item.price };
          product.fieldSources.price = 'real';
        }

        if (item.stock !== undefined && item.stock !== null) {
          product.stock = item.stock;
          product.fieldSources.stock = 'real';
        }

        if (item.mainImageCount !== undefined && item.mainImageCount !== null) {
          product.mainImages = Array(item.mainImageCount).fill('');
          product.fieldSources.mainImages = 'real';
        }

        if (item.detailImageCount !== undefined && item.detailImageCount !== null) {
          product.detailImages = Array(item.detailImageCount).fill('');
          product.fieldSources.detailImages = 'real';
        }

        if (item.specs) {
          product.specs = parseSpecsString(item.specs);
          product.fieldSources.specs = 'real';
        }

        if (item.logistics) {
          product.logistics = item.logistics;
          product.fieldSources.logistics = 'real';
        }

        if (item.afterSales) {
          product.afterSales = item.afterSales;
          product.fieldSources.afterSales = 'real';
        }

        if (item.promotions) {
          product.promotions = parsePromotionsString(item.promotions);
          product.fieldSources.promotions = 'real';
        }

        return product;
      });

      setImportedProducts(prev => [...prev, ...products]);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : '文件解析失败');
    } finally {
      setIsUploading(false);
    }
  }, [platform, category]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;

    const products: Product[] = parseUrls(urlInput).map((item) => 
      createPlaceholderProduct(platform, item.url, category)
    );

    setImportedProducts(prev => [...prev, ...products]);
    setUrlInput('');
  };

  const handleBulkImport = () => {
    if (!bulkUrls.trim()) return;

    const products: Product[] = parseUrls(bulkUrls).map((item, index) => {
      const product = createPlaceholderProduct(platform, item.url, category);
      product.title = `批量导入商品 ${index + 1}`;
      return product;
    });

    setImportedProducts(prev => [...prev, ...products]);
    setBulkUrls('');
  };

  const handleRemoveProduct = (productId: string) => {
    setImportedProducts(prev => prev.filter(p => p.id !== productId));
  };

  const handleClearAll = () => {
    setImportedProducts([]);
  };

  const handleSaveAndContinue = () => {
    if (!taskName.trim()) {
      alert('请输入任务名称');
      return;
    }
    if (!category) {
      alert('请选择商品类目');
      return;
    }

    let targetTaskId = taskId;

    if (!isEdit) {
      const newTask = createTask(taskName, platform, category);
      targetTaskId = newTask.id;
    } else {
      updateTask(taskId!, { name: taskName, platform, category });
      clearProducts(taskId!);
    }

    if (importedProducts.length > 0) {
      addProducts(targetTaskId!, importedProducts);
    }

    setCurrentTask(targetTaskId);
    navigate(`/tasks/${targetTaskId}/rules`);
  };

  const categories = PLATFORM_CATEGORIES[platform];

  return (
    <div>
      <PageHeader
        title={isEdit ? '编辑任务' : '新建任务'}
        description="配置任务基本信息并导入待检查的商品"
        showBack
        backTo="/tasks"
      />

      <StepIndicator steps={steps} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>设置任务名称和所属平台类目</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  任务名称 <span className="text-danger-500">*</span>
                </label>
                <Input
                  placeholder="例如：618大促女装检查"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    所属平台
                  </label>
                  <Select
                    value={platform}
                    onValueChange={(val) => {
                      setPlatform(val as Platform);
                      setCategory('');
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(PLATFORM_NAMES) as Platform[]).map((p) => (
                        <SelectItem key={p} value={p}>
                          {PLATFORM_NAMES[p]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    商品类目 <span className="text-danger-500">*</span>
                  </label>
                  <Select
                    value={category}
                    onValueChange={setCategory}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="请选择类目" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>导入商品</CardTitle>
              <CardDescription>支持链接输入、文件上传和批量粘贴三种方式</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                  <TabsTrigger value="url">
                    <Link className="w-4 h-4 mr-2" />
                    单个链接
                  </TabsTrigger>
                  <TabsTrigger value="file">
                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                    文件上传
                  </TabsTrigger>
                  <TabsTrigger value="bulk">
                    <FileText className="w-4 h-4 mr-2" />
                    批量粘贴
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="url" className="mt-4">
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <Input
                        placeholder="请输入商品链接，例如：https://item.taobao.com/item.htm?id=..."
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        icon={<Link className="w-4 h-4" />}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                      />
                    </div>
                    <Button onClick={handleAddUrl}>
                      <Plus className="w-4 h-4 mr-2" />
                      添加
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="file" className="mt-4">
                  <div
                    className="border-2 border-dashed border-neutral-200 rounded-xl p-8 text-center hover:border-primary-400 hover:bg-primary-50/50 transition-all cursor-pointer"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                    />
                    {isUploading ? (
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mb-4" />
                        <p className="text-neutral-600">正在解析文件...</p>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
                        <p className="text-neutral-700 font-medium mb-2">
                          点击或拖拽文件到此处上传
                        </p>
                        <p className="text-sm text-neutral-500">
                          支持 .xlsx, .xls, .csv 格式，需包含"商品链接"列
                        </p>
                      </>
                    )}
                  </div>

                  {uploadError && (
                    <div className="mt-4 p-3 bg-danger-50 border border-danger-200 rounded-lg flex items-center gap-2 text-danger-700">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span className="text-sm">{uploadError}</span>
                      <button
                        onClick={() => setUploadError(null)}
                        className="ml-auto text-danger-400 hover:text-danger-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="bulk" className="mt-4">
                  <div className="space-y-3">
                    <TextArea
                      placeholder="请粘贴多个商品链接，每行一个或用逗号分隔&#10;例如：&#10;https://item.taobao.com/item.htm?id=123&#10;https://item.taobao.com/item.htm?id=456"
                      value={bulkUrls}
                      onChange={(e) => setBulkUrls(e.target.value)}
                      rows={6}
                    />
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-neutral-500">
                        已识别 {parseUrls(bulkUrls).length} 个链接
                      </p>
                      <Button onClick={handleBulkImport} disabled={!bulkUrls.trim()}>
                        <Plus className="w-4 h-4 mr-2" />
                        批量导入
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {importedProducts.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>已导入商品</CardTitle>
                    <CardDescription>共 {importedProducts.length} 件商品</CardDescription>
                  </div>
                  <Button variant="ghost" onClick={handleClearAll} className="text-danger-500">
                    <Trash2 className="w-4 h-4 mr-2" />
                    清空
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {importedProducts.map((product, index) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg hover:bg-neutral-100 transition-colors group"
                    >
                      <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 font-semibold">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-neutral-900 truncate">{product.title}</p>
                          {product.fieldSources.title === 'placeholder' && (
                            <Badge variant="warning" size="sm">标题待补</Badge>
                          )}
                        </div>
                        <p className="text-sm text-neutral-500 truncate">{product.url}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge 
                            variant={product.fieldSources.mainImages === 'real' ? 'info' : 'neutral'}
                            size="sm"
                          >
                            {product.fieldSources.mainImages === 'real' ? `${product.mainImages.length} 张主图` : '主图待补'}
                          </Badge>
                          <Badge 
                            variant={product.fieldSources.stock === 'real' ? 'secondary' : 'neutral'}
                            size="sm"
                          >
                            {product.fieldSources.stock === 'real' ? `库存: ${product.stock}` : '库存待补'}
                          </Badge>
                          <Badge 
                            variant={product.fieldSources.price === 'real' ? 'success' : 'neutral'}
                            size="sm"
                          >
                            {product.fieldSources.price === 'real' 
                              ? `¥${product.price.min}-¥${product.price.max}` 
                              : '价格待补'}
                          </Badge>
                          {product.fieldSources.logistics === 'placeholder' && (
                            <Badge variant="neutral" size="sm">物流待补</Badge>
                          )}
                          {product.fieldSources.afterSales === 'placeholder' && (
                            <Badge variant="neutral" size="sm">售后待补</Badge>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveProduct(product.id)}
                        className="p-2 text-neutral-400 hover:text-danger-500 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>导入统计</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">商品总数</span>
                <span className="text-2xl font-bold text-neutral-900">{importedProducts.length}</span>
              </div>
              <div className="h-px bg-neutral-100" />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success-500" />
                  <span className="text-sm text-neutral-600">链接格式正确</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success-500" />
                  <span className="text-sm text-neutral-600">平台规则已就绪</span>
                </div>
                <div className="flex items-center gap-2">
                  {importedProducts.length > 0 ? (
                    <CheckCircle2 className="w-4 h-4 text-success-500" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-warning-500" />
                  )}
                  <span className="text-sm text-neutral-600">
                    {importedProducts.length > 0 ? '商品导入完成' : '尚未导入商品'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>操作提示</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-neutral-600">
              <p>1. 输入任务名称以便后续查找</p>
              <p>2. 选择正确的平台和类目，系统将应用对应的检查规则</p>
              <p>3. 导入商品后可在下一步调整检查规则</p>
              <p>4. 支持批量导入，每次最多1000件商品</p>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Button
              className="w-full"
              onClick={handleSaveAndContinue}
              disabled={!taskName.trim() || !category}
            >
              下一步：选择规则
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => navigate('/tasks')}
            >
              取消
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
