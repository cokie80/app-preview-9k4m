import { t } from '../i18n/messages.mjs';
import { esc } from './dom.mjs';

const INTRO_SEEN_KEY = 'grampet_intro_seen_v1';

const GUIDE_CONTENT = Object.freeze({
  ko: {
    btnLabel: '? 사용법',
    badge: '반려동물 사료 · 간식 건강 계산기',
    desc: '오늘 먹인 간식만큼 다음 끼니 사료량을 똑똑하게 덜어드려요',
    steps: [
      '우리 아이 체중과 사료 칼로리 1번만 설정',
      '먹인 간식 버튼 터치 시 다음 끼니 사료량 자동 차감',
      '위험 음식 백과 · 사료 교체표 · 산패 D-Day 점검'
    ],
    startBtn: '바로 시작하기',
    guideBtn: '30초 쉬운 사용법 먼저 보기',
    modalTitle: '그램펫 30초 쉬운 사용 설명서',
    cards: [
      ['1단계 · 오늘 급여·간식', '간식 버튼 하나만 누르면 끝!', '상단 카드에 지금 줘야 할 1끼 사료 그램(g)과 종이컵 분량이 크게 표시됩니다. 간식을 줬다면 아래 프리셋 버튼을 누르세요. 다음 끼니 사료량이 즉시 줄어듭니다.'],
      ['2단계 · 사료·체중 설정', '처음 한 번만 맞춰 두세요', '화면 아래 [반려동물 · 사료 정보 변경] 막대를 누르면 체중과 사료 칼로리를 바꿀 수 있습니다. 사료 칼로리를 몰라도 32종 인기 브랜드 목록에서 터치 한 번으로 자동 입력됩니다.'],
      ['3단계 · 안전 백과 & 교체표', '먹여도 되는지, 배탈 없이 바꾸려면?', '[안전 백과]에서 포도·고구마 등 36종 음식 위험도를 바로 찾고, 새 사료로 바꿀 땐 [사료 교체] 탭에서 7~14일 혼합표를 만들어 냉장고 메모로 복사하세요.'],
      ['4단계 · 산패 알림 & 체중 기록', '사료 신선 기한과 체형 점검', '[산패 알림]에 사료 개봉일을 적으면 산패 전에 다 먹을 수 있는지 알려주며, [체중·PRO]의 BCS 9단계 자가진단으로 우리 아이 비만도를 쉽게 점검할 수 있습니다.']
    ]
  },
  en: {
    btnLabel: '? Guide',
    badge: 'Smart Pet Feeding & Safety Calculator',
    desc: 'Automatically adjusts the next meal portion whenever your pet enjoys a treat.',
    steps: [
      'Set pet weight & food calories just once',
      'Tap any treat button to auto-adjust the next meal',
      'Check 36 food safety items, switch plans & bag freshness'
    ],
    startBtn: 'Get Started',
    guideBtn: 'View 30-Sec Quick Guide',
    modalTitle: 'GramPet 30-Second Quick Guide',
    cards: [
      ['Step 1 · Daily Feeding & Treats', 'One tap recalculates the next meal', 'The top card shows the exact grams and paper-cup portion for the next meal. Tap any treat button below to subtract treat calories safely.'],
      ['Step 2 · Pet & Food Profile', 'Set it once, tucked neatly away', 'Tap the [Edit Pet & Food Profile] bar below to update weight or pick from 32 popular pet food brands without typing calories manually.'],
      ['Step 3 · Safety & Food Switch', '36-food safety check & gentle switch table', 'Check toxic vs. safe foods in [Safety], and generate a calorie-matched 7/10/14-day mixing schedule in [Switch].'],
      ['Step 4 · Freshness & BCS Check', 'Prevent kibble spoilage & weight gain', 'Track opened bag freshness D-Day in [Freshness] and run the 9-point Body Condition Check in [Weight·PRO].']
    ]
  },
  ja: {
    btnLabel: '? 使い方',
    badge: 'ペットの食事量・おやつ健康計算機',
    desc: 'あげたおやつの分だけ、次のゴハン量を自動でやさしく調整します',
    steps: [
      '体重とフードのカロリーを最初に1回設定',
      'おやつボタンを押すだけで次の食事量を自動控除',
      '危険な食べ物図鑑・フード切替表・酸化D-Day管理'
    ],
    startBtn: 'はじめる',
    guideBtn: '30秒かんたん使い方を見る',
    modalTitle: 'GramPet 30秒かんたん使い方ガイド',
    cards: [
      ['STEP 1 · 給与・おやつ', 'おやつボタンを押すだけで自動再計算', '一番上のカードに次の1回分のフード量(g)と紙コップ目安が大きく表示されます。おやつをあげたらボタンを押すだけで次の食事量が調整されます。'],
      ['STEP 2 · ペット・フード設定', '最初の1回だけ設定すればOK', '下の［ペット・フード情報を変更］バーを開くと体重やカロリーを変更できます。人気フード32種リストからワンタップ自動入力も可能です。'],
      ['STEP 3 · 安全図鑑＆切替表', '食べていいか迷った時・フード変更時に', '［安全図鑑］で36種の食材の危険度をすぐ検索でき、［切替表］でお腹に優しい7〜14日間の混合スケジュールを作成できます。'],
      ['STEP 4 · 酸化管理＆体型チェック', 'フードの鮮度期限とBCS体型診断', '［酸化・残量］で開封日からの鮮度期限を確認でき、［体重・PRO］で9段階のBCS体型セルフチェックが行えます。']
    ]
  }
});

