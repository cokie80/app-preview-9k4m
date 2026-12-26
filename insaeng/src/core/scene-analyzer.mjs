/**
 * 실시간 카메라 화면 인식 & 자동 밝기(EV)·초점(AF)·줌(배율) 코칭 엔진
 * - 100% 기기 내 고속 픽셀 분석 (외부 서버 전송 0%)
 * - 구도캠 스타일의 ① 제안 타겟점(◎) vs 현재 피사체 포인터(●) 매칭,
 *   ② 실시간 권장 노출값(예: ☀️ ↑ +0.7 EV), ③ 권장 줌 배율(예: 1.5x), ④ 초점 가이드를 산출합니다.
 */

import { clamp } from './composition-engine.mjs';

/**
 * 실시간 프리뷰 축소 프레임(예: 96x128 RGBA)을 분석하여
 * 현재 밝기 상태, 권장 EV 보정치, 피사체 중심 좌표(0~1), 조명/구도 HUD 코칭을 반환
 */
export function analyzeLiveScene({
  rgbaData,
  width,
  height,
  pose = null,
  currentZoom = 1,
  currentEv = 0
}) {
  const targetX = Number.isFinite(pose?.targetPoint?.x) ? pose.targetPoint.x : 0.5;
  const targetY = Number.isFinite(pose?.targetPoint?.y) ? pose.targetPoint.y : 0.48;
  const recommendedZoom = Number.isFinite(pose?.recommendedZoomValue) ? pose.recommendedZoomValue : 1.0;
  const focusLabel = pose?.focusGuide || '인물 상반신·얼굴(초록 포커스 박스 중앙)';

  if (!rgbaData || !width || !height || rgbaData.length < width * height * 4) {
    return {
      avgLuminance: 128,
      recommendedEv: 0,
      evDeltaLabel: '0.0 적정',
      lightingStatus: 'good',
      lightingMessage: '조명이 안정적입니다. 초록 포커스 박스에 피사체를 맞춰보세요.',
      subjectPoint: { x: targetX, y: targetY },
      targetPoint: { x: targetX, y: targetY },
      isFocusMatched: true,
      focusDistance: 0,
      recommendedZoom,
      zoomNeedsAdjust: Math.abs(currentZoom - recommendedZoom) >= 0.2,
      focusLabel,
      prescriptionText: `권장 세팅 · 밝기 0.0 EV · 배율 ${recommendedZoom.toFixed(1)}x · 초점 ${focusLabel}`
    };
  }

  let lumSum = 0;
  let darkCount = 0;
  let brightCount = 0;
  let topBrightSum = 0;
  let topCount = 0;
  let centerLumSum = 0;
  let centerCount = 0;

  let weightedX = 0;
  let weightedY = 0;
  let weightSum = 0;

  const step = Math.max(1, Math.floor(Math.min(width, height) / 48));
  const getLum = (x, y) => {
    const i = (y * width + x) * 4;
    return 0.299 * rgbaData[i] + 0.587 * rgbaData[i + 1] + 0.114 * rgbaData[i + 2];
  };

  let totalSamples = 0;
  for (let y = step; y < height - step; y += step) {
    for (let x = step; x < width - step; x += step) {
      const lum = getLum(x, y);
      lumSum += lum;
      totalSamples += 1;

      if (lum < 42) darkCount += 1;
      if (lum > 225) brightCount += 1;

      const nx = x / width;
      const ny = y / height;

      if (ny < 0.35) {
        topBrightSum += lum;
        topCount += 1;
      }
      if (nx > 0.25 && nx < 0.75 && ny > 0.2 && ny < 0.8) {
        centerLumSum += lum;
        centerCount += 1;
      }

      // 에지 대비(피사체 윤곽) + 화면 중심부 가중치로 주요 피사체 위치 추정
      const gx = Math.abs(getLum(x + step, y) - lum);
      const gy = Math.abs(getLum(x, y + step) - lum);
      const edge = gx + gy;
      const centerBias = 1.25 - Math.hypot(nx - 0.5, ny - 0.52);
      const w = Math.max(0, edge - 14) * Math.max(0.35, centerBias);
      if (w > 2) {
        weightedX += nx * w;
        weightedY += ny * w;
        weightSum += w;
      }
    }
  }

  const avgLum = lumSum / Math.max(1, totalSamples);
  const topLum = topBrightSum / Math.max(1, topCount);
  const centerLum = centerLumSum / Math.max(1, centerCount);
  const darkRatio = darkCount / Math.max(1, totalSamples);
  const brightRatio = brightCount / Math.max(1, totalSamples);

  // 역광 판별: 상단(하늘/창문)은 매우 밝고 중앙 피사체는 어두운 경우
  const isBacklit = topLum - centerLum > 42 && centerLum < 118;

  // 목표 적정 휘도(약 132) 기준으로 권장 노출 보정값(EV) 산출 (-1.2 ~ +1.2 EV)
  let rawEv = 0;
  let lightingStatus = 'good';
  let lightingMessage = '조명이 좋습니다. 자연광이 이 장면에 잘 어울립니다.';

  if (isBacklit) {
    rawEv = clamp((132 - centerLum) / 68, 0.3, 1.0);
    lightingStatus = 'backlit';
    lightingMessage = `역광이 감지됐어요 · 피사체가 어두우니 밝기를 +${rawEv.toFixed(1)} EV 높여보세요.`;
  } else if (avgLum < 105 || darkRatio > 0.38) {
    rawEv = clamp((130 - avgLum) / 72, 0.2, 1.2);
    lightingStatus = 'low';
    lightingMessage = `화면이 다소 어두워요 · 밝기 +${rawEv.toFixed(1)} EV 보정을 추천합니다.`;
  } else if (avgLum > 172 || brightRatio > 0.28) {
    rawEv = -clamp((avgLum - 142) / 78, 0.2, 1.0);
    lightingStatus = 'bright';
    lightingMessage = `하이라이트가 밝아요 · 밝기를 ${rawEv.toFixed(1)} EV 낮추면 색감이 깊어집니다.`;
  }

  const recommendedEv = Math.round(rawEv * 10) / 10;
  const evDiff = Math.round((recommendedEv - currentEv) * 10) / 10;

  let evDeltaLabel = '☀️ 0.0 적정';
  if (recommendedEv > 0.05) {
    evDeltaLabel = `☀️ ↑ +${recommendedEv.toFixed(1)}`;
  } else if (recommendedEv < -0.05) {
    evDeltaLabel = `☀️ ↓ ${recommendedEv.toFixed(1)}`;
  }

  const subjectX = weightSum > 25 ? clamp(weightedX / weightSum, 0.12, 0.88) : 0.5;
  const subjectY = weightSum > 25 ? clamp(weightedY / weightSum, 0.15, 0.85) : 0.5;

  const focusDistance = Math.hypot(subjectX - targetX, subjectY - targetY);
  const isFocusMatched = focusDistance <= 0.13;

  const evGuideStr =
    recommendedEv > 0
      ? `+${recommendedEv.toFixed(1)} EV`
      : recommendedEv < 0
        ? `${recommendedEv.toFixed(1)} EV`
        : '0.0 EV(기본)';

  const prescriptionText = `밝기 ${evGuideStr} · 배율 ${recommendedZoom.toFixed(1)}x · 초점: ${focusLabel}`;

  return {
    avgLuminance: Math.round(avgLum),
    recommendedEv,
    evDiff,
    evDeltaLabel,
    lightingStatus,
    lightingMessage,
    subjectPoint: {
      x: Math.round(subjectX * 1000) / 1000,
      y: Math.round(subjectY * 1000) / 1000
    },
    targetPoint: { x: targetX, y: targetY },
    focusDistance: Math.round(focusDistance * 1000) / 1000,
    isFocusMatched,
    recommendedZoom,
    zoomNeedsAdjust: Math.abs(currentZoom - recommendedZoom) >= 0.15,
    focusLabel,
    prescriptionText
  };
}
