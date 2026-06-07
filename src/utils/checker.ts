import type { Product, CheckRule, CheckResult, Severity } from '@/types';
import { generateId } from '@/lib/utils';
import { checkForbiddenWords } from '@/data/forbiddenWords';
import { calculateSimilarity } from '@/lib/utils';

function isPlaceholder(product: Product, field: keyof Product['fieldSources']): boolean {
  return product.fieldSources?.[field] === 'placeholder';
}

function createPlaceholderResult(
  product: Product,
  rule: CheckRule,
  fieldName: string,
  suggestion: string
): CheckResult {
  return {
    id: generateId(),
    productId: product.id,
    dimension: rule.key,
    severity: 'info',
    status: 'pending',
    createdAt: new Date().toISOString(),
    message: `${fieldName}尚未填写，请上传表格或手动补充信息`,
    suggestion,
    actualValue: '未填写',
    expectedValue: '请补充完整信息',
  };
}

export class ProductChecker {
  private product: Product;
  private rules: CheckRule[];
  private allProducts: Product[];

  constructor(product: Product, rules: CheckRule[], allProducts: Product[]) {
    this.product = product;
    this.rules = rules.filter(r => r.enabled && r.platform.includes(product.platform));
    this.allProducts = allProducts;
  }

  async checkAll(): Promise<CheckResult[]> {
    const results: CheckResult[] = [];

    for (const rule of this.rules) {
      const result = await this.checkByRule(rule);
      if (result) {
        results.push(result);
      }
    }

    return results;
  }

  private async checkByRule(rule: CheckRule): Promise<CheckResult | null> {
    switch (rule.key) {
      case 'title_length':
        return this.checkTitleLength(rule);
      case 'forbidden_words':
        return this.checkForbiddenWords(rule);
      case 'main_image_count':
        return this.checkMainImageCount(rule);
      case 'detail_image_missing':
        return this.checkDetailImages(rule);
      case 'price_range':
        return this.checkPriceRange(rule);
      case 'stock_status':
        return this.checkStockStatus(rule);
      case 'spec_integrity':
        return this.checkSpecIntegrity(rule);
      case 'logistics_commitment':
        return this.checkLogistics(rule);
      case 'after_sales':
        return this.checkAfterSales(rule);
      case 'promotion_consistency':
        return this.checkPromotionConsistency(rule);
      case 'duplicate_risk':
        return this.checkDuplicateRisk(rule);
      default:
        return null;
    }
  }

