export type Platform = 'taobao' | 'jd' | 'pdd' | 'douyin';

export type CheckDimension =
  | 'title_length'
  | 'forbidden_words'
  | 'main_image_count'
  | 'detail_image_missing'
  | 'price_range'
  | 'stock_status'
  | 'spec_integrity'
  | 'logistics_commitment'
  | 'after_sales'
  | 'promotion_consistency'
  | 'duplicate_risk';

export type Severity = 'critical' | 'warning' | 'info' | 'pass';

export type ResultStatus = 'pending' | 'confirmed' | 'resolved' | 'ignored';

export type TaskStatus = 'draft' | 'checking' | 'completed';

export interface Spec {
  name: string;
  value: string;
  price?: number;
  stock?: number;
}

export interface Promotion {
  type: 'discount' | 'coupon' | 'bundle' | 'gift';
  name: string;
  value: string;
  condition?: string;
  startTime?: string;
  endTime?: string;
}

export type FieldSource = 'real' | 'placeholder' | 'mock';

export interface ProductFieldSources {
  url: FieldSource;
  platform: FieldSource;
  title: FieldSource;
  category: FieldSource;
  mainImages: FieldSource;
  detailImages: FieldSource;
  price: FieldSource;
  stock: FieldSource;
  specs: FieldSource;
  logistics: FieldSource;
  afterSales: FieldSource;
  promotions: FieldSource;
  sku: FieldSource;
}

export interface Product {
  id: string;
  url: string;
  title: string;
  category: string;
  platform: Platform;
  mainImages: string[];
  detailImages: string[];
  price: { min: number; max: number };
  stock: number;
  specs: Spec[];
  logistics: string;
  afterSales: string;
  promotions: Promotion[];
  sku?: string;
  createdAt?: string;
  fieldSources: ProductFieldSources;
}

export interface CheckRule {
  id: string;
  name: string;
  key: CheckDimension;
  severity: Exclude<Severity, 'pass'>;
  enabled: boolean;
  threshold?: {
    minTitleLength?: number;
    maxTitleLength?: number;
    minMainImages?: number;
    maxPriceRatio?: number;
    minStock?: number;
    requiredSpecs?: string[];
    requiredLogistics?: string[];
    requiredAfterSales?: string[];
    duplicateTitleSimilarity?: number;
  };
  platform: Platform[];
  description?: string;
}

export interface CheckResult {
  id: string;
  productId: string;
  dimension: CheckDimension;
  severity: Severity;
  message: string;
  suggestion: string;
  position?: string;
  status: ResultStatus;
  createdAt: string;
  matchedWords?: string[];
  actualValue?: string;
  expectedValue?: string;
}

export interface Task {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  status: TaskStatus;
  platform: Platform;
  category: string;
  products: Product[];
  rules: CheckRule[];
  results: CheckResult[];
  assignee?: string;
  progress: number;
}

export interface TaskStats {
  total: number;
  critical: number;
  warning: number;
  info: number;
  pass: number;
  resolved: number;
  pending: number;
}

export interface ExportConfig {
  format: 'pdf' | 'excel' | 'csv';
  includeResolved: boolean;
  includeSuggestions: boolean;
  groupBy: 'product' | 'severity' | 'dimension';
  template?: string;
}

export interface ShareLink {
  id: string;
  taskId: string;
  url: string;
  expiresAt: string;
  assignee?: string;
  note?: string;
  encodedData?: string;
}

export interface ForbiddenWord {
  word: string;
  category: string;
  severity: Exclude<Severity, 'pass'>;
  platforms: Platform[];
}

export interface CategoryRule {
  id: string;
  name: string;
  platform: Platform;
  requiredSpecs: string[];
  titleGuidelines: string;
  imageRequirements: string;
}
