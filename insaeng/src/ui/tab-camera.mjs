import { POSES_DB, getPoseById, buildOpticalGuideSvg } from '../data/poses-db.mjs';
import { getFilterById, getFiltersByCategory } from '../data/filters-db.mjs';
import { getPreviewCssFilter } from '../core/filter-engine.mjs';
import { hasUnlockedProContent } from '../services/monetization.mjs';
import { escapeHtml } from './dom.mjs';

function formatRecTimer(sec = 0) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function getAspectClassAndLabel(aspectRatio) {
  if (aspectRatio === 'full') return { cls: 'ratio-full', label: 'FULL' };
  if (aspectRatio === '9:16' || aspectRatio === '16:9') return { cls: 'ratio-16-9', label: '16:9' };
  if (aspectRatio === '1:1') return { cls: 'ratio-1-1', label: '1:1' };
  return { cls: 'ratio-4-3', label: '4:3' };
}

export function renderCameraTab(state, runtime) {
  const pose = getPoseById(state.activePoseId);
  const filter = getFilterById(state.activeFilterId);
  const unlockedPro = hasUnlockedProContent(state);
  const evVal = Number(runtime.evOffset) || 0;
  const cssFilter = getPreviewCssFilter(state.activeFilterId, state.filterIntensity, evVal);

  const activeCustom =
    state.useCustomOverlay && state.customGuides.length > 0
      ? state.customGuides.find((g) => g.id === runtime.activeCustomId) || state.customGuides[0]
      : null;

  const align = runtime.alignment;
  const isOverallReady = align.isGreenLight;
  const pointerOffset = {
    dx: Math.round(align.rollDeg * 4.5),
    dy: Math.round((align.pitchDeg - pose.targetPitchDeg) * 3.5)
  };

  const { cls: ratioCls, label: ratioLabel } = getAspectClassAndLabel(state.settings.aspectRatio);
  const isFullRatio = state.settings.aspectRatio === 'full';
  const isVideoMode = runtime.captureMode === 'video';
  const isRec = Boolean(runtime.isRecording);
  const openDrawer = runtime.activeDrawer; // null | 'pose' | 'filter' | 'ratio'
  const showGuide = state.settings.showGuideOverlay !== false;

  const evStr = evVal > 0 ? `+${evVal.toFixed(1)}` : evVal.toFixed(1);
  const recEv = runtime.liveScene?.recommendedEv ?? (pose.recommendedEvHint || 0);
  const recEvStr = recEv > 0 ? `+${recEv.toFixed(1)}` : recEv.toFixed(1);
  const recZoom = pose.recommendedZoomValue || 1.0;

  const filterCat = runtime.cameraFilterCat || 'iphone';
  const drawerFilters = getFiltersByCategory(filterCat);

  const thumbImg = runtime.lastCapture?.filteredDataUrl || '';

  return `
    <div class="native-cam-screen ${isFullRatio ? 'is-ratio-full' : ''}">
      <!-- 1. 상단 아이폰 순정 미니멀 컨트롤 바 -->
      <div class="ios-top-bar">
        <div class="ios-top-group">
          <button type="button" class="ios-icon-pill ${(!isVideoMode && !state.settings.silentShutter) || (isVideoMode && state.settings.videoAudio) ? 'is-yellow' : ''}" data-action="toggle-audio-or-silent" aria-label="소리 및 무음 전환">
            ${
              isVideoMode
                ? state.settings.videoAudio ? '🎙️' : '🔇'
                : state.settings.silentShutter ? '🔇' : '🔊'
            }
          </button>

          <button type="button" class="ios-icon-pill ${openDrawer === 'ratio' ? 'is-yellow' : ''}" data-action="toggle-cam-drawer" data-drawer="ratio" aria-label="화면 비율 선택">
            ${ratioLabel}
          </button>
        </div>

        ${
          isRec
            ? `<span id="cam-rec-timer" class="cam-rec-badge">● ${formatRecTimer(runtime.recordingSec)}</span>`
            : `
          <button type="button" id="btn-top-ev" class="ios-ev-indicator ${Math.abs(evVal) >= 0.05 || state.settings.autoAssist ? 'is-active' : ''}" data-action="apply-recommended-scene" aria-label="자동 밝기·배율 맞춤">
            <span id="top-ev-val" class="ios-ev-val">${evStr}</span>
            <span class="ios-ev-lbl">${state.settings.autoAssist ? 'AUTO EV' : 'EV'}</span>
          </button>
        `
        }

        <div class="ios-top-group">
          <button type="button" class="ios-icon-pill ${showGuide ? 'is-yellow' : ''}" data-action="toggle-guide-visibility" aria-label="구도 가이드 켜기/끄기">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="2.5"/></svg>
          </button>

          <button type="button" class="ios-icon-pill" data-tab-jump="pro" aria-label="설정 및 PRO 메뉴">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
          </button>
        </div>
      </div>

      <!-- 2. 중앙 뷰파인더 스테이지 (가로·세로 및 FULL/4:3/16:9/1:1 완벽 대응) -->
      <div class="ios-stage">
        <div id="camera-viewfinder" class="viewfinder-wrap ${ratioCls}" data-action="tap-viewfinder-focus">
          <canvas id="camera-sim-canvas" class="viewfinder-sim-canvas" width="540" height="720" style="filter:${cssFilter}; transform: scale(${runtime.softwareZoomScale || 1});"></canvas>
          <video id="camera-live-video" class="viewfinder-video" playsinline webkit-playsinline muted autoplay style="filter:${cssFilter}; transform: ${runtime.facingMode === 'user' ? 'scaleX(-1) ' : ''}scale(${runtime.softwareZoomScale || 1});"></video>

          ${
            showGuide
              ? `
            <button type="button" id="ios-micro-status" class="ios-micro-status ${isOverallReady ? 'is-ready' : ''}" data-action="apply-recommended-scene">
              <span class="micro-dot" aria-hidden="true"></span>
              <span id="coach-micro-text">
                ${
                  isOverallReady
                    ? `준비 완료 · ${escapeHtml(filter.name)}`
                    : `${escapeHtml(align.shortHint || '포커스 맞춤')} · 권장 ${recZoom.toFixed(1)}x / ${recEvStr}EV`
                }
              </span>
            </button>

            <div class="level-horizon-bar" aria-hidden="true">
              <div id="level-horizon-needle" class="level-horizon-needle ${align.isRollOk ? 'is-ok' : ''}" style="transform: rotate(${-align.rollDeg}deg);"></div>
            </div>

            <div class="overlay-layer" style="opacity: ${(state.settings.guideOpacity / 100).toFixed(2)};">
              ${
                activeCustom
                  ? `<img src="${activeCustom.edgeDataUrl}" alt="내 참고 윤곽선 가이드" class="overlay-custom-img ${state.settings.mirrorGuide ? 'is-mirrored' : ''}" />`
                  : `
                <svg id="optic-guide-svg" viewBox="0 0 300 400" preserveAspectRatio="none" class="overlay-svg ${state.settings.mirrorGuide ? 'is-mirrored' : ''}" aria-label="${escapeHtml(pose.title)} 가이드">
                  <!-- 아이폰 순정 얇은 화이트 3분할 기본선 -->
                  <g stroke="rgba(255,255,255,0.22)" stroke-width="0.7">
                    <line x1="100" y1="0" x2="100" y2="400"/><line x1="200" y1="0" x2="200" y2="400"/>
                    <line x1="0" y1="133.3" x2="300" y2="133.3"/><line x1="0" y1="266.6" x2="300" y2="266.6"/>
                  </g>
                  ${buildOpticalGuideSvg(pose, {
                    showContour: state.settings.showContour,
                    isMatched: isOverallReady,
                    pointerOffset
                  })}
                </svg>
              `
              }
            </div>
          `
              : `
            <!-- 가이드 숨김 시 아이폰 순정 얇은 3분할선만 은은하게 표시 -->
            <div class="overlay-layer">
              <svg viewBox="0 0 300 400" preserveAspectRatio="none" class="overlay-svg" aria-hidden="true">
                <g stroke="rgba(255,255,255,0.24)" stroke-width="0.7">
                  <line x1="100" y1="0" x2="100" y2="400"/><line x1="200" y1="0" x2="200" y2="400"/>
                  <line x1="0" y1="133.3" x2="300" y2="133.3"/><line x1="0" y1="266.6" x2="300" y2="266.6"/>
                </g>
              </svg>
            </div>
          `
          }

          ${
            runtime.tapFocusPoint
              ? `
            <div class="tap-focus-reticle" style="left:${Math.round(runtime.tapFocusPoint.x * 100)}%; top:${Math.round(runtime.tapFocusPoint.y * 100)}%;">
              <span class="tap-focus-sun">☀</span>
            </div>
          `
              : ''
          }

          <!-- 아이폰 순정 원형 줌 다이얼 (.5 / 1x / 1.5 / 2) -->
          <div class="ios-zoom-ring-bar" role="group" aria-label="배율 선택">
            ${[
              { z: 0.5, lbl: '.5' },
              { z: 1, lbl: '1' },
              { z: 1.5, lbl: '1.5' },
              { z: 2, lbl: '2' }
            ]
              .map(({ z, lbl }) => {
                const active = Math.abs(runtime.zoomLevel - z) < 0.08;
                return `
                  <button type="button" class="ios-zoom-circle ${active ? 'is-active' : ''}" data-action="set-zoom" data-zoom="${z}">
                    ${active ? `${lbl}x` : lbl}
                  </button>
                `;
              })
              .join('')}
          </div>

          <div id="auto-shutter-bar" class="auto-shutter-bar" style="width: ${runtime.autoShutterPct || 0}%;"></div>
        </div>
      </div>

      <!-- 3. 푸디·소다·다즈캠식 슬라이드업 팝업 드로어 (열렸을 때만 셔터 위에 겹쳐 표시) -->
      ${
        openDrawer === 'ratio'
          ? `
        <div class="cam-floating-drawer" role="region" aria-label="화면 비율 및 보조 옵션">
          <div class="drawer-top-row">
            <span style="font-size:0.77rem; font-weight:800; color:#FFFFFF;">화면 비율 · 촬영 보조</span>
            <button type="button" class="drawer-close-mini" data-action="close-cam-drawer" aria-label="닫기">✕</button>
          </div>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-bottom:10px;">
            ${[
              ['4:3', '4:3 기본'],
              ['full', 'FULL 전체'],
              ['9:16', '16:9 와이드'],
              ['1:1', '1:1 정방형']
            ]
              .map(
                ([val, txt]) => `
              <button type="button" class="drawer-item-card ${state.settings.aspectRatio === val ? 'is-active' : ''}" style="min-width:0; padding:9px 4px;" data-action="select-aspect-ratio" data-ratio="${val}">
                <span class="drawer-item-name">${txt}</span>
              </button>
            `
              )
              .join('')}
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="drawer-seg-btn ${state.settings.autoAssist ? 'is-active' : ''}" data-action="toggle-auto-assist">
              ${state.settings.autoAssist ? '✨ 자동 밝기·줌 ON' : '자동 밝기·줌 OFF'}
            </button>
            <button type="button" class="drawer-seg-btn ${state.settings.autoShutter ? 'is-active' : ''}" data-action="toggle-auto-shutter">
              ${state.settings.autoShutter ? '🟢 초록 자동셔터 ON' : '초록 자동셔터 OFF'}
            </button>
            <button type="button" class="drawer-seg-btn ${state.settings.mirrorGuide ? 'is-active' : ''}" data-action="toggle-mirror-guide">
              가이드 좌우반전
            </button>
          </div>
        </div>
      `
          : openDrawer === 'pose'
            ? `
        <div class="cam-floating-drawer" role="region" aria-label="구도 빠른 선택">
          <div class="drawer-top-row">
            <div class="drawer-seg-group">
              <button type="button" class="drawer-seg-btn is-active">인기 구도</button>
              <button type="button" class="drawer-seg-btn" data-tab-jump="poses">전체 24종 도감 →</button>
              <button type="button" class="drawer-seg-btn" data-tab-jump="custom">+ 내 사진 윤곽선</button>
            </div>
            <button type="button" class="drawer-close-mini" data-action="close-cam-drawer" aria-label="닫기">✕</button>
          </div>
          <div class="drawer-h-scroll">
            ${
              activeCustom
                ? `
              <button type="button" class="drawer-item-card" data-action="clear-custom-overlay">
                <span class="drawer-item-name">기본 광학 복귀</span>
                <span class="drawer-item-sub">윤곽선 끄기</span>
              </button>
            `
                : ''
            }
            ${POSES_DB.map((p) => {
              const locked = p.isPro && !unlockedPro;
              const selected = !activeCustom && state.activePoseId === p.id;
              return `
                <button type="button" class="drawer-item-card ${selected ? 'is-active' : ''}" data-action="select-pose-quick" data-pose-id="${p.id}">
                  <span class="drawer-item-name">${locked ? '🔒 ' : ''}${escapeHtml(p.title.slice(0, 10))}</span>
                  <span class="drawer-item-sub">${p.recommendedZoomValue.toFixed(1)}x · ${p.recommendedEvHint >= 0 ? `+${p.recommendedEvHint}` : p.recommendedEvHint}EV</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `
            : openDrawer === 'filter'
              ? `
        <div class="cam-floating-drawer" role="region" aria-label="아이폰 기종 및 필터 선택">
          <div class="drawer-top-row">
            <div class="drawer-seg-group">
              <button type="button" class="drawer-seg-btn ${filterCat === 'iphone' ? 'is-active' : ''}" data-action="set-cam-filter-cat" data-cat="iphone">📱 아이폰 기종</button>
              <button type="button" class="drawer-seg-btn ${filterCat === 'film' ? 'is-active' : ''}" data-action="set-cam-filter-cat" data-cat="film">🎞️ 감성 필름</button>
            </div>
            <button type="button" class="drawer-close-mini" data-action="close-cam-drawer" aria-label="닫기">✕</button>
          </div>

          <div class="drawer-h-scroll">
            ${drawerFilters
              .map((f) => {
                const locked = f.isPro && !unlockedPro;
                return `
                  <button type="button" class="drawer-item-card ${state.activeFilterId === f.id ? 'is-active' : ''}" data-action="select-filter" data-filter-id="${f.id}">
                    <span class="drawer-item-dot" style="background:${f.accent};"></span>
                    <span class="drawer-item-name">${locked ? '🔒 ' : ''}${escapeHtml(f.name)}</span>
                    <span class="drawer-item-sub">${escapeHtml(f.subLabel || f.badge)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="drawer-slider-row">
            <span>밝기 ${evStr} EV</span>
            <input id="ctrl-ev-offset" type="range" min="-1.2" max="1.2" step="0.1" value="${evVal}" data-action="adjust-ev-slider" aria-label="밝기 노출 조절" />
            <button type="button" class="drawer-seg-btn" style="padding:3px 8px;" data-action="apply-recommended-scene">AUTO</button>
          </div>
        </div>
      `
              : ''
      }

      <!-- 4. 하단 아이폰 순정 컨트롤 독 (2단 심플 대칭 구조) -->
      <div class="ios-bottom-dock">
        <!-- 윗줄: [좌측 구도 선택] — [중앙 대형 셔터] — [우측 아이폰 기종·필터(:::) 선택] -->
        <div class="ios-primary-row">
          <button type="button" class="ios-round-tool ${openDrawer === 'pose' ? 'is-active' : ''}" data-action="toggle-cam-drawer" data-drawer="pose" aria-label="구도 선택 팔레트 열기">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/>
            </svg>
          </button>

          <button type="button" class="ios-shutter-outer ${isOverallReady && showGuide ? 'is-ready-ring' : ''}" data-action="${isVideoMode ? 'toggle-video-record' : 'capture-photo'}" aria-label="${isVideoMode ? '동영상 녹화' : '사진 촬영'}">
            <span class="ios-shutter-inner ${isVideoMode ? 'is-video' : ''} ${isRec ? 'is-recording' : ''}"></span>
          </button>

          <button type="button" class="ios-round-tool ${openDrawer === 'filter' || state.activeFilterId !== 'original' ? 'is-active' : ''}" data-action="toggle-cam-drawer" data-drawer="filter" aria-label="아이폰 기종 및 필터 선택">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="7" cy="9" r="2"/><circle cx="12" cy="9" r="2"/><circle cx="17" cy="9" r="2"/>
              <circle cx="7" cy="15" r="2"/><circle cx="12" cy="15" r="2"/><circle cx="17" cy="15" r="2"/>
            </svg>
          </button>
        </div>

        <!-- 아랫줄: [좌측 갤러리·채점 원형 썸네일] — [비디오 | 사진 캡슐] — [우측 전후면 렌즈 전환] -->
        <div class="ios-secondary-row">
          <button type="button" class="ios-gallery-thumb" data-tab-jump="studio" aria-label="촬영한 사진·영상 및 구도 채점 보기">
            ${
              thumbImg
                ? `<img src="${thumbImg}" alt="최근 촬영 썸네일" />`
                : `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`
            }
          </button>

          <div class="ios-mode-capsule" role="tablist" aria-label="비디오 또는 사진 모드">
            <button type="button" class="ios-mode-pill ${isVideoMode ? 'is-active' : ''}" data-action="set-capture-mode" data-mode="video">비디오</button>
            <button type="button" class="ios-mode-pill ${!isVideoMode ? 'is-active' : ''}" data-action="set-capture-mode" data-mode="photo">사진</button>
          </div>

          <button type="button" class="ios-round-tool" data-action="switch-camera" aria-label="전면·후면 카메라 전환">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `;
}
