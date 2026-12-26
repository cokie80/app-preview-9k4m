/**
 * 농식품부 외식업체 경영실태조사 기반 8대 업종 원가율 벤치마크,
 * 6대 업종 24개 현실 샘플 메뉴 세트, 배달 포장용기 14종 실비 DB
 */

export const INDUSTRY_ORDER = [
  'cafe',
  'chicken',
  'bunsik',
  'korean',
  'chinese',
  'pizza_western',
  'jokbal',
  'salad'
];

export const INDUSTRY_BENCHMARKS = {
  cafe: { id: 'cafe', name: '커피·디저트 카페', avgRate: 36, minSafe: 30, maxSafe: 38, warnThreshold: 42 },
  chicken: { id: 'chicken', name: '치킨·닭강정', avgRate: 46, minSafe: 40, maxSafe: 48, warnThreshold: 52 },
  bunsik: { id: 'bunsik', name: '분식·떡볶이·김밥', avgRate: 37, minSafe: 32, maxSafe: 40, warnThreshold: 45 },
  korean: { id: 'korean', name: '한식·국밥·찌개', avgRate: 42, minSafe: 36, maxSafe: 44, warnThreshold: 48 },
  chinese: { id: 'chinese', name: '중식·마라탕', avgRate: 38, minSafe: 33, maxSafe: 40, warnThreshold: 45 },
  pizza_western: { id: 'pizza_western', name: '피자·파스타·양식', avgRate: 37, minSafe: 32, maxSafe: 39, warnThreshold: 44 },
  jokbal: { id: 'jokbal', name: '족발·보쌈·야식', avgRate: 44, minSafe: 38, maxSafe: 46, warnThreshold: 50 },
  salad: { id: 'salad', name: '샐러드·포케·샌드위치', avgRate: 39, minSafe: 34, maxSafe: 42, warnThreshold: 46 }
};

export function evaluateIndustryCostRatio(industryId, storePrice, foodCost, packCost = 0) {
  const benchmark = INDUSTRY_BENCHMARKS[industryId] || INDUSTRY_BENCHMARKS.cafe;
  const price = Math.max(0, Number(storePrice) || 0);
  const totalCost = Math.max(0, Number(foodCost) || 0) + Math.max(0, Number(packCost) || 0);

  if (price <= 0) {
    return {
      ...benchmark,
      costRatio: 0,
      diff: 0,
      level: 'neutral',
      badgeLabel: '매장가 미입력',
      message: '매장 판매가를 입력하면 업종 평균 원가율과 즉시 비교합니다.'
    };
  }

  const costRatio = (totalCost / price) * 100;
  const diff = costRatio - benchmark.avgRate;
  const absDiff = Math.abs(diff).toFixed(1);

  if (diff <= 0) {
    return {
      ...benchmark,
      costRatio,
      diff,
      level: 'safe',
      badgeLabel: '원가 우수',
      message: `업종 평균(${benchmark.avgRate}%)보다 ${absDiff}%p 낮아 원가 관리가 우수합니다.`
    };
  }
  if (costRatio <= benchmark.maxSafe) {
    return {
      ...benchmark,
      costRatio,
      diff,
      level: 'safe',
      badgeLabel: '안전권',
      message: `업종 안전권(${benchmark.minSafe}~${benchmark.maxSafe}%) 범위 내 안정적인 원가율입니다.`
    };
  }
  if (costRatio < benchmark.warnThreshold) {
    return {
      ...benchmark,
      costRatio,
      diff,
      level: 'warn',
      badgeLabel: '원가 주의',
      message: `업종 평균(${benchmark.avgRate}%)보다 ${absDiff}%p 높습니다. 식재료·포장비 점검을 권장합니다.`
    };
  }
  return {
    ...benchmark,
    costRatio,
    diff,
    level: 'danger',
    badgeLabel: '원가 위험',
    message: `업종 주의 기준(${benchmark.warnThreshold}%+) 초과! 업종 평균보다 ${absDiff}%p 높습니다.`
  };
}

