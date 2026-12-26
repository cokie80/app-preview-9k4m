/**
 * 인생구도 핵심 수평·앵글·초록불 매칭·구도 채점 엔진
 * - 모든 함수는 브라우저/Node 양쪽에서 실행 가능한 순수 함수로 설계하여 단위 테스트 가능
 */

export const LEVEL_TOLERANCE_DEG = 1.8;
export const TILT_TOLERANCE_DEG = 3.5;
export const AUTO_SHUTTER_HOLD_MS = 1200;

export function clamp(val, min, max) {
  const num = Number(val);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

/**
 * 기기 센서 값(gamma, beta)과 현재 화면 회전 각도(orientationAngle: 0, 90, -90, 270, 180)를 반영하여
 * 세로(Portrait)와 가로(Landscape) 양쪽 모두에서 정확한 좌우 수평(rollDeg)과 앞뒤 각도(pitchDeg)로 정규화
 */
export function normalizeDeviceAngles({ beta = 85, gamma = 0, orientationAngle = 0 } = {}) {
  const safeBeta = clamp(beta, -180, 180);
  const safeGamma = clamp(gamma, -90, 90);
  const normAngle = ((Number(orientationAngle) || 0) % 360 + 360) % 360;

  let rawRoll = safeGamma;
  let rawVerticalBeta = safeBeta;

  if (normAngle === 90) {
    // 가로 모드 (왼쪽이 위 / 홈버튼 오른쪽): beta가 좌우 기울기 역할을 하고, -gamma가 앞뒤 수직 각도 역할
    rawRoll = safeBeta;
    rawVerticalBeta = Math.abs(safeGamma) > 5 ? Math.abs(safeGamma) : 86;
  } else if (normAngle === 270) {
    // 반대 가로 모드 (-90도): -beta가 좌우 기울기 역할
    rawRoll = -safeBeta;
    rawVerticalBeta = Math.abs(safeGamma) > 5 ? Math.abs(safeGamma) : 86;
  } else if (normAngle === 180) {
    rawRoll = -safeGamma;
    rawVerticalBeta = -safeBeta;
  }

  const rollDeg = Math.round(clamp(rawRoll, -90, 90) * 10) / 10;
  const pitchFromVerticalDeg = Math.round(clamp(rawVerticalBeta - 90, -90, 90) * 10) / 10;
  return {
    rollDeg,
    pitchDeg: pitchFromVerticalDeg
  };
}

/**
 * 포즈별 권장 카메라 높이와 각도 대비 현재 기기 수평·각도 일치도를 평가하고
 * '부탁하기 모드(초록불 신호등)' 코칭 문구를 반환
 */
export function evaluateAlignment({
  rollDeg = 0,
  pitchDeg = 0,
  targetPitchDeg = -4,
  rollTolerance = LEVEL_TOLERANCE_DEG,
  pitchTolerance = TILT_TOLERANCE_DEG
} = {}) {
  const absRoll = Math.abs(rollDeg);
  const pitchDiff = pitchDeg - targetPitchDeg;
  const absPitchDiff = Math.abs(pitchDiff);

  const isRollOk = absRoll <= rollTolerance;
  const isPitchOk = absPitchDiff <= pitchTolerance;
  const isGreenLight = isRollOk && isPitchOk;

  // 100점 만점 일치율 점수
  const rollPenalty = Math.min(55, Math.max(0, (absRoll - 0.4) * 7.5));
  const pitchPenalty = Math.min(45, Math.max(0, (absPitchDiff - 0.8) * 4.5));
  const matchScore = Math.round(clamp(100 - rollPenalty - pitchPenalty, 15, 100));

  let coachMessage = '완벽해요! 초록선 안에 인물을 맞추고 찍어주세요';
  let shortHint = '구도 완료';
  let statusLevel = 'perfect'; // 'perfect' | 'almost' | 'adjust'

  if (!isRollOk) {
    statusLevel = absRoll <= rollTolerance * 2 ? 'almost' : 'adjust';
    coachMessage =
      rollDeg > 0
        ? `오른쪽으로 ${absRoll.toFixed(1)}° 기울었어요 · 왼쪽으로 살짝 돌려주세요`
        : `왼쪽으로 ${absRoll.toFixed(1)}° 기울었어요 · 오른쪽으로 살짝 돌려주세요`;
    shortHint = rollDeg > 0 ? `수평 ← ${absRoll.toFixed(1)}°` : `수평 → ${absRoll.toFixed(1)}°`;
  } else if (!isPitchOk) {
    statusLevel = absPitchDiff <= pitchTolerance * 1.8 ? 'almost' : 'adjust';
    coachMessage =
      pitchDiff > 0
        ? '폰 윗부분을 몸쪽으로 살짝 세워주세요 (비율 보정)'
        : '폰을 허리 높이에서 살짝 위로 들어 발끝을 맞춰주세요';
    shortHint = pitchDiff > 0 ? '각도 살짝 세우기' : '각도 살짝 들기';
  }

  return {
    isRollOk,
    isPitchOk,
    isGreenLight,
    matchScore,
    statusLevel,
    coachMessage,
    shortHint,
    rollDeg,
    pitchDeg,
    targetPitchDeg
  };
}

/**
 * 초록불 유지 시간에 따른 3초 부탁하기 자동 셔터 진행률 계산 (0 ~ 100%)
 */
export function computeAutoShutterProgress({
  isGreenLight,
  greenSinceMs,
  nowMs,
  holdDurationMs = AUTO_SHUTTER_HOLD_MS
}) {
  if (!isGreenLight || !Number.isFinite(greenSinceMs) || !Number.isFinite(nowMs)) {
    return { progressPct: 0, shouldFire: false, remainingSec: Math.ceil(holdDurationMs / 1000) };
  }
  const elapsed = Math.max(0, nowMs - greenSinceMs);
  const progressPct = Math.min(100, Math.round((elapsed / holdDurationMs) * 100));
  const remainingMs = Math.max(0, holdDurationMs - elapsed);
  return {
    progressPct,
    shouldFire: elapsed >= holdDurationMs,
    remainingSec: Number((remainingMs / 1000).toFixed(1))
  };
}

/**
 * 촬영한 사진 픽셀 배열(RGBA Uint8ClampedArray)과 촬영 당시 수평/각도 메타데이터를 기반으로
 * 객관적인 구도·노출·발끝 여백·수평 리포트를 생성 (외부 서버 전송 0%, 100% 기기 내 분석)
 */
export function analyzeCapturedPhoto({
  rgbaData,
  width,
  height,
  rollDeg = 0,
  pitchDeg = 0,
  targetPitchDeg = -4
}) {
  if (!rgbaData || !width || !height || rgbaData.length < width * height * 4) {
    throw new Error('유효한 사진 픽셀 데이터가 필요합니다.');
  }

  const totalPixels = width * height;
  let lumSum = 0;
  let clippedDark = 0;
  let clippedBright = 0;

  // 3분할 교차점(중앙 및 황금비 영역) 대비와 하단 발끝 영역 에지 밀도 측정
  let centerContrastSum = 0;
  let centerSamples = 0;
  let bottomEdgeSum = 0;
  let bottomSamples = 0;

  const step = Math.max(1, Math.floor(Math.min(width, height) / 80));

  const getLum = (x, y) => {
    const idx = (y * width + x) * 4;
    return 0.299 * rgbaData[idx] + 0.587 * rgbaData[idx + 1] + 0.114 * rgbaData[idx + 2];
  };

  for (let y = 0; y < height - step; y += step) {
    for (let x = 0; x < width - step; x += step) {
      const lum = getLum(x, y);
      lumSum += lum;
      if (lum < 18) clippedDark += 1;
      if (lum > 242) clippedBright += 1;

      const gx = Math.abs(getLum(x + step, y) - lum);
      const gy = Math.abs(getLum(x, y + step) - lum);
      const edge = gx + gy;

      const nx = x / width;
      const ny = y / height;

      if (nx >= 0.22 && nx <= 0.78 && ny >= 0.18 && ny <= 0.82) {
        centerContrastSum += edge;
        centerSamples += 1;
      }
      if (ny >= 0.84 && ny <= 0.98) {
        bottomEdgeSum += edge;
        bottomSamples += 1;
      }
    }
  }

  const sampledCount = Math.max(1, centerSamples + bottomSamples);
  const sampleGridTotal = Math.max(1, Math.ceil((height - step) / step) * Math.ceil((width - step) / step));
  const avgLum = lumSum / sampleGridTotal;
  const darkRatio = clippedDark / sampleGridTotal;
  const brightRatio = clippedBright / sampleGridTotal;
  const centerDetail = centerContrastSum / Math.max(1, centerSamples);
  const bottomDetail = bottomEdgeSum / Math.max(1, bottomSamples);

  // 1) 수평 점수 (35점 만점)
  const levelScore = Math.round(clamp(35 - Math.abs(rollDeg) * 4.5, 10, 35));

  // 2) 비율·앵글 점수 (30점 만점)
  const angleDiff = Math.abs(pitchDeg - targetPitchDeg);
  const ratioScore = Math.round(clamp(30 - angleDiff * 2.8, 10, 30));

  // 3) 밝기·노출 균형 점수 (20점 만점: 적정 평균 휘도 85~185)
  let exposureScore = 20;
  if (avgLum < 70) exposureScore -= Math.min(10, Math.round((70 - avgLum) * 0.18));
  if (avgLum > 195) exposureScore -= Math.min(10, Math.round((avgLum - 195) * 0.2));
  if (darkRatio > 0.35 || brightRatio > 0.3) exposureScore -= 3;
  exposureScore = clamp(exposureScore, 6, 20);

  // 4) 선명도·여백 균형 점수 (15점 만점)
  const focusScore = clamp(Math.round(8 + Math.min(7, centerDetail / 6)), 6, 15);

  const totalScore = clamp(levelScore + ratioScore + exposureScore + focusScore, 28, 100);

  let gradeLabel = '인생샷 마스터';
  if (totalScore < 65) gradeLabel = '구도 연습 중';
  else if (totalScore < 80) gradeLabel = '안정적인 스냅';
  else if (totalScore < 90) gradeLabel = '감성 포토그래퍼';

  const strengths = [];
  const tips = [];

  if (Math.abs(rollDeg) <= LEVEL_TOLERANCE_DEG) {
    strengths.push(`수평 오차 ${Math.abs(rollDeg).toFixed(1)}° 이내로 배경이 매우 안정적이에요.`);
  } else {
    tips.push(`수평이 ${Math.abs(rollDeg).toFixed(1)}° 기울어졌어요. 상단 수평계가 초록색일 때 찍으면 훨씬 깔끔해집니다.`);
  }

  if (angleDiff <= TILT_TOLERANCE_DEG) {
    strengths.push('권장 카메라 각도와 일치해 다리가 길고 비율이 자연스럽게 담겼어요.');
  } else {
    tips.push('카메라 높이를 허리~가슴 위치로 낮추고 발끝을 하단 가이드선에 맞추면 8등신 비율이 살아납니다.');
  }

  if (avgLum >= 75 && avgLum <= 190) {
    strengths.push('피부톤과 배경 밝기가 날아가지 않고 고르게 담겼어요.');
  } else if (avgLum < 75) {
    tips.push('전체적으로 조금 어두워요. 창가 쪽을 바라보거나 스튜디오 탭의 [청량 시네마/크림 필름] 필터를 적용해 보세요.');
  } else {
    tips.push('하이라이트가 다소 밝아요. 촬영 시 밝기를 살짝 낮추면 하늘과 배경 디테일이 더 잘 살아납니다.');
  }

  if (bottomDetail > 28 && strengths.length < 3) {
    strengths.push('하단 발끝과 바닥 여백의 균형이 좋아 전신 비율이 답답하지 않아요.');
  }
  if (tips.length === 0) {
    tips.push('지금 구도 그대로 [필름 스튜디오] 탭에서 감성 색감만 한 끗 더해보세요!');
  }

  return {
    totalScore,
    gradeLabel,
    breakdown: {
      levelScore,
      ratioScore,
      exposureScore,
      focusScore
    },
    metrics: {
      avgLuminance: Math.round(avgLum),
      rollDeg,
      pitchDeg,
      sampledCount
    },
    strengths,
    tips
  };
}
