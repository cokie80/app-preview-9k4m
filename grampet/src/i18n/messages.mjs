import ko from './ko.mjs';
import en from './en.mjs';
import ja from './ja.mjs';

export const SUPPORTED_LANGS = ['ko', 'en', 'ja'];

export const MESSAGES = { ko, en, ja };

export function detectDefaultLang() {
  if (typeof navigator === 'undefined') return 'ko';
  const raw = String(navigator.language || 'ko').toLowerCase();
  if (raw.startsWith('ja')) return 'ja';
  if (raw.startsWith('en')) return 'en';
  return 'ko';
}

export function t(lang, key, params = {}) {
  const dict = MESSAGES[lang] || MESSAGES.ko;
  let template = dict[key] ?? MESSAGES.ko[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    template = template.replaceAll(`{${k}}`, String(v));
  }
  return template;
}

export function getAffiliateStores(lang, foodName, species = 'dog') {
  const fallback =
    lang === 'ko'
      ? species === 'cat' ? '고양이 사료' : '강아지 사료'
      : lang === 'ja'
        ? species === 'cat' ? 'キャットフード' : 'ドッグフード'
        : species === 'cat' ? 'cat food' : 'dog food';

  const query = encodeURIComponent((foodName || '').trim() || fallback);

  if (lang === 'ko') {
    return [
      {
        id: 'coupang',
        label: '쿠팡에서 사료 검색',
        url: `https://www.coupang.com/np/search?q=${query}`
      },
      {
        id: 'naver',
        label: '네이버 쇼핑에서 사료 검색',
        url: `https://search.shopping.naver.com/search/all?query=${query}`
      }
    ];
  }

  if (lang === 'ja') {
    return [
      {
        id: 'rakuten',
        label: '楽天市場でフードを検索',
        url: `https://search.rakuten.co.jp/search/mall/${query}/`
      },
      {
        id: 'amazon_jp',
        label: 'Amazon.co.jp でフードを検索',
        url: `https://www.amazon.co.jp/s?k=${query}`
      }
    ];
  }

  return [
    {
      id: 'amazon_us',
      label: 'Search Pet Food on Amazon',
      url: `https://www.amazon.com/s?k=${query}`
    },
    {
      id: 'chewy',
      label: 'Search Pet Food on Chewy',
      url: `https://www.chewy.com/s?query=${query}`
    }
  ];
}
