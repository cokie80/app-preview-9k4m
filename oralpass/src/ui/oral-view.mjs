import { ORAL_QUESTIONS, TRACK_OPTIONS } from '../data/oral-questions.mjs';
import { drawMockExamQuestions, isQuestionAccessible } from '../core/exam-engine.mjs';
import { canStartMockExam, getRemainingMockExams, isProActive, isQuestionsUnlocked } from '../services/monetization.mjs';
import { isSpeechSupported, speakKorean, startAudioPlaylist, stopAudioPlaylist } from '../services/voice-recorder.mjs';
import { escapeHtml, showToast } from './dom.mjs';
import { renderOralQuestionCard } from './oral-result.mjs';
import { createMockSessionState, renderMockSession } from './oral-session.mjs';
import { openProModal } from './pro-modal.mjs';
import { openGuideModal } from './guide-modal.mjs';

const INITIAL_VISIBLE_Q = 8;
const viewState = {
  filterTrack: 'all',
  expandedId: null,
  activeSession: null,
  audioPlayingId: null,
  audioSpeed: 1.0,
  showAllQuestions: false
};

export function resetOralViewMediaState() {
  viewState.audioPlayingId = null;
}

export function renderOralView(container, ctx) {
  if (viewState.activeSession) {
    renderMockSession(container, viewState.activeSession, ctx, () => {
      viewState.activeSession = null;
      renderOralView(container, ctx);
    });
    return;
  }

  const unlocked = isQuestionsUnlocked(ctx.state);
  const isPro = isProActive(ctx.state);
  const remaining = getRemainingMockExams(ctx.state);
  const remainingText = isPro ? '무제한 (PRO)' : `오늘 무료 잔여 ${remaining}회`;

  const filteredQuestions = ORAL_QUESTIONS.filter((q) => {
    if (viewState.filterTrack === 'bookmarks') return ctx.state.bookmarks.includes(q.id);
    if (viewState.filterTrack === 'all') return true;
    return q.track === viewState.filterTrack;
  });
  const canCollapseList = !viewState.showAllQuestions && !viewState.audioPlayingId && filteredQuestions.length > INITIAL_VISIBLE_Q;
  const visibleQuestions = canCollapseList ? filteredQuestions.slice(0, INITIAL_VISIBLE_Q) : filteredQuestions;

  container.innerHTML = `
    <div class="quick-howto-strip">
      <span>① 위에서 4문항 실전 면접 연습 ➔ ② 아래 기출 카드로 모범답변 암기</span>
      <button type="button" id="btn-inline-guide" class="btn btn--sm" style="min-height:34px; padding:4px 10px;">쉬운 사용법</button>
    </div>

    <section class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">실전 4문항 구술 모의면접</h2>
          <p class="section-desc">45초 타이머 · 면접관 음성 출제 · 내 답변 녹음 · 70점 합격 판정</p>
        </div>
        <span class="badge ${remaining > 0 || isPro ? 'badge--brand' : 'badge--alert'} tabular-nums">${remainingText}</span>
      </div>

      <div class="grid-cards">
        <div class="question-box">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
            <strong>생체 2급 실전 (4문항 · 100점)</strong>
            <span class="badge badge--brand">규정 2 + 지도 2</span>
          </div>
          <p class="section-desc" style="margin:0 0 10px;">체육지도자 구술 공개 시행계획 참고 구성 (4문항 · 100점)</p>
          <button type="button" class="btn btn--primary btn--block" data-start-exam="kspo">생체 2급 모의면접 시작</button>
        </div>

        <div class="question-box">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
            <strong>필라테스 실전 (4문항 · 100점)</strong>
            <span class="badge badge--pass">큐잉 · 금기사항</span>
          </div>
          <p class="section-desc" style="margin:0 0 10px;">해부학 정렬, 호흡 큐잉, 질환별 대체 동작 실전 구술 평가입니다.</p>
          <button type="button" class="btn btn--primary btn--block" data-start-exam="pilates">필라테스 모의면접 시작</button>
        </div>
      </div>

      ${!isPro ? `
        <div style="margin-top:12px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <span class="section-desc" style="margin:0;">짧은 광고를 보면 오늘 <strong>모의면접 +2회</strong>와 <strong>48문항 전체</strong>가 열립니다.</span>
          <button type="button" id="btn-open-reward-oral" class="btn btn--sm btn--soft">광고 보고 오늘 +2회 해금</button>
        </div>
      ` : ''}
    </section>

    <section class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">엄선 기출 48문항 &amp; 출퇴근 오디오북</h2>
          <p class="section-desc">무료 18문항 기본 제공 · 심화 30문항은 광고 또는 PRO로 열람</p>
        </div>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <select id="select-audio-speed" class="select-inline" aria-label="음성 재생 속도">
            <option value="0.9" ${viewState.audioSpeed === 0.9 ? 'selected' : ''}>0.9x</option>
            <option value="1" ${viewState.audioSpeed === 1 ? 'selected' : ''}>1.0x</option>
            <option value="1.15" ${viewState.audioSpeed === 1.15 ? 'selected' : ''}>1.15x</option>
          </select>
          <button type="button" id="btn-audiobook" class="btn btn--sm ${viewState.audioPlayingId ? 'btn--danger' : 'btn--soft'}">
            ${viewState.audioPlayingId ? '연속 듣기 중지' : '출퇴근 연속 듣기 (PRO)'}
          </button>
        </div>
      </div>

      <div class="chip-row" style="margin-bottom:12px;" role="group" aria-label="기출 영역 필터">
        ${TRACK_OPTIONS.map((t) => `
          <button type="button" class="chip" data-track="${t.id}" aria-pressed="${viewState.filterTrack === t.id}">${escapeHtml(t.label)}</button>
        `).join('')}
        <button type="button" class="chip" data-track="bookmarks" aria-pressed="${viewState.filterTrack === 'bookmarks'}">
          약점 북마크(${ctx.state.bookmarks.length})
        </button>
      </div>

      ${filteredQuestions.length === 0 ? `
        <div class="question-box" style="text-align:center;">
          <p class="section-desc" style="margin:0;">저장된 약점 북마크 문항이 없습니다. 모의면접이나 기출 목록에서 북마크를 눌러 추가해 보세요.</p>
        </div>
      ` : `
        <div class="stack-list">
          ${visibleQuestions.map((q) => renderOralQuestionCard(q, {
            accessible: isQuestionAccessible(q, unlocked),
            expanded: viewState.expandedId === q.id,
            bookmarked: ctx.state.bookmarks.includes(q.id),
            isPlaying: viewState.audioPlayingId === q.id
          })).join('')}
        </div>
        ${filteredQuestions.length > INITIAL_VISIBLE_Q ? `
          <button type="button" id="btn-toggle-all-q" class="btn btn--block" style="margin-top:12px;">
            ${canCollapseList ? `+ 나머지 ${filteredQuestions.length - INITIAL_VISIBLE_Q}문항 더 보기 (총 ${filteredQuestions.length}문항)` : '핵심 8문항만 간단히 보기 ▴'}
          </button>
        ` : ''}
      `}
    </section>
  `;

  container.querySelectorAll('[data-start-exam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!canStartMockExam(ctx.state)) {
        openProModal(ctx, '오늘의 무료 모의면접 1회를 모두 사용했습니다. 광고 시청 시 +2회를 바로 받습니다.');
        return;
      }
      const mode = btn.getAttribute('data-start-exam');
      const qs = drawMockExamQuestions(ORAL_QUESTIONS, mode, unlocked);
      ctx.consumeExam();
      viewState.activeSession = createMockSessionState(mode, qs);
      renderOralView(container, ctx);
    });
  });

  container.querySelector('#btn-inline-guide')?.addEventListener('click', () => openGuideModal());
  container.querySelector('#btn-toggle-all-q')?.addEventListener('click', () => {
    viewState.showAllQuestions = !viewState.showAllQuestions;
    renderOralView(container, ctx);
  });
  container.querySelector('#btn-open-reward-oral')?.addEventListener('click', () => {
    openProModal(ctx, '보상형 광고를 시청하면 오늘 하루 심화 30문항 포함 48문항 전체와 모의면접 +2회가 열립니다.');
  });

  container.querySelector('#select-audio-speed')?.addEventListener('change', (e) => {
    viewState.audioSpeed = Number(e.target.value) || 1.0;
  });

  container.querySelector('#btn-audiobook')?.addEventListener('click', () => {
    if (viewState.audioPlayingId) {
      stopAudioPlaylist();
      viewState.audioPlayingId = null;
      renderOralView(container, ctx);
      return;
    }
    if (!isPro) {
      openProModal(ctx, '출퇴근용 연속 음성 듣기(오디오북 모드)는 구술패스 PRO 전용 기능입니다.');
      return;
    }
    if (!isSpeechSupported()) {
      showToast('현재 기기에서 음성 읽기(TTS)를 지원하지 않습니다. 문항 카드의 모범답변 자막을 펼쳐 학습해 주세요.');
      return;
    }
    const playable = filteredQuestions.filter((q) => isQuestionAccessible(q, unlocked));
    if (playable.length === 0) {
      showToast('재생할 문항이 없습니다.');
      return;
    }
    startAudioPlaylist(playable, {
      rate: viewState.audioSpeed,
      onUnsupported: (msg) => showToast(msg),
      onTrackChange: (_idx, q) => {
        viewState.audioPlayingId = q.id;
        renderOralView(container, ctx);
      },
      onComplete: () => {
        viewState.audioPlayingId = null;
        showToast('선택 영역 오디오북 재생을 완료했습니다.');
        renderOralView(container, ctx);
      }
    });
  });

  container.querySelectorAll('[data-track]').forEach((btn) => {
    btn.addEventListener('click', () => { viewState.filterTrack = btn.getAttribute('data-track'); renderOralView(container, ctx); });
  });
  container.querySelectorAll('[data-toggle-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-q');
      viewState.expandedId = viewState.expandedId === id ? null : id;
      renderOralView(container, ctx);
    });
  });

  container.querySelectorAll('[data-speak-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = ORAL_QUESTIONS.find((item) => item.id === btn.getAttribute('data-speak-q'));
      if (!q) return;
      const res = speakKorean(`${q.question} 모범 답변. ${q.modelAnswer}`, viewState.audioSpeed);
      if (!res.supported) {
        viewState.expandedId = q.id;
        showToast('음성 읽기(TTS) 미지원 기기입니다. 모범답변 자막을 펼쳐 표시합니다.');
        renderOralView(container, ctx);
      }
    });
  });

  container.querySelectorAll('[data-bm-list]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.toggleBookmark(btn.getAttribute('data-bm-list'));
      renderOralView(container, ctx);
    });
  });

  container.querySelectorAll('[data-unlock-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProModal(ctx, '심화 기출 30문항은 보상형 광고(오늘 하루 전체 열기) 또는 PRO로 열람할 수 있습니다.');
    });
  });
}
