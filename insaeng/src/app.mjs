import {
  normalizeDeviceAngles,
  evaluateAlignment,
  computeAutoShutterProgress,
  analyzeCapturedPhoto
} from './core/composition-engine.mjs';
import { analyzeLiveScene } from './core/scene-analyzer.mjs';
import { extractSilhouetteRgba } from './core/edge-extractor.mjs';
import { applyFilmFilterToRgba, getPreviewCssFilter } from './core/filter-engine.mjs';
import { getPoseById, buildOpticalGuideSvg } from './data/poses-db.mjs';
import { getFilterById } from './data/filters-db.mjs';
import {
  loadState,
  saveState,
  exportBackupJson,
  parseBackupJson,
  clearStoredState,
  getTodayKey
} from './services/storage.mjs';
import {
  initMonetization,
  updateNativeBannerVisibility,
  runRewardedAdUnlock,
  requestProPurchase,
  restoreProPurchases,
  hasUnlockedProContent,
  getCustomGuideSlotStatus
} from './services/monetization.mjs';
import {
  startCameraStream,
  stopCameraStream,
  hasActiveCameraStream,
  reattachStreamIfActive,
  applySmartCameraControls,
  sampleLivePreviewRgba,
  captureHighResFrame,
  startVideoRecording,
  stopVideoRecording,
  isVideoRecording,
  getRecordingElapsedSec,
  drawSimulatedScene,
  requestMotionSensorPermission
} from './services/camera-service.mjs';
import { showToast, closeModal, downloadDataUrl } from './ui/dom.mjs';
import { renderCameraTab } from './ui/tab-camera.mjs';
import { renderPosesTab } from './ui/tab-poses.mjs';
import { renderCustomTab } from './ui/tab-custom.mjs';
import { renderStudioTab } from './ui/tab-studio.mjs';
import { renderProTab } from './ui/tab-pro.mjs';
import { showGuideModal } from './ui/guide-modal.mjs';
import { showPrivacyPolicyModal, showTermsModal } from './ui/legal-modals.mjs';

let state = loadState();
if (state.settings.aspectRatio === '3:4') state.settings.aspectRatio = '4:3';

let cameraBusy = false;
let didPurchaseDuringInit = false;
let tapFocusTimer = null;
let motionPermissionRequested = false;

const initialPose = getPoseById(state.activePoseId);

const runtime = {
  activeTab: 'camera',
  captureMode: 'photo', // 'photo' | 'video'
  activeDrawer: null, // null | 'pose' | 'filter' | 'ratio'
  isRecording: false,
  recordingSec: 0,
  cameraFilterCat: 'iphone',
  studioFilterCat: 'all',
  selectedCategory: 'all',
  facingMode: 'environment',
  zoomLevel: initialPose.recommendedZoomValue || 1.0,
  softwareZoomScale: 1,
  evOffset: initialPose.recommendedEvHint || 0.0,
  hardwareCapabilities: { zoom: false, exposure: false, focus: false },
  demoScene: 'sunset',
  cameraFallbackMsg: '',
  rollDeg: 0,
  pitchDeg: initialPose.targetPitchDeg,
  lastRawBeta: 86,
  lastRawGamma: 0,
  alignment: evaluateAlignment({
    rollDeg: 0,
    pitchDeg: initialPose.targetPitchDeg,
    targetPitchDeg: initialPose.targetPitchDeg
  }),
  liveScene: null,
  tapFocusPoint: null,
  greenSinceMs: null,
  autoShutterPct: 0,
  autoShutterFiredForCurrentHold: false,
  activeCustomId: state.customGuides[0]?.id || null,
  customDraft: null,
  lastCapture: null,
  lastVideo: null,
  compareOriginal: false
};

function persist() {
  saveState(state);
}

function getScreenOrientationAngle() {
  if (typeof window === 'undefined') return 0;
  if (typeof window.screen?.orientation?.angle === 'number') {
    return window.screen.orientation.angle;
  }
  if (typeof window.orientation === 'number') {
    return window.orientation;
  }
  return window.innerWidth > window.innerHeight ? 90 : 0;
}

function syncPreviewFilterAndZoomStyle() {
  const videoEl = document.getElementById('camera-live-video');
  const simEl = document.getElementById('camera-sim-canvas');
  const css = getPreviewCssFilter(state.activeFilterId, state.filterIntensity, runtime.evOffset);
  const swScale = runtime.hardwareCapabilities.zoom ? 1 : Math.max(1, runtime.zoomLevel);
  runtime.softwareZoomScale = Number(swScale.toFixed(2));

  if (videoEl) {
    videoEl.style.filter = css;
    videoEl.style.transform = `${runtime.facingMode === 'user' ? 'scaleX(-1) ' : ''}scale(${runtime.softwareZoomScale})`;
  }
  if (simEl) {
    simEl.style.filter = css;
    simEl.style.transform = `scale(${runtime.softwareZoomScale})`;
  }
}

function refreshAlignment() {
  const pose = getPoseById(state.activePoseId);
  runtime.alignment = evaluateAlignment({
    rollDeg: runtime.rollDeg,
    pitchDeg: runtime.pitchDeg,
    targetPitchDeg: pose.targetPitchDeg
  });

  if (runtime.alignment.isGreenLight) {
    if (runtime.greenSinceMs === null) {
      runtime.greenSinceMs = Date.now();
      runtime.autoShutterFiredForCurrentHold = false;
    }
  } else {
    runtime.greenSinceMs = null;
    runtime.autoShutterPct = 0;
    runtime.autoShutterFiredForCurrentHold = false;
  }
}

