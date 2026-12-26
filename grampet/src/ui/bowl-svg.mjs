import { roundTo } from '../core/pet-nutrition.mjs';
import { t } from '../i18n/messages.mjs';
import { esc } from './dom.mjs';

export function buildLiveBowlSvg(lang, result, allFed) {
  const baseDaily = Math.max(1, Number(result?.baseDailyGrams) || 1);
  const remaining = allFed ? 0 : Math.max(0, Number(result?.remainingFoodGramsToday) || 0);
  const kibbleRatio = Math.min(1, Math.max(0, remaining / baseDaily));
  const treatRatioPct = Math.max(0, Number(result?.treatRatioPct) || 0);
  const treatBarRatio = Math.min(1, treatRatioPct / 20);

  const kibblePct = Math.round(kibbleRatio * 100);
  const treatPctDisplay = roundTo(treatRatioPct, 1);

  // Bowl interior spans y=36 (top) to y=82 (bottom), height=46
  const fillHeight = Math.round(kibbleRatio * 42);
  const fillY = 82 - fillHeight;
  const treatHeight = Math.round(treatBarRatio * 42);
  const treatY = 82 - treatHeight;

  return `
    <div class="bowl-gauge-wrap">
      <svg class="bowl-svg" viewBox="0 0 164 114" width="148" height="104" role="img" aria-label="${esc(t(lang, 'hero_next_meal_label'))}">
        <defs>
          <clipPath id="grampet-bowl-clip">
            <path d="M 26 42 Q 26 84 82 84 Q 138 84 138 42 Z" />
          </clipPath>
        </defs>
        <ellipse cx="82" cy="96" rx="54" ry="7" fill="#DCECE0" />
        <ellipse cx="82" cy="42" rx="56" ry="12" fill="#F3EFE8" stroke="#C5D8CB" stroke-width="1.5" />
        <g clip-path="url(#grampet-bowl-clip)">
          <rect x="24" y="34" width="116" height="52" fill="#FAF7F2" />
          ${fillHeight > 0 ? `
            <rect x="24" y="${fillY}" width="116" height="${fillHeight + 4}" fill="#7C5836" />
            <ellipse cx="82" cy="${fillY}" rx="54" ry="8" fill="#9A7148" />
            <circle cx="52" cy="${Math.min(78, fillY + 5)}" r="3.5" fill="#5D4026" />
            <circle cx="72" cy="${Math.min(78, fillY + 3)}" r="4" fill="#6B4A2B" />
            <circle cx="94" cy="${Math.min(78, fillY + 6)}" r="3.5" fill="#5D4026" />
            <circle cx="112" cy="${Math.min(78, fillY + 4)}" r="3.5" fill="#6B4A2B" />
          ` : ''}
          ${treatHeight > 0 ? `
            <rect x="121" y="${treatY}" width="16" height="${treatHeight + 4}" fill="#C85A32" opacity="0.9" />
          ` : ''}
        </g>
        <path d="M 22 42 C 22 79 44 92 82 92 C 120 92 142 79 142 42 L 136 42 C 136 74 116 84 82 84 C 48 84 28 74 28 42 Z" fill="#2E6F40" />
        <path d="M 22 42 Q 82 54 142 42" fill="none" stroke="#235531" stroke-width="2" />
        <circle cx="82" cy="70" r="3" fill="#FAF7F2" opacity="0.85" />
        <circle cx="75" cy="66" r="1.8" fill="#FAF7F2" opacity="0.85" />
        <circle cx="89" cy="66" r="1.8" fill="#FAF7F2" opacity="0.85" />
        <circle cx="78" cy="62" r="1.6" fill="#FAF7F2" opacity="0.85" />
        <circle cx="86" cy="62" r="1.6" fill="#FAF7F2" opacity="0.85" />
        ${allFed ? `
          <circle cx="132" cy="24" r="12" fill="#2E6F40" />
          <path d="M 127 24 l 3.5 3.5 l 6.5 -7" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        ` : ''}
      </svg>
      <div class="bowl-legend">
        <span class="bowl-pill bowl-pill-kibble num">
          <span class="dot dot-kibble"></span>
          ${esc(t(lang, 'hero_bowl_kibble_pct', { pct: kibblePct }))}
        </span>
        <span class="bowl-pill bowl-pill-treat num">
          <span class="dot dot-treat"></span>
          ${esc(t(lang, 'hero_bowl_treat_pct', { pct: treatPctDisplay }))}
        </span>
      </div>
    </div>
  `;
}
