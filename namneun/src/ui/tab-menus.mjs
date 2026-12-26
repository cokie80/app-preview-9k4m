import {
  PLATFORM_ORDER,
  PLATFORM_META,
  calculateMargin,
  reverseCalculatePrice,
  diagnoseMarginStatus,
  formatKRW
} from '../core/calculator.mjs';
import { SAMPLE_MENU_SETS } from '../services/storage.mjs';
import { getSlotStatus } from '../services/monetization.mjs';
import { escapeHtml } from './dom.mjs';

function evaluateMenuRow(menu, settings, variance) {
  const adjFoodCost = Math.round(menu.foodCost * (1 + (variance.costDeltaPct || 0) / 100));
  const deliveryDelta = Number(variance.deliveryDelta) || 0;

  return PLATFORM_ORDER.map((pid) => {
    const cfg = settings.platforms[pid];
    const rev = reverseCalculatePrice({
      targetType: menu.targetType,
      targetAmount: menu.targetValue,
      targetRate: menu.targetValue,
      foodCost: menu.foodCost,
      packCost: menu.packCost,
      ownerCoupon: menu.ownerCoupon,
      brokerRate: cfg.brokerRate,
      pgRate: cfg.pgRate,
      ownerDeliveryFee: cfg.ownerDeliveryFee,
      taxMode: settings.taxMode,
      roundUnit: settings.roundUnit
    });
    const salePrice = menu.currentDeliveryPrice > 0 ? menu.currentDeliveryPrice : rev.recommendedPrice;
    const baseMargin = calculateMargin({
      salePrice,
      foodCost: menu.foodCost,
      packCost: menu.packCost,
      ownerCoupon: menu.ownerCoupon,
      brokerRate: cfg.brokerRate,
      pgRate: cfg.pgRate,
      ownerDeliveryFee: cfg.ownerDeliveryFee,
      taxMode: settings.taxMode
    });
    const varMargin = calculateMargin({
      salePrice,
      foodCost: adjFoodCost,
      packCost: menu.packCost,
      ownerCoupon: menu.ownerCoupon,
      brokerRate: cfg.brokerRate,
      pgRate: cfg.pgRate,
      ownerDeliveryFee: Math.max(0, cfg.ownerDeliveryFee + deliveryDelta),
      taxMode: settings.taxMode
    });
    return {
      pid,
      name: PLATFORM_META[pid].name,
      recommendedPrice: rev.impossible ? 0 : rev.recommendedPrice,
      baseProfit: baseMargin.netProfit,
      varProfit: varMargin.netProfit,
      delta: varMargin.netProfit - baseMargin.netProfit,
      status: diagnoseMarginStatus(baseMargin)
    };
  });
}

function getWorstStatus(rows) {
  if (rows.some((r) => r.status.level === 'danger')) return { level: 'danger', label: '적자 위험' };
  if (rows.some((r) => r.status.level === 'warn')) return { level: 'warn', label: '마진 주의' };
  return { level: 'safe', label: '마진 안전' };
}

