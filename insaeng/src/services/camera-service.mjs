/**
 * 인생구도 v2 카메라·동영상·실시간 노출(EV)/초점(AF)/줌(배율) 하드웨어·소프트웨어 통합 서비스
 * - 고해상도 사진 촬영 + 아이폰 기종 색감이 실시간 입혀진 동영상(MP4/WebM) 녹화 지원
 * - 하드웨어 MediaStreamTrack(zoom, exposureCompensation, focusMode/pointsOfInterest) 지원 시 자동 제어,
 *   미지원 기기에서는 실시간 소프트웨어 EV·크롭줌 파이프라인으로 끊김 없이 자동 대응
 * - 탭 이탈 및 화면 숨김(document.hidden) 시 카메라·마이크·녹화 즉시 정리 (레이스 컨디션 0건)
 */

import { applyFilmFilterToRgba, getPreviewCssFilter } from '../core/filter-engine.mjs';
import { clamp } from '../core/composition-engine.mjs';

let activeStream = null;
let startRequestId = 0;
let currentFacingMode = 'environment';
let currentZoom = 1;
let currentEv = 0;

// 동영상 녹화 런타임 상태
let mediaRecorder = null;
let recordCanvas = null;
let recordRafId = null;
let recordAudioStream = null;
let recordedChunks = [];
let recordStartMs = 0;

export function getCameraFacingMode() {
  return currentFacingMode;
}

export function hasActiveCameraStream() {
  return Boolean(activeStream && activeStream.active !== false);
}

/**
 * UI 리렌더링으로 새 <video> 엘리먼트가 마운트되었을 때 카메라 재부팅 없이 기존 스트림을 0ms 즉시 연결
 */
export function reattachStreamIfActive(videoEl) {
  if (!videoEl || !activeStream) return false;
  videoEl.setAttribute?.('playsinline', '');
  videoEl.setAttribute?.('webkit-playsinline', '');
  videoEl.muted = true;
  if (videoEl.srcObject !== activeStream) {
    videoEl.srcObject = activeStream;
  }
  videoEl.style.display = 'block';
  videoEl.play?.().catch(() => {});
  return true;
}

export function isVideoRecording() {
  return Boolean(mediaRecorder && mediaRecorder.state === 'recording');
}

export function getRecordingElapsedSec(nowMs = Date.now()) {
  if (!isVideoRecording() || !recordStartMs) return 0;
  return Math.max(0, Math.floor((nowMs - recordStartMs) / 1000));
}

function cleanupRecordingResources() {
  if (recordRafId) {
    cancelAnimationFrame(recordRafId);
    recordRafId = null;
  }
  if (recordAudioStream) {
    for (const t of recordAudioStream.getTracks()) {
      try { t.stop(); } catch { /* 무시 */ }
    }
    recordAudioStream = null;
  }
  recordCanvas = null;
}

export function stopCameraStream(videoEl = null) {
  startRequestId += 1;
  if (isVideoRecording()) {
    try {
      mediaRecorder.stop();
    } catch {
      // 무시
    }
  }
  mediaRecorder = null;
  cleanupRecordingResources();

  if (activeStream) {
    for (const track of activeStream.getTracks()) {
      try {
        track.stop();
      } catch {
        // 무시
      }
    }
    activeStream = null;
  }
  if (videoEl) {
    try {
      videoEl.pause();
      videoEl.srcObject = null;
    } catch {
      // 무시
    }
  }
}

