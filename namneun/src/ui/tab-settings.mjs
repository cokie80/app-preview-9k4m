import { PLATFORM_ORDER, PLATFORM_META, PLATFORM_PRESETS } from '../core/calculator.mjs';
import { escapeHtml } from './dom.mjs';

export function renderSettingsTab(state) {
  const { settings } = state;

  return `
    <section class="panel-stack" aria-label="배달앱 요금제 및 세금 기준 설정">
      <div class="card">
        <h2 class="section-title">세금·정산 계산 기준</h2>
        <p class="section-sub">사장님 매장의 과세 유형과 확인하려는 기준에 맞게 선택하세요.</p>

        <div class="tax-mode-grid mt-12">
          <button type="button" class="choice-card ${settings.taxMode === 'cashflow' ? 'is-selected' : ''}" data-action="set-tax-mode" data-tax-mode="cashflow">
            <div class="choice-head">
              <strong>통장 실입금액 기준 (매출 부가세 납부 전)</strong>
              <span class="pill pill-safe">기본</span>
            </div>
            <p>배달앱 수수료·배달비에 부가세 10%(1.1배)가 빠져나간 뒤 내 통장에 입금되는 정산 차익 기준이며, 일반과세 부가세 정산 후 실질 순이익도 카드 하단에 함께 표시됩니다.</p>
          </button>

          <button type="button" class="choice-card ${settings.taxMode === 'vat_adjusted' ? 'is-selected' : ''}" data-action="set-tax-mode" data-tax-mode="vat_adjusted">
            <div class="choice-head">
              <strong>일반과세 부가세 정산 반영 기준</strong>
            </div>
            <p>매출 공급가액(÷1.1)에서 매출부가세를 분리하고 수수료·배달비 매입세액 공제까지 반영한 세전 실질 영업이익 기준으로 계산합니다.</p>
          </button>
        </div>

        <div class="round-unit-row mt-12">
          <span class="round-unit-label">권장 판매가 기본 올림 단위</span>
          <div class="pill-tabs" role="group" aria-label="기본 올림 단위">
            ${[10, 100, 500]
              .map(
                (u) =>
                  `<button type="button" class="pill-tab ${settings.roundUnit === u ? 'is-active' : ''}" data-action="set-round-unit" data-unit="${u}">${u}원 단위</button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="menus-top-row">
          <div>
            <h2 class="section-title">배달 4사 내 가게 요금제 구간 설정</h2>
            <p class="section-sub">배달 4사 상생요금제(2025년 상생협의체 시행 공지 기준) 프리셋 선택 후 내 매장 실제 요율을 직접 수정할 수 있습니다.</p>
          </div>
          <button type="button" class="btn btn-outline btn-xs" data-action="reset-all-presets">전체 기본값 복원</button>
        </div>

        <div class="platform-settings-grid mt-12">
          ${PLATFORM_ORDER.map((pid) => {
            const meta = PLATFORM_META[pid];
            const cfg = settings.platforms[pid];
            const tiers = Object.values(PLATFORM_PRESETS[pid]);

            return `
              <article class="platform-setting-card">
                <div class="platform-card-head">
                  <div>
                    <span class="platform-dot" style="background:${meta.badgeColor}"></span>
                    <strong>${meta.name}</strong>
                    <span class="platform-tier">${meta.subtitle}</span>
                  </div>
                  ${
                    cfg.custom
                      ? `<button type="button" class="btn btn-soft btn-xs" data-action="reset-platform-preset" data-platform="${pid}">프리셋 복원</button>`
                      : `<span class="pill pill-neutral">프리셋 적용</span>`
                  }
                </div>

                <div class="field-group mt-12">
                  <label for="tier-select-${pid}">요금제 구간</label>
                  <select id="tier-select-${pid}" data-platform-tier="${pid}">
                    ${tiers
                      .map(
                        (t) =>
                          `<option value="${t.id}" ${cfg.tierId === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`
                      )
                      .join('')}
                  </select>
                </div>

                <div class="three-col-inputs">
                  <div class="field-group">
                    <label for="broker-${pid}">중개 (%)</label>
                    <input id="broker-${pid}" type="number" inputmode="decimal" min="0" max="50" step="0.1" value="${cfg.brokerRate}" data-platform-rate="${pid}:brokerRate" class="num" />
                  </div>
                  <div class="field-group">
                    <label for="pg-${pid}">결제 (%)</label>
                    <input id="pg-${pid}" type="number" inputmode="decimal" min="0" max="20" step="0.1" value="${cfg.pgRate}" data-platform-rate="${pid}:pgRate" class="num" />
                  </div>
                  <div class="field-group">
                    <label for="deliv-${pid}">배달비 (원)</label>
                    <input id="deliv-${pid}" type="number" inputmode="numeric" min="0" max="20000" step="100" value="${cfg.ownerDeliveryFee}" data-platform-rate="${pid}:ownerDeliveryFee" class="num" />
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>

        <div class="disclaimer-box mt-12">
          <p><strong>비공식 앱 고지 및 기준일 (2025.03 기준):</strong> 본 앱은 배달의민족·쿠팡이츠·요기요·땡겨요와 제휴·관련이 없는 독립 계산 도구입니다.</p>
          <p class="mt-8 muted">요율 출처: 배달 4사 상생요금제(2025년 상생협의체 시행 공지 기준) · 지역·프로모션·가맹점 등급에 따라 실제 수수료와 배달비가 다를 수 있으므로 세금·수수료 계산은 참고용 추정치로 활용하시고 실제 신고·가격 책정 전 각 플랫폼 정산서와 담당 세무사를 통해 확인하시기 바랍니다.</p>
        </div>
      </div>
    </section>
  `;
}
