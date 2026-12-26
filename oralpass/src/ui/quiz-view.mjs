import { ANATOMY_CARDS } from '../data/anatomy-cards.mjs';
import { generateAnatomyQuiz } from '../core/exam-engine.mjs';
import { escapeHtml } from './dom.mjs';

const quizState = {
  quizType: 'term_match',
  items: [],
  currentIndex: 0,
  selectedOptionId: null,
  correctCount: 0,
  finished: false
};

function startQuiz(type) {
  quizState.quizType = type;
  quizState.items = generateAnatomyQuiz(ANATOMY_CARDS, type, 10);
  quizState.currentIndex = 0;
  quizState.selectedOptionId = null;
  quizState.correctCount = 0;
  quizState.finished = false;
}

export function renderQuizView(container, ctx) {
  if (quizState.items.length === 0) {
    startQuiz('term_match');
  }

  const stats = ctx.state.quizStats || { totalPlayed: 0, bestRate: 0, lastRate: 0 };

  if (quizState.finished) {
    const total = quizState.items.length;
    const rate = Math.round((quizState.correctCount / total) * 100);
    const passed = rate >= 70;
    container.innerHTML = `
      <section class="card" aria-live="polite">
        <div class="section-head">
          <div>
            <span class="badge ${passed ? 'badge--pass' : 'badge--warn'}">${passed ? '해부학 통과 수준!' : '오답 복습 권장'}</span>
            <h2 class="section-title" style="margin-top:6px;">해부학 스피드 퀴즈 결과</h2>
          </div>
          <div class="tabular-nums" style="font-size:1.7rem; font-weight:800; color:${passed ? 'var(--pass)' : 'var(--brand-primary)'};">
            ${quizState.correctCount} / ${total} (${rate}%)
          </div>
        </div>
        <p class="section-desc" style="margin-bottom:16px;">
          역대 최고 정답률 <strong class="tabular-nums">${stats.bestRate}%</strong> · 총 <strong class="tabular-nums">${stats.totalPlayed}회</strong> 완료
        </p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn--primary" style="flex:1;" data-restart="term_match">신용어·구용어 다시 풀기</button>
          <button type="button" class="btn btn--soft" style="flex:1;" data-restart="function_match">작용·기능으로 근육 맞히기</button>
        </div>
      </section>
    `;
    container.querySelectorAll('[data-restart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        startQuiz(btn.getAttribute('data-restart'));
        renderQuizView(container, ctx);
      });
    });
    return;
  }

  const item = quizState.items[quizState.currentIndex];
  const answered = quizState.selectedOptionId !== null;

  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">해부학 4지선다 스피드 퀴즈</h2>
          <p class="section-desc">신용어·구용어 순간 전환 &amp; 기능해부학 실전 감각 점검</p>
        </div>
        <span class="badge badge--brand tabular-nums">최고 ${stats.bestRate}%</span>
      </div>

      <div class="chip-row" role="group" aria-label="퀴즈 유형 선택">
        <button type="button" class="chip" data-quiz-type="term_match" aria-pressed="${quizState.quizType === 'term_match'}">
          신용어 ↔ 구용어 매칭 (10문항)
        </button>
        <button type="button" class="chip" data-quiz-type="function_match" aria-pressed="${quizState.quizType === 'function_match'}">
          작용·기시 보고 근육 맞히기 (10문항)
        </button>
      </div>
    </section>

    <section class="card">
      <div class="section-head">
        <span class="badge badge--brand tabular-nums">${quizState.currentIndex + 1} / ${quizState.items.length}문항</span>
        <span class="badge badge--pass tabular-nums">현재 정답 ${quizState.correctCount}개</span>
      </div>

      <div class="question-box" style="margin-bottom:14px;">
        <p class="question-text" style="white-space:pre-line;">${escapeHtml(item.prompt)}</p>
        <p class="section-desc" style="margin-top:6px;">힌트: ${escapeHtml(item.hint)}</p>
      </div>

      <div style="display:grid; gap:8px;" role="list">
        ${item.options.map((opt, idx) => {
          let cls = 'quiz-option';
          if (answered) {
            if (opt.isCorrect) cls += ' quiz-option--correct';
            else if (opt.id === quizState.selectedOptionId) cls += ' quiz-option--wrong';
          }
          return `
            <button type="button" class="${cls}" data-opt-id="${escapeHtml(opt.id)}" ${answered ? 'disabled' : ''}>
              <span><strong class="tabular-nums">${idx + 1}.</strong> ${escapeHtml(opt.label)}</span>
              ${answered && opt.isCorrect ? '<span>정답</span>' : answered && opt.id === quizState.selectedOptionId ? '<span>오답</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>

      ${answered ? `
        <div class="question-box" style="margin-top:14px; background:var(--brand-soft); border-color:#BFDBFE;">
          <div style="font-size:0.86rem; font-weight:600; color:var(--text-primary);">${escapeHtml(item.explanation)}</div>
          <button type="button" id="btn-next-quiz" class="btn btn--primary btn--block" style="margin-top:10px;">
            ${quizState.currentIndex === quizState.items.length - 1 ? '최종 퀴즈 결과 보기' : '다음 문제'}
          </button>
        </div>
      ` : ''}
    </section>
  `;

  container.querySelectorAll('[data-quiz-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startQuiz(btn.getAttribute('data-quiz-type'));
      renderQuizView(container, ctx);
    });
  });

  container.querySelectorAll('[data-opt-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (quizState.selectedOptionId !== null) return;
      const optId = btn.getAttribute('data-opt-id');
      quizState.selectedOptionId = optId;
      if (optId === item.answerId) {
        quizState.correctCount += 1;
      }
      renderQuizView(container, ctx);
    });
  });

  container.querySelector('#btn-next-quiz')?.addEventListener('click', () => {
    if (quizState.currentIndex === quizState.items.length - 1) {
      quizState.finished = true;
      ctx.saveQuizHistory(quizState.correctCount, quizState.items.length);
    } else {
      quizState.currentIndex += 1;
      quizState.selectedOptionId = null;
    }
    renderQuizView(container, ctx);
  });
}
