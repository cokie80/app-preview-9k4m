/**
 * 남는배달 순수 수학 엔진 (브라우저 ES Module & Node.js 단위 검증 겸용)
 */

export const PLATFORM_ORDER = ['baemin', 'coupang', 'yogiyo', 'ddangyo'];

export const PLATFORM_META = {
  baemin: { id: 'baemin', name: '배달의민족', subtitle: '배민1플러스', badgeColor: '#0D9488' },
  coupang: { id: 'coupang', name: '쿠팡이츠', subtitle: '상생요금제', badgeColor: '#0284C7' },
  yogiyo: { id: 'yogiyo', name: '요기요', subtitle: '라이트 차등', badgeColor: '#DC2626' },
  ddangyo: { id: 'ddangyo', name: '땡겨요', subtitle: '공공배달앱', badgeColor: '#D97706' }
};

export const PLATFORM_PRESETS = {
  baemin: {
    tier1: { id: 'tier1', label: '1구간 (상위 35%·신규)', brokerRate: 7.8, pgRate: 3.0, ownerDeliveryFee: 3400 },
    tier2: { id: 'tier2', label: '2구간 (35~50%)', brokerRate: 6.8, pgRate: 3.0, ownerDeliveryFee: 3100 },
    tier3: { id: 'tier3', label: '3구간 (50~80%)', brokerRate: 6.8, pgRate: 3.0, ownerDeliveryFee: 2900 },
    tier4: { id: 'tier4', label: '4구간 (하위 20%)', brokerRate: 2.0, pgRate: 3.0, ownerDeliveryFee: 2900 },
    pickup: { id: 'pickup', label: '배민 포장', brokerRate: 6.8, pgRate: 3.0, ownerDeliveryFee: 0 }
  },
  coupang: {
    tier1: { id: 'tier1', label: '1구간 (상위 35%·신규)', brokerRate: 7.8, pgRate: 3.0, ownerDeliveryFee: 3400 },
    tier2: { id: 'tier2', label: '2구간 (35~50%)', brokerRate: 6.8, pgRate: 3.0, ownerDeliveryFee: 3100 },
    tier3: { id: 'tier3', label: '3구간 (50~80%)', brokerRate: 6.8, pgRate: 3.0, ownerDeliveryFee: 2900 },
    tier4: { id: 'tier4', label: '4구간 (하위 20%)', brokerRate: 2.0, pgRate: 3.0, ownerDeliveryFee: 2900 },
    pickup: { id: 'pickup', label: '쿠팡 포장', brokerRate: 6.8, pgRate: 3.0, ownerDeliveryFee: 0 }
  },
  yogiyo: {
    basic: { id: 'basic', label: '기본 (9.7%)', brokerRate: 9.7, pgRate: 3.0, ownerDeliveryFee: 2900 },
    mid: { id: 'mid', label: '중간 (6.7%)', brokerRate: 6.7, pgRate: 3.0, ownerDeliveryFee: 2900 },
    low: { id: 'low', label: '하위 (4.7%)', brokerRate: 4.7, pgRate: 3.0, ownerDeliveryFee: 2900 }
  },
  ddangyo: {
    standard: { id: 'standard', label: '기본 (2.0%)', brokerRate: 2.0, pgRate: 3.0, ownerDeliveryFee: 2500 },
    promo: { id: 'promo', label: '신규 중개 0%', brokerRate: 0.0, pgRate: 3.0, ownerDeliveryFee: 2500 }
  }
};

function num(val, fallback = 0) {
  const parsed = Number(val);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
}

export function formatKRW(amount) {
  const n = Math.round(Number(amount) || 0);
  return `${n.toLocaleString('ko-KR')}원`;
}