export function renderMenuListHtml(state, variance) {
  const { menus, settings } = state;
  const isPro = Boolean(state.monetization?.isPro);
  const hasVariance = (variance.costDeltaPct || 0) !== 0 || (variance.deliveryDelta || 0) !== 0;

  if (menus.length === 0) {
    return `
      <div class="empty-state card">
        <h3>아직 저장된 메뉴가 없습니다</h3>
        <p>계산기 탭에서 메뉴를 저장하거나, 아래 6대 업종 대표 배달 메뉴 세트를 원클릭으로 채워 바로 비교해 보세요.</p>
        <div class="sample-btn-row">
          ${Object.entries(SAMPLE_MENU_SETS)
            .map(
              ([key, set]) =>
                `<button type="button" class="btn btn-outline btn-sm" data-action="load-sample-set" data-sample="${key}">${set.label} 샘플 채우기</button>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  return menus
    .map((menu, index) => {
      const rows = evaluateMenuRow(menu, settings, variance);
      const worst = getWorstStatus(rows);
      const canSeeVariance = isPro || index === 0;

      return `
        <article class="card menu-card">
          <div class="menu-card-head">
            <div>
              <h3 class="menu-card-title">${escapeHtml(menu.name)}</h3>
              <p class="menu-card-meta num">
                매장가 ${formatKRW(menu.storePrice)} · 원가+포장 ${formatKRW(menu.foodCost + menu.packCost)} · 현재배달가 ${formatKRW(menu.currentDeliveryPrice)}
              </p>
            </div>
            <span class="pill pill-${worst.level}">${worst.label}</span>
          </div>

          <div class="mini-platform-grid">
            ${rows
              .map(
                (r) => `
              <div class="mini-platform-cell">
                <span class="mini-plat-name">${r.name}</span>
                <strong class="mini-plat-price num">${r.recommendedPrice > 0 ? `권장 ${formatKRW(r.recommendedPrice)}` : '역산불가'}</strong>
                <span class="mini-plat-profit num ${r.baseProfit <= 0 ? 'text-danger' : 'text-brand'}">
                  현재 ${formatKRW(r.baseProfit)}
                </span>
                ${
                  hasVariance
                    ? canSeeVariance
                      ? `<span class="mini-plat-sim num ${r.delta < 0 ? 'text-danger' : 'text-brand'}">변동 ${formatKRW(r.varProfit)} (${r.delta >= 0 ? '+' : ''}${formatKRW(r.delta)})</span>`
                      : `<button type="button" class="pro-lock-chip" data-action="open-pro-modal">변동 손익 열기 (PRO)</button>`
                    : ''
                }
              </div>
            `
              )
              .join('')}
          </div>

          <div class="menu-card-actions">
            <button type="button" class="btn btn-soft btn-xs" data-action="load-menu-to-calc" data-menu-id="${menu.id}">계산기에서 수정</button>
            <button type="button" class="btn btn-ghost-danger btn-xs" data-action="delete-menu" data-menu-id="${menu.id}">삭제</button>
          </div>
        </article>
      `;
    })
    .join('');
}

export function renderMenusTab(state, variance) {
  const slots = getSlotStatus(state);

  return `
    <section class="panel-stack" aria-label="내 메뉴판 장부">
      <div class="card">
        <div class="menus-top-row">
          <div>
            <h2 class="section-title">내 메뉴판 장부</h2>
            <p class="section-sub num">
              ${
                slots.isPro
                  ? `PRO 무제한 플랜 · 저장된 메뉴 ${slots.used}개`
                  : `무료 슬롯 ${slots.used} / ${slots.totalLimit}개 사용 중`
              }
            </p>
          </div>
          <div class="results-actions">
            ${
              !slots.isPro
                ? `<button type="button" class="btn btn-soft btn-sm" data-action="open-reward-ad">광고 보고 +2슬롯</button>`
                : ''
            }
            <button type="button" class="btn btn-outline btn-sm" data-action="export-csv">CSV 엑셀 저장</button>
          </div>
        </div>

        <div class="sample-bar">
          <span class="sample-bar-label">업종 샘플 채우기:</span>
          <div class="sample-btn-row">
            ${Object.entries(SAMPLE_MENU_SETS)
              .map(
                ([key, set]) =>
                  `<button type="button" class="btn btn-outline btn-xs" data-action="load-sample-set" data-sample="${key}">${set.label}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="card simulator-card">
        <div class="menus-top-row">
          <div>
            <h3 class="section-title">원가·배달비 인상 일괄 계산기</h3>
            <p class="section-sub">식재료나 배달비가 오를 때 전 메뉴 순이익 변화를 즉시 확인하세요.</p>
          </div>
          <button type="button" class="btn btn-outline btn-xs" data-action="reset-variance">초기화</button>
        </div>

        <div class="fields-grid mt-12">
          <div class="field-group">
            <div class="field-label-row">
              <label for="sim-cost-pct">식재료 원가 변동</label>
              <strong id="sim-cost-pct-label" class="num">${variance.costDeltaPct >= 0 ? '+' : ''}${variance.costDeltaPct}%</strong>
            </div>
            <input id="sim-cost-pct" type="range" min="-20" max="50" step="5" value="${variance.costDeltaPct}" data-sim-slider="costDeltaPct" />
          </div>

          <div class="field-group">
            <div class="field-label-row">
              <label for="sim-delivery-won">점주 배달비 변동</label>
              <strong id="sim-delivery-won-label" class="num">${variance.deliveryDelta >= 0 ? '+' : ''}${formatKRW(variance.deliveryDelta)}</strong>
            </div>
            <input id="sim-delivery-won" type="range" min="-1000" max="2000" step="100" value="${variance.deliveryDelta}" data-sim-slider="deliveryDelta" />
          </div>
        </div>
        ${
          !slots.isPro
            ? `<div class="pro-inline-note">
                <span>${
                  state.menus.length > 1
                    ? `나머지 ${state.menus.length - 1}개 메뉴의 인상 후 손익과 4사 엑셀(CSV) 장부가 잠겨 있습니다.`
                    : '무료 버전은 첫 번째 메뉴만 변동 예측이 표시됩니다. 전 메뉴 동시 계산을 열어보세요.'
                }</span>
                <button type="button" class="btn btn-primary btn-xs" data-action="open-pro-modal">하루 97원 PRO 열기</button>
              </div>`
            : ''
        }
      </div>

      <div id="menu-list-region" class="panel-stack">
        ${renderMenuListHtml(state, variance)}
      </div>
    </section>
  `;
}
