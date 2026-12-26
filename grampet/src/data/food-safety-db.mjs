import { FOOD_SAFETY_DANGER } from './food-safety-danger.mjs';
import { FOOD_SAFETY_CAUTION } from './food-safety-caution.mjs';
import { FOOD_SAFETY_SAFE } from './food-safety-safe.mjs';

export const FOOD_SAFETY_DB = Object.freeze([
  ...FOOD_SAFETY_DANGER,
  ...FOOD_SAFETY_CAUTION,
  ...FOOD_SAFETY_SAFE
]);

export function filterFoodSafety({ query = '', level = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  return FOOD_SAFETY_DB.filter((item) => {
    if (level !== 'all' && item.level !== level) return false;
    if (!q) return true;
    const haystacks = [
      item.names.ko,
      item.names.en,
      item.names.ja,
      item.reasons.ko,
      item.reasons.en,
      item.reasons.ja,
      item.notes.ko,
      item.notes.en,
      item.notes.ja
    ];
    return haystacks.some((text) => String(text).toLowerCase().includes(q));
  });
}
