/**
 * 인생구도 v2 — 아이폰 기종별 시그니처 카메라 8종 + 감성 필름·무드 12종 (총 20종)
 * - 사진 촬영과 동영상 녹화 모두에 실시간 적용 가능
 * - 무료 9종 (원본 + 인기 아이폰 기종 4종 + 필수 감성 필름 4종) / PRO 11종
 */

export const FILTER_CATEGORIES = [
  { id: 'all', label: '전체 20' },
  { id: 'iphone', label: '아이폰 기종별 감성' },
  { id: 'film', label: '카페·여행 필름' }
];

export const FILTERS_DB = [
  // ================= 0. 무손실 원본 =================
  {
    id: 'original',
    category: 'iphone',
    name: '순정 원본',
    subLabel: 'Pure Optical',
    badge: '무손실 기본',
    isPro: false,
    accent: '#94A3B8',
    desc: '현재 기기 카메라의 최대 선명도와 순정 색감 그대로 촬영합니다.',
    css: { brightness: 1, contrast: 1, saturate: 1, sepia: 0, hueRotate: 0 },
    pixel: { rGain: 1, gGain: 1, bGain: 1, contrast: 0, brightnessOffset: 0, saturation: 1, liftShadow: 0, vignette: 0, grain: 0 }
  },

  // ================= 1. 아이폰 기종별 카메라 느낌 (8종: 무료 4, PRO 4) =================
  {
    id: 'iphone_6s',
    category: 'iphone',
    name: 'iPhone 6s',
    subLabel: '2015 청순 쿨톤',
    badge: '핀터레스트 1위',
    isPro: false,
    accent: '#93C5FD',
    desc: '최신 폰의 과한 샤프닝과 노란기를 뺀 맑고 보송한 전설의 아이폰 6s 쿨톤 피부 색감입니다.',
    css: { brightness: 1.04, contrast: 0.94, saturate: 0.91, sepia: 0, hueRotate: 4 },
    pixel: { rGain: 0.99, gGain: 1.01, bGain: 1.06, contrast: -10, brightnessOffset: 7, saturation: 0.9, liftShadow: 9, vignette: 0.04, grain: 4 }
  },
  {
    id: 'iphone_xs',
    category: 'iphone',
    name: 'iPhone XS',
    subLabel: '2018 골든 스킨',
    badge: '인물 전성기',
    isPro: false,
    accent: '#FBBF24',
    desc: '따뜻하고 부드러운 하이라이트 롤오프로 인물 피부가 가장 고급스럽게 담기던 XS 색감입니다.',
    css: { brightness: 1.03, contrast: 0.98, saturate: 1.04, sepia: 0.1, hueRotate: -3 },
    pixel: { rGain: 1.05, gGain: 1.01, bGain: 0.96, contrast: -3, brightnessOffset: 5, saturation: 1.03, liftShadow: 5, vignette: 0.06, grain: 2 }
  },
  {
    id: 'iphone_11',
    category: 'iphone',
    name: 'iPhone 11',
    subLabel: '2019 맑은 주광',
    badge: '자연광 데일리',
    isPro: false,
    accent: '#34D399',
    desc: '야외 자연광에서 인위적인 대비 없이 가장 자연스럽고 맑게 찍히는 데일리 아이폰 톤입니다.',
    css: { brightness: 1.04, contrast: 1.01, saturate: 1.03, sepia: 0.03, hueRotate: 0 },
    pixel: { rGain: 1.01, gGain: 1.02, bGain: 1.01, contrast: 2, brightnessOffset: 6, saturation: 1.03, liftShadow: 3, vignette: 0.03, grain: 0 }
  },
  {
    id: 'iphone_16_amber',
    category: 'iphone',
    name: 'iPhone 16 Pro · 골드',
    subLabel: 'Photo Style Amber',
    badge: '최신 스타일',
    isPro: false,
    accent: '#F59E0B',
    desc: '아이폰 16 Pro 사진 스타일의 골드·앰버 언더톤을 재현해 깊고 윤기 있는 분위기를 만듭니다.',
    css: { brightness: 1.02, contrast: 1.06, saturate: 1.06, sepia: 0.12, hueRotate: -4 },
    pixel: { rGain: 1.06, gGain: 1.01, bGain: 0.94, contrast: 10, brightnessOffset: 2, saturation: 1.05, liftShadow: 2, vignette: 0.07, grain: 0 }
  },
  {
    id: 'iphone_16_rose',
    category: 'iphone',
    name: 'iPhone 16 Pro · 로즈쿨',
    subLabel: 'Photo Style Rose',
    badge: 'PRO 투명혈색',
    isPro: true,
    accent: '#FB7185',
    desc: '아이폰 16 Pro 로즈 언더톤 스타일로 노란기를 잡고 화사한 핑크빛 투명 피부톤을 살려줍니다.',
    css: { brightness: 1.06, contrast: 1.02, saturate: 1.04, sepia: 0.04, hueRotate: -6 },
    pixel: { rGain: 1.06, gGain: 0.99, bGain: 1.04, contrast: 4, brightnessOffset: 8, saturation: 1.03, liftShadow: 4, vignette: 0.04, grain: 0 }
  },
  {
    id: 'iphone_15_raw',
    category: 'iphone',
    name: 'iPhone 15 Pro · RAW',
    subLabel: 'ProRAW Natural',
    badge: 'PRO 시네마',
    isPro: true,
    accent: '#A78BFA',
    desc: '디지털 과샤프닝을 억제하고 암부 계조를 넓게 살린 48MP ProRAW 내추럴 필름 룩입니다.',
    css: { brightness: 1.01, contrast: 0.95, saturate: 0.94, sepia: 0.04, hueRotate: 2 },
    pixel: { rGain: 1.01, gGain: 1.01, bGain: 1.0, contrast: -8, brightnessOffset: 3, saturation: 0.93, liftShadow: 10, vignette: 0.08, grain: 3 }
  },
  {
    id: 'iphone_13_mini',
    category: 'iphone',
    name: 'iPhone 13 mini',
    subLabel: 'Crisp Sky Blue',
    badge: 'PRO 여행스냅',
    isPro: true,
    accent: '#38BDF8',
    desc: '파란 하늘과 초록 풍경의 채도를 깔끔하게 끌어올려 여행지 야외 스냅에 강한 색감입니다.',
    css: { brightness: 1.04, contrast: 1.06, saturate: 1.13, sepia: 0, hueRotate: 3 },
    pixel: { rGain: 0.99, gGain: 1.03, bGain: 1.08, contrast: 10, brightnessOffset: 5, saturation: 1.13, liftShadow: 2, vignette: 0.05, grain: 0 }
  },
  {
    id: 'iphone_4_y2k',
    category: 'iphone',
    name: 'iPhone 4 · Y2K',
    subLabel: '2010 Vintage CCD',
    badge: 'PRO 빈티지디카',
    isPro: true,
    accent: '#E879F9',
    desc: '2010년 초기 아이폰·빈티지 디카 특유의 감성 입자감과 레트로 하이틴 색감을 재현합니다.',
    css: { brightness: 1.02, contrast: 1.09, saturate: 0.86, sepia: 0.18, hueRotate: 6 },
    pixel: { rGain: 1.03, gGain: 1.02, bGain: 0.92, contrast: 14, brightnessOffset: 2, saturation: 0.85, liftShadow: 11, vignette: 0.2, grain: 14 }
  },

  // ================= 2. 카페·여행 감성 필름 (11종: 무료 4, PRO 7) =================
  {
    id: 'cream_cafe',
    category: 'film',
    name: '크림 카페',
    subLabel: 'Warm Latte',
    badge: '카페 인기',
    isPro: false,
    accent: '#F59E0B',
    desc: '따뜻하고 부드러운 우드·아이보리 톤으로 카페 인물과 디저트에 잘 어울립니다.',
    css: { brightness: 1.05, contrast: 0.96, saturate: 0.95, sepia: 0.14, hueRotate: -3 },
    pixel: { rGain: 1.05, gGain: 1.02, bGain: 0.94, contrast: -6, brightnessOffset: 8, saturation: 0.94, liftShadow: 6, vignette: 0.08, grain: 3 }
  },
  {
    id: 'jeju_breeze',
    category: 'film',
    name: '청량 제주',
    subLabel: 'Ocean Cyan',
    badge: '바다·하늘',
    isPro: false,
    accent: '#38BDF8',
    desc: '하늘과 바다의 푸른 청량감을 살리고 피부톤을 맑고 투명하게 보정합니다.',
    css: { brightness: 1.06, contrast: 1.04, saturate: 1.12, sepia: 0, hueRotate: 4 },
    pixel: { rGain: 0.98, gGain: 1.03, bGain: 1.08, contrast: 8, brightnessOffset: 7, saturation: 1.12, liftShadow: 3, vignette: 0.05, grain: 0 }
  },
  {
    id: 'seongsu_mag',
    category: 'film',
    name: '성수 매거진',
    subLabel: 'Editorial Mute',
    badge: 'OOTD 감성',
    isPro: false,
    accent: '#A3E635',
    desc: '채도를 세련되게 덜어낸 무채색·콘크리트 감성으로 전신 데일리룩(OOTD)을 돋보이게 합니다.',
    css: { brightness: 1.02, contrast: 1.05, saturate: 0.84, sepia: 0.05, hueRotate: 2 },
    pixel: { rGain: 1.0, gGain: 1.01, bGain: 1.01, contrast: 8, brightnessOffset: 3, saturation: 0.83, liftShadow: 7, vignette: 0.1, grain: 5 }
  },
  {
    id: 'soft_mono',
    category: 'film',
    name: '라이카 모노',
    subLabel: 'Classic B&W',
    badge: '무드 흑백',
    isPro: false,
    accent: '#CBD5E1',
    desc: '과하게 어둡지 않고 은은한 필름 입자감이 살아있는 클래식 흑백 톤입니다.',
    css: { brightness: 1.03, contrast: 1.1, saturate: 0, sepia: 0.04, hueRotate: 0 },
    pixel: { rGain: 1.02, gGain: 1.02, bGain: 1.0, contrast: 16, brightnessOffset: 4, saturation: 0, liftShadow: 8, vignette: 0.14, grain: 8 }
  },
  {
    id: 'tokyo_film',
    category: 'film',
    name: '도쿄 그린필름',
    subLabel: 'Fuji C200 Mood',
    badge: 'PRO 필름',
    isPro: true,
    accent: '#34D399',
    desc: '일본 후지 필름 특유의 차분한 에메랄드빛 암부와 맑은 하이라이트 색감입니다.',
    css: { brightness: 1.02, contrast: 0.94, saturate: 0.9, sepia: 0.08, hueRotate: 8 },
    pixel: { rGain: 0.96, gGain: 1.04, bGain: 1.02, contrast: -8, brightnessOffset: 5, saturation: 0.88, liftShadow: 12, vignette: 0.14, grain: 7 }
  },
  {
    id: 'kodak_gold',
    category: 'film',
    name: '코닥 골드 200',
    subLabel: 'Warm Analog',
    badge: 'PRO 필름',
    isPro: true,
    accent: '#FACC15',
    desc: '햇살 가득한 오후의 노란빛과 포근한 필름 입자를 재현한 아날로그 정석 필터입니다.',
    css: { brightness: 1.04, contrast: 1.04, saturate: 1.08, sepia: 0.18, hueRotate: -4 },
    pixel: { rGain: 1.08, gGain: 1.03, bGain: 0.9, contrast: 7, brightnessOffset: 5, saturation: 1.07, liftShadow: 7, vignette: 0.13, grain: 9 }
  },
  {
    id: 'dazz_disposable',
    category: 'film',
    name: '일회용 플래시',
    subLabel: 'Disposable Cam',
    badge: 'PRO 레트로',
    isPro: true,
    accent: '#4ADE80',
    desc: '일회용 필름 카메라로 찍은 듯한 쨍한 콘트라스트와 빈티지 그린 섀도우를 만들어줍니다.',
    css: { brightness: 1.01, contrast: 1.12, saturate: 0.96, sepia: 0.1, hueRotate: 10 },
    pixel: { rGain: 0.97, gGain: 1.05, bGain: 0.96, contrast: 18, brightnessOffset: 2, saturation: 0.95, liftShadow: 10, vignette: 0.22, grain: 11 }
  },
  {
    id: 'golden_hour',
    category: 'film',
    name: '골든 선셋',
    subLabel: '5PM Sunset',
    badge: 'PRO 노을',
    isPro: true,
    accent: '#FB923C',
    desc: '오후 5시 해 질 녘의 황금빛 노을과 따뜻한 역광 실루엣 분위기를 극대화합니다.',
    css: { brightness: 1.04, contrast: 1.03, saturate: 1.14, sepia: 0.2, hueRotate: -6 },
    pixel: { rGain: 1.09, gGain: 1.01, bGain: 0.89, contrast: 6, brightnessOffset: 6, saturation: 1.1, liftShadow: 5, vignette: 0.12, grain: 3 }
  },
  {
    id: 'peach_snap',
    category: 'film',
    name: '피치 블러셔',
    subLabel: 'Rosy Glow',
    badge: 'PRO 셀카',
    isPro: true,
    accent: '#FB7185',
    desc: '볼과 입술 혈색을 복숭아빛으로 화사하게 밝혀주어 반신·셀카에 최적화된 필터입니다.',
    css: { brightness: 1.07, contrast: 0.97, saturate: 1.05, sepia: 0.06, hueRotate: -4 },
    pixel: { rGain: 1.07, gGain: 1.01, bGain: 0.99, contrast: -4, brightnessOffset: 10, saturation: 1.04, liftShadow: 6, vignette: 0.06, grain: 0 }
  },
  {
    id: 'milktea_beige',
    category: 'film',
    name: '밀크티 베이지',
    subLabel: 'Soft Cream Fade',
    badge: 'PRO 감성',
    isPro: true,
    accent: '#E2E8F0',
    desc: '차분한 베이지와 부드러운 페이드 효과로 감성 브이로그·브런치 사진에 잘 어울립니다.',
    css: { brightness: 1.05, contrast: 0.92, saturate: 0.86, sepia: 0.15, hueRotate: -2 },
    pixel: { rGain: 1.04, gGain: 1.02, bGain: 0.96, contrast: -12, brightnessOffset: 9, saturation: 0.86, liftShadow: 12, vignette: 0.07, grain: 4 }
  },
  {
    id: 'cinema_mood',
    category: 'film',
    name: '시네마 나이트',
    subLabel: 'Teal & Orange',
    badge: 'PRO 야경',
    isPro: true,
    accent: '#818CF8',
    desc: '밤거리, 루프탑, 와인바 조명 아래서 영화 스틸컷 같은 깊은 색감을 완성합니다.',
    css: { brightness: 0.99, contrast: 1.11, saturate: 0.94, sepia: 0.04, hueRotate: 6 },
    pixel: { rGain: 0.98, gGain: 1.01, bGain: 1.08, contrast: 16, brightnessOffset: -1, saturation: 0.92, liftShadow: 8, vignette: 0.18, grain: 6 }
  }
];

export function getFilterById(filterId) {
  return FILTERS_DB.find((f) => f.id === filterId) || FILTERS_DB[0];
}

export function getFiltersByCategory(categoryId = 'all') {
  if (!categoryId || categoryId === 'all') return FILTERS_DB;
  return FILTERS_DB.filter((f) => f.category === categoryId);
}