function updateLiveCameraHudOnly() {
  if (runtime.activeTab !== 'camera') return;
  const pose = getPoseById(state.activePoseId);
  const filter = getFilterById(state.activeFilterId);
  const microBadge = document.getElementById('ios-micro-status');
  const microText = document.getElementById('coach-micro-text');
  const needle = document.getElementById('level-horizon-needle');
  const bar = document.getElementById('auto-shutter-bar');
  const svgEl = document.getElementById('optic-guide-svg');
  const shutterOuter = document.querySelector('.ios-shutter-outer');
  const topEvVal = document.getElementById('top-ev-val');

  const ready = runtime.alignment.isGreenLight;
  const showGuide = state.settings.showGuideOverlay !== false;
  const recEv = runtime.liveScene?.recommendedEv ?? (pose.recommendedEvHint || 0);
  const recEvStr = recEv > 0 ? `+${recEv.toFixed(1)}` : recEv.toFixed(1);
  const recZoom = pose.recommendedZoomValue || 1.0;

  if (topEvVal) {
    topEvVal.textContent = runtime.evOffset > 0 ? `+${runtime.evOffset.toFixed(1)}` : runtime.evOffset.toFixed(1);
  }
  if (microBadge) microBadge.classList.toggle('is-ready', ready);
  if (shutterOuter) shutterOuter.classList.toggle('is-ready-ring', ready && showGuide);
  if (microText) {
    microText.textContent = ready
      ? `준비 완료 · ${filter.name}`
      : `${runtime.alignment.shortHint || '포커스 맞춤'} · 권장 ${recZoom.toFixed(1)}x / ${recEvStr}EV`;
  }
  if (needle) {
    needle.classList.toggle('is-ok', runtime.alignment.isRollOk);
    needle.style.transform = `rotate(${-runtime.alignment.rollDeg}deg)`;
  }
  if (bar) bar.style.width = `${runtime.autoShutterPct}%`;

  if (svgEl && !state.useCustomOverlay && showGuide) {
    svgEl.innerHTML = `
      <g stroke="rgba(255,255,255,0.22)" stroke-width="0.7">
        <line x1="100" y1="0" x2="100" y2="400"/><line x1="200" y1="0" x2="200" y2="400"/>
        <line x1="0" y1="133.3" x2="300" y2="133.3"/><line x1="0" y1="266.6" x2="300" y2="266.6"/>
      </g>
      ${buildOpticalGuideSvg(pose, {
        showContour: state.settings.showContour,
        isMatched: ready,
        pointerOffset: {
          dx: Math.round(runtime.alignment.rollDeg * 4.5),
          dy: Math.round((runtime.alignment.pitchDeg - pose.targetPitchDeg) * 3.5)
        }
      })}
    `;
  }
}

async function runSceneRecognitionTick() {
  if (runtime.activeTab !== 'camera') return;
  const videoEl = document.getElementById('camera-live-video');
  const sample = sampleLivePreviewRgba({ videoEl, demoScene: runtime.demoScene });
  if (!sample) return;

  const pose = getPoseById(state.activePoseId);
  const analysis = analyzeLiveScene({
    rgbaData: sample.rgbaData,
    width: sample.width,
    height: sample.height,
    pose,
    currentZoom: runtime.zoomLevel,
    currentEv: runtime.evOffset
  });
  runtime.liveScene = analysis;

  if (state.settings.autoAssist) {
    const targetEv = analysis.recommendedEv;
    if (Math.abs(targetEv - runtime.evOffset) >= 0.15) {
      runtime.evOffset = Math.round((runtime.evOffset * 0.4 + targetEv * 0.6) * 10) / 10;
      await applySmartCameraControls({
        evOffset: runtime.evOffset,
        focusPoint: pose.targetPoint
      });
      syncPreviewFilterAndZoomStyle();
      const evSlider = document.getElementById('ctrl-ev-offset');
      if (evSlider) evSlider.value = String(runtime.evOffset);
    }
  }
  updateLiveCameraHudOnly();
}

function paintSimulationCanvasIfNeeded() {
  const simCanvas = document.getElementById('camera-sim-canvas');
  if (!simCanvas) return;
  const ctx = simCanvas.getContext('2d');
  drawSimulatedScene(ctx, simCanvas.width, simCanvas.height, runtime.demoScene);
}

async function mountCameraIfActive({ forceRestart = false } = {}) {
  if (runtime.activeTab !== 'camera') return;
  if (typeof document !== 'undefined' && document.hidden) return;
  paintSimulationCanvasIfNeeded();

  const videoEl = document.getElementById('camera-live-video');
  if (!videoEl) return;

  // 이미 카메라 스트림이 살아 있다면 끊지 않고 새 <video> 엘리먼트에 0ms 즉시 연결!
  if (!forceRestart && hasActiveCameraStream()) {
    reattachStreamIfActive(videoEl);
    syncPreviewFilterAndZoomStyle();
    return;
  }

  if (cameraBusy) return;
  cameraBusy = true;
  try {
    const res = await startCameraStream(videoEl, { facingMode: runtime.facingMode });
    if (res.ok) {
      runtime.cameraFallbackMsg = '';
      runtime.hardwareCapabilities = res.capabilities || { zoom: false, exposure: false, focus: false };
      videoEl.style.display = 'block';
      const pose = getPoseById(state.activePoseId);
      await applySmartCameraControls({
        zoomLevel: runtime.zoomLevel,
        evOffset: runtime.evOffset,
        focusPoint: pose.targetPoint
      });
      syncPreviewFilterAndZoomStyle();
    } else if (res.reason !== 'CANCELLED') {
      videoEl.style.display = 'none';
      runtime.hardwareCapabilities = { zoom: false, exposure: false, focus: false };
      runtime.cameraFallbackMsg = res.message || '모의 배경 모드로 작동 중입니다.';
      paintSimulationCanvasIfNeeded();
      syncPreviewFilterAndZoomStyle();
    }
    await runSceneRecognitionTick();
  } finally {
    cameraBusy = false;
  }
}

