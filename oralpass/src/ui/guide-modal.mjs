const INTRO_SEEN_KEY = 'gusulpass_intro_seen_v1';

export function initBrandSplash() {
  if (typeof document === 'undefined') return;
  const splash = document.getElementById('brand-splash');
  if (!splash) return;

  let seen = false;
  try { seen = globalThis.localStorage?.getItem(INTRO_SEEN_KEY) === '1'; } catch { /* ignore */ }

  const firstBox = document.getElementById('splash-first-visit-box');
  const progBox = document.getElementById('splash-return-progress');

  const dismiss = () => {
    if (splash.hidden || splash.classList.contains('is-leaving')) return;
    try { globalThis.localStorage?.setItem(INTRO_SEEN_KEY, '1'); } catch { /* ignore */ }
    splash.classList.add('is-leaving');
    setTimeout(() => { splash.hidden = true; }, 320);
  };

  document.getElementById('btn-splash-start')?.addEventListener('click', dismiss);
  document.getElementById('btn-splash-guide')?.addEventListener('click', () => {
    dismiss();
    openGuideModal();
  });

  if (seen) {
    if (firstBox) firstBox.hidden = true;
    if (progBox) progBox.hidden = false;
    splash.addEventListener('click', dismiss, { once: true });
    setTimeout(dismiss, 860);
  } else {
    if (firstBox) firstBox.hidden = false;
    if (progBox) progBox.hidden = true;
  }
}

export function openGuideModal() {
  const backdrop = document.getElementById('guide-modal');
  const body = document.getElementById('guide-modal-body');
  if (!backdrop || !body) return;

  body.innerHTML = `
    <div class="section-head">
      <div>
        <h2 id="guide-modal-title" class="section-title">구술패스 30초 쉬운 사용 설명서</h2>
        <p class="section-desc">처음 오셨다면 아래 4단계 순서대로만 따라 해 보세요.</p>
      </div>
      <button type="button" class="btn btn--sm" data-guide-close aria-label="사용법 창 닫기">닫기</button>
    </div>

    <div class="guide-step-list">
      <div class="guide-step-card">
        <span class="guide-step-badge">1단계 · 실전 구술</span>
        <strong>45초 타이머 + 내 목소리 녹음 모의면접</strong>
        <p>[생체 2급] 또는 [필라테스] 모의면접 시작을 누르면 실제 시험처럼 4문항이 뽑힙니다. 면접관 음성을 듣고 45초 안에 말하며 녹음해 들어본 뒤, 핵심 키워드 4개를 체크하면 합격 점수(70점 기준)가 바로 나옵니다.</p>
      </div>

      <div class="guide-step-card">
        <span class="guide-step-badge">2단계 · 기출 48문항 암기</span>
        <strong>30초 두괄식 모범답변 &amp; 출퇴근 귀로 듣기</strong>
        <p>아래 기출 목록에서 [키워드 · 모범답변 보기]를 눌러 시험관이 좋아하는 답변 틀과 감점 방지 팁을 익히세요. 헷갈리는 문제는 별표(★)를 눌러 약점만 모아 볼 수 있습니다.</p>
      </div>

      <div class="guide-step-card">
        <span class="guide-step-badge">3단계 · 해부학 &amp; 퀴즈</span>
        <strong>헷갈리는 신용어·구용어 그림으로 끝내기</strong>
        <p>[해부학] 탭에서 회전근개·코어 등 45종 근육 위치를 인체 그림으로 눈도장 찍고, [퀴즈] 탭의 10문제 스피드 4지선다로 암기 상태를 점검하세요.</p>
      </div>

      <div class="guide-step-card">
        <span class="guide-step-badge">4단계 · 시험장 요약집</span>
        <strong>대기실에서 바로 꺼내 보는 실기 핵심표</strong>
        <p>[요약집] 탭에 보디빌딩 7대 규정 포즈, 실기 16동작 큐잉, 필라테스 리포머 스프링 4색 무게 순서가 한눈에 정리되어 있습니다.</p>
      </div>
    </div>

    <div style="margin-top:14px;">
      <button type="button" class="btn btn--primary btn--block" data-guide-close>확인 · 지금 바로 연습 시작하기</button>
    </div>
  `;

  backdrop.hidden = false;
  body.querySelectorAll('[data-guide-close]').forEach((btn) => {
    btn.addEventListener('click', closeGuideModal);
  });
}

export function closeGuideModal() {
  const backdrop = document.getElementById('guide-modal');
  if (backdrop) backdrop.hidden = true;
}
