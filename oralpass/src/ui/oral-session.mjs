import { scoreQuestionByKeywords, evaluateMockExam } from '../core/exam-engine.mjs';
import { createAnswerRecorder, revokeAudioUrl, speakKorean, stopAllActiveRecorders, stopSpeaking } from '../services/voice-recorder.mjs';
import { escapeHtml, showToast } from './dom.mjs';
import { renderMockResultView } from './oral-result.mjs';
import { renderTimerRingSvg, updateTimerRingDom } from './timer-ring-svg.mjs';

const QUESTION_SECONDS = 45;
let activeTimerId = null;
let activeRecorder = null;
let activeSessionRef = null;
let recorderBusy = false;

function clearSessionRecordingUrl(session) {
  if (session?.recordingUrl) {
    revokeAudioUrl(session.recordingUrl);
    session.recordingUrl = null;
  }
}

export function stopActiveOralTimer() {
  if (activeTimerId) {
    clearInterval(activeTimerId);
    activeTimerId = null;
  }
  if (activeSessionRef) activeSessionRef.timerRunning = false;
}

export function cleanupActiveOralSession() {
  stopActiveOralTimer();
  stopSpeaking();
  recorderBusy = false;
  if (activeSessionRef) {
    activeSessionRef.isRecording = false;
    clearSessionRecordingUrl(activeSessionRef);
  }
  if (activeRecorder?.cleanup) activeRecorder.cleanup();
  activeRecorder = null;
  stopAllActiveRecorders();
}

export function createMockSessionState(mode, questions) {
  return {
    mode,
    modeLabel: mode === 'pilates' ? '필라테스 실전 모의면접' : '생체 2급 실전 모의면접',
    questions,
    currentIndex: 0,
    checkedByIndex: questions.map((q) => q.keywords.map(() => false)),
    secondsLeft: QUESTION_SECONDS,
    timerRunning: false,
    showAnswer: false,
    recordingUrl: null,
    isRecording: false,
    micFallbackNotice: '',
    result: null
  };
}

