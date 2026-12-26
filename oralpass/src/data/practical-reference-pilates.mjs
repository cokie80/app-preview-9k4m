export const REFORMER_SPRINGS = [
  {
    color: '노란색 (Yellow)',
    swatch: '#EAB308',
    resistance: 'Very Light (약 1/4 저항)',
    role: '코어 심부 안정화 · 상지 미세 조절 · 고관절 분리',
    usage: '초고난도 코어(긴장감 높은 저저항), 암워크 입문, 스쿠터'
  },
  {
    color: '파란색 (Blue)',
    swatch: '#2563EB',
    resistance: 'Light (약 1/2 저항)',
    role: '단일 관절 보조 · 상지/코어 안정화 조합',
    usage: '암워크, 레그서클 조합(R1+B1), 롱스트레치 중상급(R1)'
  },
  {
    color: '빨간색 (Red)',
    swatch: '#DC2626',
    resistance: 'Medium / Heavy (표준 1.0 저항)',
    role: '전신·하지 메인 기본 저항 (가장 빈번한 기준 스프링)',
    usage: '풋워크(R2~R3), 피트인스트랩(R2), 숏박스(R2 고정), 헌드레드(R1~R2)'
  },
  {
    color: '초록색 (Green)',
    swatch: '#16A34A',
    resistance: 'Extra Heavy (약 1.25~1.5 고저항)',
    role: '고중량 하체 프레스 · 초보자 숏박스/롱스트레치 지지력 보강',
    usage: '고강도 풋워크(R2+G1), 점핑보드 고부하, 무거운 캐리지 고정'
  }
];

export const REFORMER_ROUTINES = [
  {
    name: '풋워크 (Footwork)',
    springs: 'Red 2~3개 (또는 Red 2 + Blue 1)',
    headrest: 'UP (목·경추 중립 지지)',
    focus: '척추 중립·무릎-두 번째 발가락 정렬·캐리지 반동(쾅 닫힘) 제어'
  },
  {
    name: '헌드레드 (The Hundred)',
    springs: 'Red 1 + Blue 1 (초보자 Red 1)',
    headrest: 'UP (체스트 리프트 시 경추 부담 완화)',
    focus: '임프린트(또는 중립) 코어 고정 · 날개뼈 하각까지 상체 들기 · 5박자 흡기/호기'
  },
  {
    name: '롱 스트레치 (Long Stretch)',
    springs: '초보: Red 1 + Blue 1 / 중급: Red 1',
    headrest: 'FLAT (또는 UP 무관, 손목 정렬 우선)',
    focus: '앞톱니근 견갑 밀착 · 정수리-뒤꿈치 플랭크 일직선 · 허리 꺾임 방지'
  },
  {
    name: '피트 인 스트랩 (Feet in Straps)',
    springs: 'Red 2개 (코어 약하면 Red 1 + Blue 1)',
    headrest: 'FLAT 또는 UP (골반 들림 방지)',
    focus: '프로그·레그서클 시 천골(엉치뼈) 매트 밀착 · 허리 과신전 각도 제한'
  },
  {
    name: '암 워크 (Supine Arm Work)',
    springs: 'Red 1개 (또는 Blue 1 + Yellow 1)',
    headrest: 'UP (경추 중립 정렬)',
    focus: '손목 꺾임 방지 · 갈비뼈 닫기 · 쇄골 넓게 유지하며 견갑 안정화'
  },
  {
    name: '숏 박스 시리즈 (Short Box Series)',
    springs: 'Red 2개 이상 (캐리지 완전 고정, 풋스트랩 걸기)',
    headrest: 'FLAT (박스 거치)',
    focus: '라운드백·플랫백·사이드밴드 시 좌골 균등 지지 및 발 고정 스트랩 텐션 유지'
  }
];

export const COMPARISON_TABLES = [
  {
    id: 'disc_vs_stenosis',
    title: '① 허리디스크(추간판탈출증) vs 척추관협착증 1초 비교',
    columns: ['구분 항목', '허리디스크 (굴곡 금기)', '척추관협착증 (신전 금기)'],
    rows: [
      ['핵심 기전', '수핵 후방 돌출로 신경근 압박', '척추관·추간공이 좁아져 신경 압박'],
      ['통증 악화 자세', '허리 굽힘(굴곡) · 오래 앉기', '허리 뒤로 젖힘(신전) · 오래 걷기'],
      ['금기 동작', '롤업, 롤오버, 잭나이프, 딥 크런치', '스완 다이브, 하이 아치, 코브라 신전'],
      ['권장 필라테스', '척추 중립 코어(데드버그·버드독·스완 프렙)', '임프린트 · 캣카우 굴곡 · 무릎 당기기']
    ]
  },
  {
    id: 'upper_vs_lower_cross',
    title: '② 상부교차증후군 vs 하부교차증후군 단축·약화근',
    columns: ['구분 항목', '상부교차증후군 (거북목·라운드숄더)', '하부교차증후군 (골반 전방경사·요추과전만)'],
    rows: [
      ['단축·과활성근', '작은가슴근(소흉근)·큰가슴근·위등세모근·뒤통수밑근', '엉덩허리근(장요근)·넙다리곧은근(대퇴직근)·척주세움근(요추)'],
      ['약화·억제근', '깊은목굽힘근·아래등세모근·마름근·앞톱니근', '배가로근(복횡근)·배곧은근(복직근)·큰볼기근(대둔근)·햄스트링'],
      ['필수 큐잉', '가슴 이완 + 턱 당기기 + 견갑 하강·후인', '장요근 스트레칭 + 골반 후방경사 인지 + 둔근 브릿지']
    ]
  },
  {
    id: 'strength_hypertrophy_endurance',
    title: '③ 근력 vs 근비대 vs 근지구력 트레이닝 처방 비교',
    columns: ['목표 지표', '최대근력 (Strength)', '근비대 (Hypertrophy)', '근지구력 (Endurance)'],
    rows: [
      ['강도 (%1RM)', '85% 이상 (고중량)', '67 ~ 85% (중고중량)', '65% 이하 (저중량)'],
      ['반복 횟수', '1 ~ 5회', '6 ~ 12회', '15회 이상'],
      ['세트 & 휴식', '2 ~ 6세트 · 2 ~ 5분 충분한 휴식', '3 ~ 6세트 · 30 ~ 90초 휴식', '2 ~ 3세트 · 30초 이하 짧은 휴식'],
      ['주 동원 섬유', 'Type IIx 속근 위주', 'Type IIa / IIx 균형', 'Type I 지근 위주']
    ]
  }
];