function syncShellChrome(tabId) {
  const isCam = tabId === 'camera';
  const shell = document.querySelector('.app-shell');
  const subHeader = document.getElementById('subpage-header');
  const subFooter = document.getElementById('subpage-footer');

  if (shell) shell.classList.toggle('is-camera-mode', isCam);
  if (subHeader) subHeader.hidden = isCam;
  if (subFooter) subFooter.hidden = isCam;

  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    const active = btn.getAttribute('data-tab-target') === tabId;
    btn.classList.toggle('is-active', active);
    if (btn.getAttribute('role') === 'tab') {
      btn.setAttribute('aria-selected', String(active));
    }
  });
}

function switchTab(tabId) {
  if (!['camera', 'poses', 'custom', 'studio', 'pro'].includes(tabId)) return;
  const prevTab = runtime.activeTab;
  runtime.activeTab = tabId;
  runtime.activeDrawer = null;

  if (prevTab === 'camera' && tabId !== 'camera') {
    runtime.isRecording = false;
    stopCameraStream(document.getElementById('camera-live-video'));
  }

  syncShellChrome(tabId);
  renderActiveTab();
  updateNativeBannerVisibility(state, tabId);
}

function renderActiveTab({ skipCameraRestart = false } = {}) {
  const host = document.getElementById('tab-panel-host');
  if (!host) return;
  syncShellChrome(runtime.activeTab);
  refreshAlignment();

  if (runtime.activeTab === 'camera') {
    host.innerHTML = renderCameraTab(state, runtime);
    paintSimulationCanvasIfNeeded();
    const videoEl = document.getElementById('camera-live-video');
    if (hasActiveCameraStream()) {
      reattachStreamIfActive(videoEl);
    } else if (!skipCameraRestart) {
      mountCameraIfActive();
    } else if (videoEl) {
      videoEl.style.display = 'none';
    }
    syncPreviewFilterAndZoomStyle();
  } else if (runtime.activeTab === 'poses') {
    host.innerHTML = renderPosesTab(state, runtime);
  } else if (runtime.activeTab === 'custom') {
    host.innerHTML = renderCustomTab(state, runtime);
  } else if (runtime.activeTab === 'studio') {
    host.innerHTML = renderStudioTab(state, runtime);
  } else if (runtime.activeTab === 'pro') {
    host.innerHTML = renderProTab(state);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('beta-pro-changed', { detail: { isPro: Boolean(state.monetization?.isPro) } }));
  }
}

function playShutterFeedback() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(30);
  }
  if (!state.settings.silentShutter && typeof AudioContext !== 'undefined') {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {
      // 무음 유지
    }
  }
}

function executePhotoCapture() {
  const videoEl = document.getElementById('camera-live-video');
  const pose = getPoseById(state.activePoseId);
  const filter = getFilterById(state.activeFilterId);
  playShutterFeedback();

  const captured = captureHighResFrame({
    videoEl,
    filterId: state.activeFilterId,
    intensityPct: state.filterIntensity,
    evOffset: runtime.evOffset,
    zoomLevel: runtime.zoomLevel,
    aspectRatio: state.settings.aspectRatio,
    mirror: runtime.facingMode === 'user',
    demoScene: runtime.demoScene
  });

  const report = analyzeCapturedPhoto({
    rgbaData: captured.analysisRgba,
    width: captured.analysisWidth,
    height: captured.analysisHeight,
    rollDeg: runtime.rollDeg,
    pitchDeg: runtime.pitchDeg,
    targetPitchDeg: pose.targetPitchDeg
  });

  runtime.lastCapture = {
    width: captured.width,
    height: captured.height,
    originalDataUrl: captured.originalDataUrl,
    filteredDataUrl: captured.filteredDataUrl,
    report
  };
  runtime.compareOriginal = false;

  state.recentShots = [
    {
      id: `shot_${Date.now()}`,
      poseId: state.activePoseId,
      score: report.totalScore,
      grade: report.gradeLabel,
      createdAt: new Date().toISOString()
    },
    ...state.recentShots
  ].slice(0, 6);
  persist();

  showToast(`찰칵 · ${filter.name} (${report.totalScore}점) · 좌측 하단 썸네일에서 저장하세요`);
  renderActiveTab({ skipCameraRestart: true });
}