export async function startCameraStream(videoEl, { facingMode = currentFacingMode } = {}) {
  if (!videoEl) return { ok: false, reason: 'NO_VIDEO_ELEMENT' };
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return { ok: false, reason: 'UNSUPPORTED' };
  }

  stopCameraStream(videoEl);
  currentFacingMode = facingMode;
  const reqId = ++startRequestId;

  try {
    // iOS Safari 세로/가로 회전 시 강제 가로 비율 잠김이 생기지 않도록 facingMode와 고화질 이상치만 유연하게 요청
    const constraints = {
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1920 },
        height: { ideal: 1440 }
      }
    };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);

    if (reqId !== startRequestId || (typeof document !== 'undefined' && document.hidden)) {
      for (const track of stream.getTracks()) track.stop();
      return { ok: false, reason: 'CANCELLED' };
    }

    activeStream = stream;
    videoEl.setAttribute?.('playsinline', '');
    videoEl.setAttribute?.('webkit-playsinline', '');
    videoEl.muted = true;
    videoEl.srcObject = stream;
    await videoEl.play().catch(() => {});

    const track = stream.getVideoTracks()[0];
    const settings = track?.getSettings?.() || {};
    const caps = typeof track?.getCapabilities === 'function' ? track.getCapabilities() : {};

    return {
      ok: true,
      facingMode,
      width: settings.width || videoEl.videoWidth || 1280,
      height: settings.height || videoEl.videoHeight || 960,
      capabilities: {
        zoom: Boolean(caps?.zoom),
        exposure: Boolean(caps?.exposureCompensation),
        focus: Boolean(Array.isArray(caps?.focusMode) && caps.focusMode.length > 0)
      }
    };
  } catch (err) {
    const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
    return {
      ok: false,
      reason: denied ? 'PERMISSION_DENIED' : 'CAMERA_UNAVAILABLE',
      message: denied
        ? '카메라 권한이 꺼져 있습니다. 설정에서 카메라를 허용하거나 모의 배경 모드로 구도와 아이폰 필터를 체험해 보세요.'
        : '연결된 카메라가 없어 모의 노을·카페 배경으로 실시간 밝기·초점·아이폰 색감·영상 촬영을 시험할 수 있습니다.'
    };
  }
}

/**
 * 하드웨어 지원 시 실제 렌즈 줌·노출·초점을 제어하고, 미지원 시 소프트웨어 값으로 동기화
 */
export async function applySmartCameraControls({
  zoomLevel,
  evOffset,
  focusPoint
} = {}) {
  if (Number.isFinite(zoomLevel)) currentZoom = clamp(zoomLevel, 0.5, 3.0);
  if (Number.isFinite(evOffset)) currentEv = clamp(evOffset, -1.5, 1.5);

  const report = {
    zoom: currentZoom,
    ev: currentEv,
    hardwareZoomApplied: false,
    hardwareEvApplied: false,
    hardwareFocusApplied: false
  };

  const track = activeStream?.getVideoTracks?.()[0];
  if (!track || typeof track.getCapabilities !== 'function' || typeof track.applyConstraints !== 'function') {
    return report;
  }

  try {
    const caps = track.getCapabilities() || {};
    const adv = {};

    if (Number.isFinite(zoomLevel) && caps.zoom) {
      const z = clamp(currentZoom, caps.zoom.min ?? 1, caps.zoom.max ?? 3);
      adv.zoom = z;
      report.hardwareZoomApplied = true;
    }

    if (Number.isFinite(evOffset) && caps.exposureCompensation) {
      const ev = clamp(currentEv, caps.exposureCompensation.min ?? -2, caps.exposureCompensation.max ?? 2);
      if (Array.isArray(caps.exposureMode) && caps.exposureMode.includes('continuous')) {
        adv.exposureMode = 'continuous';
      }
      adv.exposureCompensation = ev;
      report.hardwareEvApplied = true;
    }

    if (focusPoint && Array.isArray(caps.focusMode)) {
      if (caps.focusMode.includes('single-shot')) adv.focusMode = 'single-shot';
      else if (caps.focusMode.includes('continuous')) adv.focusMode = 'continuous';
      adv.pointsOfInterest = [{ x: clamp(focusPoint.x, 0.05, 0.95), y: clamp(focusPoint.y, 0.05, 0.95) }];
      report.hardwareFocusApplied = true;
    }

    if (Object.keys(adv).length > 0) {
      await track.applyConstraints({ advanced: [adv] });
    }
  } catch {
    // 기기/브라우저 제약 시 소프트웨어 줌·EV 보정이 자동 작동
  }

  return report;
}

export async function applyCameraZoom(zoomLevel = 1) {
  const res = await applySmartCameraControls({ zoomLevel });
  return { hardwareZoom: res.hardwareZoomApplied, zoom: res.zoom };
}

/**
 * 실시간 화면 분석을 위한 경량 프레임(96x128 RGBA) 샘플링
 */
export function sampleLivePreviewRgba({ videoEl, demoScene = 'sunset' }) {
  if (typeof document === 'undefined') return null;
  const w = 96;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const hasLiveVideo = Boolean(activeStream && videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > 0);
  if (hasLiveVideo) {
    ctx.drawImage(videoEl, 0, 0, w, h);
  } else {
    drawSimulatedScene(ctx, w, h, demoScene);
  }
  return {
    rgbaData: ctx.getImageData(0, 0, w, h).data,
    width: w,
    height: h,
    isSimulated: !hasLiveVideo
  };
}