export function calculateMargin(params = {}) {
  const salePrice = num(params.salePrice);
  const foodCost = num(params.foodCost);
  const packCost = num(params.packCost);
  const ownerCoupon = num(params.ownerCoupon);
  const brokerRate = num(params.brokerRate);
  const pgRate = num(params.pgRate);
  const ownerDeliveryFee = num(params.ownerDeliveryFee);
  const taxMode = params.taxMode === 'vat_adjusted' ? 'vat_adjusted' : 'cashflow';

  const effectiveBase = Math.max(0, salePrice - ownerCoupon);
  const feeRate = (brokerRate + pgRate) / 100;

  let feeTotal = 0;
  let deliveryTotal = 0;
  let payout = 0;
  let bankPayout = 0;
  let salesVat = 0;
  let supplyRevenue = effectiveBase;

  if (taxMode === 'vat_adjusted') {
    supplyRevenue = Math.round(effectiveBase / 1.1);
    salesVat = effectiveBase - supplyRevenue;
    feeTotal = Math.round(effectiveBase * feeRate);
    deliveryTotal = Math.round(ownerDeliveryFee);
    payout = supplyRevenue - feeTotal - deliveryTotal;
    bankPayout =
      effectiveBase -
      Math.round(effectiveBase * feeRate * 1.1) -
      Math.round(ownerDeliveryFee * 1.1);
  } else {
    feeTotal = Math.round(effectiveBase * feeRate * 1.1);
    deliveryTotal = Math.round(ownerDeliveryFee * 1.1);
    payout = effectiveBase - feeTotal - deliveryTotal;
    bankPayout = payout;
  }

  const netProfit = payout - foodCost - packCost;
  const marginRate = salePrice > 0 ? (netProfit / salePrice) * 100 : 0;

  return {
    salePrice,
    effectiveBase,
    supplyRevenue,
    salesVat,
    feeTotal,
    deliveryTotal,
    payout,
    bankPayout,
    foodCost,
    packCost,
    ownerCoupon,
    netProfit,
    marginRate,
    taxMode
  };
}

export function reverseCalculatePrice(params = {}) {
  const targetType = params.targetType === 'rate' ? 'rate' : 'amount';
  const targetAmount = Number(params.targetAmount) || 0;
  const targetRate = Number(params.targetRate) || 0;
  const foodCost = num(params.foodCost);
  const packCost = num(params.packCost);
  const ownerCoupon = num(params.ownerCoupon);
  const brokerRate = num(params.brokerRate);
  const pgRate = num(params.pgRate);
  const ownerDeliveryFee = num(params.ownerDeliveryFee);
  const taxMode = params.taxMode === 'vat_adjusted' ? 'vat_adjusted' : 'cashflow';
  const rawRoundUnit = Number(params.roundUnit);
  const roundUnit = [10, 100, 500].includes(rawRoundUnit) ? rawRoundUnit : 100;

  const feeRate = (brokerRate + pgRate) / 100;
  const keepRatio = taxMode === 'vat_adjusted' ? 1 / 1.1 - feeRate : 1 - 1.1 * feeRate;
  const deliveryCost = taxMode === 'vat_adjusted' ? ownerDeliveryFee : ownerDeliveryFee * 1.1;
  const fixedDeduction = deliveryCost + foodCost + packCost;

  if (keepRatio <= 0.01) {
    return {
      impossible: true,
      recommendedPrice: 0,
      rawPrice: 0,
      maxPossibleRate: 0,
      margin: null,
      reason: '수수료율이 지나치게 높아 판매가로 원가와 수수료를 감당할 수 없습니다.'
    };
  }

  let rawPrice = 0;

  if (targetType === 'amount') {
    const safeTarget = Math.max(0, targetAmount);
    rawPrice = ownerCoupon + (safeTarget + fixedDeduction) / keepRatio;
  } else {
    const maxPossibleRate = Math.max(0, Math.floor((keepRatio - 0.01) * 1000) / 10);
    if (targetRate < 0 || targetRate >= 100) {
      return {
        impossible: true,
        recommendedPrice: 0,
        rawPrice: 0,
        maxPossibleRate,
        margin: null,
        reason: '목표 마진율은 0% 이상 100% 미만으로 입력해 주세요.'
      };
    }
    const effectiveRatio = keepRatio - targetRate / 100;
    if (effectiveRatio <= 0.01) {
      return {
        impossible: true,
        recommendedPrice: 0,
        rawPrice: 0,
        maxPossibleRate,
        margin: null,
        reason: `현재 요금제·부가세 구조에서는 최대 약 ${maxPossibleRate}% 이하의 마진율만 달성 가능합니다.`
      };
    }
    rawPrice = (ownerCoupon * keepRatio + fixedDeduction) / effectiveRatio;
  }

  let recommendedPrice = Math.max(roundUnit, Math.ceil(rawPrice / roundUnit) * roundUnit);
  const calcInput = {
    salePrice: recommendedPrice,
    foodCost,
    packCost,
    ownerCoupon,
    brokerRate,
    pgRate,
    ownerDeliveryFee,
    taxMode
  };
  let margin = calculateMargin(calcInput);

  for (let i = 0; i < 10; i++) {
    const meetsTarget =
      targetType === 'amount'
        ? margin.netProfit >= Math.max(0, targetAmount)
        : margin.marginRate + 1e-9 >= targetRate;
    if (meetsTarget) break;
    recommendedPrice += roundUnit;
    margin = calculateMargin({ ...calcInput, salePrice: recommendedPrice });
  }

  return {
    impossible: false,
    rawPrice: Math.round(rawPrice),
    recommendedPrice,
    margin,
    reason: ''
  };
}

