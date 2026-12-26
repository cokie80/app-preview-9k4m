/**
 * 인생구도 v2 — 프로 광학 포커스 브래킷 & 제안점(◎) 기반 24종 구도 데이터베이스
 * - 기존 촌스러운 막대인간(졸라맨) 일러스트를 완전히 제거하고,
 *   라이카·구도캠 스타일의 ① 정밀 오렌지 기준선/점선, ② 초록 코너 포커스 브래킷 [ ],
 *   ③ 타겟 제안점 과녁(◎), ④ 선택형 미니멀 어깨·발끝 아크 보조선(1.2px)으로 개편했습니다.
 * - 각 구도마다 정확한 카메라 수치 처방(권장 배율, 권장 밝기 EV, 초점 위치)을 함께 제공합니다.
 */

export const POSE_CATEGORIES = [
  { id: 'all', label: '전체 24' },
  { id: 'fullbody', label: '8등신 전신' },
  { id: 'cafe', label: '카페·실내' },
  { id: 'travel', label: '노을·바다·여행' },
  { id: 'couple', label: '커플·투샷' },
  { id: 'food', label: '음식·소품' }
];

/**
 * 구도 카드 썸네일 및 뷰파인더에서 공통 사용하는 세련된 광학 HUD SVG 생성기
 * viewBox="0 0 300 400"
 */
export function buildOpticalGuideSvg(pose, {
  showContour = false,
  isMatched = false,
  pointerOffset = { dx: 0, dy: 0 }
} = {}) {
  const fb = pose.focusBox || { x: 85, y: 110, w: 130, h: 220 };
  const tp = pose.targetPoint || { x: 0.5, y: 0.48 };
  const tx = Math.round(tp.x * 300);
  const ty = Math.round(tp.y * 400);
  const px = Math.max(24, Math.min(276, Math.round(tx + (pointerOffset.dx || 0))));
  const py = Math.max(24, Math.min(376, Math.round(ty + (pointerOffset.dy || 0))));

  const cornerLen = Math.min(24, Math.round(Math.min(fb.w, fb.h) * 0.2));
  const x1 = fb.x;
  const y1 = fb.y;
  const x2 = fb.x + fb.w;
  const y2 = fb.y + fb.h;

  const bracketColor = isMatched ? '#22C55E' : '#34D399';
  const guideLineColor = '#F97316'; // 세련된 카메라 옵틱 앰버-오렌지

  // 코너 포커스 브래킷 4모서리 (┌ ┐ └ ┘)
  const corners = `
    <g stroke="${bracketColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M${x1} ${y1 + cornerLen} V${y1} H${x1 + cornerLen}"/>
      <path d="M${x2 - cornerLen} ${y1} H${x2} V${y1 + cornerLen}"/>
      <path d="M${x1} ${y2 - cornerLen} V${y2} H${x1 + cornerLen}"/>
      <path d="M${x2 - cornerLen} ${y2} H${x2} V${y2 - cornerLen}"/>
    </g>
  `;

  // 타겟 제안점(◎)과 현재 카메라 포인터(●)
  const reticle = isMatched
    ? `
      <g>
        <circle cx="${tx}" cy="${ty}" r="14" fill="rgba(34,197,94,0.22)" stroke="#22C55E" stroke-width="1.8"/>
        <circle cx="${tx}" cy="${ty}" r="5.5" fill="#4ADE80"/>
      </g>
    `
    : `
      <g>
        <circle cx="${tx}" cy="${ty}" r="12" fill="rgba(34,197,94,0.08)" stroke="#34D399" stroke-width="1.5"/>
        <circle cx="${tx}" cy="${ty}" r="4.5" fill="none" stroke="#34D399" stroke-width="1.3"/>
        <line x1="${tx}" y1="${ty}" x2="${px}" y2="${py}" stroke="rgba(52,211,153,0.45)" stroke-width="1" stroke-dasharray="3 3"/>
        <circle cx="${px}" cy="${py}" r="4.8" fill="#34D399"/>
      </g>
    `;

  return `
    ${pose.opticLinesSvg.replace(/__LINE__/g, guideLineColor)}
    ${showContour && pose.contourSvg ? `<g opacity="0.52">${pose.contourSvg}</g>` : ''}
    ${corners}
    ${reticle}
  `;
}

