import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Severity, ResultStatus, TaskStatus, Product, Platform, ProductFieldSources, FieldSource, Spec, Promotion, Task } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatNumber(num: number): string {
  return num.toLocaleString('zh-CN');
}

export function formatPrice(price: number): string {
  return `¥${price.toFixed(2)}`;
}

export function getSeverityColor(severity: Severity): string {
  switch (severity) {
    case 'critical':
      return 'text-danger-600';
    case 'warning':
      return 'text-warning-600';
    case 'info':
      return 'text-info-600';
    case 'pass':
      return 'text-success-600';
    default:
      return 'text-neutral-600';
  }
}

export function getSeverityBgColor(severity: Severity): string {
  switch (severity) {
    case 'critical':
      return 'bg-danger-50';
    case 'warning':
      return 'bg-warning-50';
    case 'info':
      return 'bg-info-50';
    case 'pass':
      return 'bg-success-50';
    default:
      return 'bg-neutral-50';
  }
}

export function getSeverityBadgeClass(severity: Severity): string {
  switch (severity) {
    case 'critical':
      return 'badge-critical';
    case 'warning':
      return 'badge-warning';
    case 'info':
      return 'badge-info';
    case 'pass':
      return 'badge-success';
    default:
      return 'badge-neutral';
  }
}

export function getSeverityLabel(severity: Severity): string {
  switch (severity) {
    case 'critical':
      return '严重';
    case 'warning':
      return '警告';
    case 'info':
      return '提示';
    case 'pass':
      return '通过';
    default:
      return '未知';
  }
}

export function getStatusLabel(status: ResultStatus): string {
  switch (status) {
    case 'pending':
      return '待处理';
    case 'confirmed':
      return '已确认';
    case 'resolved':
      return '已解决';
    case 'ignored':
      return '已忽略';
    default:
      return '未知';
  }
}

export function getStatusBadgeClass(status: ResultStatus): string {
  switch (status) {
    case 'pending':
      return 'bg-warning-100 text-warning-600';
    case 'confirmed':
      return 'bg-info-100 text-info-600';
    case 'resolved':
      return 'bg-success-100 text-success-600';
    case 'ignored':
      return 'bg-neutral-100 text-neutral-500';
    default:
      return 'badge-neutral';
  }
}

export function getTaskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 'draft':
      return '草稿';
    case 'checking':
      return '检查中';
    case 'completed':
      return '已完成';
    default:
      return '未知';
  }
}

export function getTaskStatusBadgeClass(status: TaskStatus): string {
  switch (status) {
    case 'draft':
      return 'bg-neutral-100 text-neutral-600';
    case 'checking':
      return 'bg-info-100 text-info-600';
    case 'completed':
      return 'bg-success-100 text-success-600';
    default:
      return 'badge-neutral';
  }
}

export function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  const longerLength = longer.length;
  
  if (longerLength === 0) return 1;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longerLength - editDistance) / longerLength;
}

function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) + 1;
      }
    }
  }
  
  return dp[m][n];
}

export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function highlightText(text: string, keywords: string[]): React.ReactNode[] {
  if (!keywords.length) return [text];
  
  const escapedKeywords = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escapedKeywords.join('|')})`, 'gi');
  const parts = text.split(regex);
  
  return parts.map((part, index) => {
    const isMatch = keywords.some(k => part.toLowerCase() === k.toLowerCase());
    if (isMatch) {
      return (
        <mark key={index} className="bg-danger-100 text-danger-700 px-0.5 rounded font-medium">
          {part}
        </mark>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function createPlaceholderFieldSources(): ProductFieldSources {
  return {
    url: 'placeholder',
    platform: 'placeholder',
    title: 'placeholder',
    category: 'placeholder',
    mainImages: 'placeholder',
    detailImages: 'placeholder',
    price: 'placeholder',
    stock: 'placeholder',
    specs: 'placeholder',
    logistics: 'placeholder',
    afterSales: 'placeholder',
    promotions: 'placeholder',
    sku: 'placeholder',
  };
}

export function createPlaceholderProduct(
  platform: Platform,
  url: string,
  category: string,
  title?: string
): Product {
  const sources = createPlaceholderFieldSources();
  sources.platform = 'real';
  sources.url = 'real';
  sources.category = 'real';

  if (title) {
    sources.title = 'real';
  }

  return {
    id: generateId(),
    url,
    title: title || '待补充商品标题',
    category,
    platform,
    mainImages: [],
    detailImages: [],
    price: { min: 0, max: 0 },
    stock: 0,
    specs: [],
    logistics: '',
    afterSales: '',
    promotions: [],
    sku: undefined,
    createdAt: new Date().toISOString(),
    fieldSources: sources,
  };
}

export function parseSpecsString(specsStr?: string): Spec[] {
  if (!specsStr) return [];
  try {
    const pairs = specsStr.split(/[，,；;]/).filter(Boolean);
    return pairs.map(pair => {
      const [name, value] = pair.split(/[:：=]/).map(s => s.trim());
      return { name: name || '规格', value: value || '' };
    });
  } catch {
    return [];
  }
}

export function parsePromotionsString(promotionsStr?: string): Promotion[] {
  if (!promotionsStr) return [];
  try {
    const items = promotionsStr.split(/[，,；;]/).filter(Boolean);
    return items.map((item, index) => ({
      type: 'discount' as const,
      name: `促销${index + 1}`,
      value: item.trim(),
    }));
  } catch {
    return [];
  }
}

export function encodeShareData(data: unknown): string {
  try {
    const jsonStr = JSON.stringify(data);
    const utf8Str = unescape(encodeURIComponent(jsonStr));
    const base64 = btoa(utf8Str);
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  } catch (error) {
    console.error('Failed to encode share data:', error);
    return '';
  }
}

export function decodeShareData(encoded: string): unknown | null {
  try {
    let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    const utf8Str = atob(base64);
    const jsonStr = decodeURIComponent(escape(utf8Str));
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error('Failed to decode share data:', error);
    return null;
  }
}

export function createShareTaskData(task: Task): Partial<Task> {
  return {
    id: task.id,
    name: task.name,
    platform: task.platform,
    category: task.category,
    products: task.products.map(p => ({
      id: p.id,
      url: p.url,
      title: p.title,
      category: p.category,
      platform: p.platform,
      mainImages: p.mainImages.slice(0, 1),
      detailImages: [],
      price: p.price,
      stock: p.stock,
      specs: [],
      logistics: '',
      afterSales: '',
      promotions: [],
      fieldSources: p.fieldSources,
      createdAt: p.createdAt,
      sku: p.sku,
    })),
    results: task.results,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    status: task.status,
    assignee: task.assignee,
  };
}
