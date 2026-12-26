import { PLATFORM_PRESETS, formatKRW } from '../core/calculator.mjs';
import { calculatePackagingTotal } from '../data/industry-benchmarks.mjs';
import {
  SAMPLE_MENU_SETS,
  createDefaultSettings,
  saveState,
  makeMenuRecord,
  exportMenusToCsv,
  exportBackupJson,
  clearStoredState
} from '../services/storage.mjs';
import {
  AD_CONFIG,
  getSlotStatus,
  requestProSubscription,
  restoreProPurchases
} from '../services/monetization.mjs';
import { showToast, closeModal, copyToClipboard, downloadTextFile } from './dom.mjs';
import { openPrivacyPolicyModal, openTermsOfServiceModal } from './legal-modals.mjs';
import { openGuideModal } from './guide-modal.mjs';
import {
  openPaywallModal,
  startRewardedAdFlow,
  openResetConfirmModal,
  openPackagingModal,
  stepPackagingQty,
  getPackagingSelection
} from './modals.mjs';
import { getStoreNetMargin, buildKakaoSummary } from './tab-calculator.mjs';

function saveCurrentMenu(state) {
  const name = (state.draft.menuName || '').trim() || '새 메뉴';
  const existingIdx = state.menus.findIndex((m) => m.name === name);
  const slots = getSlotStatus(state);
  if (existingIdx === -1 && !slots.canAdd) {
    openPaywallModal(state, `무료 플랜은 최대 ${slots.totalLimit}개까지 저장할 수 있습니다.`);
    return;
  }
  const record = makeMenuRecord({
    name,
    industryId: state.draft.industryId || 'cafe',
    storePrice: state.draft.storePrice,
    foodCost: state.draft.foodCost,
    packCost: state.draft.packCost,
    ownerCoupon: state.draft.ownerCoupon,
    targetType: state.draft.targetType,
    targetValue: state.draft.targetType === 'amount' ? state.draft.targetAmount : state.draft.targetRate,
    currentDeliveryPrice: state.draft.currentDeliveryPrice
  });
  if (existingIdx >= 0) {
    record.id = state.menus[existingIdx].id;
    state.menus[existingIdx] = record;
    showToast(`"${name}" 메뉴가 업데이트되었습니다.`);
  } else {
    state.menus.unshift(record);
    showToast(`"${name}" 메뉴가 내 메뉴판에 저장되었습니다.`);
  }
  saveState(state);
}

