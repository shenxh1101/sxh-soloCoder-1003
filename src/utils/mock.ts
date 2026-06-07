import type { Product, Task, CheckRule, Platform, ProductFieldSources } from '@/types';
import { generateId, createPlaceholderFieldSources } from '@/lib/utils';
import { DEFAULT_RULES, PLATFORM_CATEGORIES } from '@/data/defaultRules';

function createMockFieldSources(): ProductFieldSources {
  return {
    url: 'mock',
    platform: 'mock',
    title: 'mock',
    category: 'mock',
    mainImages: 'mock',
    detailImages: 'mock',
    price: 'mock',
    stock: 'mock',
    specs: 'mock',
    logistics: 'mock',
    afterSales: 'mock',
    promotions: 'mock',
    sku: 'mock',
  };
}

const PRODUCT_TITLES = [
  '夏季新款纯棉短袖T恤男士宽松休闲上衣',
  '2024春季新款连衣裙女装韩版修身显瘦中长款',
  '智能手表运动健康监测心率血氧防水多功能',
  '无线蓝牙耳机降噪长续航入耳式运动耳机',
  '家用扫地机器人全自动智能拖地吸尘器三合一',
  '儿童益智玩具积木拼装男孩女孩3-6岁早教',
  '护肤套装补水保湿控油抗皱面部护理化妆品',
  '运动鞋男款透气网面跑步鞋轻便休闲旅游鞋',
  '笔记本电脑轻薄本商务办公学生游戏本',
  '保温杯316不锈钢大容量男女便携水杯',
  '厨房刀具套装家用菜刀厨师刀水果刀组合',
  '床上四件套纯棉全棉床单被套被罩三件套',
  '宠物狗粮小型犬大型犬幼犬成犬通用型',
  '手机壳硅胶防摔全包软壳个性创意保护套',
  '收纳箱整理箱衣服棉被收纳盒大号储物箱',
  '茶叶礼盒装高档特级红茶绿茶乌龙茶送礼',
  '婴儿纸尿裤超薄透气干爽尿不湿拉拉裤',
  '汽车坐垫四季通用座套全包座椅套座垫',
  '钓鱼竿手竿超轻超硬碳素台钓竿渔具套装',
  '办公室靠垫护腰靠背垫椅子腰靠枕记忆棉',
];

const CATEGORIES = ['服装', '数码', '美妆', '食品', '家居', '母婴', '运动', '其他'];

const LOGISTICS_OPTIONS = [
  '48小时内发货，包邮，支持7天无理由退换',
  '24小时发货，运费10元，偏远地区加5元',
  '72小时内发货，满99包邮，默认圆通快递',
  '发货时间：付款后3天内，配送方式：顺丰速运',
  '支持上门自提，快递运费到付',
];

const AFTER_SALES_OPTIONS = [
  '7天无理由退换货，质保一年，售后电话：400-xxx-xxxx',
  '支持退换货政策，保修期限3个月，联系客服处理',
  '售后说明：如有质量问题请在签收后7天内联系',
  '退换货政策：不影响二次销售可退，非质量问题运费自理',
  '保修期限：终身维护，售后联系方式：在线客服',
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomBoolean(): boolean {
  return Math.random() > 0.5;
}

export function generateMockProduct(platform: Platform, index: number): Product {
  const title = PRODUCT_TITLES[index % PRODUCT_TITLES.length];
  const basePrice = randomInt(50, 500);
  const category = randomItem(PLATFORM_CATEGORIES[platform]).name;

  const hasIssues = randomBoolean();
  const mainImageCount = hasIssues && Math.random() > 0.7 ? randomInt(1, 3) : randomInt(5, 8);
  const detailImageCount = hasIssues && Math.random() > 0.8 ? randomInt(0, 2) : randomInt(5, 15);
  const stock = hasIssues && Math.random() > 0.7 ? randomInt(0, 9) : randomInt(50, 500);

  const titleWithIssues = hasIssues && Math.random() > 0.5
    ? (Math.random() > 0.5 ? title + ' 最好的质量 全网最低' : title.substring(0, randomInt(5, 15)))
    : title;

  const priceRatio = hasIssues && Math.random() > 0.8 ? randomInt(3, 10) : randomInt(1, 2);

  return {
    id: generateId(),
    url: `https://item.${platform}.com/item${randomInt(100000, 999999)}.htm`,
    title: titleWithIssues,
    category,
    platform,
    mainImages: Array(mainImageCount).fill(0).map((_, i) =>
      `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(`${category} product image ${i + 1}`)}&image_size=square`
    ),
    detailImages: Array(detailImageCount).fill(0).map((_, i) =>
      `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(`${category} detail image ${i + 1}`)}&image_size=portrait_4_3`
    ),
    price: {
      min: basePrice,
      max: basePrice * priceRatio,
    },
    stock,
    specs: [
      { name: '颜色', value: randomItem(['黑色', '白色', '灰色', '蓝色', '红色']) },
      ...(hasIssues && Math.random() > 0.6 ? [] : [{ name: '尺寸', value: randomItem(['S', 'M', 'L', 'XL', 'XXL']) }]),
    ],
    logistics: randomItem(LOGISTICS_OPTIONS),
    afterSales: randomItem(AFTER_SALES_OPTIONS),
    promotions: hasIssues && Math.random() > 0.7
      ? []
      : [
          {
            type: randomItem(['discount', 'coupon', 'gift'] as const),
            name: randomItem(['满减优惠', '限时折扣', '买一送一', '赠品活动']),
            value: `满${basePrice * 2}减${randomInt(10, 50)}`,
            condition: '仅限今日',
          },
        ],
    sku: `SKU${randomInt(100000, 999999)}`,
    createdAt: new Date(Date.now() - randomInt(0, 7 * 24 * 60 * 60 * 1000)).toISOString(),
    fieldSources: createMockFieldSources(),
  };
}

export function generateMockProducts(platform: Platform, count: number): Product[] {
  return Array(count).fill(0).map((_, i) => generateMockProduct(platform, i));
}

export function generateMockTask(): Task {
  const platform: Platform = randomItem(['taobao', 'jd', 'pdd', 'douyin']);
  const productCount = randomInt(5, 20);
  const products = generateMockProducts(platform, productCount);
  const category = randomItem(CATEGORIES);

  const rules: CheckRule[] = DEFAULT_RULES.map(rule => ({
    ...rule,
    enabled: randomBoolean(),
  }));

  const now = new Date();
  const createdAt = new Date(now.getTime() - randomInt(1, 7) * 24 * 60 * 60 * 1000);

  return {
    id: generateId(),
    name: `${category}商品检查_${createdAt.toISOString().split('T')[0]}`,
    description: `检查${category}类目的${productCount}件商品上架合规性`,
    createdAt: createdAt.toISOString(),
    updatedAt: now.toISOString(),
    status: randomItem(['draft', 'checking', 'completed'] as const),
    platform,
    category,
    products,
    rules,
    results: [],
    progress: randomInt(0, 100),
  };
}

export function generateMockTasks(count: number): Task[] {
  return Array(count).fill(0).map(() => generateMockTask());
}

export function generateSampleProduct(url: string, platform: Platform): Product {
  const sources = createPlaceholderFieldSources();
  sources.url = 'real';
  sources.platform = 'real';
  
  return {
    id: generateId(),
    url,
    title: '待补充商品标题',
    category: '未分类',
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
