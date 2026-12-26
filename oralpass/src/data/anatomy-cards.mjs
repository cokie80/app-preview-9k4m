import { ANATOMY_CARDS_UPPER } from './anatomy-cards-upper.mjs';
import { ANATOMY_CARDS_CORE } from './anatomy-cards-core.mjs';
import { ANATOMY_CARDS_LOWER } from './anatomy-cards-lower.mjs';

export const ANATOMY_CARDS = [
  ...ANATOMY_CARDS_UPPER,
  ...ANATOMY_CARDS_CORE,
  ...ANATOMY_CARDS_LOWER
];

export const ANATOMY_GROUPS = [
  { id: 'all', label: '전체 45종' },
  { id: 'upper', label: '상체 근육(16)' },
  { id: 'core', label: '코어 근육(10)' },
  { id: 'lower', label: '하체 근육(11)' },
  { id: 'terms', label: '뼈·움직임 용어(8)' }
];

export { ANATOMY_CARDS_UPPER, ANATOMY_CARDS_CORE, ANATOMY_CARDS_LOWER };