  private checkTitleLength(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'title')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '商品标题',
        '请在表格中补充「商品标题」列，或手动编辑商品信息填写标题'
      );
    }

    const { minTitleLength = 20, maxTitleLength = 60 } = rule.threshold || {};
    const length = this.product.title.length;
    const isPass = length >= minTitleLength && length <= maxTitleLength;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? `标题长度${length}字，符合要求（${minTitleLength}-${maxTitleLength}字）`
        : length < minTitleLength
        ? `标题过短，当前${length}字，建议不少于${minTitleLength}字`
        : `标题过长，当前${length}字，建议不超过${maxTitleLength}字`,
      suggestion: isPass
        ? '保持现有标题长度'
        : length < minTitleLength
        ? `建议补充关键词，将标题扩充至${minTitleLength}-${maxTitleLength}字，提升搜索曝光`
        : `建议精简标题，保留核心关键词，控制在${maxTitleLength}字以内`,
      actualValue: `${length}字`,
      expectedValue: `${minTitleLength}-${maxTitleLength}字`,
    };
  }

  private checkForbiddenWords(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'title') && 
        isPlaceholder(this.product, 'afterSales') && 
        isPlaceholder(this.product, 'logistics')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '文本内容',
        '请补充商品标题、售后说明、物流承诺等信息后，才能进行违禁词检测'
      );
    }

    const textToCheck = `${this.product.title} ${this.product.afterSales} ${this.product.logistics}`;
    const matchedWords = checkForbiddenWords(textToCheck, this.product.platform);
    const isPass = matchedWords.length === 0;
    const severity: Severity = isPass
      ? 'pass'
      : (matchedWords.some(w => w.severity === 'critical') ? 'critical' : rule.severity);

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? '未检测到违禁词'
        : `检测到${matchedWords.length}个违禁词：${matchedWords.map(w => w.word).join('、')}`,
      suggestion: isPass
        ? '继续保持'
        : `请立即修改或删除以下违禁词：${matchedWords.map(w => `「${w.word}」(${w.category})`).join('、')}，避免平台处罚`,
      matchedWords: matchedWords.map(w => w.word),
      position: matchedWords.length > 0 ? '标题/详情/售后说明' : undefined,
      actualValue: matchedWords.length > 0 ? matchedWords.map(w => w.word).join(', ') : '无',
      expectedValue: '无违禁词',
    };
  }

  private checkMainImageCount(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'mainImages')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '主图数量',
        '请在表格中补充「主图数量」列，或手动编辑商品信息填写主图张数'
      );
    }

    const { minMainImages = 5 } = rule.threshold || {};
    const count = this.product.mainImages.length;
    const isPass = count >= minMainImages;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? `主图数量${count}张，符合要求`
        : `主图数量不足，当前${count}张，建议至少${minMainImages}张`,
      suggestion: isPass
        ? '主图数量充足，继续保持'
        : `建议补充主图至${minMainImages}张以上，包括：正面图、侧面图、细节图、场景图、包装图等`,
      actualValue: `${count}张`,
      expectedValue: `≥${minMainImages}张`,
    };
  }

  private checkDetailImages(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'detailImages')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '详情图数量',
        '请在表格中补充「详情图数量」列，或手动编辑商品信息填写详情图张数'
      );
    }

    const count = this.product.detailImages.length;
    const isPass = count >= 3;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? `详情图共${count}张，内容完整`
        : `详情图可能不完整，当前${count}张`,
      suggestion: isPass
        ? '详情页图片完整'
        : '建议检查详情页是否包含：产品参数、细节展示、使用说明、对比图、品牌介绍等内容',
      actualValue: `${count}张`,
      expectedValue: '≥3张且包含核心信息',
    };
  }

  private checkPriceRange(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'price')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '商品价格',
        '请在表格中补充「价格」列，或手动编辑商品信息填写价格'
      );
    }

    const { maxPriceRatio = 3 } = rule.threshold || {};
    const { min, max } = this.product.price;
    const ratio = max / min;
    const isPass = ratio <= maxPriceRatio || min === max;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? `价格区间¥${min}-¥${max}合理`
        : `价格区间过大，最低价¥${min}，最高价¥${max}，相差${ratio.toFixed(1)}倍`,
      suggestion: isPass
        ? '价格区间合理'
        : `建议检查价格设置是否正确，不同规格价差建议控制在${maxPriceRatio}倍以内，避免系统判定为价格异常`,
      actualValue: `¥${min}-¥${max} (${ratio.toFixed(1)}倍)`,
      expectedValue: `≤${maxPriceRatio}倍差价`,
    };
  }

  private checkStockStatus(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'stock')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '商品库存',
        '请在表格中补充「库存」列，或手动编辑商品信息填写库存数量'
      );
    }

    const { minStock = 10 } = rule.threshold || {};
    const stock = this.product.stock;
    const isPass = stock >= minStock;
    const severity: Severity = isPass ? 'pass' : (stock === 0 ? 'critical' : rule.severity);

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: stock === 0
        ? '库存为0，商品已下架'
        : isPass
        ? `库存${stock}件充足`
        : `库存偏低，当前${stock}件，建议补充`,
      suggestion: stock === 0
        ? '请及时补货或调整库存设置，避免影响销售'
        : isPass
        ? '库存充足，继续保持'
        : `建议将库存补充至${minStock}件以上，或设置库存预警`,
      actualValue: `${stock}件`,
      expectedValue: `≥${minStock}件`,
    };
  }

  private checkSpecIntegrity(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'specs')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '商品规格',
        '请在表格中补充「规格」列（格式：颜色:红色,尺寸:M），或手动编辑商品信息填写规格'
      );
    }

    const { requiredSpecs = ['颜色', '尺寸'] } = rule.threshold || {};
    const specNames = this.product.specs.map(s => s.name);
    const missingSpecs = requiredSpecs.filter(s => !specNames.includes(s));
    const isPass = missingSpecs.length === 0;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? '规格信息完整'
        : `缺少必要规格：${missingSpecs.join('、')}`,
      suggestion: isPass
        ? '规格信息完整，继续保持'
        : `请补充以下规格信息：${missingSpecs.join('、')}，提升用户购买决策效率`,
      actualValue: specNames.length > 0 ? specNames.join('、') : '无规格',
      expectedValue: `包含${requiredSpecs.join('、')}`,
    };
  }

  private checkLogistics(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'logistics')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '物流承诺',
        '请在表格中补充「物流」列，或手动编辑商品信息填写物流承诺'
      );
    }

    const { requiredLogistics = ['发货时间', '运费', '配送方式'] } = rule.threshold || {};
    const logisticsText = this.product.logistics;
    const missingItems = requiredLogistics.filter(item => !logisticsText.includes(item));
    const isPass = missingItems.length === 0;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? '物流承诺信息完整'
        : `物流信息缺少：${missingItems.join('、')}`,
      suggestion: isPass
        ? '物流信息完整，继续保持'
        : `请补充以下物流信息：${missingItems.join('、')}，让买家放心购买`,
      actualValue: logisticsText || '未填写',
      expectedValue: `包含${requiredLogistics.join('、')}`,
    };
  }

  private checkAfterSales(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'afterSales')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '售后说明',
        '请在表格中补充「售后」列，或手动编辑商品信息填写售后说明'
      );
    }

    const { requiredAfterSales = ['退换货政策', '保修期限', '售后联系方式'] } = rule.threshold || {};
    const afterSalesText = this.product.afterSales;
    const missingItems = requiredAfterSales.filter(item => !afterSalesText.includes(item));
    const isPass = missingItems.length === 0;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? '售后说明信息完整'
        : `售后说明缺少：${missingItems.join('、')}`,
      suggestion: isPass
        ? '售后说明完整，继续保持'
        : `请补充以下售后信息：${missingItems.join('、')}，保障消费者权益，降低售后纠纷`,
      actualValue: afterSalesText || '未填写',
      expectedValue: `包含${requiredAfterSales.join('、')}`,
    };
  }

  private checkPromotionConsistency(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'promotions') || isPlaceholder(this.product, 'title')) {
      const missingFields = [];
      if (isPlaceholder(this.product, 'title')) missingFields.push('商品标题');
      if (isPlaceholder(this.product, 'promotions')) missingFields.push('优惠信息');
      
      return createPlaceholderResult(
        this.product,
        rule,
        '优惠信息',
        `请补充${missingFields.join('和')}后，才能进行优惠一致性检查`
      );
    }

    const { title, promotions } = this.product;
    const promotionTexts = promotions.map(p => `${p.name}:${p.value}`).join(' ');
    
    const priceRegex = /(\d+)元|(\d+\.?\d*)块|￥(\d+\.?\d*)|¥(\d+\.?\d*)/g;
    const titlePrices = title.match(priceRegex) || [];
    const promotionPrices = promotionTexts.match(priceRegex) || [];
    
    const titleHasPromotion = /满减|优惠|折扣|买赠|包邮|特价|促销/.test(title);
    const hasPromotions = promotions.length > 0;
    
    const isInconsistent = titleHasPromotion && !hasPromotions;
    const isPass = !isInconsistent;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? '优惠信息一致'
        : '标题提到优惠但未设置实际促销活动',
      suggestion: isPass
        ? '优惠信息一致，继续保持'
        : '请检查促销设置：标题中提到的优惠需要在营销活动中实际设置，避免误导消费者',
      actualValue: titleHasPromotion ? '标题有优惠描述' : '标题无优惠描述',
      expectedValue: '标题与实际促销一致',
    };
  }

  private checkDuplicateRisk(rule: CheckRule): CheckResult {
    if (isPlaceholder(this.product, 'title')) {
      return createPlaceholderResult(
        this.product,
        rule,
        '商品标题',
        '请补充商品标题后，才能进行重复商品风险检测'
      );
    }

    const { duplicateTitleSimilarity = 0.8 } = rule.threshold || {};
    const similarProducts = this.allProducts.filter(p => {
      if (p.id === this.product.id) return false;
      if (isPlaceholder(p, 'title')) return false;
      const similarity = calculateSimilarity(this.product.title, p.title);
      return similarity >= duplicateTitleSimilarity;
    });

    const isPass = similarProducts.length === 0;
    const severity: Severity = isPass ? 'pass' : rule.severity;

    return {
      id: generateId(),
      productId: this.product.id,
      dimension: rule.key,
      severity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      message: isPass
        ? '未检测到重复商品风险'
        : `检测到${similarProducts.length}个相似商品，存在重复铺货风险`,
      suggestion: isPass
        ? '无重复风险，继续保持'
        : `建议检查以下商品是否为重复铺货：${similarProducts.map(p => p.title.substring(0, 20) + '...').join('、')}，合并或差异化处理`,
      actualValue: similarProducts.length > 0 ? `相似商品: ${similarProducts.length}个` : '无',
      expectedValue: `相似度<${duplicateTitleSimilarity * 100}%`,
    };
  }
}

export async function checkAllProducts(
  products: Product[],
  rules: CheckRule[],
  onProgress?: (processed: number, total: number) => void
): Promise<CheckResult[]> {
  const allResults: CheckResult[] = [];

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    const checker = new ProductChecker(product, rules, products);
    const results = await checker.checkAll();
    allResults.push(...results);

    if (onProgress) {
      onProgress(i + 1, products.length);
    }

    await new Promise(resolve => setTimeout(resolve, 50));
  }

  return allResults;
}
