import * as XLSX from 'xlsx';
import type { Product, CheckResult, Task, ExportConfig } from '@/types';
import { DIMENSION_NAMES, PLATFORM_NAMES } from '@/data/defaultRules';
import { formatDate, getSeverityLabel } from '@/lib/utils';

export interface ImportedProduct {
  url: string;
  title?: string;
  sku?: string;
  price?: number;
  stock?: number;
  mainImageCount?: number;
  detailImageCount?: number;
  specs?: string;
  logistics?: string;
  afterSales?: string;
  promotions?: string;
  category?: string;
}

export function parseExcelFile(file: File): Promise<ImportedProduct[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const products: ImportedProduct[] = jsonData.map((row, index) => ({
          url: row['商品链接'] || row['链接'] || row['url'] || row['URL'] || '',
          title: row['商品标题'] || row['标题'] || row['title'] || row['Title'],
          sku: row['SKU'] || row['sku'] || row['商品编码'],
          price: row['价格'] || row['price'] || row['Price'],
          stock: row['库存'] || row['stock'] || row['Stock'],
          mainImageCount: row['主图数量'] || row['主图张数'] || row['mainImageCount'],
          detailImageCount: row['详情图数量'] || row['详情图张数'] || row['detailImageCount'],
          specs: row['规格'] || row['商品规格'] || row['specs'],
          logistics: row['物流'] || row['物流承诺'] || row['logistics'],
          afterSales: row['售后'] || row['售后说明'] || row['afterSales'],
          promotions: row['优惠'] || row['促销信息'] || row['promotions'],
          category: row['类目'] || row['商品类目'] || row['category'],
        })).filter(p => p.url);

        resolve(products);
      } catch (error) {
        reject(new Error('Excel文件解析失败，请检查格式'));
      }
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsArrayBuffer(file);
  });
}

export function parseUrls(text: string): ImportedProduct[] {
  const urlRegex = /(https?:\/\/[^\s，。、,;；]+)/g;
  const urls = text.match(urlRegex) || [];
  
  return urls.map(url => ({ url }));
}

export function exportToExcel(
  task: Task,
  config: ExportConfig
): void {
  const { products, results, rules } = task;
  const { includeResolved, includeSuggestions, groupBy } = config;

  let filteredResults = results;
  if (!includeResolved) {
    filteredResults = results.filter(r => r.status !== 'resolved');
  }

  let exportData: any[] = [];

  if (groupBy === 'product') {
    exportData = products.map(product => {
      const productResults = filteredResults.filter(r => r.productId === product.id);
      const issues = productResults.filter(r => r.severity !== 'pass');
      
      return {
        '商品标题': product.title,
        '商品链接': product.url,
        '平台': PLATFORM_NAMES[product.platform],
        '类目': product.category,
        '价格': `¥${product.price.min}-¥${product.price.max}`,
        '库存': product.stock,
        '问题数量': issues.length,
        '严重问题': issues.filter(r => r.severity === 'critical').length,
        '警告问题': issues.filter(r => r.severity === 'warning').length,
        '提示问题': issues.filter(r => r.severity === 'info').length,
        '问题详情': issues.map(r => `[${getSeverityLabel(r.severity)}] ${DIMENSION_NAMES[r.dimension]}: ${r.message}`).join('\n'),
        ...(includeSuggestions ? { '整改建议': issues.map(r => r.suggestion).join('\n') } : {}),
      };
    });
  } else if (groupBy === 'severity') {
    const severityOrder = ['critical', 'warning', 'info', 'pass'];
    exportData = severityOrder.map(severity => {
      const severityResults = filteredResults.filter(r => r.severity === severity);
      return severityResults.map(result => {
        const product = products.find(p => p.id === result.productId);
        return {
          '严重程度': getSeverityLabel(result.severity as any),
          '检查维度': DIMENSION_NAMES[result.dimension],
          '商品标题': product?.title || '',
          '商品链接': product?.url || '',
          '问题描述': result.message,
          ...(includeSuggestions ? { '整改建议': result.suggestion } : {}),
          '状态': result.status,
          '检测时间': formatDate(result.createdAt),
        };
      });
    }).flat();
  } else {
    const dimensions = rules.map(r => r.key);
    exportData = dimensions.map(dimension => {
      const dimensionResults = filteredResults.filter(r => r.dimension === dimension);
      return dimensionResults.map(result => {
        const product = products.find(p => p.id === result.productId);
        return {
          '检查维度': DIMENSION_NAMES[dimension],
          '严重程度': getSeverityLabel(result.severity),
          '商品标题': product?.title || '',
          '商品链接': product?.url || '',
          '问题描述': result.message,
          ...(includeSuggestions ? { '整改建议': result.suggestion } : {}),
          '实际值': result.actualValue || '',
          '期望值': result.expectedValue || '',
          '状态': result.status,
        };
      });
    }).flat();
  }

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '检查结果');

  const summarySheet = XLSX.utils.json_to_sheet([
    { '项目': '任务名称', '值': task.name },
    { '项目': '创建时间', '值': formatDate(task.createdAt) },
    { '项目': '平台', '值': PLATFORM_NAMES[task.platform] },
    { '项目': '类目', '值': task.category },
    { '项目': '商品数量', '值': products.length },
    { '项目': '检查规则数量', '值': rules.filter(r => r.enabled).length },
    { '项目': '总问题数', '值': filteredResults.filter(r => r.severity !== 'pass').length },
    { '项目': '严重问题', '值': filteredResults.filter(r => r.severity === 'critical').length },
    { '项目': '警告问题', '值': filteredResults.filter(r => r.severity === 'warning').length },
    { '项目': '提示问题', '值': filteredResults.filter(r => r.severity === 'info').length },
    { '项目': '已处理', '值': filteredResults.filter(r => r.status === 'resolved').length },
    { '项目': '待处理', '值': filteredResults.filter(r => r.status === 'pending' || r.status === 'confirmed').length },
  ]);
  XLSX.utils.book_append_sheet(workbook, summarySheet, '统计概览');

  worksheet['!cols'] = exportData[0] ? Object.keys(exportData[0]).map(() => ({ wch: 20 })) : [];
  summarySheet['!cols'] = [{ wch: 15 }, { wch: 50 }];

  XLSX.writeFile(workbook, `${task.name}_检查报告_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportToCSV(
  task: Task,
  config: ExportConfig
): void {
  const { products, results } = task;
  const { includeResolved } = config;

  let filteredResults = results;
  if (!includeResolved) {
    filteredResults = results.filter(r => r.status !== 'resolved');
  }

  const exportData = filteredResults.map(result => {
    const product = products.find(p => p.id === result.productId);
    return {
      '商品标题': product?.title || '',
      '商品链接': product?.url || '',
      '检查维度': DIMENSION_NAMES[result.dimension],
      '严重程度': getSeverityLabel(result.severity),
      '问题描述': result.message.replace(/\n/g, ' '),
      '整改建议': result.suggestion.replace(/\n/g, ' '),
      '状态': result.status,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '检查结果');
  XLSX.writeFile(workbook, `${task.name}_检查报告_${new Date().toISOString().split('T')[0]}.csv`);
}
