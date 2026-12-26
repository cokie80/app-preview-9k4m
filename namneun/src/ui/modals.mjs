import { formatKRW } from '../core/calculator.mjs';
import { PACKAGING_ITEMS, calculatePackagingTotal } from '../data/industry-benchmarks.mjs';
import { AD_CONFIG, getSlotStatus, runNativeRewardedAd } from '../services/monetization.mjs';
import { escapeHtml, openModal, showToast } from './dom.mjs';
import { AUTO_RENEWAL_NOTICE } from './legal-modals.mjs';
import { buildProValueSummary, renderProCompareTableHtml } from './tab-pro.mjs';

const pkgCounts = {};

export function getPackagingSelection() {
  return { ...pkgCounts };
}

export function stepPackagingQty(itemId, delta) {
  const cur = Math.max(0, Number(pkgCounts[itemId]) || 0);
  const next = Math.max(0, Math.min(20, cur + delta));
  if (next === 0) delete pkgCounts[itemId];
  else pkgCounts[itemId] = next;
  refreshPackagingModalDom();
}

export function togglePackagingItem(itemId, checked) {
  if (checked) pkgCounts[itemId] = Math.max(1, Number(pkgCounts[itemId]) || 1);
  else delete pkgCounts[itemId];
  refreshPackagingModalDom();
}

function refreshPackagingModalDom() {
  const res = calculatePackagingTotal(pkgCounts);
  const totalEl = document.getElementById('pkg-modal-total');
  const countEl = document.getElementById('pkg-modal-count');
  if (totalEl) totalEl.textContent = formatKRW(res.totalCost);
  if (countEl) countEl.textContent = `${res.itemCount}개 선택`;

  for (const item of PACKAGING_ITEMS) {
    const qty = pkgCounts[item.id] || 0;
    const row = document.querySelector(`[data-pkg-row="${item.id}"]`);
    const chk = document.querySelector(`[data-pkg-check="${item.id}"]`);
    const qtyLbl = document.querySelector(`[data-pkg-qty="${item.id}"]`);
    if (row) row.classList.toggle('is-selected', qty > 0);
    if (chk) chk.checked = qty > 0;
    if (qtyLbl) qtyLbl.textContent = String(qty);
  }
}

export function openPackagingModal(currentPackCost = 0) {
  for (const k of Object.keys(pkgCounts)) delete pkgCounts[k];
  openModal({
    title: '배달 포장용기·부자재 실비 조합기 (14종)',
    bodyHtml: `
      <p class="section-sub">사용하는 용기·부자재를 체크하면 건당 포장비가 자동 합산됩니다. (현재 입력값: ${formatKRW(currentPackCost)})</p>
      <div class="pkg-modal-list mt-8">
        ${PACKAGING_ITEMS.map(
          (item) => `
          <div class="pkg-row" data-pkg-row="${item.id}">
            <label class="pkg-row-left">
              <input type="checkbox" data-pkg-check="${item.id}" />
              <span>
                <span class="pkg-name">${escapeHtml(item.name)}</span>
                <span class="pkg-price num"> · ${formatKRW(item.price)}</span>
              </span>
            </label>
            <div class="pkg-qty-ctrl">
              <button type="button" class="pkg-qty-btn" data-action="pkg-qty-step" data-pkg-id="${item.id}" data-delta="-1" aria-label="${escapeHtml(item.name)} 수량 감소">−</button>
              <span class="num pkg-qty-num" data-pkg-qty="${item.id}">0</span>
              <button type="button" class="pkg-qty-btn" data-action="pkg-qty-step" data-pkg-id="${item.id}" data-delta="1" aria-label="${escapeHtml(item.name)} 수량 증가">+</button>
            </div>
          </div>`
        ).join('')}
      </div>
      <div class="pkg-total-bar">
        <span id="pkg-modal-count">0개 선택</span>
        <strong id="pkg-modal-total" class="num">0원</strong>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" data-action="close-modal">취소</button>
      <button type="button" class="btn btn-primary" data-action="apply-packaging-cost">합산 금액 적용</button>
    `
  });
}

export function openPaywallModal(state, reasonText) {
  const slots = getSlotStatus(state);
  const roi = buildProValueSummary(state);
  const price = formatKRW(roi.priceMonthly);
  openModal({
    title: '남는배달 PRO · 전 메뉴 마진 장부',
    bodyHtml: `
      <div class="pill-tabs">
        <span class="pill pill-best num">하루 약 ${formatKRW(roi.dailyCost)} (비닐봉투 2장 값)</span>
        <span class="pill pill-neutral num">현재 슬롯 ${slots.used} / ${slots.totalLimit}개</span>
      </div>
      <p class="modal-lead mt-8">${escapeHtml(reasonText)}</p>
      <div class="pro-roi-banner mt-8">
        <div class="pro-roi-title num">${roi.gapDesc}</div>
        <p class="pro-roi-desc num">건당 300원 마진 누수만 막아도 하루 5건 기준 <strong>월 +${formatKRW(roi.sampleLeakSaved)}</strong>을 보호합니다.</p>
      </div>
      ${renderProCompareTableHtml()}
      <div class="pro-cta-stack mt-12">
        <button type="button" class="btn btn-primary btn-pro-cta" data-action="subscribe-pro">
          월 ${price} PRO 시작하기 (언제든 해지 가능)
        </button>
        <div class="pro-secondary-row">
          <button type="button" class="btn btn-soft btn-sm" data-action="open-reward-ad">광고 보고 슬롯 +2개 받기</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="restore-purchases">구매 내역 복원</button>
        </div>
      </div>
      <p class="subscription-legal-note mt-12">${escapeHtml(AUTO_RENEWAL_NOTICE)}</p>
      <div class="legal-inline-links mt-8">
        <button type="button" class="legal-link-btn" data-action="open-privacy-policy">개인정보 처리방침</button>
        <button type="button" class="legal-link-btn" data-action="open-terms-of-service">이용약관</button>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline btn-sm" data-action="close-modal">닫기</button>
    `
  });
}

export async function startRewardedAdFlow(state, onRewardGranted) {
  const nativeRes = await runNativeRewardedAd();
  if (nativeRes.rewarded) {
    onRewardGranted();
    showToast('보상형 광고 시청이 완료되어 메뉴 슬롯 +2개가 추가되었습니다.');
    return;
  }
  showToast('광고를 불러올 수 없거나 시청이 완료되지 않아 슬롯이 추가되지 않았습니다.');
}

export function openResetConfirmModal() {
  openModal({
    title: '전체 데이터 초기화',
    bodyHtml:
      '<p class="modal-lead">저장된 메뉴판, 요금제 설정, 손익·세무 입력값이 초기 상태로 되돌아갑니다. (스토어에서 구매한 PRO 구독 상태는 그대로 보존됩니다.) 계속하시겠습니까?</p>',
    footerHtml: `
      <button type="button" class="btn btn-outline" data-action="close-modal">취소</button>
      <button type="button" class="btn btn-danger" data-action="execute-reset-all">초기화 실행</button>
    `
  });
}