export function getGuideBundle(lang = 'ko') {
  return GUIDE_CONTENT[lang] || GUIDE_CONTENT.ko;
}

export function applySplashLanguage(lang = 'ko') {
  if (typeof document === 'undefined') return;
  const g = getGuideBundle(lang);
  const btn = document.getElementById('btn-header-guide');
  if (btn) btn.textContent = g.btnLabel;
  const badge = document.getElementById('splash-badge-text');
  const desc = document.getElementById('splash-desc-text');
  const s1 = document.getElementById('splash-step-1');
  const s2 = document.getElementById('splash-step-2');
  const s3 = document.getElementById('splash-step-3');
  const startBtn = document.getElementById('btn-splash-start');
  const guideBtn = document.getElementById('btn-splash-guide');
  if (badge) badge.textContent = g.badge;
  if (desc) desc.textContent = g.desc;
  if (s1) s1.textContent = g.steps[0];
  if (s2) s2.textContent = g.steps[1];
  if (s3) s3.textContent = g.steps[2];
  if (startBtn) startBtn.textContent = g.startBtn;
  if (guideBtn) guideBtn.textContent = g.guideBtn;
}

export function initBrandSplash(lang = 'ko', onOpenGuide) {
  if (typeof document === 'undefined') return;
  applySplashLanguage(lang);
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
    onOpenGuide?.();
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

export function openGuideDocumentModal(rootEl, closeFn, lang = 'ko') {
  const g = getGuideBundle(lang);
  rootEl.innerHTML = `
    <div class="modal-panel modal-panel-lg" role="dialog" aria-modal="true" aria-labelledby="guide-modal-title">
      <div class="card-title" style="margin-bottom:4px">
        <h2 id="guide-modal-title" style="margin:0;font-size:1.05rem">${esc(g.modalTitle)}</h2>
        <button type="button" class="btn btn-sm" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
      </div>
      <div class="guide-list">
        ${g.cards.map(([step, title, body]) => `
          <div class="guide-item">
            <span class="guide-item-badge">${esc(step)}</span>
            <strong>${esc(title)}</strong>
            <p>${esc(body)}</p>
          </div>
        `).join('')}
      </div>
      <div class="input-row" style="justify-content:flex-end">
        <button type="button" class="btn btn-primary" data-modal-close>${esc(g.startBtn)}</button>
      </div>
    </div>
  `;
  rootEl.hidden = false;
  return closeFn;
}