export const PACKAGING_ITEMS = [
  { id: 'soup_seal_lg', name: '탕·국물 실링용기(대)', price: 360, category: '용기' },
  { id: 'main_lunchbox', name: '메인 도시락/덮밥 용기', price: 240, category: '용기' },
  { id: 'side_sauce_sm', name: '반찬·소스 소형 용기', price: 90, category: '용기' },
  { id: 'thermal_pouch', name: '보온·보냉 은박 파우치', price: 280, category: '보온' },
  { id: 'ice_cup_set', name: '아이스컵+뚜껑+빨대', price: 140, category: '음료' },
  { id: 'drink_carrier_2', name: '음료 2구 캐리어/홀더', price: 110, category: '음료' },
  { id: 'chicken_box', name: '치킨박스+유산지', price: 480, category: '전용' },
  { id: 'chicken_radish_pack', name: '치킨무+소스팩', price: 420, category: '부자재' },
  { id: 'pizza_box_l', name: '피자박스(L)+삼발이', price: 620, category: '전용' },
  { id: 'cutlery_tissue', name: '일회용 수저·물티슈 세트', price: 70, category: '부자재' },
  { id: 'plastic_bag', name: '배달 비닐봉투', price: 50, category: '부자재' },
  { id: 'review_event', name: '리뷰이벤트 음료/사이드 원가', price: 550, category: '서비스' },
  { id: 'bossam_large_set', name: '찜·보쌈 대형 용기 세트', price: 780, category: '전용' },
  { id: 'dessert_cake_box', name: '디저트 투명 케이크박스', price: 290, category: '전용' }
];

export function calculatePackagingTotal(selection) {
  if (!selection) return { totalCost: 0, itemCount: 0, breakdown: [] };
  const counts = Array.isArray(selection)
    ? selection.reduce((acc, id) => ({ ...acc, [id]: (acc[id] || 0) + 1 }), {})
    : selection;

  let totalCost = 0;
  let itemCount = 0;
  const breakdown = [];

  for (const item of PACKAGING_ITEMS) {
    const qty = Math.max(0, Math.floor(Number(counts[item.id]) || 0));
    if (qty > 0) {
      const subtotal = item.price * qty;
      totalCost += subtotal;
      itemCount += qty;
      breakdown.push({ ...item, qty, subtotal });
    }
  }
  return { totalCost, itemCount, breakdown };
}

