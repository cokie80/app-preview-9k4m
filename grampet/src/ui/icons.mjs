export function speciesIconSvg(species) {
  if (species === 'cat') {
    return `<svg class="icon-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 10V5l4 3h6l4-3v5a7 7 0 0 1-14 0Z"/><circle cx="9.5" cy="11.5" r=".7" fill="currentColor"/><circle cx="14.5" cy="11.5" r=".7" fill="currentColor"/><path d="M10.5 14.5h3l-1.5 1.3-1.5-1.3Z"/></svg>`;
  }
  return `<svg class="icon-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7 4 10v3l3-1m10-5 3 3v3l-3-1"/><rect x="6" y="7" width="12" height="11" rx="5"/><circle cx="9.5" cy="11.5" r=".7" fill="currentColor"/><circle cx="14.5" cy="11.5" r=".7" fill="currentColor"/><path d="M11 14.5h2l-1 1.2-1-1.2Z"/></svg>`;
}

export function clinicScaleIconSvg() {
  return `<svg class="icon-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M5 8h14l-1.5 5a5.5 5.5 0 0 1-11 0L5 8Z"/><path d="M8 21h8"/></svg>`;
}

export function bookSearchIconSvg() {
  return `<svg class="icon-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2"/></svg>`;
}