function resolveTargetAspectRatio(aspectRatio, isLandscape) {
  if (aspectRatio === '1:1') return 1;
  if (aspectRatio === '9:16' || aspectRatio === '16:9') {
    return isLandscape ? 16 / 9 : 9 / 16;
  }
  if (aspectRatio === 'full') {
    if (typeof window !== 'undefined' && window.innerWidth > 0 && window.innerHeight > 0) {
      return window.innerWidth / window.innerHeight;
    }
    return isLandscape ? 19.5 / 9 : 9 / 19.5;
  }
  // 기본 4:3 (세로에선 3:4, 가로에선 4:3)
  return isLandscape ? 4 / 3 : 3 / 4;
}

/**
 * 현재 비디오(또는 모의 배경)에서 가로·세로 방향 및 선택 비율(FULL / 4:3 / 16:9 / 1:1)에 맞춰 고해상도 캡처
 */
export function captureHighResFrame({
  videoEl,
  filterId = 'original',
  intensityPct = 90,
  evOffset = 0,
  zoomLevel = 1,
  aspectRatio = '4:3',
  mirror = false,
  demoScene = 'sunset'
}) {
  const canvas = document.createElement('canvas');
  const hasLiveVideo = Boolean(activeStream && videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > 0);
  const isLandscape = hasLiveVideo
    ? videoEl.videoWidth > videoEl.videoHeight
    : (typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false);
  const ratioNum = resolveTargetAspectRatio(aspectRatio, isLandscape);

  let targetW = isLandscape ? 1600 : 1200;
  let targetH = Math.round(targetW / ratioNum);

  if (hasLiveVideo) {
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    if (vw / vh > ratioNum) {
      targetH = vh;
      targetW = Math.round(vh * ratioNum);
    } else {
      targetW = vw;
      targetH = Math.round(vw / ratioNum);
    }
  }

  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (hasLiveVideo) {
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const z = Math.max(1, Number(zoomLevel) || 1);
    const baseW = vw / vh > ratioNum ? vh * ratioNum : vw;
    const baseH = vw / vh > ratioNum ? vh : vw / ratioNum;
    const cropW = baseW / z;
    const cropH = baseH / z;
    const sx = (vw - cropW) / 2;
    const sy = (vh - cropH) / 2;

    ctx.save();
    if (mirror) {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, sx, sy, cropW, cropH, 0, 0, targetW, targetH);
    ctx.restore();
  } else {
    drawSimulatedScene(ctx, targetW, targetH, demoScene);
  }

  const originalImageData = ctx.getImageData(0, 0, targetW, targetH);
  const originalDataUrl = canvas.toDataURL('image/jpeg', 0.96);

  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = 240;
  smallCanvas.height = 320;
  const sCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
  sCtx.drawImage(canvas, 0, 0, 240, 320);
  const analysisImageData = sCtx.getImageData(0, 0, 240, 320);

  let filteredDataUrl = originalDataUrl;
  if ((filterId && filterId !== 'original' && intensityPct > 0) || Math.abs(evOffset) >= 0.05) {
    const filteredPixels = applyFilmFilterToRgba({
      sourceRgba: originalImageData.data,
      width: targetW,
      height: targetH,
      filterId,
      intensityPct,
      evOffset
    });
    const outData = new ImageData(filteredPixels, targetW, targetH);
    ctx.putImageData(outData, 0, 0);
    filteredDataUrl = canvas.toDataURL('image/jpeg', 0.96);
  }

  return {
    width: targetW,
    height: targetH,
    isSimulated: !hasLiveVideo,
    originalDataUrl,
    filteredDataUrl,
    analysisRgba: analysisImageData.data,
    analysisWidth: 240,
    analysisHeight: 320
  };
}

function pickSupportedVideoMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

/**
 * 실시간 아이폰 기종 색감 · EV 밝기 · 줌이 반영된 동영상(릴스/쇼츠용) 녹화 시작
 */
