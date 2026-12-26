/**
 * 실전 구술 면접용 대형 SVG 원형 카운트다운 링 타이머
 * - 45초 -> 0초 남은 시간에 따라 stroke-dashoffset 부드러운 감소
 * - 종료 10초 전부터 코랄 레드(#E11D48) 긴장감 강조
 */
export const TIMER_RING_RADIUS = 46;
export const TIMER_RING_CIRCUMFERENCE = Number((2 * Math.PI * TIMER_RING_RADIUS).toFixed(2));

export function getTimerRingMetrics(secondsLeft, totalSeconds = 45) {
  const safeTotal = Math.max(1, Number(totalSeconds) || 45);
  const safeLeft = Math.max(0, Math.min(safeTotal, Number(secondsLeft) || 0));
  const progress = safeLeft / safeTotal;
  const dashOffset = Number((TIMER_RING_CIRCUMFERENCE * (1 - progress)).toFixed(2));
  const isUrgent = safeLeft <= 10;

  return {
    secondsLeft: safeLeft,
    totalSeconds: safeTotal,
    progress,
    dashOffset,
    circumference: TIMER_RING_CIRCUMFERENCE,
    isUrgent
  };
}

export function renderTimerRingSvg(secondsLeft, totalSeconds = 45, timerRunning = false) {
  const m = getTimerRingMetrics(secondsLeft, totalSeconds);
  const strokeColor = m.isUrgent ? 'var(--timer-alert)' : 'var(--brand-primary)';
  const statusText = m.secondsLeft === 0 ? '시간 종료' : timerRunning ? '답변 중' : '대기';

  return `
    <div class="timer-ring-wrap ${m.isUrgent ? 'timer-ring-wrap--urgent' : ''}" role="timer" aria-label="남은 답변 시간 ${m.secondsLeft}초">
      <svg class="timer-ring-svg" viewBox="0 0 112 112" width="112" height="112" aria-hidden="true">
        <circle class="timer-ring-bg" cx="56" cy="56" r="${TIMER_RING_RADIUS}" fill="none" stroke-width="8" />
        <circle id="oral-timer-ring-progress" class="timer-ring-progress" cx="56" cy="56" r="${TIMER_RING_RADIUS}"
          fill="none" stroke="${strokeColor}" stroke-width="8" stroke-linecap="round"
          stroke-dasharray="${m.circumference}" stroke-dashoffset="${m.dashOffset}" transform="rotate(-90 56 56)" />
      </svg>
      <div class="timer-ring-center">
        <span id="oral-timer-seconds" class="timer-ring-seconds tabular-nums">${m.secondsLeft}s</span>
        <span id="oral-timer-state" class="timer-ring-state">${statusText}</span>
      </div>
    </div>
  `;
}

export function updateTimerRingDom(container, secondsLeft, totalSeconds = 45, timerRunning = false) {
  const m = getTimerRingMetrics(secondsLeft, totalSeconds);
  const wrap = container.querySelector('.timer-ring-wrap');
  const circle = container.querySelector('#oral-timer-ring-progress');
  const secEl = container.querySelector('#oral-timer-seconds');
  const stateEl = container.querySelector('#oral-timer-state');

  if (wrap) wrap.classList.toggle('timer-ring-wrap--urgent', m.isUrgent);
  if (circle) {
    circle.setAttribute('stroke-dashoffset', String(m.dashOffset));
    circle.setAttribute('stroke', m.isUrgent ? 'var(--timer-alert)' : 'var(--brand-primary)');
  }
  if (secEl) secEl.textContent = `${m.secondsLeft}s`;
  if (stateEl) stateEl.textContent = m.secondsLeft === 0 ? '시간 종료' : timerRunning ? '답변 중' : '대기';
}
