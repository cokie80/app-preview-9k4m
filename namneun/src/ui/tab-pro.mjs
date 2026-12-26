import { formatKRW } from '../core/calculator.mjs';
import { AD_CONFIG, getSlotStatus } from '../services/monetization.mjs';
import { evaluateAllPlatforms } from './calc-cards.mjs';
import { escapeHtml } from './dom.mjs';
import { AUTO_RENEWAL_NOTICE } from './legal-modals.mjs';

export function buildProValueSummary(state) {
  const priceMonthly = AD_CONFIG.proPlan.priceMonthly;
  const dailyCost = Math.round(priceMonthly / 30);
  const evalRes = evaluateAllPlatforms(state);
  const menuName = (state.draft?.menuName || '').trim() || '현재 입력 메뉴';
  const isReverse = state.draft?.calcMode === 'reverse';
  const gapWon = isReverse ? evalRes.priceGap : evalRes.profitGap;
  const gapDesc = gapWon > 0
    ? isReverse
      ? `"${escapeHtml(menuName)}" 배달 4사 권장 판매가 격차 <strong>${formatKRW(gapWon)}</strong>`
      : `"${escapeHtml(menuName)}" 배달 4사 건당 차익 격차 <strong>+${formatKRW(gapWon)}</strong>`
    : `"${escapeHtml(menuName)}" 배달 4사 마진 실시간 비교 중`;

  // 순수 산술 예시: 건당 300원 마진 누수 방지 × 하루 5건 × 30일 = 월 45,000원
  const sampleLeakSaved = 300 * 5 * 30;
  return { priceMonthly, dailyCost, gapDesc, sampleLeakSaved };
}