export const POSES_DB = [
  // ================= 1. 8등신 전신 (4종: 무료 2, PRO 2) =================
  {
    id: 'full_leg_8ratio',
    category: 'fullbody',
    title: '8등신 발끝 베이스라인',
    subtitle: '하단 베이스선 발끝 밀착 · 하늘 여백 40%',
    isPro: false,
    targetPitchDeg: -4,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.0,
    recommendedZoom: '1.0x 기본 광각',
    focusGuide: '인물 상반신 중앙 (배꼽 높이 촬영)',
    photographerTip: '하단 주황 실선에 신발 끝을 딱 맞추고, 초록 포커스 박스를 인물 상체에 겹쳐주세요.',
    modelTip: '한쪽 발을 카메라 쪽으로 반 보 내밀면 왜곡 없이 다리가 길어집니다.',
    targetPoint: { x: 0.5, y: 0.52 },
    focusBox: { x: 96, y: 112, w: 108, h: 256 },
    opticLinesSvg: `
      <line x1="0" y1="133" x2="300" y2="133" stroke="__LINE__" stroke-width="1.1" opacity="0.75"/>
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.7"/>
      <line x1="18" y1="368" x2="282" y2="368" stroke="__LINE__" stroke-width="1.6" opacity="0.95"/>
    `,
    contourSvg: `<path d="M126 164 C134 150 166 150 174 164 M118 368 H182" fill="none" stroke="#F8FAFC" stroke-width="1.3" stroke-linecap="round"/>`
  },
  {
    id: 'full_crosswalk_walk',
    category: 'fullbody',
    title: '좌측 삼분할 워킹 스냅',
    subtitle: '시선 방향 우측 여백을 남기는 매거진 구도',
    isPro: false,
    targetPitchDeg: -3,
    recommendedZoomValue: 1.2,
    recommendedEvHint: 0.1,
    recommendedZoom: '1.2x 준표준',
    focusGuide: '좌측 세로 점선 위 인물 어깨',
    photographerTip: '좌측 점선 교차점에 초록 과녁을 맞추고 걷는 방향(오른쪽) 여백을 비워주세요.',
    modelTip: '카메라 대신 오른쪽 대각선 앞을 보며 평소보다 보폭을 넓게 걸어보세요.',
    targetPoint: { x: 0.36, y: 0.5 },
    focusBox: { x: 58, y: 116, w: 102, h: 248 },
    opticLinesSvg: `
      <line x1="108" y1="0" x2="108" y2="400" stroke="__LINE__" stroke-width="1.3" stroke-dasharray="5 4" opacity="0.9"/>
      <line x1="0" y1="266" x2="300" y2="266" stroke="__LINE__" stroke-width="1.1" opacity="0.75"/>
      <line x1="20" y1="366" x2="280" y2="366" stroke="__LINE__" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.7"/>
    `,
    contourSvg: `<path d="M88 168 C98 154 120 154 128 168" fill="none" stroke="#F8FAFC" stroke-width="1.3" stroke-linecap="round"/>`
  },
  {
    id: 'full_stairs_diagonal',
    category: 'fullbody',
    title: '계단 대각선 리딩라인',
    subtitle: '대각선 소실점으로 비율을 늘리는 건축 구도',
    isPro: true,
    targetPitchDeg: -5,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.0,
    recommendedZoom: '1.0x 기본 렌즈',
    focusGuide: '우측 삼분할선 인물 무릎·상체 중심',
    photographerTip: '2~3계단 아래에서 대각선 가이드와 계단 난간 방향을 나란히 맞춰주세요.',
    modelTip: '양발을 서로 다른 계단 단에 두고 몸을 대각선으로 살짝 틀어주세요.',
    targetPoint: { x: 0.54, y: 0.48 },
    focusBox: { x: 106, y: 106, w: 112, h: 248 },
    opticLinesSvg: `
      <line x1="0" y1="356" x2="300" y2="224" stroke="__LINE__" stroke-width="1.3" opacity="0.88"/>
      <line x1="162" y1="0" x2="162" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="5 4" opacity="0.78"/>
    `,
    contourSvg: `<path d="M140 158 C150 146 176 146 184 158" fill="none" stroke="#F8FAFC" stroke-width="1.3"/>`
  },
  {
    id: 'full_mirror_ootd',
    category: 'fullbody',
    title: '전신 거울 수직 프레임',
    subtitle: '거울 테두리 왜곡 없는 OOTD 정중앙 대칭',
    isPro: true,
    targetPitchDeg: -2,
    recommendedZoomValue: 1.3,
    recommendedEvHint: 0.2,
    recommendedZoom: '1.3x 왜곡 억제',
    focusGuide: '거울 속 본인 가슴 높이 폰 렌즈',
    photographerTip: '1.3x 줌으로 거울 세로 테두리와 화면 주황 수직선이 평행한지 확인하세요.',
    modelTip: '폰으로 얼굴을 살짝 가리고 한쪽 다리를 사선 앞으로 내밀어 주세요.',
    targetPoint: { x: 0.5, y: 0.46 },
    focusBox: { x: 92, y: 98, w: 116, h: 256 },
    opticLinesSvg: `
      <rect x="44" y="40" width="212" height="328" rx="4" fill="none" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="6 4" opacity="0.8"/>
      <line x1="150" y1="24" x2="150" y2="380" stroke="__LINE__" stroke-width="1.1" opacity="0.65"/>
    `,
    contourSvg: ''
  },

  // ================= 2. 카페·실내 (5종: 무료 3, PRO 2) =================
  {
    id: 'cafe_table_half',
    category: 'cafe',
    title: '카페 테이블 1.5x 포트레이트',
    subtitle: '얼굴 왜곡 없이 배경이 압축되는 카페 정석',
    isPro: false,
    targetPitchDeg: -1,
    recommendedZoomValue: 1.5,
    recommendedEvHint: 0.3,
    recommendedZoom: '1.5x 인물 준망원',
    focusGuide: '인물 눈동자 (상단 삼분할 교차점)',
    photographerTip: '1.5x 줌을 켜고 하단 주황 실선에 테이블 앞모서리를 수평으로 맞춰주세요.',
    modelTip: '커피잔을 가볍게 감싸거나 턱을 괴고 시선을 창가 쪽으로 살짝 돌려보세요.',
    targetPoint: { x: 0.5, y: 0.44 },
    focusBox: { x: 84, y: 94, w: 132, h: 196 },
    opticLinesSvg: `
      <line x1="0" y1="142" x2="300" y2="142" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.65"/>
      <line x1="0" y1="292" x2="300" y2="292" stroke="__LINE__" stroke-width="1.6" opacity="0.95"/>
    `,
    contourSvg: `<path d="M104 288 C110 226 190 226 196 288" fill="none" stroke="#F8FAFC" stroke-width="1.3"/>`
  },
  {
    id: 'cafe_window_side',
    category: 'cafe',
    title: '창가 자연광 우측 삼분할',
    subtitle: '채광 여백을 넓게 살리는 무드 있는 옆모습',
    isPro: false,
    targetPitchDeg: 0,
    recommendedZoomValue: 1.5,
    recommendedEvHint: 0.4,
    recommendedZoom: '1.5x ~ 2.0x',
    focusGuide: '우측 세로선 위 인물 속눈썹·볼',
    photographerTip: '창문 역광으로 얼굴이 어두워지기 쉬우니 밝기를 +0.4 EV 올리고 우측 교차점에 맞추세요.',
    modelTip: '창밖을 바라보며 턱선을 살짝 들어 얼굴 옆선에 빛이 닿게 해보세요.',
    targetPoint: { x: 0.64, y: 0.46 },
    focusBox: { x: 134, y: 102, w: 118, h: 196 },
    opticLinesSvg: `
      <line x1="192" y1="0" x2="192" y2="400" stroke="__LINE__" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.92"/>
      <line x1="0" y1="133" x2="300" y2="133" stroke="__LINE__" stroke-width="1.1" opacity="0.72"/>
      <line x1="0" y1="302" x2="300" y2="302" stroke="__LINE__" stroke-width="1.4" opacity="0.9"/>
    `,
    contourSvg: ''
  },
  {
    id: 'cafe_terrace_chair',
    category: 'cafe',
    title: '테라스 의자 대각선 구도',
    subtitle: '앉은 사진도 길어 보이는 로우 포커스',
    isPro: false,
    targetPitchDeg: -3,
    recommendedZoomValue: 1.2,
    recommendedEvHint: 0.1,
    recommendedZoom: '1.2x 준표준',
    focusGuide: '중앙 상단 인물 상반신',
    photographerTip: '서서 내려찍지 말고 카메라를 인물 가슴 높이로 낮춰 초록 과녁을 맞추세요.',
    modelTip: '의자 끝쪽에 걸터앉아 앞쪽 발끝을 화면 왼쪽 아래 모서리 방향으로 뻗어주세요.',
    targetPoint: { x: 0.52, y: 0.47 },
    focusBox: { x: 90, y: 104, w: 128, h: 252 },
    opticLinesSvg: `
      <line x1="156" y1="0" x2="156" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="36" y1="368" x2="220" y2="236" stroke="__LINE__" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.8"/>
      <line x1="0" y1="266" x2="300" y2="266" stroke="__LINE__" stroke-width="1.2" opacity="0.8"/>
    `,
    contourSvg: ''
  },
  {
    id: 'cafe_book_mood',
    category: 'cafe',
    title: '북카페 하이앵글 무드컷',
    subtitle: '얼굴 부담 없이 손과 책·커피에 집중하는 스냅',
    isPro: true,
    targetPitchDeg: -10,
    recommendedZoomValue: 1.5,
    recommendedEvHint: 0.2,
    recommendedZoom: '1.5x 클로즈업',
    focusGuide: '책 페이지 또는 커피잔 잡은 손끝',
    photographerTip: '1.5x 줌으로 살짝 위에서 내려다보며 손끝을 하단 교차점 포커스 박스에 맞추세요.',
    modelTip: '고개를 살짝 숙여 책장을 넘기거나 머그잔 손잡이에 손을 얹어주세요.',
    targetPoint: { x: 0.5, y: 0.58 },
    focusBox: { x: 78, y: 152, w: 144, h: 176 },
    opticLinesSvg: `
      <line x1="0" y1="133" x2="300" y2="133" stroke="__LINE__" stroke-width="1.1" opacity="0.65"/>
      <line x1="0" y1="266" x2="300" y2="266" stroke="__LINE__" stroke-width="1.4" opacity="0.9"/>
      <line x1="100" y1="0" x2="100" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.7"/>
      <line x1="200" y1="0" x2="200" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.7"/>
    `,
    contourSvg: ''
  },
  {
    id: 'cafe_entrance_facade',
    category: 'cafe',
    title: '카페 파사드(외관) & 인물 황금비',
    subtitle: '상단 간판과 인물 전신이 동시에 사는 건축 구도',
    isPro: true,
    targetPitchDeg: -2,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.0,
    recommendedZoom: '1.0x 수직 유지',
    focusGuide: '하단 중앙 인물 상반신',
    photographerTip: '상단 주황 가로선 위에 가게 간판을 두고, 인물 발끝은 하단 선에 맞춰주세요.',
    modelTip: '문을 막 열고 나오며 옆을 보거나 입간판 옆에 자연스럽게 서보세요.',
    targetPoint: { x: 0.5, y: 0.6 },
    focusBox: { x: 102, y: 154, w: 96, h: 212 },
    opticLinesSvg: `
      <line x1="0" y1="112" x2="300" y2="112" stroke="__LINE__" stroke-width="1.4" opacity="0.9"/>
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.7"/>
      <line x1="20" y1="368" x2="280" y2="368" stroke="__LINE__" stroke-width="1.4" opacity="0.9"/>
    `,
    contourSvg: ''
  },

  // ================= 3. 노을·바다·여행 (5종: 무료 3, PRO 2) =================
  {
    id: 'travel_picnic_sunset',
    category: 'travel',
    title: '노을 언덕·피크닉 삼분할 뒷모습',
    subtitle: '지평선 상단 1/3 + 좌측 교차점 인물 배치 (베스트)',
    isPro: false,
    targetPitchDeg: -1,
    recommendedZoomValue: 1.2,
    recommendedEvHint: 0.5,
    recommendedZoom: '1.2x ~ 1.5x',
    focusGuide: '좌측 세로 점선 위 인물 등·어깨',
    photographerTip: '상단 주황 실선에 도시/바다 지평선을 맞추고, 좌측 교차점 과녁에 인물 어깨를 맞추세요!',
    modelTip: '돗자리 위에 편하게 앉아 노을이 지는 오른쪽 먼 풍경을 바라보세요.',
    targetPoint: { x: 0.34, y: 0.54 },
    focusBox: { x: 56, y: 156, w: 92, h: 120 },
    opticLinesSvg: `
      <line x1="102" y1="0" x2="102" y2="400" stroke="__LINE__" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.95"/>
      <line x1="0" y1="132" x2="300" y2="132" stroke="__LINE__" stroke-width="1.5" opacity="0.95"/>
      <line x1="0" y1="268" x2="300" y2="268" stroke="__LINE__" stroke-width="1.5" opacity="0.95"/>
    `,
    contourSvg: `<path d="M76 266 C82 212 124 212 132 266" fill="none" stroke="#F8FAFC" stroke-width="1.3"/>`
  },
  {
    id: 'travel_sea_horizon',
    category: 'travel',
    title: '바다 수평선 하늘 2:1 여백컷',
    subtitle: '수평선이 절대 기울지 않는 청량 바다 구도',
    isPro: false,
    targetPitchDeg: 0,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.2,
    recommendedZoom: '1.0x 광각 여백',
    focusGuide: '중앙 하단 인물 뒷모습',
    photographerTip: '중앙 아래 주황 실선에 바다 수평선을 정확히 겹치면 하늘이 시원하게 열립니다.',
    modelTip: '바다를 향해 서서 고개만 살짝 옆으로 돌리거나 모자를 가볍게 잡아보세요.',
    targetPoint: { x: 0.5, y: 0.62 },
    focusBox: { x: 106, y: 178, w: 88, h: 172 },
    opticLinesSvg: `
      <line x1="0" y1="236" x2="300" y2="236" stroke="__LINE__" stroke-width="1.7" opacity="0.96"/>
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="5 4" opacity="0.72"/>
    `,
    contourSvg: ''
  },
  {
    id: 'travel_landmark_wide',
    category: 'travel',
    title: '랜드마크·타워 우측 하단 배치',
    subtitle: '높은 건물 꼭대기와 인물을 한 프레임에 담는 구도',
    isPro: false,
    targetPitchDeg: 4,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.1,
    recommendedZoom: '0.5x 초광각 또는 1.0x',
    focusGuide: '우측 하단 교차점 인물',
    photographerTip: '우측 하단 초록 과녁에 인물을 두고, 좌측 상단 여백에 타워/건물 전체를 담으세요.',
    modelTip: '랜드마크를 올려다보거나 카메라 쪽으로 가볍게 뒤돌아봐 주세요.',
    targetPoint: { x: 0.67, y: 0.64 },
    focusBox: { x: 158, y: 186, w: 88, h: 176 },
    opticLinesSvg: `
      <line x1="100" y1="0" x2="100" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="201" y1="0" x2="201" y2="400" stroke="__LINE__" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.92"/>
      <line x1="0" y1="266" x2="300" y2="266" stroke="__LINE__" stroke-width="1.4" opacity="0.9"/>
    `,
    contourSvg: ''
  },
  {
    id: 'travel_lookback_half',
    category: 'travel',
    title: '골목길 소실점 2.0x 스냅',
    subtitle: '여행지 골목 배경을 영화처럼 압축하는 망원 컷',
    isPro: true,
    targetPitchDeg: -1,
    recommendedZoomValue: 2.0,
    recommendedEvHint: 0.2,
    recommendedZoom: '2.0x 망원 압축',
    focusGuide: '중앙 상단 뒤돌아보는 얼굴',
    photographerTip: '2.0x 줌으로 멀리서 부르며 뒤돌아보는 순간 중앙 과녁에 맞춰 찍어주세요.',
    modelTip: '몸은 걷던 방향 그대로 두고 어깨너머로 고개만 돌려 미소 지어주세요.',
    targetPoint: { x: 0.5, y: 0.45 },
    focusBox: { x: 88, y: 96, w: 124, h: 224 },
    opticLinesSvg: `
      <line x1="0" y1="60" x2="120" y2="200" stroke="__LINE__" stroke-width="1" stroke-dasharray="4 4" opacity="0.55"/>
      <line x1="300" y1="60" x2="180" y2="200" stroke="__LINE__" stroke-width="1" stroke-dasharray="4 4" opacity="0.55"/>
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.8"/>
      <line x1="0" y1="145" x2="300" y2="145" stroke="__LINE__" stroke-width="1.2" opacity="0.8"/>
    `,
    contourSvg: ''
  },
  {
    id: 'travel_sunset_silhouette',
    category: 'travel',
    title: '노을 역광 로우키 실루엣',
    subtitle: '노출을 낮춰 하늘 그라데이션을 극대화하는 구도',
    isPro: true,
    targetPitchDeg: 2,
    recommendedZoomValue: 1.3,
    recommendedEvHint: -0.5,
    recommendedZoom: '1.3x ~ 1.5x',
    focusGuide: '우측 삼분할 인물 옆모습 윤곽',
    photographerTip: '이 구도는 일부러 밝기를 -0.5 EV 낮춰 하늘 색감을 진하게 살리고 인물을 실루엣으로 담습니다!',
    modelTip: '정면 대신 코와 턱선이 보이는 완전 옆모습으로 서거나 팔을 들어 포인트를 주세요.',
    targetPoint: { x: 0.65, y: 0.62 },
    focusBox: { x: 152, y: 184, w: 86, h: 146 },
    opticLinesSvg: `
      <line x1="0" y1="312" x2="300" y2="312" stroke="__LINE__" stroke-width="1.6" opacity="0.95"/>
      <line x1="195" y1="0" x2="195" y2="400" stroke="__LINE__" stroke-width="1.3" stroke-dasharray="4 4" opacity="0.9"/>
    `,
    contourSvg: ''
  },

  // ================= 4. 커플·투샷 (5종: 무료 2, PRO 3) =================
  {
    id: 'couple_side_by_side',
    category: 'couple',
    title: '커플 전신 듀얼 밸런스',
    subtitle: '두 사람 모두 비율이 사는 중앙 대칭 베이스라인',
    isPro: false,
    targetPitchDeg: -4,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.0,
    recommendedZoom: '1.0x 기본 광각',
    focusGuide: '두 사람 맞닿은 어깨 중앙',
    photographerTip: '두 분 신발 끝을 모두 아래 주황 실선에 맞추고 과녁을 두 사람 어깨 사이에 두세요.',
    modelTip: '서로 안쪽 어깨를 가까이 붙이고 바깥쪽 발을 반 보 앞으로 내밀어 주세요.',
    targetPoint: { x: 0.5, y: 0.5 },
    focusBox: { x: 64, y: 112, w: 172, h: 254 },
    opticLinesSvg: `
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.85"/>
      <line x1="0" y1="133" x2="300" y2="133" stroke="__LINE__" stroke-width="1.1" opacity="0.7"/>
      <line x1="18" y1="366" x2="282" y2="366" stroke="__LINE__" stroke-width="1.6" opacity="0.95"/>
    `,
    contourSvg: ''
  },
  {
    id: 'couple_selfie_two',
    category: 'couple',
    title: '투샷 셀카 무왜곡 프레임',
    subtitle: '가장자리 얼굴 늘어남을 막아주는 중앙 집중 구도',
    isPro: false,
    targetPitchDeg: -5,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.2,
    recommendedZoom: '1.0x 전면 렌즈',
    focusGuide: '두 얼굴 사이 눈높이 선',
    photographerTip: '얼굴이 화면 가장자리로 가면 넓어지니 두 얼굴 모두 초록 포커스 박스 안쪽에 모으세요!',
    modelTip: '폰을 든 사람보다 반 뼘만 안쪽으로 얼굴 선을 나란히 맞춰주세요.',
    targetPoint: { x: 0.5, y: 0.45 },
    focusBox: { x: 54, y: 108, w: 192, h: 168 },
    opticLinesSvg: `
      <line x1="0" y1="168" x2="300" y2="168" stroke="__LINE__" stroke-width="1.3" stroke-dasharray="4 4" opacity="0.88"/>
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
    `,
    contourSvg: ''
  },
  {
    id: 'couple_facing_smile',
    category: 'couple',
    title: '마주 보는 시네마 투샷',
    subtitle: '기념일·웨딩 스냅 느낌의 1.5x 준망원 구도',
    isPro: true,
    targetPitchDeg: -2,
    recommendedZoomValue: 1.5,
    recommendedEvHint: 0.2,
    recommendedZoom: '1.5x 배경 압축',
    focusGuide: '마주 본 두 얼굴 사이 공간',
    photographerTip: '1.5x 줌으로 두 사람 사이 중앙에 초록 과녁을 맞추고 대화하며 웃는 순간 찍어주세요.',
    modelTip: '카메라 대신 서로의 눈을 보며 손을 맞잡고 이야기해 보세요.',
    targetPoint: { x: 0.5, y: 0.46 },
    focusBox: { x: 62, y: 102, w: 176, h: 242 },
    opticLinesSvg: `
      <line x1="100" y1="0" x2="100" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="200" y1="0" x2="200" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="0" y1="140" x2="300" y2="140" stroke="__LINE__" stroke-width="1.3" opacity="0.88"/>
    `,
    contourSvg: ''
  },
  {
    id: 'couple_follow_me',
    category: 'couple',
    title: '1인칭 손잡고 여행 리딩라인',
    subtitle: '하단 손에서 인물까지 시선이 이어지는 구도',
    isPro: true,
    targetPitchDeg: -2,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.1,
    recommendedZoom: '1.0x 광각 현장감',
    focusGuide: '앞에 선 상대방 뒷모습·어깨',
    photographerTip: '하단 대각선 가이드 방향으로 손을 뻗어 잡고, 중앙 과녁에 상대방 어깨를 맞추세요.',
    modelTip: '한 걸음 앞에서 손을 뒤로 내밀고 어깨너머로 살짝 돌아봐 주세요.',
    targetPoint: { x: 0.52, y: 0.48 },
    focusBox: { x: 104, y: 112, w: 104, h: 212 },
    opticLinesSvg: `
      <line x1="48" y1="400" x2="136" y2="236" stroke="__LINE__" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.88"/>
      <line x1="156" y1="0" x2="156" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="0" y1="133" x2="300" y2="133" stroke="__LINE__" stroke-width="1.1" opacity="0.7"/>
    `,
    contourSvg: ''
  },
  {
    id: 'couple_trio_triangle',
    category: 'couple',
    title: '우정·가족 3인 삼각 밸런스',
    subtitle: '다인원 촬영 시 어수선함을 잡는 화보 구도',
    isPro: true,
    targetPitchDeg: -3,
    recommendedZoomValue: 1.0,
    recommendedEvHint: 0.1,
    recommendedZoom: '1.0x ~ 1.2x',
    focusGuide: '가운데 인물 얼굴 중심',
    photographerTip: '세 분의 머리 높이가 삼각형 범위 안에 들어오도록 거리를 맞추고 촬영하세요.',
    modelTip: '가운데 한 명은 살짝 앉거나 기대고 양옆 두 명이 안쪽으로 밀착해 주세요.',
    targetPoint: { x: 0.5, y: 0.48 },
    focusBox: { x: 52, y: 108, w: 196, h: 248 },
    opticLinesSvg: `
      <polygon points="150,108 62,250 238,250" fill="none" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="5 4" opacity="0.75"/>
      <line x1="20" y1="364" x2="280" y2="364" stroke="__LINE__" stroke-width="1.4" opacity="0.9"/>
    `,
    contourSvg: ''
  },

  // ================= 5. 음식·소품 (5종: 무료 2, PRO 3) =================
  {
    id: 'food_45_diagonal',
    category: 'food',
    title: '브런치·디저트 2.0x 대각선',
    subtitle: '폰 그림자가 안 지고 입체감이 사는 맛집 공식',
    isPro: false,
    targetPitchDeg: -38,
    recommendedZoomValue: 2.0,
    recommendedEvHint: 0.3,
    recommendedZoom: '2.0x 망원 (그림자 제거)',
    focusGuide: '앞쪽 메인 접시 가장 맛있는 단면',
    photographerTip: '2.0x 줌으로 한 뼘 물러나 찍으면 폰 그림자가 사라집니다! 앞쪽 과녁에 메인 요리를 두세요.',
    modelTip: '메인 접시는 좌측 하단 교차점에, 음료 잔은 우측 상단 대각선 위에 배치하세요.',
    targetPoint: { x: 0.42, y: 0.6 },
    focusBox: { x: 58, y: 172, w: 136, h: 132 },
    opticLinesSvg: `
      <line x1="36" y1="340" x2="264" y2="88" stroke="__LINE__" stroke-width="1.3" stroke-dasharray="5 4" opacity="0.88"/>
      <circle cx="212" cy="140" r="34" fill="none" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
    `,
    contourSvg: ''
  },
  {
    id: 'food_topview_flatlay',
    category: 'food',
    title: '항공샷(탑뷰) 매거진 플랫레이',
    subtitle: '테이블 전체 한 상을 정갈하게 담는 수평 구도',
    isPro: false,
    targetPitchDeg: -82,
    recommendedZoomValue: 1.5,
    recommendedEvHint: 0.4,
    recommendedZoom: '1.5x 왜곡 없는 탑뷰',
    focusGuide: '테이블 정중앙 메인 플레이트',
    photographerTip: '1.5x 줌을 켜고 테이블과 스마트폰을 완전히 평행하게 맞춰 위에서 찍어주세요.',
    modelTip: '접시들을 일렬로 두지 말고 대각선 삼각형 리듬으로 놓으면 잡지처럼 나옵니다.',
    targetPoint: { x: 0.5, y: 0.5 },
    focusBox: { x: 74, y: 124, w: 152, h: 152 },
    opticLinesSvg: `
      <line x1="100" y1="0" x2="100" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="200" y1="0" x2="200" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="0" y1="133" x2="300" y2="133" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
      <line x1="0" y1="266" x2="300" y2="266" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.75"/>
    `,
    contourSvg: ''
  },
  {
    id: 'food_cheers_toast',
    category: 'food',
    title: '와인·음료 건배 보케 클로즈업',
    subtitle: '배경 조명을 흐리게 날리는 감성 모임 인증컷',
    isPro: true,
    targetPitchDeg: 1,
    recommendedZoomValue: 1.5,
    recommendedEvHint: 0.1,
    recommendedZoom: '1.5x 아웃포커싱',
    focusGuide: '두 잔이 맞닿는 중앙 상단',
    photographerTip: '1.5x 줌으로 두 잔이 맞닿는 지점에 초록 과녁을 맞추면 뒷배경 조명이 예쁘게 흐려집니다.',
    modelTip: '잔 아랫부분을 가볍게 쥐고 상단 교차점 높이에서 살짝 기울여 맞대어 주세요.',
    targetPoint: { x: 0.5, y: 0.44 },
    focusBox: { x: 84, y: 108, w: 132, h: 140 },
    opticLinesSvg: `
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.8"/>
      <line x1="0" y1="176" x2="300" y2="176" stroke="__LINE__" stroke-width="1.3" opacity="0.85"/>
    `,
    contourSvg: ''
  },
  {
    id: 'food_hand_icecream',
    category: 'food',
    title: '손에 든 커피·소품 여행 인증컷',
    subtitle: '풍경을 배경으로 소품에 초점을 맞추는 감성 스냅',
    isPro: true,
    targetPitchDeg: 0,
    recommendedZoomValue: 1.3,
    recommendedEvHint: 0.2,
    recommendedZoom: '1.3x 자연 아웃포커싱',
    focusGuide: '컵 로고 또는 디저트 중앙',
    photographerTip: '예쁜 간판이나 바다를 뒤에 두고, 중앙 포커스 박스에 컵을 맞춘 뒤 화면을 한 번 탭해 초점을 잡으세요.',
    modelTip: '엄지손가락이 옆을 향하게 잔을 쥐면 손목 라인이 훨씬 가늘고 깔끔해 보입니다.',
    targetPoint: { x: 0.5, y: 0.48 },
    focusBox: { x: 96, y: 120, w: 108, h: 144 },
    opticLinesSvg: `
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.72"/>
      <line x1="0" y1="192" x2="300" y2="192" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.72"/>
    `,
    contourSvg: ''
  },
  {
    id: 'food_pet_eyelevel',
    category: 'food',
    title: '반려동물·아이 눈높이 2.0x 스냅',
    subtitle: '폰을 뒤집어 눈높이를 맞추는 사랑스러운 시선',
    isPro: true,
    targetPitchDeg: 2,
    recommendedZoomValue: 2.0,
    recommendedEvHint: 0.2,
    recommendedZoom: '2.0x 망원 아이레벨',
    focusGuide: '반려동물·아이의 눈망울',
    photographerTip: '폰을 거꾸로 뒤집어 렌즈를 바닥 가까이 내리고 2.0x 줌으로 눈망울에 과녁을 맞추세요!',
    modelTip: '카메라 렌즈 바로 위에서 소리나 간식으로 시선을 끌어 초롱초롱한 눈빛을 담아보세요.',
    targetPoint: { x: 0.5, y: 0.48 },
    focusBox: { x: 86, y: 124, w: 128, h: 144 },
    opticLinesSvg: `
      <line x1="0" y1="336" x2="300" y2="336" stroke="__LINE__" stroke-width="1.5" opacity="0.92"/>
      <line x1="150" y1="0" x2="150" y2="400" stroke="__LINE__" stroke-width="1.1" stroke-dasharray="4 4" opacity="0.72"/>
    `,
    contourSvg: ''
  }
];

export function getPoseById(poseId) {
  return POSES_DB.find((p) => p.id === poseId) || POSES_DB[0];
}

export function getPosesByCategory(categoryId = 'all') {
  if (!categoryId || categoryId === 'all') return POSES_DB;
  return POSES_DB.filter((p) => p.category === categoryId);
}