export const SAMPLE_MENU_SETS = {
  cafe: {
    label: '카페·디저트',
    industryId: 'cafe',
    items: [
      { name: '아메리카노+버터 소금빵 세트', storePrice: 8500, foodCost: 2300, packCost: 600, ownerCoupon: 0, targetType: 'amount', targetValue: 5600, currentDeliveryPrice: 10500, industryId: 'cafe' },
      { name: '바스크 치즈케이크+아이스라떼', storePrice: 11500, foodCost: 3400, packCost: 650, ownerCoupon: 0, targetType: 'amount', targetValue: 7450, currentDeliveryPrice: 13500, industryId: 'cafe' },
      { name: '시그니처 콜드브루 보틀 1L', storePrice: 14000, foodCost: 4100, packCost: 850, ownerCoupon: 1000, targetType: 'amount', targetValue: 9050, currentDeliveryPrice: 16900, industryId: 'cafe' },
      { name: '수제 크로플+바닐라 아포가토', storePrice: 10500, foodCost: 2900, packCost: 680, ownerCoupon: 0, targetType: 'amount', targetValue: 6920, currentDeliveryPrice: 12500, industryId: 'cafe' }
    ]
  },
  chicken: {
    label: '치킨 전문점',
    industryId: 'chicken',
    items: [
      { name: '후라이드+양념 반반치킨', storePrice: 20000, foodCost: 7800, packCost: 1020, ownerCoupon: 1000, targetType: 'amount', targetValue: 11180, currentDeliveryPrice: 22500, industryId: 'chicken' },
      { name: '순살 간장마늘치킨+치즈볼', storePrice: 22500, foodCost: 8600, packCost: 1110, ownerCoupon: 2000, targetType: 'amount', targetValue: 12790, currentDeliveryPrice: 25500, industryId: 'chicken' },
      { name: '매콤 숯불 바베큐 치킨(한마리)', storePrice: 21000, foodCost: 8200, packCost: 950, ownerCoupon: 1000, targetType: 'amount', targetValue: 11850, currentDeliveryPrice: 23900, industryId: 'chicken' },
      { name: '크리스피 닭강정(대)+콜라500', storePrice: 18500, foodCost: 7100, packCost: 890, ownerCoupon: 0, targetType: 'amount', targetValue: 10510, currentDeliveryPrice: 21000, industryId: 'chicken' }
    ]
  },
  bunsik: {
    label: '분식·떡볶이',
    industryId: 'bunsik',
    items: [
      { name: '국물 떡볶이+모둠튀김 세트', storePrice: 13500, foodCost: 4100, packCost: 690, ownerCoupon: 0, targetType: 'amount', targetValue: 8710, currentDeliveryPrice: 15500, industryId: 'bunsik' },
      { name: '로제 차돌떡볶이(2인)+주먹밥', storePrice: 16500, foodCost: 5400, packCost: 780, ownerCoupon: 1000, targetType: 'amount', targetValue: 10320, currentDeliveryPrice: 18900, industryId: 'bunsik' },
      { name: '왕돈가스김밥+쫄면 세트', storePrice: 12500, foodCost: 3900, packCost: 610, ownerCoupon: 0, targetType: 'amount', targetValue: 7990, currentDeliveryPrice: 14500, industryId: 'bunsik' },
      { name: '매운 오뎅+순대+야채튀김 팩', storePrice: 11000, foodCost: 3300, packCost: 580, ownerCoupon: 0, targetType: 'amount', targetValue: 7120, currentDeliveryPrice: 12900, industryId: 'bunsik' }
    ]
  },
  korean: {
    label: '한식·국밥',
    industryId: 'korean',
    items: [
      { name: '얼큰 순대국밥(특)+공기밥', storePrice: 11000, foodCost: 3900, packCost: 660, ownerCoupon: 0, targetType: 'amount', targetValue: 6440, currentDeliveryPrice: 12900, industryId: 'korean' },
      { name: '직화 제육덮밥+미니우동', storePrice: 11500, foodCost: 4000, packCost: 680, ownerCoupon: 0, targetType: 'amount', targetValue: 6820, currentDeliveryPrice: 13500, industryId: 'korean' },
      { name: '우삼겹 된장찌개 1인 정식', storePrice: 12000, foodCost: 4200, packCost: 720, ownerCoupon: 0, targetType: 'amount', targetValue: 7080, currentDeliveryPrice: 14000, industryId: 'korean' },
      { name: '묵은지 김치찜(소)+계란말이', storePrice: 18000, foodCost: 6600, packCost: 900, ownerCoupon: 1000, targetType: 'amount', targetValue: 10500, currentDeliveryPrice: 20500, industryId: 'korean' }
    ]
  },
  pizza_western: {
    label: '피자·파스타',
    industryId: 'pizza_western',
    items: [
      { name: '페퍼로니 L + 치즈오븐스파게티', storePrice: 24900, foodCost: 8200, packCost: 980, ownerCoupon: 2000, targetType: 'amount', targetValue: 15720, currentDeliveryPrice: 27900, industryId: 'pizza_western' },
      { name: '고르곤졸라 꿀피자 L 세트', storePrice: 19900, foodCost: 6400, packCost: 760, ownerCoupon: 1000, targetType: 'amount', targetValue: 12740, currentDeliveryPrice: 22500, industryId: 'pizza_western' },
      { name: '트러플 크림파스타+마늘빵', storePrice: 14500, foodCost: 4500, packCost: 640, ownerCoupon: 0, targetType: 'amount', targetValue: 9360, currentDeliveryPrice: 16900, industryId: 'pizza_western' },
      { name: '반반 콤비네이션 L + 버팔로윙', storePrice: 26900, foodCost: 9100, packCost: 1050, ownerCoupon: 2000, targetType: 'amount', targetValue: 16750, currentDeliveryPrice: 29900, industryId: 'pizza_western' }
    ]
  },
  salad: {
    label: '샐러드·포케',
    industryId: 'salad',
    items: [
      { name: '수비드 닭가슴살 샐러드 볼', storePrice: 11900, foodCost: 3900, packCost: 520, ownerCoupon: 0, targetType: 'amount', targetValue: 7480, currentDeliveryPrice: 13900, industryId: 'salad' },
      { name: '생연어 아보카도 하와이안 포케', storePrice: 14900, foodCost: 5400, packCost: 560, ownerCoupon: 0, targetType: 'amount', targetValue: 8940, currentDeliveryPrice: 16900, industryId: 'salad' },
      { name: '우삼겹 메밀면 샐러드+아메리카노', storePrice: 15500, foodCost: 5200, packCost: 690, ownerCoupon: 1000, targetType: 'amount', targetValue: 9610, currentDeliveryPrice: 17900, industryId: 'salad' },
      { name: '에그베이컨 치아바타 샌드위치', storePrice: 9500, foodCost: 3100, packCost: 450, ownerCoupon: 0, targetType: 'amount', targetValue: 5950, currentDeliveryPrice: 11500, industryId: 'salad' }
    ]
  }
};