async function handleToggleVideoRecording() {
  if (isVideoRecording()) {
    stopVideoRecording();
    runtime.isRecording = false;
    renderActiveTab({ skipCameraRestart: true });
    return;
  }

  const videoEl = document.getElementById('camera-live-video');
  const filter = getFilterById(state.activeFilterId);

  const res = await startVideoRecording({
    videoEl,
    recordAudio: Boolean(state.settings.videoAudio),
    aspectRatio: state.settings.aspectRatio,
    getLiveParams: () => ({
      filterId: state.activeFilterId,
      intensityPct: state.filterIntensity,
      evOffset: runtime.evOffset,
      zoomLevel: runtime.zoomLevel,
      mirror: runtime.facingMode === 'user',
      demoScene: runtime.demoScene
    }),
    onStop: (clip) => {
      if (runtime.lastVideo?.videoUrl) {
        try { URL.revokeObjectURL(runtime.lastVideo.videoUrl); } catch { /* 무시 */ }
      }
      runtime.lastVideo = {
        ...clip,
        filterName: getFilterById(state.activeFilterId).name
      };
      runtime.isRecording = false;
      runtime.recordingSec = 0;
      showToast(`🎬 ${clip.durationSec}초 영상 완료 · 좌측 하단 갤러리에서 저장하세요`);
      if (runtime.activeTab === 'camera' || runtime.activeTab === 'studio') {
        renderActiveTab({ skipCameraRestart: true });
      }
    }
  });

  if (!res.ok) {
    showToast(res.message || '동영상 녹화를 시작하지 못했습니다.');
    return;
  }

  runtime.isRecording = true;
  runtime.activeDrawer = null;
  runtime.recordingSec = 0;
  playShutterFeedback();
  showToast(`● ${filter.name} 비디오 녹화 시작`);
  renderActiveTab({ skipCameraRestart: true });
}

function rebuildStudioFilteredPreview(imageSrcUrl) {
  if (!imageSrcUrl) return;
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 900;
    canvas.height = img.naturalHeight || 1200;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (state.activeFilterId === 'original' || state.filterIntensity <= 0) {
      runtime.lastCapture.filteredDataUrl = runtime.lastCapture.originalDataUrl;
    } else {
      const srcData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const outPixels = applyFilmFilterToRgba({
        sourceRgba: srcData.data,
        width: canvas.width,
        height: canvas.height,
        filterId: state.activeFilterId,
        intensityPct: state.filterIntensity,
        evOffset: 0
      });
      ctx.putImageData(new ImageData(outPixels, canvas.width, canvas.height), 0, 0);
      runtime.lastCapture.filteredDataUrl = canvas.toDataURL('image/jpeg', 0.96);
    }
    if (runtime.activeTab === 'studio') renderActiveTab();
  };
  img.src = imageSrcUrl;
}

