/**
 * 손익분기점(BEP) · 목표 월급 · 의제매입세액공제 · 영세중소 카드 우대수수료 순수 계산 엔진
 */

export const DEEMED_VAT_TYPES = {
  small_indiv: {
    id: 'small_indiv',
    label: '연매출 4억 이하 개인음식점 (2028년까지 연장)',
    shortLabel: '4억 이하 개인 (9/109)',
    numerator: 9,
    denominator: 109,
    rateText: '9/109 (약 8.26%)'
  },
  general_indiv: {
    id: 'general_indiv',
    label: '연매출 4억 초과 개인음식점',
    shortLabel: '4억 초과 개인 (8/108)',
    numerator: 8,
    denominator: 108,
    rateText: '8/108 (약 7.41%)'
  },
  corp: {
    id: 'corp',
    label: '법인 음식점',
    shortLabel: '법인 (6/106)',
    numerator: 6,
    denominator: 106,
    rateText: '6/106 (약 5.66%)'
  }
};

export const CARD_FEE_TIERS = [
  {
    id: 'under_300m',
    label: '영세 (연매출 3억 이하)',
    revenueRange: '3억 이하',
    preferentialRate: 0.40,
    appDefaultPgRate: 3.0,
    note: '배달앱 결제수수료 3.0% 대비 2.60%p 낮음 (국세청 기준 자동 환급·차등 대상 확인 필수)'
  },
  {
    id: '300m_500m',
    label: '중소1 (연매출 3~5억)',
    revenueRange: '3억 초과 ~ 5억 이하',
    preferentialRate: 1.00,
    appDefaultPgRate: 3.0,
    note: '배달앱 기본 PG수수료 대비 2.00%p 우대 구간'
  },
  {
    id: '500m_1b',
    label: '중소2 (연매출 5~10억)',
    revenueRange: '5억 초과 ~ 10억 이하',
    preferentialRate: 1.15,
    appDefaultPgRate: 3.0,
    note: '배달앱 기본 PG수수료 대비 1.85%p 우대 구간'
  },
  {
    id: '1b_3b',
    label: '중소3 (연매출 10~30억)',
    revenueRange: '10억 초과 ~ 30억 이하',
    preferentialRate: 1.45,
    appDefaultPgRate: 3.0,
    note: '배달앱 기본 PG수수료 대비 1.55%p 우대 구간'
  }
];

export const TAX_CHECKLIST = [
  {
    id: 'chk_exempt_proof',
    title: '면세 농·축·수산물 매입 증빙(계산서·카드·현금영수증) 누락 없이 수취',
    desc: '간이영수증이나 현금 거래는 의제매입세액공제(9/109) 적용이 불가능합니다.'
  },
  {
    id: 'chk_pg_refund',
    title: '영세·중소 가맹점 카드 우대수수료 환급 및 요금제 구간 반영 확인',
    desc: '신규 개업 후 첫 영세·중소 등급 확정 시 반기별 카드수수료 차액이 환급됩니다.'
  },
  {
    id: 'chk_platform_vat',
    title: '배달앱 4사 정산내역서 내 부가세 매입세액(중개·배달대행 세금계산서) 공제',
    desc: '플랫폼이 발행하는 전자세금계산서를 세무사/홈택스 부가세 신고 시 반드시 반영하세요.'
  },
  {
    id: 'chk_delivery_rider',
    title: '배달대행사 충전금·선불금 세금계산서 발행 여부 월말 점검',
    desc: '일반과세 매장은 배달비 10% 부가세 매입공제를 챙겨야 실질 마진이 올라갑니다.'
  }
];

function safePos(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

/**
 * 월 손익분기점(BEP) 및 목표 월급 달성 주문 건수 계산
 */
export function calculateBepAndGoal(params = {}) {
  const monthlyRent = safePos(params.monthlyRent);
  const monthlyLabor = safePos(params.monthlyLabor);
  const monthlyUtilities = safePos(params.monthlyUtilities);
  const targetMonthlyProfit = safePos(params.targetMonthlyProfit);
  const unitNetProfit = Number(params.unitNetProfit) || 0;
  const operatingDays = Math.max(1, Math.min(31, Math.round(Number(params.operatingDays) || 26)));

  const totalFixedCost = monthlyRent + monthlyLabor + monthlyUtilities;

  if (unitNetProfit <= 0) {
    return {
      impossible: true,
      totalFixedCost,
      targetMonthlyProfit,
      unitNetProfit,
      operatingDays,
      bepMonthlyOrders: 0,
      bepDailyOrders: 0,
      goalMonthlyOrders: 0,
      goalDailyOrders: 0,
      fixedRatioPct: 100,
      reason: '건당 순이익이 0원 이하이면 주문을 받을수록 적자이므로 손익분기점에 도달할 수 없습니다.'
    };
  }

  const bepMonthlyOrders = Math.ceil(totalFixedCost / unitNetProfit);
  const bepDailyOrders = bepMonthlyOrders / operatingDays;
  const goalMonthlyOrders = Math.ceil((totalFixedCost + targetMonthlyProfit) / unitNetProfit);
  const goalDailyOrders = goalMonthlyOrders / operatingDays;
  const totalNeeded = totalFixedCost + targetMonthlyProfit;
  const fixedRatioPct = totalNeeded > 0 ? Math.min(100, (totalFixedCost / totalNeeded) * 100) : 0;

  return {
    impossible: false,
    totalFixedCost,
    targetMonthlyProfit,
    unitNetProfit,
    operatingDays,
    bepMonthlyOrders,
    bepDailyOrders,
    goalMonthlyOrders,
    goalDailyOrders,
    fixedRatioPct,
    reason: ''
  };
}

/**
 * 음식점 의제매입세액공제 건당·월간 절세 환급 효과 산출
 */
export function calculateDeemedInputVat(params = {}) {
  const foodCost = safePos(params.foodCost);
  const exemptRatioPct = Math.min(100, safePos(params.exemptRatioPct ?? 60));
  const type = DEEMED_VAT_TYPES[params.businessType] || DEEMED_VAT_TYPES.small_indiv;
  const monthlyOrders = Math.max(0, Math.round(Number(params.monthlyOrders) || 1000));

  const exemptFoodCost = foodCost * (exemptRatioPct / 100);
  const perOrderSaving = Math.round(exemptFoodCost * (type.numerator / type.denominator));
  const monthlySaving = perOrderSaving * monthlyOrders;

  return {
    type,
    foodCost,
    exemptRatioPct,
    exemptFoodCost: Math.round(exemptFoodCost),
    perOrderSaving,
    monthlyOrders,
    monthlySaving
  };
}

/**
 * 영세·중소 신용카드 우대수수료 vs 배달앱 기본 결제수수료(3.0%) 차액 계산
 */
export function calculateCardFeeDiff(tierId, avgOrderPrice = 20000, monthlyOrders = 1000) {
  const tier = CARD_FEE_TIERS.find((t) => t.id === tierId) || CARD_FEE_TIERS[0];
  const price = safePos(avgOrderPrice);
  const orders = Math.max(0, Math.round(Number(monthlyOrders) || 0));
  const rateGap = Math.max(0, tier.appDefaultPgRate - tier.preferentialRate);
  const perOrderDiff = Math.round(price * (rateGap / 100));
  const monthlyDiff = perOrderDiff * orders;

  return {
    tier,
    rateGap: Number(rateGap.toFixed(2)),
    perOrderDiff,
    monthlyDiff
  };
}
