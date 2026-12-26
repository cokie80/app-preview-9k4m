import { ANATOMY_CARDS } from '../data/anatomy-cards.mjs';
import { ORAL_QUESTIONS } from '../data/oral-questions.mjs';
import { parseBackupJson, shareOrDownloadBackup } from '../services/storage.mjs';
import {
  getRemainingMockExams,
  isProActive,
  isQuestionsUnlocked,
  triggerRestorePurchases
} from '../services/monetization.mjs';
import { escapeHtml, formatDateShort, showToast } from './dom.mjs';
import { openLegalModal } from './legal-modal.mjs';
import { openProModal } from './pro-modal.mjs';

export function renderStatsView(container, ctx) {
  const { examHistory, bookmarks, anatomyStates, quizStats, subscription } = ctx.state;
  const isPro = isProActive(ctx.state);
  const unlocked = isQuestionsUnlocked(ctx.state);
  const remaining = getRemainingMockExams(ctx.state);

  const totalExams = examHistory.length;
  const avgScore = totalExams > 0
    ? Math.round(examHistory.reduce((acc, e) => acc + (Number(e.totalScore) || 0), 0) / totalExams)
    : 0;
  const masteredCount = ANATOMY_CARDS.filter((c) => anatomyStates?.[c.id] === 'mastered').length;
  const masteryRate = Math.round((masteredCount / ANATOMY_CARDS.length) * 100);
  const bookmarkedQuestions = ORAL_QUESTIONS.filter((q) => bookmarks.includes(q.id));
  const proStatusDetail = isPro
    ? subscription?.expiresAt
      ? `모든 48문항·무제한 모의면접·오디오북·광고 제거 이용 중 (만료: ${formatDateShort(new Date(subscription.expiresAt).toISOString())})`
      : '모든 48문항·무제한 모의면접·오디오북·광고 제거가 적용되어 있습니다.'
    : `오늘 모의면접 잔여 ${remaining}회 · 무료 18문항 개방 / 심화 30문항 ${unlocked ? '오늘 하루 해금됨' : '잠금 상태'}`;

  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">내 합격 준비 현황</h2>
          <p class="section-desc">모의면접 합격 기준 70점 · 해부학 45종 완성도를 한눈에 확인하세요</p>
        </div>
        <span class="badge ${isPro ? 'badge--brand' : unlocked ? 'badge--pass' : 'badge--muted'}">
          ${isPro ? 'PRO 이용 중' : unlocked ? '오늘 광고 해금 적용' : '무료 플랜'}
        </span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-box">
          <div class="kpi-label">모의면접 응시</div>
          <div class="kpi-value tabular-nums">${totalExams}회</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">모의면접 평균</div>
          <div class="kpi-value tabular-nums">${avgScore}점</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">해부학 암기율</div>
          <div class="kpi-value tabular-nums">${masteryRate}%</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">퀴즈 최고점</div>
          <div class="kpi-value tabular-nums">${quizStats?.bestRate || 0}%</div>
        </div>
      </div>
    </section>

    <section class="card ${isPro ? 'card--highlight' : 'plan-card--featured'}">
      <div class="section-head" style="margin-bottom:8px;">
        <div>
          ${!isPro ? `<span class="plan-save-pill">90일 합격패스 하루 약 88원 · 자동결제 없음 (46% 절약)</span>` : ''}
          <h2 class="section-title" style="margin-top:${!isPro ? '6px' : '0'};">구술패스 PRO · 구매 복원 관리</h2>
          <p class="section-desc">${escapeHtml(proStatusDetail)}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" id="btn-open-pro-stats" class="btn btn--primary btn--sm">
            ${isPro ? '이용권 안내' : '90일 합격패스 / 광고 해금'}
          </button>
          <button type="button" id="btn-restore-stats" class="btn btn--sm">구매 내역 복원</button>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="section-head">
        <h2 class="section-title">최근 실전 모의면접 기록</h2>
        <span class="badge badge--muted tabular-nums">최대 50건 저장</span>
      </div>
      ${examHistory.length === 0 ? `
        <p class="section-desc" style="margin:0;">아직 완료한 모의면접이 없습니다. [실전 구술] 탭에서 4문항 모의면접을 시작해 보세요.</p>
      ` : `
        <div class="stack-list">
          ${examHistory.slice(0, 8).map((item) => `
            <div class="question-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:10px 12px;">
              <div>
                <div style="font-size:0.88rem; font-weight:700;">${escapeHtml(item.modeLabel)}</div>
                <div class="tabular-nums" style="font-size:0.76rem; color:var(--text-muted);">${escapeHtml(formatDateShort(item.dateISO))}</div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <strong class="tabular-nums">${item.totalScore}점</strong>
                <span class="badge ${item.passed ? 'badge--pass' : 'badge--alert'}">${item.passed ? '합격' : '보완'}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </section>

    <section class="card">
      <div class="section-head">
        <h2 class="section-title">약점 북마크 문항 (${bookmarkedQuestions.length}개)</h2>
      </div>
      ${bookmarkedQuestions.length === 0 ? `
        <p class="section-desc" style="margin:0;">북마크한 약점 문항이 없습니다.</p>
      ` : `
        <div class="stack-list">
          ${bookmarkedQuestions.map((q) => `
            <div class="question-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:10px 12px;">
              <div style="font-size:0.85rem; font-weight:600; min-width:0;">${escapeHtml(q.question)}</div>
              <button type="button" class="btn btn--sm" data-remove-bm="${escapeHtml(q.id)}">해제</button>
            </div>
          `).join('')}
        </div>
      `}
    </section>

    <section class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">학습 데이터 백업 · 복원 · 약관</h2>
          <p class="section-desc">학습 기록(점수·북마크·암기 현황)만 백업되며, 전체 초기화 시에도 스토어 구매 상태는 유지됩니다.</p>
        </div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" id="btn-export-json" class="btn btn--sm btn--soft">백업 파일 공유·저장</button>
        <label class="btn btn--sm" style="cursor:pointer;">
          백업 JSON 불러오기
          <input id="input-import-json" type="file" accept="application/json" class="sr-only" />
        </label>
        <button type="button" id="btn-reset-all" class="btn btn--sm" style="color:var(--timer-alert);">전체 학습 기록 초기화</button>
      </div>
      <div class="legal-link-row" style="margin-top:10px;">
        <button type="button" class="link-btn" data-stats-legal="privacy">개인정보 처리방침</button>
        <span aria-hidden="true">·</span>
        <button type="button" class="link-btn" data-stats-legal="terms">이용약관</button>
      </div>
    </section>
  `;

  container.querySelector('#btn-open-pro-stats')?.addEventListener('click', () => openProModal(ctx));

  const restoreBtn = container.querySelector('#btn-restore-stats');
  restoreBtn?.addEventListener('click', async () => {
    restoreBtn.disabled = true;
    restoreBtn.textContent = '복원 확인 중...';
    try {
      const res = await triggerRestorePurchases();
      if (res?.ok) {
        ctx.activatePro(res.planType, { purchasedAt: res.purchasedAt, expiresAt: res.expiresAt });
        showToast(res.message || '구매 내역을 복원했습니다.');
      } else {
        showToast(res?.message || '복원 가능한 구매 내역이 없습니다.');
      }
    } catch (err) {
      showToast(err?.message || '구매 내역 복원 중 오류가 발생했습니다.');
    } finally {
      restoreBtn.disabled = false;
      restoreBtn.textContent = '구매 내역 복원';
    }
  });

  container.querySelectorAll('[data-stats-legal]').forEach((btn) => {
    btn.addEventListener('click', () => openLegalModal(btn.getAttribute('data-stats-legal')));
  });

  container.querySelectorAll('[data-remove-bm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.toggleBookmark(btn.getAttribute('data-remove-bm'));
      renderStatsView(container, ctx);
    });
  });

  container.querySelector('#btn-export-json')?.addEventListener('click', async () => {
    try {
      const res = await shareOrDownloadBackup(ctx.state);
      if (res.ok) {
        showToast(res.method === 'download' ? '학습 백업 파일을 다운로드했습니다.' : '학습 백업 파일 공유 창을 열었습니다.');
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      showToast('백업 파일을 저장하는 중 오류가 발생했습니다.');
    }
  });

  container.querySelector('#input-import-json')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseBackupJson(text, ctx.state);
      ctx.replaceState(restored);
      showToast('학습 백업 데이터를 성공적으로 복원했습니다.');
    } catch (err) {
      showToast(err?.message || '백업 파일을 읽을 수 없습니다.');
    }
  });

  container.querySelector('#btn-reset-all')?.addEventListener('click', () => {
    if (!globalThis.confirm('모의면접 기록, 해부학 암기 상태, 약점 북마크를 모두 초기화할까요? (스토어 구매 상태는 유지됩니다)')) return;
    ctx.resetAll();
    showToast('학습 기록이 초기화되었습니다.');
  });
}