function buildCustomDraftFromRgba({ name, rgbaData, width, height, sensitivity = 55, colorKey = 'mint' }) {
  const extracted = extractSilhouetteRgba({
    rgbaData,
    width,
    height,
    sensitivity,
    colorKey
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.putImageData(new ImageData(extracted.rgba, width, height), 0, 0);

  runtime.customDraft = {
    name,
    sourceRgba: rgbaData,
    width,
    height,
    sensitivity,
    colorKey,
    edgeDensityPct: extracted.edgeDensityPct,
    edgeDataUrl: canvas.toDataURL('image/png')
  };
}

function loadImageFileToCanvas(file, maxWidth = 360) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('이미지 형식을 열 수 없습니다.'));
      img.onload = () => {
        const ratio = (img.naturalHeight || 400) / (img.naturalWidth || 300);
        const w = Math.min(maxWidth, img.naturalWidth || maxWidth);
        const h = Math.max(80, Math.round(w * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.95),
          rgbaData: imageData.data,
          width: w,
          height: h
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function applyRecommendedSceneNow(pose) {
  const recZoom = pose.recommendedZoomValue || 1.0;
  const recEv =
    runtime.liveScene && Number.isFinite(runtime.liveScene.recommendedEv)
      ? runtime.liveScene.recommendedEv
      : (pose.recommendedEvHint || 0);

  runtime.zoomLevel = recZoom;
  runtime.evOffset = recEv;
  runtime.tapFocusPoint = { ...pose.targetPoint };

  await applySmartCameraControls({
    zoomLevel: recZoom,
    evOffset: recEv,
    focusPoint: pose.targetPoint
  });

  if (tapFocusTimer) clearTimeout(tapFocusTimer);
  tapFocusTimer = setTimeout(() => {
    runtime.tapFocusPoint = null;
    if (runtime.activeTab === 'camera') renderActiveTab({ skipCameraRestart: true });
  }, 1400);

  const evStr = recEv >= 0 ? `+${recEv.toFixed(1)}` : recEv.toFixed(1);
  showToast(`⚡ 자동 세팅 · ${recZoom.toFixed(1)}x / ${evStr} EV`);
  renderActiveTab({ skipCameraRestart: true });
}

function bindEvents() {
  // 첫 터치 시 iOS 모션(수평계) 권한 자동 요청
  document.addEventListener(
    'click',
    () => {
      if (!motionPermissionRequested) {
        motionPermissionRequested = true;
        requestMotionSensorPermission();
      }
    },
    { passive: true }
  );

  document.getElementById('btn-splash-start')?.addEventListener('click', async () => {
    motionPermissionRequested = true;
    await requestMotionSensorPermission();
    const splash = document.getElementById('brand-splash');
    if (splash) splash.hidden = true;
    mountCameraIfActive({ forceRestart: true });
  });

  document.addEventListener('click', async (e) => {
    const tabBtn = e.target.closest('[data-tab-target]');
    if (tabBtn) {
      switchTab(tabBtn.getAttribute('data-tab-target'));
      return;
    }

    const jumpBtn = e.target.closest('[data-tab-jump]');
    if (jumpBtn) {
      switchTab(jumpBtn.getAttribute('data-tab-jump'));
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.getAttribute('data-action');

    if (action === 'tap-viewfinder-focus') {
      if (e.target.closest('button')) return;
      // 열려 있는 드로어가 있으면 뷰파인더 터치 시 깔끔하게 닫기 (iOS/푸디 표준 UX)
      if (runtime.activeDrawer) {
        runtime.activeDrawer = null;
        renderActiveTab({ skipCameraRestart: true });
        return;
      }
      const rect = actionEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const fx = Math.min(0.92, Math.max(0.08, (e.clientX - rect.left) / rect.width));
        const fy = Math.min(0.92, Math.max(0.08, (e.clientY - rect.top) / rect.height));
        runtime.tapFocusPoint = { x: fx, y: fy };
        await applySmartCameraControls({ focusPoint: runtime.tapFocusPoint });
        renderActiveTab({ skipCameraRestart: true });
        if (tapFocusTimer) clearTimeout(tapFocusTimer);
        tapFocusTimer = setTimeout(() => {
          runtime.tapFocusPoint = null;
          if (runtime.activeTab === 'camera') renderActiveTab({ skipCameraRestart: true });
        }, 1400);
      }
      return;
    }

    if (action === 'toggle-cam-drawer') {
      const targetDrawer = actionEl.getAttribute('data-drawer');
      runtime.activeDrawer = runtime.activeDrawer === targetDrawer ? null : targetDrawer;
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'close-cam-drawer') {
      runtime.activeDrawer = null;
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'select-aspect-ratio') {
      state.settings.aspectRatio = actionEl.getAttribute('data-ratio') || '4:3';
      runtime.activeDrawer = null;
      persist();
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'toggle-guide-visibility') {
      state.settings.showGuideOverlay = state.settings.showGuideOverlay === false;
      persist();
      showToast(state.settings.showGuideOverlay ? '구도 포커스 가이드 켜짐' : '순정 뷰파인더 모드 (가이드 숨김)');
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'close-modal') {
      closeModal();
    } else if (action === 'open-guide') {
      showGuideModal();
    } else if (action === 'open-privacy-policy') {
      showPrivacyPolicyModal();
    } else if (action === 'open-terms-of-service') {
      showTermsModal();
    } else if (action === 'capture-photo') {
      runtime.activeDrawer = null;
      executePhotoCapture();
    } else if (action === 'toggle-video-record') {
      await handleToggleVideoRecording();
    } else if (action === 'set-capture-mode') {
      const nextMode = actionEl.getAttribute('data-mode') === 'video' ? 'video' : 'photo';
      if (runtime.isRecording && nextMode !== 'video') {
        stopVideoRecording();
        runtime.isRecording = false;
      }
      runtime.captureMode = nextMode;
      runtime.activeDrawer = null;
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'toggle-audio-or-silent') {
      if (runtime.captureMode === 'video') {
        state.settings.videoAudio = !state.settings.videoAudio;
        showToast(state.settings.videoAudio ? '비디오 소리 녹음 ON' : '무음 비디오 모드');
      } else {
        state.settings.silentShutter = !state.settings.silentShutter;
        showToast(state.settings.silentShutter ? '무음 셔터 ON' : '셔터음 ON');
      }
      persist();
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'toggle-auto-assist') {
      state.settings.autoAssist = !state.settings.autoAssist;
      persist();
      if (state.settings.autoAssist) {
        await applyRecommendedSceneNow(getPoseById(state.activePoseId));
      } else {
        showToast('수동 노출·배율 모드');
        renderActiveTab({ skipCameraRestart: true });
      }
    } else if (action === 'apply-recommended-scene') {
      await applyRecommendedSceneNow(getPoseById(state.activePoseId));
    } else if (action === 'set-cam-filter-cat') {
      runtime.cameraFilterCat = actionEl.getAttribute('data-cat') || 'iphone';
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'set-studio-filter-cat') {
      runtime.studioFilterCat = actionEl.getAttribute('data-cat') || 'all';
      renderActiveTab();
    } else if (action === 'set-zoom') {
      const z = Number(actionEl.getAttribute('data-zoom')) || 1;
      runtime.zoomLevel = z;
      await applySmartCameraControls({ zoomLevel: z });
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'toggle-mirror-guide') {
      state.settings.mirrorGuide = !state.settings.mirrorGuide;
      persist();
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'switch-camera') {
      runtime.facingMode = runtime.facingMode === 'environment' ? 'user' : 'environment';
      await mountCameraIfActive({ forceRestart: true });
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'toggle-auto-shutter') {
      state.settings.autoShutter = !state.settings.autoShutter;
      persist();
      showToast(state.settings.autoShutter ? '초록 완료 시 자동 촬영 ON' : '초록 자동 촬영 OFF');
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'select-pose-quick' || action === 'apply-pose-to-camera') {
      const poseId = actionEl.getAttribute('data-pose-id');
      const pose = getPoseById(poseId);
      if (pose.isPro && !hasUnlockedProContent(state)) {
        showToast('PRO 구도입니다 · 상단 [PRO 켜기] 또는 PRO 탭에서 열어보세요');
        switchTab('pro');
        return;
      }
      state.activePoseId = pose.id;
      state.useCustomOverlay = false;
      state.settings.showGuideOverlay = true;
      runtime.pitchDeg = pose.targetPitchDeg;
      runtime.activeDrawer = null;
      if (state.settings.autoAssist) {
        runtime.zoomLevel = pose.recommendedZoomValue || 1.0;
        runtime.evOffset = pose.recommendedEvHint || 0;
        await applySmartCameraControls({
          zoomLevel: runtime.zoomLevel,
          evOffset: runtime.evOffset,
          focusPoint: pose.targetPoint
        });
      }
      persist();
      if (runtime.activeTab !== 'camera') {
        switchTab('camera');
      } else {
        renderActiveTab({ skipCameraRestart: true });
      }
      showToast(`${pose.title} (${pose.recommendedZoomValue.toFixed(1)}x)`);
    } else if (action === 'clear-custom-overlay') {
      state.useCustomOverlay = false;
      runtime.activeDrawer = null;
      persist();
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'select-filter') {
      const fid = actionEl.getAttribute('data-filter-id');
      const fMeta = getFilterById(fid);
      if (fMeta.isPro && !hasUnlockedProContent(state)) {
        showToast(`${fMeta.name}은 PRO 색감입니다 · PRO를 켜고 체험해 보세요`);
        switchTab('pro');
        return;
      }
      state.activeFilterId = fid;
      persist();
      syncPreviewFilterAndZoomStyle();
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'filter-pose-category') {
      runtime.selectedCategory = actionEl.getAttribute('data-category') || 'all';
      renderActiveTab();
    } else if (action === 'toggle-favorite') {
      const pid = actionEl.getAttribute('data-pose-id');
      if (state.favorites.includes(pid)) {
        state.favorites = state.favorites.filter((x) => x !== pid);
      } else {
        state.favorites = [...state.favorites, pid];
      }
      persist();
      renderActiveTab();
    } else if (action === 'load-sample-reference') {
      const c = document.createElement('canvas');
      c.width = 270;
      c.height = 360;
      drawSimulatedScene(c.getContext('2d'), 270, 360, 'sunset');
      const imgData = c.getContext('2d').getImageData(0, 0, 270, 360);
      buildCustomDraftFromRgba({
        name: '노을 피크닉 참고 구도',
        rgbaData: imgData.data,
        width: 270,
        height: 360,
        sensitivity: 55,
        colorKey: state.settings.guideColor
      });
      renderActiveTab();
      showToast('샘플 화보에서 투명 윤곽선을 추출했습니다');
    } else if (action === 'set-custom-color') {
      if (!runtime.customDraft) return;
      const ck = actionEl.getAttribute('data-color') || 'mint';
      const nameInput = document.getElementById('custom-guide-name');
      buildCustomDraftFromRgba({
        ...runtime.customDraft,
        name: nameInput?.value || runtime.customDraft.name,
        rgbaData: runtime.customDraft.sourceRgba,
        colorKey: ck
      });
      renderActiveTab();
    } else if (action === 'save-custom-guide') {
      if (!runtime.customDraft) return;
      const slot = getCustomGuideSlotStatus(state);
      if (!slot.canAdd) {
        showToast('커스텀 윤곽선 슬롯이 가득 찼습니다');
        switchTab('pro');
        return;
      }
      const nameInput = document.getElementById('custom-guide-name');
      const newItem = {
        id: `cg_${Date.now()}`,
        name: (nameInput?.value || runtime.customDraft.name || '내 참고 구도').trim().slice(0, 28),
        edgeDataUrl: runtime.customDraft.edgeDataUrl,
        sensitivity: runtime.customDraft.sensitivity,
        colorKey: runtime.customDraft.colorKey,
        createdAt: new Date().toISOString()
      };
      state.customGuides = [newItem, ...state.customGuides];
      state.useCustomOverlay = true;
      state.settings.showGuideOverlay = true;
      runtime.activeCustomId = newItem.id;
      runtime.customDraft = null;
      persist();
      switchTab('camera');
      showToast(`${newItem.name} 윤곽선 적용됨`);
    } else if (action === 'use-saved-custom') {
      const id = actionEl.getAttribute('data-id');
      runtime.activeCustomId = id;
      state.useCustomOverlay = true;
      state.settings.showGuideOverlay = true;
      persist();
      switchTab('camera');
    } else if (action === 'delete-saved-custom') {
      const id = actionEl.getAttribute('data-id');
      state.customGuides = state.customGuides.filter((g) => g.id !== id);
      if (runtime.activeCustomId === id) {
        runtime.activeCustomId = state.customGuides[0]?.id || null;
        if (!runtime.activeCustomId) state.useCustomOverlay = false;
      }
      persist();
      renderActiveTab();
    } else if (action === 'toggle-studio-compare') {
      runtime.compareOriginal = !runtime.compareOriginal;
      renderActiveTab();
    } else if (action === 'apply-studio-filter') {
      const fid = actionEl.getAttribute('data-filter-id');
      const fMeta = getFilterById(fid);
      if (fMeta.isPro && !hasUnlockedProContent(state)) {
        showToast(`${fMeta.name}은 PRO 색감입니다`);
        switchTab('pro');
        return;
      }
      state.activeFilterId = fid;
      runtime.compareOriginal = false;
      persist();
      if (runtime.lastCapture) {
        rebuildStudioFilteredPreview(runtime.lastCapture.originalDataUrl);
      } else {
        renderActiveTab();
      }
    } else if (action === 'download-original-photo') {
      if (!runtime.lastCapture) return;
      downloadDataUrl(runtime.lastCapture.originalDataUrl, `인생구도_원본_${Date.now()}.jpg`);
      showToast('순정 원본 사진 저장 완료');
    } else if (action === 'download-filtered-photo') {
      if (!runtime.lastCapture) return;
      const fName = getFilterById(state.activeFilterId).id;
      downloadDataUrl(runtime.lastCapture.filteredDataUrl, `인생구도_${fName}_${Date.now()}.jpg`);
      showToast('필터 보정 사진 저장 완료');
    } else if (action === 'download-recorded-video') {
      if (!runtime.lastVideo) return;
      downloadDataUrl(runtime.lastVideo.videoUrl, `인생구도_비디오_${Date.now()}.${runtime.lastVideo.ext}`);
      showToast('비디오 파일 저장 완료');
    } else if (action === 'watch-reward-ad') {
      const res = await runRewardedAdUnlock(state, getTodayKey());
      if (res.rewarded) persist();
      showToast(res.message);
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'purchase-pro') {
      const planKey = actionEl.getAttribute('data-plan') || 'lifetime';
      const res = await requestProPurchase(planKey);
      if (res.success) {
        didPurchaseDuringInit = true;
        state.monetization.isPro = true;
        state.monetization.planType = res.planType || planKey;
        state.monetization.purchasedAt = res.purchasedAt || new Date().toISOString();
        persist();
        updateNativeBannerVisibility(state, runtime.activeTab);
        showToast('인생구도 PRO 활성화 완료');
        renderActiveTab({ skipCameraRestart: true });
      } else {
        showToast(res.error);
      }
    } else if (action === 'restore-purchases') {
      const res = await restoreProPurchases();
      if (res.success && res.isPro) {
        didPurchaseDuringInit = true;
        state.monetization.isPro = true;
        state.monetization.planType = res.planType || 'lifetime';
        state.monetization.purchasedAt = res.purchasedAt || new Date().toISOString();
        persist();
        updateNativeBannerVisibility(state, runtime.activeTab);
      }
      showToast(res.message);
      renderActiveTab({ skipCameraRestart: true });
    } else if (action === 'toggle-setting') {
      const key = actionEl.getAttribute('data-key');
      if (key && key in state.settings) {
        state.settings[key] = !state.settings[key];
        persist();
        renderActiveTab({ skipCameraRestart: true });
      }
    } else if (action === 'export-backup') {
      const json = exportBackupJson(state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      downloadDataUrl(url, `insaenggudo_backup_${getTodayKey()}.json`);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('백업 파일 저장 완료');
    } else if (action === 'reset-all-data') {
      state = clearStoredState(state);
      runtime.customDraft = null;
      runtime.activeCustomId = null;
      showToast('설정이 초기화되었습니다');
      renderActiveTab({ skipCameraRestart: true });
    }
  });

  document.addEventListener('input', async (e) => {
    const t = e.target;
    if (t.matches('[data-action="adjust-ev-slider"]')) {
      state.settings.autoAssist = false;
      runtime.evOffset = Number(t.value) || 0;
      persist();
      syncPreviewFilterAndZoomStyle();
      updateLiveCameraHudOnly();
      const evStr = runtime.evOffset > 0 ? `+${runtime.evOffset.toFixed(1)}` : runtime.evOffset.toFixed(1);
      const span = t.parentElement?.querySelector('span');
      if (span) span.textContent = `밝기 ${evStr} EV`;
      await applySmartCameraControls({ evOffset: runtime.evOffset });
    } else if (t.matches('[data-action="adjust-custom-sensitivity"]')) {
      if (!runtime.customDraft) return;
      const nameInput = document.getElementById('custom-guide-name');
      buildCustomDraftFromRgba({
        ...runtime.customDraft,
        name: nameInput?.value || runtime.customDraft.name,
        rgbaData: runtime.customDraft.sourceRgba,
        sensitivity: Number(t.value) || 55
      });
      renderActiveTab();
    } else if (t.matches('[data-action="change-studio-filter-intensity"]')) {
      state.filterIntensity = Number(t.value) || 0;
      persist();
      if (runtime.lastCapture) {
        rebuildStudioFilteredPreview(runtime.lastCapture.originalDataUrl);
      }
    }
  });

  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'custom-photo-input' && t.files?.[0]) {
      try {
        const file = t.files[0];
        const loaded = await loadImageFileToCanvas(file, 360);
        buildCustomDraftFromRgba({
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 24) || '내 참고 사진',
          rgbaData: loaded.rgbaData,
          width: loaded.width,
          height: loaded.height,
          sensitivity: 55,
          colorKey: state.settings.guideColor
        });
        renderActiveTab();
        showToast('투명 윤곽선 추출 완료');
      } catch (err) {
        showToast(err.message || '사진을 불러오지 못했습니다.');
      } finally {
        t.value = '';
      }
    } else if (t.id === 'studio-import-input' && t.files?.[0]) {
      try {
        const loaded = await loadImageFileToCanvas(t.files[0], 1080);
        const pose = getPoseById(state.activePoseId);
        const report = analyzeCapturedPhoto({
          rgbaData: loaded.rgbaData,
          width: loaded.width,
          height: loaded.height,
          rollDeg: 0,
          pitchDeg: pose.targetPitchDeg,
          targetPitchDeg: pose.targetPitchDeg
        });
        runtime.lastCapture = {
          width: loaded.width,
          height: loaded.height,
          originalDataUrl: loaded.dataUrl,
          filteredDataUrl: loaded.dataUrl,
          report
        };
        rebuildStudioFilteredPreview(loaded.dataUrl);
        showToast(`구도 채점 ${report.totalScore}점`);
      } catch (err) {
        showToast(err.message || '사진을 분석하지 못했습니다.');
      } finally {
        t.value = '';
      }
    } else if (t.id === 'backup-import-input' && t.files?.[0]) {
      try {
        const text = await t.files[0].text();
        state = parseBackupJson(text, state);
        persist();
        renderActiveTab({ skipCameraRestart: true });
        showToast('백업 복원 완료');
      } catch (err) {
        showToast(err.message || '올바른 백업 파일이 아닙니다.');
      } finally {
        t.value = '';
      }
    }
  });

  // 스마트폰 가로/세로 방향을 자동 보정하는 기울기 센서 리스너
  window.addEventListener('deviceorientation', (ev) => {
    if (ev.gamma === null && ev.beta === null) return;
    runtime.lastRawBeta = ev.beta ?? 86;
    runtime.lastRawGamma = ev.gamma ?? 0;
    const angles = normalizeDeviceAngles({
      beta: runtime.lastRawBeta,
      gamma: runtime.lastRawGamma,
      orientationAngle: getScreenOrientationAngle()
    });
    runtime.rollDeg = angles.rollDeg;
    runtime.pitchDeg = angles.pitchDeg;
    refreshAlignment();
    updateLiveCameraHudOnly();
  });

  // 가로·세로 회전 시 센서 기준각 재계산 및 스트림 무중단 재정렬
  const handleOrientationChange = () => {
    const angles = normalizeDeviceAngles({
      beta: runtime.lastRawBeta,
      gamma: runtime.lastRawGamma,
      orientationAngle: getScreenOrientationAngle()
    });
    runtime.rollDeg = angles.rollDeg;
    runtime.pitchDeg = angles.pitchDeg;
    refreshAlignment();
    if (runtime.activeTab === 'camera') {
      const videoEl = document.getElementById('camera-live-video');
      if (hasActiveCameraStream()) reattachStreamIfActive(videoEl);
      updateLiveCameraHudOnly();
    }
  };
  window.addEventListener('orientationchange', handleOrientationChange);
  window.addEventListener('resize', handleOrientationChange);

  document.addEventListener('visibilitychange', () => {
    const videoEl = document.getElementById('camera-live-video');
    if (document.hidden) {
      runtime.isRecording = false;
      stopCameraStream(videoEl);
    } else if (runtime.activeTab === 'camera') {
      mountCameraIfActive({ forceRestart: true });
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (runtime.activeDrawer) {
        runtime.activeDrawer = null;
        renderActiveTab({ skipCameraRestart: true });
      } else {
        closeModal();
      }
    }
  });

  setInterval(() => {
    if (isVideoRecording()) {
      const sec = getRecordingElapsedSec();
      if (sec !== runtime.recordingSec) {
        runtime.recordingSec = sec;
        const timerEl = document.getElementById('cam-rec-timer');
        if (timerEl) {
          const m = String(Math.floor(sec / 60)).padStart(2, '0');
          const s = String(sec % 60).padStart(2, '0');
          timerEl.textContent = `● ${m}:${s}`;
        }
      }
      return;
    }

    if (runtime.activeTab !== 'camera' || runtime.captureMode !== 'photo' || !state.settings.autoShutter) {
      if (runtime.autoShutterPct !== 0) {
        runtime.autoShutterPct = 0;
        updateLiveCameraHudOnly();
      }
      return;
    }

    const prog = computeAutoShutterProgress({
      isGreenLight: runtime.alignment.isGreenLight,
      greenSinceMs: runtime.greenSinceMs,
      nowMs: Date.now()
    });
    runtime.autoShutterPct = prog.progressPct;
    updateLiveCameraHudOnly();

    if (prog.shouldFire && !runtime.autoShutterFiredForCurrentHold) {
      runtime.autoShutterFiredForCurrentHold = true;
      executePhotoCapture();
    }
  }, 150);

  setInterval(() => {
    runSceneRecognitionTick();
  }, 1000);
}

