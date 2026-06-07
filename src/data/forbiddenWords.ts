import type { ForbiddenWord, Platform } from '@/types';

export const FORBIDDEN_WORDS: ForbiddenWord[] = [
  { word: '最高级', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '第一', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '最佳', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '最好', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '顶级', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '唯一', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '绝对', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '永久', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '万能', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '国家级', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '世界级', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '全球领先', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '全网最低', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '全网第一', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '史无前例', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '绝无仅有', category: '极限词', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '特效', category: '医疗宣称', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '速效', category: '医疗宣称', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '治疗', category: '医疗宣称', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '治愈', category: '医疗宣称', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '防癌', category: '医疗宣称', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '抗癌', category: '医疗宣称', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '减肥', category: '医疗宣称', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '丰胸', category: '医疗宣称', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '增高', category: '医疗宣称', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '壮阳', category: '医疗宣称', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '无毒副作用', category: '医疗宣称', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '包治百病', category: '医疗宣称', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '药到病除', category: '医疗宣称', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '纯天然', category: '虚假宣传', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '100%', category: '虚假宣传', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '假一赔万', category: '虚假宣传', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '原价', category: '价格违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '跳楼价', category: '价格违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '亏本甩卖', category: '价格违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '最低价', category: '价格违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '惊爆价', category: '价格违规', severity: 'info', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '秒杀', category: '营销违规', severity: 'info', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '限时抢购', category: '营销违规', severity: 'info', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '仅此一次', category: '营销违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '随时涨价', category: '营销违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '再不抢就没了', category: '营销违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '中奖', category: '抽奖违规', severity: 'info', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '抽奖', category: '抽奖违规', severity: 'info', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '点击有奖', category: '抽奖违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '扫码送', category: '导流违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '加微信', category: '导流违规', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '加QQ', category: '导流违规', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '私聊', category: '导流违规', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '线下交易', category: '导流违规', severity: 'critical', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: '薇娅推荐', category: '名人推荐', severity: 'info', platforms: ['douyin'] },
  { word: '李佳琦推荐', category: '名人推荐', severity: 'info', platforms: ['douyin'] },
  { word: '央视推荐', category: '官方推荐', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
  { word: 'CCTV推荐', category: '官方推荐', severity: 'warning', platforms: ['taobao', 'jd', 'pdd', 'douyin'] },
];

export const getForbiddenWordsByPlatform = (platform: Platform): ForbiddenWord[] => {
  return FORBIDDEN_WORDS.filter(w => w.platforms.includes(platform));
};

export const checkForbiddenWords = (text: string, platform: Platform): ForbiddenWord[] => {
  const platformWords = getForbiddenWordsByPlatform(platform);
  return platformWords.filter(w => text.includes(w.word));
};