export async function dispatchAction(actionEl, ctx) {
  const state = ctx.getState();
  const { action } = actionEl.dataset;

  if (action === 'close-modal') {
    closeModal();
  } else if (action === 'open-guide') {
    openGuideModal();
  } else if (action === 'open-privacy-policy') {
    openPrivacyPolicyModal();
  } else if (action === 'open-terms-of-service') {
    openTermsOfServiceModal();
  } else if (action === 'set-calc-mode') {
    state.draft.calcMode = actionEl.dataset.mode;
    saveState(state);
    ctx.render();
  } else if (action === 'set-target-type') {
    state.draft.targetType = actionEl.dataset.target;
    saveState(state);
    ctx.render();
  } else if (action === 'set-round-unit') {
    state.settings.roundUnit = Number(actionEl.dataset.unit);
    saveState(state);
    ctx.render();
  } else if (action === 'sync-store-target') {
    state.draft.targetType = 'amount';
    state.draft.syncTargetWithStore = true;
    state.draft.targetAmount = getStoreNetMargin(state.draft);
    saveState(state);
    ctx.render();
    showToast('매장 순이익과 동일한 목표로 맞췄습니다.');
  } else if (action === 'copy-kakao') {
    const ok = await copyToClipboard(buildKakaoSummary(state));
    showToast(ok ? '카톡 공유용 요약이 복사되었습니다.' : '복사에 실패했습니다.');
  } else if (action === 'save-menu') {
    saveCurrentMenu(state);
  } else if (action === 'open-packaging-modal') {
    openPackagingModal(state.draft.packCost);
  } else if (action === 'pkg-qty-step') {
    stepPackagingQty(actionEl.dataset.pkgId, Number(actionEl.dataset.delta) || 0);
  } else if (action === 'apply-packaging-cost') {
    const res = calculatePackagingTotal(getPackagingSelection());
    state.draft.packCost = res.totalCost;
    if (state.draft.syncTargetWithStore) {
      state.draft.targetAmount = getStoreNetMargin(state.draft);
    }
    saveState(state);
    closeModal();
    ctx.render();
    showToast(`포장·용기비 ${formatKRW(res.totalCost)} (${res.itemCount}개 항목)을 반영했습니다.`);
  } else if (action === 'load-sample-set') {
    const set = SAMPLE_MENU_SETS[actionEl.dataset.sample];
    if (!set) return;
    const slots = getSlotStatus(state);
    const limit = slots.isPro ? set.items.length : Math.min(set.items.length, slots.totalLimit);
    state.menus = set.items.slice(0, limit).map((item) => makeMenuRecord(item));
    if (set.industryId) state.draft.industryId = set.industryId;
    saveState(state);
    ctx.render();
    const extra = limit < set.items.length ? ` (무료 슬롯 ${limit}개 적용)` : '';
    showToast(`${set.label} 샘플 메뉴 ${state.menus.length}종을 불러왔습니다.${extra}`);
  } else if (action === 'load-menu-to-calc') {
    const found = state.menus.find((m) => m.id === actionEl.dataset.menuId);
    if (!found) return;
    state.draft = {
      ...state.draft,
      industryId: found.industryId || state.draft.industryId,
      menuName: found.name,
      storePrice: found.storePrice,
      foodCost: found.foodCost,
      packCost: found.packCost,
      ownerCoupon: found.ownerCoupon,
      targetType: found.targetType,
      targetAmount: found.targetType === 'amount' ? found.targetValue : state.draft.targetAmount,
      targetRate: found.targetType === 'rate' ? found.targetValue : state.draft.targetRate,
      currentDeliveryPrice: found.currentDeliveryPrice,
      syncTargetWithStore: false
    };
    ctx.setActiveTab('calculator');
    saveState(state);
    ctx.render();
    showToast(`"${found.name}" 데이터를 계산기에 불러왔습니다.`);
  } else if (action === 'toggle-bep-auto') {
    state.bepTax.useAutoAvgProfit = state.bepTax.useAutoAvgProfit === false;
    saveState(state);
    ctx.render();
  } else if (action === 'set-card-tier') {
    state.bepTax.cardTierId = actionEl.dataset.tierId;
    saveState(state);
    ctx.render();
  } else if (action === 'toggle-tax-check') {
    const id = actionEl.dataset.checkId;
    const list = new Set(state.bepTax.checkedChecklist || []);
    if (actionEl.checked) list.add(id);
    else list.delete(id);
    state.bepTax.checkedChecklist = [...list];
    saveState(state);
  } else if (action === 'delete-menu') {
    state.menus = state.menus.filter((m) => m.id !== actionEl.dataset.menuId);
    saveState(state);
    ctx.render();
    showToast('메뉴를 삭제했습니다.');
  } else if (action === 'reset-variance') {
    ctx.simState.costDeltaPct = 0;
    ctx.simState.deliveryDelta = 0;
    ctx.render();
  } else if (action === 'export-csv') {
    if (!state.monetization?.isPro) {
      return openPaywallModal(state, '전체 메뉴 4사 권장가 CSV 엑셀 내보내기는 PRO 기능입니다.');
    }
    if (state.menus.length === 0) return showToast('내보낼 메뉴가 없습니다.');
    const dl = await downloadTextFile(
      '남는배달_메뉴판장부.csv',
      exportMenusToCsv(state.menus, state.settings),
      'text/csv;charset=utf-8'
    );
    if (!dl?.cancelled) showToast('CSV 엑셀 파일을 내보냈습니다.');
  } else if (action === 'set-tax-mode') {
    state.settings.taxMode = actionEl.dataset.taxMode;
    saveState(state);
    ctx.render();
  } else if (action === 'reset-platform-preset') {
    const pid = actionEl.dataset.platform;
    const preset =
      PLATFORM_PRESETS[pid]?.[state.settings.platforms[pid]?.tierId] ||
      Object.values(PLATFORM_PRESETS[pid])[0];
    state.settings.platforms[pid] = { tierId: preset.id, custom: false, ...preset };
    saveState(state);
    ctx.render();
    showToast('프리셋 기본 요율로 복원했습니다.');
  } else if (action === 'reset-all-presets') {
    state.settings = createDefaultSettings();
    saveState(state);
    ctx.render();
    showToast('배달 4사 요금제를 기본 프리셋으로 복원했습니다.');
  } else if (action === 'open-reward-ad') {
    await startRewardedAdFlow(state, () => {
      state.monetization.bonusSlots += AD_CONFIG.proPlan.rewardBonusSlots;
      state.monetization.adViews += 1;
      saveState(state);
      ctx.render();
    });
  } else if (action === 'open-pro-modal') {
    openPaywallModal(state, '전 메뉴 원가·배달비 인상 일괄 계산과 무제한 메뉴판을 PRO로 이용해 보세요.');
  } else if (action === 'subscribe-pro') {
    const res = await requestProSubscription();
    if (!res.success) return showToast(res.error);
    state.monetization.isPro = true;
    saveState(state);
    closeModal();
    ctx.render();
    showToast('남는배달 PRO 정기구독이 활성화되었습니다.');
  } else if (action === 'restore-purchases') {
    const res = await restoreProPurchases();
    if (res.synced) {
      state.monetization.isPro = Boolean(res.isPro);
      saveState(state);
      if (res.isPro) closeModal();
      ctx.render();
    }
    showToast(res.message);
  } else if (action === 'export-json') {
    const dl = await downloadTextFile(
      '남는배달_백업.json',
      exportBackupJson(state),
      'application/json;charset=utf-8'
    );
    if (!dl?.cancelled) showToast('JSON 백업 파일을 내보냈습니다.');
  } else if (action === 'confirm-reset-all') {
    openResetConfirmModal();
  } else if (action === 'execute-reset-all') {
    ctx.setState(clearStoredState(state));
    closeModal();
    ctx.render();
    showToast('메뉴·설정 데이터가 초기 상태로 초기화되었습니다.');
  }
}