export function renderProCompareTableHtml() {
  return `
    <div class="pro-compare-wrap" aria-label="무료 플랜과 PRO 멤버십 혜택 비교">
      <table class="pro-compare-table">
        <thead>
          <tr>
            <th>비교 항목</th>
            <th>무료</th>
            <th class="is-pro-col">PRO 멤버십</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>내 메뉴판 저장</td>
            <td>기본 3개</td>
            <td class="is-pro-col"><strong>전 메뉴 무제한</strong></td>
          </tr>
          <tr>
            <td>원가·배달비 인상 계산</td>
            <td>1번 메뉴만</td>
            <td class="is-pro-col"><strong>전 메뉴 동시 계산</strong></td>
          </tr>
          <tr>
            <td>4사 정산 CSV 엑셀</td>
            <td>잠금</td>
            <td class="is-pro-col"><strong>부가세 전·후 완비 저장</strong></td>
          </tr>
          <tr>
            <td>배너·보상형 광고</td>
            <td>노출</td>
            <td class="is-pro-col"><strong>100% 광고 제거</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

export function renderProTab(state) {
  const slots = getSlotStatus(state);
  const roi = buildProValueSummary(state);
  const price = formatKRW(roi.priceMonthly);

  return `
    <section class="panel-stack" aria-label="PRO 멤버십 및 사장님 공식 조회 포털">
      <div class="card pro-hero-card ${slots.isPro ? 'is-pro-active' : 'is-pro-upsell'}">
        <div class="pro-hero-top">
          <div>
            <div class="pill-tabs">
              <span class="pill ${slots.isPro ? 'pill-safe' : 'pill-best'}">
                ${slots.isPro ? '남는배달 PRO 구독 이용 중' : `하루 약 ${formatKRW(roi.dailyCost)} · 비닐봉투 2장 값`}
              </span>
            </div>
            <h2 class="section-title mt-8">남는배달 PRO 멤버십</h2>
            <p class="section-sub">식재료·배달비가 오를 때 우리 가게 전 메뉴 마진 누수를 10초 만에 막아줍니다.</p>
          </div>
          <div class="pro-price-box">
            <strong class="num">${price}</strong>
            <span>/ 월</span>
            <small class="pro-daily-sub num">일 약 ${formatKRW(roi.dailyCost)}</small>
          </div>
        </div>

        <div class="pro-roi-banner mt-12">
          <div class="pro-roi-title num">${roi.gapDesc}</div>
          <p class="pro-roi-desc num">
            메뉴당 딱 <strong>300원</strong> 마진 손실만 바로잡아도 하루 5건 × 30일 = <strong>월 +${formatKRW(roi.sampleLeakSaved)}</strong>을 지킵니다. (월 구독료 ${price}의 15배 이상)
          </p>
        </div>

        ${renderProCompareTableHtml()}

        ${
          slots.isPro
            ? `<div class="modal-box mt-12">
                 <strong>PRO 멤버십 모든 혜택이 활성화되어 있습니다.</strong>
                 <p class="mt-8">정기구독 변경 및 해지는 기기의 앱스토어 또는 구글플레이 구독 설정에서 언제든 직접 관리할 수 있습니다.</p>
               </div>
               <div class="pro-actions mt-12">
                 <button type="button" class="btn btn-outline" data-action="restore-purchases">구매 내역 복원</button>
               </div>`
            : `<div class="pro-cta-stack mt-12">
                 <button type="button" class="btn btn-primary btn-pro-cta" data-action="subscribe-pro">
                   월 ${price} PRO 시작하기 (하루 약 ${formatKRW(roi.dailyCost)} · 언제든 해지)
                 </button>
                 <div class="pro-secondary-row">
                   <button type="button" class="btn btn-soft btn-sm" data-action="open-reward-ad">광고 보고 슬롯 +2개 (현재 ${slots.totalLimit}개)</button>
                   <button type="button" class="btn btn-outline btn-sm" data-action="restore-purchases">구매 내역 복원</button>
                 </div>
               </div>`
        }

        <p class="subscription-legal-note mt-12">${escapeHtml(AUTO_RENEWAL_NOTICE)}</p>

        <div class="legal-inline-links mt-8">
          <button type="button" class="legal-link-btn" data-action="open-privacy-policy">개인정보 처리방침</button>
          <button type="button" class="legal-link-btn" data-action="open-terms-of-service">이용약관</button>
        </div>
      </div>

      <div class="card">
        <h2 class="section-title">사장님 필수 공공·공식 조회 사이트 바로가기</h2>
        <p class="section-sub">카드 우대수수료 등급, 전자세금계산서 매입세액 공제, 정부 배달비 지원사업을 공식 기관에서 직접 확인하세요.</p>

        <div class="affiliate-grid mt-12">
          ${AD_CONFIG.publicResources
            .map(
              (item) => `
            <article class="affiliate-card">
              <span class="pill pill-safe">${escapeHtml(item.tag)}</span>
              <h3 class="affiliate-title">${escapeHtml(item.title)}</h3>
              <p class="affiliate-desc">${escapeHtml(item.desc)}</p>
              <a class="btn btn-outline btn-sm" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
                ${escapeHtml(item.cta)} ↗
              </a>
            </article>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="card">
        <h2 class="section-title">장부 백업 · 복원 · 초기화</h2>
        <p class="section-sub">저장된 메뉴와 요금제 설정은 외부 서버 전송 없이 기기 내부에만 안전하게 보관됩니다. 기기 변경 시 백업 파일을 이용해 주세요.</p>

        <div class="backup-actions mt-12">
          <button type="button" class="btn btn-outline btn-sm" data-action="export-json">JSON 백업 내보내기</button>
          <label class="btn btn-outline btn-sm file-btn" for="import-json-input">
            JSON 백업 불러오기
            <input id="import-json-input" type="file" accept=".json,application/json" hidden />
          </label>
          <button type="button" class="btn btn-ghost-danger btn-sm" data-action="confirm-reset-all">전체 데이터 초기화</button>
        </div>
      </div>
    </section>
  `;
}