export function renderMockSession(container, session, ctx, onExit) {
  stopActiveOralTimer();
  activeSessionRef = session;

  const finishExam = () => {
    cleanupActiveOralSession();
    const questionScores = session.questions.map((q, idx) => ({
      track: q.track,
      categoryLabel: q.categoryLabel,
      score: scoreQuestionByKeywords(q.keywords.length, session.checkedByIndex[idx].filter(Boolean).length, 25),
      maxPoints: 25
    }));
    session.result = evaluateMockExam(questionScores, 70);
    ctx.saveExamHistory({
      id: `exam_${Date.now()}`,
      dateISO: new Date().toISOString(),
      mode: session.mode,
      modeLabel: session.modeLabel,
      totalScore: session.result.totalScore,
      passed: session.result.passed,
      trackBreakdown: session.result.trackBreakdown
    });
    draw();
  };

  const draw = () => {
    if (session.result) {
      renderMockResultView(container, session, ctx, () => {
        cleanupActiveOralSession();
        activeSessionRef = null;
        onExit();
      });
      return;
    }

    const q = session.questions[session.currentIndex];
    const checkedArr = session.checkedByIndex[session.currentIndex];
    const currentScore = scoreQuestionByKeywords(q.keywords.length, checkedArr.filter(Boolean).length, 25);
    const isBookmarked = ctx.state.bookmarks.includes(q.id);

    container.innerHTML = `
      <section class="card cockpit-card">
        <div class="section-head">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="badge badge--brand tabular-nums">${session.currentIndex + 1} / ${session.questions.length}문항</span>
            <span class="badge badge--muted">${escapeHtml(q.categoryLabel)}</span>
          </div>
          <button type="button" id="btn-abort-exam" class="btn btn--sm">면접 종료</button>
        </div>
        <div class="cockpit-stage">
          ${renderTimerRingSvg(session.secondsLeft, QUESTION_SECONDS, session.timerRunning)}
          <div class="question-box" style="flex:1; min-width:210px;">
            <div style="font-size:0.74rem; font-weight:700; color:var(--brand-primary); margin-bottom:4px;">면접관 질의 문항</div>
            <p class="question-text">${escapeHtml(q.question)}</p>
          </div>
        </div>
        <div class="chip-row" style="margin-top:12px;">
          <button type="button" id="btn-tts-q" class="btn btn--sm btn--soft">면접관 음성 듣기</button>
          <button type="button" id="btn-toggle-timer" class="btn btn--sm ${session.timerRunning ? 'btn--danger' : 'btn--primary'}">${session.timerRunning ? '타이머 일시정지' : '45초 타이머 시작'}</button>
          <button type="button" id="btn-toggle-rec" class="btn btn--sm ${session.isRecording ? 'btn--danger' : ''}">${session.isRecording ? '녹음 중지' : '내 답변 녹음'}</button>
          <button type="button" id="btn-bm-cur" class="btn btn--sm ${isBookmarked ? 'btn--soft' : ''}">${isBookmarked ? '약점 북마크됨' : '약점 북마크'}</button>
        </div>
        ${session.micFallbackNotice ? `<p class="section-desc" style="color:var(--warn); margin-top:8px;">${escapeHtml(session.micFallbackNotice)}</p>` : ''}
        ${session.recordingUrl ? `<div style="margin-top:10px;"><audio controls src="${session.recordingUrl}" style="width:100%; height:40px;"></audio></div>` : ''}
        <div style="margin-top:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:0.88rem;">필수 채점 키워드 자가 체크 (25점 배점)</strong>
            <span class="badge badge--pass tabular-nums">${currentScore}점</span>
          </div>
          <div class="keyword-grid">
            ${q.keywords.map((kw, kIdx) => `<label class="kw-item"><input type="checkbox" data-kw-idx="${kIdx}" ${checkedArr[kIdx] ? 'checked' : ''} /><span>${escapeHtml(kw)}</span></label>`).join('')}
          </div>
        </div>
        <div style="margin-top:14px;">
          <button type="button" id="btn-toggle-answer" class="btn btn--sm">${session.showAnswer ? '모범 답변 접기' : '30초 두괄식 모범 답변 · 감점 팁 보기'}</button>
          ${session.showAnswer ? `
            <div class="question-box" style="margin-top:8px; background:var(--bg-surface);">
              <div style="font-size:0.88rem; line-height:1.6;">${escapeHtml(q.modelAnswer)}</div>
              <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--border); font-size:0.82rem; color:var(--brand-primary); font-weight:600;">감점 방지 팁: ${escapeHtml(q.examinerTip)}</div>
            </div>
          ` : ''}
        </div>
        <div style="display:flex; gap:8px; margin-top:16px;">
          <button type="button" id="btn-prev-q" class="btn" ${session.currentIndex === 0 ? 'disabled' : ''}>이전</button>
          <button type="button" id="btn-next-q" class="btn btn--primary" style="flex:1;">${session.currentIndex === session.questions.length - 1 ? '최종 채점 결과 보기' : '다음 문항'}</button>
        </div>
      </section>
    `;

    container.querySelector('#btn-abort-exam')?.addEventListener('click', () => { cleanupActiveOralSession(); activeSessionRef = null; onExit(); });
    container.querySelector('#btn-tts-q')?.addEventListener('click', () => {
      const res = speakKorean(q.question, 1.0);
      if (!res.supported) {
        session.micFallbackNotice = '음성 읽기(TTS) 미지원 환경입니다. 상단 질의문 및 하단 모범답변 자막으로 연습해 주세요.';
        showToast('음성 읽기 미지원 기기입니다. 화면 자막 모드로 안내합니다.');
        draw();
      }
    });
    container.querySelector('#btn-toggle-timer')?.addEventListener('click', () => {
      if (session.timerRunning) { stopActiveOralTimer(); draw(); return; }
      stopActiveOralTimer();
      if (session.secondsLeft <= 0) session.secondsLeft = QUESTION_SECONDS;
      session.timerRunning = true;
      draw();
      activeTimerId = setInterval(() => {
        const oralTabActive = document.getElementById('tab-btn-oral')?.getAttribute('aria-selected') === 'true';
        if (document.hidden || !oralTabActive || !container.querySelector('.cockpit-card')) { cleanupActiveOralSession(); return; }
        session.secondsLeft = Math.max(0, session.secondsLeft - 1);
        updateTimerRingDom(container, session.secondsLeft, QUESTION_SECONDS, session.secondsLeft > 0);
        if (session.secondsLeft === 0) { stopActiveOralTimer(); showToast('45초 답변 시간이 종료되었습니다.'); draw(); }
      }, 1000);
    });
    const isSameActiveQuestion = (expectedIdx) => {
      const docHidden = typeof document !== 'undefined' && Boolean(document.hidden);
      const oralTabEl = typeof document !== 'undefined' ? document.getElementById('tab-btn-oral') : null;
      const oralSelected = !oralTabEl || oralTabEl.getAttribute('aria-selected') === 'true';
      const cockpitMounted = !container?.isConnected || Boolean(container.querySelector('.cockpit-card'));
      return !docHidden && activeSessionRef === session && !session.result && session.currentIndex === expectedIdx && oralSelected && cockpitMounted;
    };
    container.querySelector('#btn-toggle-rec')?.addEventListener('click', async () => {
      if (recorderBusy) return;
      recorderBusy = true;
      try {
        if (!session.isRecording) {
          const startIdx = session.currentIndex;
          if (activeRecorder?.cleanup) { activeRecorder.cleanup(); activeRecorder = null; }
          clearSessionRecordingUrl(session);
          const rec = await createAnswerRecorder();
          if (!isSameActiveQuestion(startIdx)) {
            if (rec?.cleanup) rec.cleanup();
            return;
          }
          if (!rec.supported) {
            session.micFallbackNotice = rec.reason;
            activeRecorder = null;
            showToast('타이머 단독 연습 모드로 전환합니다.');
            draw();
            return;
          }
          activeRecorder = rec;
          session.micFallbackNotice = '';
          activeRecorder.start();
          session.isRecording = true;
          draw();
        } else {
          const stopIdx = session.currentIndex;
          const recToStop = activeRecorder;
          activeRecorder = null;
          session.isRecording = false;
          const audio = recToStop ? await recToStop.stop() : null;
          if (!isSameActiveQuestion(stopIdx)) {
            if (audio?.url) revokeAudioUrl(audio.url);
            return;
          }
          session.recordingUrl = audio?.url || null;
          draw();
        }
      } finally {
        recorderBusy = false;
      }
    });
    container.querySelector('#btn-bm-cur')?.addEventListener('click', () => { ctx.toggleBookmark(q.id); draw(); });
    container.querySelectorAll('[data-kw-idx]').forEach((input) => {
      input.addEventListener('change', () => {
        session.checkedByIndex[session.currentIndex][Number(input.getAttribute('data-kw-idx'))] = input.checked;
        draw();
      });
    });
    container.querySelector('#btn-toggle-answer')?.addEventListener('click', () => { session.showAnswer = !session.showAnswer; draw(); });
    const moveStep = (delta) => {
      cleanupActiveOralSession();
      session.currentIndex += delta;
      session.secondsLeft = QUESTION_SECONDS;
      session.showAnswer = false;
      draw();
    };
    container.querySelector('#btn-prev-q')?.addEventListener('click', () => moveStep(-1));
    container.querySelector('#btn-next-q')?.addEventListener('click', () => {
      if (session.currentIndex === session.questions.length - 1) finishExam();
      else moveStep(1);
    });
  };
  draw();
}