export function isUnrealisticRecommendedPrice({ recommendedPrice, storePrice, foodCost, packCost } = {}) {
  const rec = Number(recommendedPrice) || 0;
  const store = Math.max(0, Number(storePrice) || 0);
  const costSum = Math.max(0, Number(foodCost) || 0) + Math.max(0, Number(packCost) || 0);
  const baseline = store > 0 ? store : costSum * 2;
  return baseline > 0 && rec > baseline * 2.5;
}

export function diagnoseMarginStatus(margin) {
  if (!margin || margin.netProfit <= 0) return { level: 'danger', label: '적자 위험' };
  if (margin.marginRate < 15) return { level: 'warn', label: '마진 주의' };
  return { level: 'safe', label: '마진 안전' };
}

export function computeCostBreakdown(margin) {
  if (!margin || margin.salePrice <= 0) return { salePrice: 0, items: [] };
  const base = margin.salePrice;
  const effectiveCoupon = Math.max(0, base - (Number(margin.effectiveBase) || 0));
  const raw = [
    { key: 'food', label: '식재료 원가', amount: margin.foodCost, color: '#F59E0B' },
    { key: 'pack', label: '포장·부자재', amount: margin.packCost, color: '#64748B' },
    { key: 'fee', label: '중개·결제수수료', amount: margin.feeTotal, color: '#0284C7' },
    { key: 'delivery', label: '점주 배달비', amount: margin.deliveryTotal, color: '#EA580C' }
  ];
  if (effectiveCoupon > 0) {
    raw.push({ key: 'coupon', label: '사장님 쿠폰 할인', amount: effectiveCoupon, color: '#E11D48' });
  }
  if (margin.taxMode === 'vat_adjusted' && margin.salesVat > 0) {
    raw.push({ key: 'vat', label: '매출부가세 납부분', amount: margin.salesVat, color: '#475569' });
  }
  const profitLabel = margin.taxMode === 'cashflow' ? '통장 정산 차익(부가세 전)' : '실질 순수익(부가세 후)';
  raw.push({ key: 'profit', label: profitLabel, amount: margin.netProfit, color: '#10B981' });

  const positiveSum = raw.reduce((s, x) => s + Math.max(0, x.amount), 0) || 1;
  return {
    salePrice: base,
    items: raw.map((item) => ({
      ...item,
      pctOfSale: (item.amount / base) * 100,
      barWidthPct: (Math.max(0, item.amount) / positiveSum) * 100
    }))
  };
}
