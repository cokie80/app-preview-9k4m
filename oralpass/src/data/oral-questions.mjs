import { KSPO_RULE_QUESTIONS } from './oral-questions-kspo-rule.mjs';
import { KSPO_METHOD_QUESTIONS } from './oral-questions-kspo-method.mjs';
import { PILATES_ORAL_QUESTIONS } from './oral-questions-pilates.mjs';

const ALL_RAW = [
  ...KSPO_RULE_QUESTIONS,
  ...KSPO_METHOD_QUESTIONS,
  ...PILATES_ORAL_QUESTIONS
];

// 앞 18개(각 영역 핵심 기출 6개씩)는 무료(isFree: true), 나머지 30개는 PRO 또는 보상형 광고 해금(isFree: false)
const FREE_ITEMS = ALL_RAW.filter((q) => q.isFree);
const LOCKED_ITEMS = ALL_RAW.filter((q) => !q.isFree);

export const ORAL_QUESTIONS = [...FREE_ITEMS, ...LOCKED_ITEMS];

export const TRACK_OPTIONS = [
  { id: 'all', label: '전체 48문항' },
  { id: 'kspo_rule', label: '생체2급 규정(16)' },
  { id: 'kspo_method', label: '생체2급 지도방법(16)' },
  { id: 'pilates', label: '필라테스 구술(16)' }
];

export { KSPO_RULE_QUESTIONS, KSPO_METHOD_QUESTIONS, PILATES_ORAL_QUESTIONS };