async function bootstrap() {
  renderActiveTab({ skipCameraRestart: true });
  bindEvents();
  // 시작 스플래시 없이 즉시 실제 카메라 가동!
  mountCameraIfActive({ forceRestart: true });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const snapshotBeforeSync = state.monetization.isPro;
  const syncRes = await initMonetization({
    monetization: { ...state.monetization }
  });
  if (syncRes.synced && !didPurchaseDuringInit) {
    state.monetization.isPro = syncRes.isPro;
    persist();
    if (snapshotBeforeSync !== syncRes.isPro && runtime.activeTab === 'pro') {
      renderActiveTab({ skipCameraRestart: true });
    }
  }
}

bootstrap();

if (typeof window !== 'undefined') {
  window.__BETA_APP_BRIDGE__ = {
    appName: '인생구도',
    getPro: () => Boolean(state.monetization?.isPro),
    setPro: (nextBool) => {
      state.monetization.isPro = Boolean(nextBool);
      state.monetization.planType = nextBool ? 'lifetime' : null;
      persist();
      closeModal();
      renderActiveTab({ skipCameraRestart: true });
      showToast(nextBool ? '[테스트 모드] PRO 24종 구도 · 20종 아이폰 색감 열림' : '[테스트 모드] 일반 무료 버전 전환');
    }
  };
  window.dispatchEvent(new CustomEvent('beta-bridge-ready'));
}
