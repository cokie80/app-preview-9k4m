import { openModal } from './dom.mjs';

const INTRO_SEEN_KEY = 'namneunbaedal_intro_seen_v1';

export function initBrandSplash() {
  if (typeof document === 'undefined') return;
  const splash = document.getElementById('brand-splash');
  if (!splash) return;

  let seen = false;
  try {
    seen = window.localStorage?.getItem(INTRO_SEEN_KEY) === '1';
  } catch { /* ignore */ }

  const stepsBox = document.getElementById('splash-first-visit-box');
  const progressBox = document.getElementById('splash-return-progress');

  const dismiss = () => {
    if (splash.hidden || splash.classList.contains('is-leaving')) return;
    try { window.localStorage?.setItem(INTRO_SEEN_KEY, '1'); } catch { /* ignore */ }
    splash.classList.add('is-leaving');
    setTimeout(() => { splash.hidden = true; }, 320);
  };

  document.getElementById('btn-splash-start')?.addEventListener('click', dismiss);
  document.getElementById('btn-splash-guide')?.addEventListener('click', () => {
    dismiss();
    openGuideModal();
  });

  if (seen) {
    if (stepsBox) stepsBox.hidden = true;
    if (progressBox) progressBox.hidden = false;
    splash.addEventListener('click', dismiss, { once: true });
    setTimeout(dismiss, 880);
  } else {
    if (stepsBox) stepsBox.hidden = false;
    if (progressBox) progressBox.hidden = true;
  }
}

export function openGuideModal() {
  openModal({
    title: '남는배달 30초 쉬운 사용 설명서',
    bodyHtml: `
      <div class="legal-doc-scroll">
        <p class="section-sub" style="margin-bottom:10px;">복잡한 세금·수수료 공식은 앱이 다 계산합니다. 사장님은 딱 3가지만 입력해 보세요.</p>
        <div class="guide-step-list">
          <div class="guide-step-card">
            <div class="guide-step-head">
              <span class="guide-step-badge">1단계 · 가격 역산</span>
              <strong>배달앱마다 얼마에 팔아야 할지 찾기</strong>
            </div>
            <p><strong>매장 판매가 · 식재료 원가 · 포장비</strong>만 적으세요. 배민·쿠팡·요기요·땡겨요 수수료와 배달비를 다 떼고도 매장과 똑같은 돈이 남는 권장 판매가를 즉시 알려줍니다.</p>
          </div>

          <div class="guide-step-card">
            <div class="guide-step-head">
              <span class="guide-step-badge">2단계 · 내 메뉴판</span>
              <strong>우리 가게 메뉴 저장 &amp; 원가 인상 대비</strong>
            </div>
            <p>계산한 메뉴를 <strong>[내 메뉴판 저장]</strong>으로 모아 두세요. 아직 메뉴 입력 전이라면 <strong>[업종 샘플 채우기]</strong> 버튼 하나로 카페·치킨·분식 등 대표 메뉴를 즉시 불러와 시험해 볼 수 있습니다.</p>
          </div>

          <div class="guide-step-card">
            <div class="guide-step-head">
              <span class="guide-step-badge">3단계 · 손익·세무</span>
              <strong>하루 본전 주문 수 &amp; 숨은 세금 환급 확인</strong>
            </div>
            <p>월세와 인건비를 적으면 <strong>하루 몇 건 팔아야 본전이고 희망 월급인지</strong> 계산해 드립니다. 농·축·수산물 면세 식재료 비중만 맞추면 건당 돌려받는 부가세 절세액도 바로 나옵니다.</p>
          </div>

          <div class="guide-step-card">
            <div class="guide-step-head">
              <span class="guide-step-badge">꿀팁 · 요금제 맞춤</span>
              <strong>내 가게 매출 구간·부가세 방식 변경</strong>
            </div>
            <p>매출 등급(1~4구간)이나 포장 주문 수수료를 바꾸고 싶을 때는 <strong>[요금제]</strong> 탭에서 터치 한 번으로 내 가게 실제 조건에 딱 맞출 수 있습니다.</p>
          </div>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-primary" data-action="close-modal">확인 · 바로 계산해보기</button>
    `
  });
}