export async function startVideoRecording({
  videoEl,
  getLiveParams,
  recordAudio = false,
  aspectRatio = '3:4',
  onStop
}) {
  if (isVideoRecording()) return { ok: false, message: '이미 동영상을 녹화 중입니다.' };
  if (typeof MediaRecorder === 'undefined' || typeof document === 'undefined') {
    return { ok: false, message: '현재 브라우저는 동영상 녹화를 지원하지 않습니다.' };
  }

  const hasLiveNow = Boolean(activeStream && videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > 0);
  const isLandscape = hasLiveNow
    ? videoEl.videoWidth > videoEl.videoHeight
    : (typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false);
  const ratioNum = resolveTargetAspectRatio(aspectRatio, isLandscape);
  const recW = isLandscape ? 960 : 720;
  const recH = Math.round(recW / ratioNum);

  recordCanvas = document.createElement('canvas');
  recordCanvas.width = recW;
  recordCanvas.height = recH;
  const ctx = recordCanvas.getContext('2d');

  if (typeof recordCanvas.captureStream !== 'function') {
    cleanupRecordingResources();
    return { ok: false, message: '캔버스 영상 스트림 캡처를 지원하지 않는 환경입니다.' };
  }

  const canvasStream = recordCanvas.captureStream(30);

  if (recordAudio && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      recordAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (document.hidden) {
        cleanupRecordingResources();
        return { ok: false, message: '화면이 가려져 녹화가 취소되었습니다.' };
      }
      for (const aTrack of recordAudioStream.getAudioTracks()) {
        canvasStream.addTrack(aTrack);
      }
    } catch {
      // 마이크 미허용 시 무음 영상으로 자연스럽게 계속 녹화
    }
  }

  const drawLoop = () => {
    if (!recordCanvas) return;
    const params = typeof getLiveParams === 'function' ? getLiveParams() : {};
    const cssFilter = getPreviewCssFilter(params.filterId || 'original', params.intensityPct ?? 90, params.evOffset ?? 0);
    ctx.save();
    ctx.filter = cssFilter;

    const hasLiveVideo = Boolean(activeStream && videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > 0);
    if (hasLiveVideo) {
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      const z = Math.max(1, Number(params.zoomLevel) || 1);
      const baseW = vw / vh > ratioNum ? vh * ratioNum : vw;
      const baseH = vw / vh > ratioNum ? vh : vw / ratioNum;
      const cropW = baseW / z;
      const cropH = baseH / z;
      const sx = (vw - cropW) / 2;
      const sy = (vh - cropH) / 2;

      if (params.mirror) {
        ctx.translate(recW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoEl, sx, sy, cropW, cropH, 0, 0, recW, recH);
    } else {
      drawSimulatedScene(ctx, recW, recH, params.demoScene || 'sunset', Date.now());
    }
    ctx.restore();
    recordRafId = requestAnimationFrame(drawLoop);
  };

  drawLoop();

  const mimeType = pickSupportedVideoMimeType();
  recordedChunks = [];
  try {
    mediaRecorder = mimeType
      ? new MediaRecorder(canvasStream, { mimeType, videoBitsPerSecond: 4_500_000 })
      : new MediaRecorder(canvasStream);
  } catch {
    cleanupRecordingResources();
    return { ok: false, message: '동영상 인코더를 초기화하지 못했습니다.' };
  }

  mediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
  };

  mediaRecorder.onstop = () => {
    const finalMime = mediaRecorder?.mimeType || mimeType || 'video/webm';
    const ext = finalMime.includes('mp4') ? 'mp4' : 'webm';
    const durationSec = Math.max(1, Math.round((Date.now() - recordStartMs) / 1000));
    const blob = new Blob(recordedChunks, { type: finalMime });
    const videoUrl = URL.createObjectURL(blob);
    cleanupRecordingResources();
    mediaRecorder = null;
    if (typeof onStop === 'function') {
      onStop({ videoUrl, blob, mimeType: finalMime, ext, durationSec, width: recW, height: recH });
    }
  };

  recordStartMs = Date.now();
  mediaRecorder.start(250);
  return { ok: true, mimeType: mediaRecorder.mimeType || mimeType };
}

export function stopVideoRecording() {
  if (!isVideoRecording()) return false;
  try {
    mediaRecorder.stop();
    return true;
  } catch {
    cleanupRecordingResources();
    mediaRecorder = null;
    return false;
  }
}

