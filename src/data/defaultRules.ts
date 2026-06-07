import type { CheckRule, Platform } from '@/types';

const ALL_PLATFORMS: Platform[] = ['taobao', 'jd', 'pdd', 'douyin'];

export const DEFAULT_RULES: CheckRule[] = [
  {
    id: 'rule-title-length',
    name: '标题长度检查',
    key: 'title_length',
    severity: 'warning',
    enabled: true,
    threshold: {
      minTitleLength: 20,
      maxTitleLength: 60,
    },
    platform: ALL_PLATFORMS,
    description: '确保商品标题长度在平台推荐范围内，包含足够的关键词',
  },
  {
    id: 'rule-forbidden-words',
    name: '违禁词检测',
    key: 'forbidden_words',
    severity: 'critical',
    enabled: true,
    platform: ALL_PLATFORMS,
    description: '检测标题、详情中的违禁词、极限词、医疗宣称等违规内容',
  },
  {
    id: 'rule-main-image-count',
    name: '主图数量检查',
    key: 'main_image_count',
    severity: 'warning',
    enabled: true,
    threshold: {
      minMainImages: 5,
    },
    platform: ALL_PLATFORMS,
    description: '确保主图数量达到平台推荐标准，提升商品展示效果',
  },
  {
    id: 'rule-detail-image-missing',
    name: '详情图完整性检查',
    key: 'detail_image_missing',
    severity: 'warning',
    enabled: true,
    platform: ALL_PLATFORMS,
    description: '检查详情页图片是否完整，包含必要的产品信息展示',
  },
  {
    id: 'rule-price-range',
    name: '价格区间合理性检查',
    key: 'price_range',
    severity: 'warning',
    enabled: true,
    threshold: {
      maxPriceRatio: 3,
    },
    platform: ALL_PLATFORMS,
    description: '检查同一商品不同规格价格差异是否过大，避免价格异常',
  },
  {
    id: 'rule-stock-status',
    name: '库存状态检查',
    key: 'stock_status',
    severity: 'warning',
    enabled: true,
    threshold: {
      minStock: 10,
    },
    platform: ALL_PLATFORMS,
    description: '检查库存是否过低或为0，避免超卖风险',
  },
  {
    id: 'rule-spec-integrity',
    name: '规格完整性检查',
    key: 'spec_integrity',
    severity: 'warning',
    enabled: true,
    threshold: {
      requiredSpecs: ['颜色', '尺寸'],
    },
    platform: ALL_PLATFORMS,
    description: '检查商品规格是否完整，包含必要的规格属性',
  },
  {
    id: 'rule-logistics-commitment',
    name: '物流承诺检查',
    key: 'logistics_commitment',
    severity: 'info',
    enabled: true,
    threshold: {
      requiredLogistics: ['发货时间', '运费', '配送方式'],
    },
    platform: ALL_PLATFORMS,
    description: '检查物流信息是否完整，包含发货时间、运费等承诺信息',
  },
  {
    id: 'rule-after-sales',
    name: '售后说明检查',
    key: 'after_sales',
    severity: 'warning',
    enabled: true,
    threshold: {
      requiredAfterSales: ['退换货政策', '保修期限', '售后联系方式'],
    },
    platform: ALL_PLATFORMS,
    description: '检查售后服务说明是否完整，保障消费者权益',
  },
  {
    id: 'rule-promotion-consistency',
    name: '优惠信息一致性检查',
    key: 'promotion_consistency',
    severity: 'warning',
    enabled: true,
    platform: ALL_PLATFORMS,
    description: '检查标题、详情、促销区的优惠信息是否一致，避免误导消费者',
  },
  {
    id: 'rule-duplicate-risk',
    name: '重复商品风险检测',
    key: 'duplicate_risk',
    severity: 'info',
    enabled: true,
    threshold: {
      duplicateTitleSimilarity: 0.8,
    },
    platform: ALL_PLATFORMS,
    description: '检测是否存在重复铺货风险，避免平台处罚',
  },
];

export const PLATFORM_CATEGORIES: Record<Platform, { id: string; name: string }[]> = {
  taobao: [
    { id: 'tb-clothing', name: '服装服饰' },
    { id: 'tb-electronics', name: '数码家电' },
    { id: 'tb-beauty', name: '美妆个护' },
    { id: 'tb-food', name: '食品生鲜' },
    { id: 'tb-home', name: '家居家装' },
    { id: 'tb-mother', name: '母婴玩具' },
    { id: 'tb-sports', name: '运动户外' },
    { id: 'tb-book', name: '图书音像' },
  ],
  jd: [
    { id: 'jd-clothing', name: '服装鞋帽' },
    { id: 'jd-electronics', name: '手机数码' },
    { id: 'jd-home', name: '家用电器' },
    { id: 'jd-beauty', name: '美妆护肤' },
    { id: 'jd-food', name: '食品饮料' },
    { id: 'jd-mother', name: '母婴用品' },
    { id: 'jd-home-garden', name: '家居家装' },
    { id: 'jd-sports', name: '运动户外' },
  ],
  pdd: [
    { id: 'pdd-clothing', name: '服装' },
    { id: 'pdd-electronics', name: '数码' },
    { id: 'pdd-home', name: '家居' },
    { id: 'pdd-food', name: '美食' },
    { id: 'pdd-beauty', name: '美妆' },
    { id: 'pdd-mother', name: '母婴' },
    { id: 'pdd-sports', name: '运动' },
    { id: 'pdd-general', name: '百货' },
  ],
  douyin: [
    { id: 'dy-fashion', name: '服饰鞋包' },
    { id: 'dy-beauty', name: '美妆个护' },
    { id: 'dy-food', name: '食品饮料' },
    { id: 'dy-home', name: '家居生活' },
    { id: 'dy-electronics', name: '数码家电' },
    { id: 'dy-mother', name: '母婴亲子' },
    { id: 'dy-sports', name: '运动户外' },
    { id: 'dy-jewelry', name: '珠宝首饰' },
  ],
};

export const PLATFORM_NAMES: Record<Platform, string> = {
  taobao: '淘宝',
  jd: '京东',
  pdd: '拼多多',
  douyin: '抖音电商',
};

export const DIMENSION_NAMES: Record<string, string> = {
  title_length: '标题长度',
  forbidden_words: '违禁词检测',
  main_image_count: '主图数量',
  detail_image_missing: '详情图完整性',
  price_range: '价格区间',
  stock_status: '库存状态',
  spec_integrity: '规格完整性',
  logistics_commitment: '物流承诺',
  after_sales: '售后说明',
  promotion_consistency: '优惠一致性',
  duplicate_risk: '重复商品风险',
};

export const getRulesByPlatform = (platform: Platform): CheckRule[] => {
  return DEFAULT_RULES.map(rule => ({
    ...rule,
    enabled: rule.platform.includes(platform),
  }));
};