/**
 * 구도캠 레퍼런스 감성의 고품격 연습 씬 3종 (노을 언덕 피크닉 / 따스한 카페 창가 / 청량 제주 바다)
 */
export function drawSimulatedScene(ctx, w, h, scene = 'sunset', animMs = 0) {
  const sway = animMs ? Math.sin(animMs / 700) * (w * 0.006) : 0;

  if (scene === 'sunset') {
    // 노을 언덕 피크닉 (구도캠 레퍼런스 느낌의 골든아워 스카이라인 + 잔디 언덕 + 좌측 삼분할 피사체)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.42);
    sky.addColorStop(0, '#5B7C99');
    sky.addColorStop(0.55, '#E2A878');
    sky.addColorStop(1, '#FDBA4D');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.42);

    // 태양 글로우
    const sun = ctx.createRadialGradient(w * 0.76, h * 0.32, 4, w * 0.76, h * 0.32, w * 0.22);
    sun.addColorStop(0, 'rgba(255, 244, 180, 0.95)');
    sun.addColorStop(1, 'rgba(253, 186, 77, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h * 0.45);

    // 원경 스카이라인 실루엣
    ctx.fillStyle = '#52494E';
    const buildings = [0.06, 0.14, 0.22, 0.33, 0.44, 0.52, 0.61];
    buildings.forEach((bx, idx) => {
      const bh = h * (0.03 + ((idx * 17) % 5) * 0.012);
      ctx.fillRect(w * bx, h * 0.36 - bh, w * 0.045, bh + 4);
    });

    // 잔디 언덕 (다소 어두운 역광 전경 -> 자동 노출이 +0.5 ~ +0.7 EV를 스마트하게 제안하도록 유도!)
    const hill = ctx.createLinearGradient(0, h * 0.36, 0, h);
    hill.addColorStop(0, '#3F4E34');
    hill.addColorStop(0.5, '#2B3723');
    hill.addColorStop(1, '#1A2314');
    ctx.fillStyle = hill;
    ctx.fillRect(0, h * 0.36, w, h * 0.64);

    // 피크닉 러그
    ctx.fillStyle = 'rgba(182, 176, 168, 0.52)';
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.66);
    ctx.lineTo(w * 0.56, h * 0.64);
    ctx.lineTo(w * 0.66, h * 0.78);
    ctx.lineTo(w * 0.08, h * 0.82);
    ctx.closePath();
    ctx.fill();

    // 좌측 삼분할선에 앉아 노을을 보는 인물 실루엣
    const px = w * 0.34 + sway;
    ctx.fillStyle = '#D6C7B2';
    ctx.beginPath();
    ctx.roundRect(px - w * 0.08, h * 0.49, w * 0.16, h * 0.21, 18);
    ctx.fill();
    ctx.fillStyle = '#231F20';
    ctx.beginPath();
    ctx.arc(px - w * 0.01, h * 0.44, w * 0.048, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(px - w * 0.055, h * 0.44, w * 0.085, h * 0.12);
    return;
  }

  if (scene === 'sea') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(0.58, '#BAE6FD');
    grad.addColorStop(0.585, '#0284C7');
    grad.addColorStop(0.84, '#0EA5E9');
    grad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(w * 0.5 + sway, h * 0.49, w * 0.048, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(w * 0.42 + sway, h * 0.55, w * 0.16, h * 0.28, 18);
    ctx.fill();
    return;
  }

  // 따스한 우드 카페 창가 씬
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#EFE5DC');
  grad.addColorStop(0.72, '#D8C5B4');
  grad.addColorStop(0.725, '#8D6748');
  grad.addColorStop(1, '#5C3D28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255, 250, 240, 0.45)';
  ctx.fillRect(w * 0.08, h * 0.09, w * 0.34, h * 0.45);

  const cx = w * 0.5 + sway;
  ctx.fillStyle = '#3B322C';
  ctx.beginPath();
  ctx.arc(cx, h * 0.35, w * 0.068, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F5F0EB';
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.13, h * 0.44, w * 0.26, h * 0.28, 26);
  ctx.fill();
}

export async function requestMotionSensorPermission() {
  if (
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof DeviceOrientationEvent.requestPermission === 'function'
  ) {
    try {
      const state = await DeviceOrientationEvent.requestPermission();
      return state === 'granted';
    } catch {
      return false;
    }
  }
  return true;
}
