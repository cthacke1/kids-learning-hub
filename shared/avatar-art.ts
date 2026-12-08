const stroke = "#241c16";

function svg(parts: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" aria-hidden="true">${parts}</svg>`;
}

function eyes(y = 40): string {
  return `<circle cx="31" cy="${y}" r="3.3" fill="${stroke}"/><circle cx="50" cy="${y}" r="3.3" fill="${stroke}"/>`;
}

function smile(y = 50): string {
  return `<path d="M30 ${y}c3.2 6 17 6 20.2 0" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>`;
}

export const AVATAR_ART: Record<string, string> = {
  fox: svg(
    `<path d="M18 30 28 14l8 16" fill="#f28a2e"/><path d="M62 30 52 14l-8 16" fill="#f28a2e"/><path d="M22 26 30 16l6 12" fill="#ffd7bf"/><path d="M58 26 50 16l-6 12" fill="#ffd7bf"/><circle cx="40" cy="44" r="24" fill="#f28a2e" stroke="${stroke}" stroke-width="3"/>${eyes(42)}${smile(54)}<ellipse cx="40" cy="50" rx="4" ry="3" fill="#ffd7bf"/>`,
  ),
  owl: svg(
    `<path d="M16 38c2-16 14-22 24-22s22 6 24 22" fill="#7d6ae0"/><circle cx="40" cy="46" r="24" fill="#7d6ae0" stroke="${stroke}" stroke-width="3"/><circle cx="30" cy="44" r="8" fill="#fffdf8"/><circle cx="50" cy="44" r="8" fill="#fffdf8"/><circle cx="31" cy="45" r="3.2" fill="${stroke}"/><circle cx="51" cy="45" r="3.2" fill="${stroke}"/><path d="M36 54h8l-4 6z" fill="#f2b134"/>`,
  ),
  bear: svg(
    `<circle cx="20" cy="24" r="10" fill="#b5834a"/><circle cx="60" cy="24" r="10" fill="#b5834a"/><circle cx="40" cy="46" r="24" fill="#c4925a" stroke="${stroke}" stroke-width="3"/>${eyes(44)}<ellipse cx="40" cy="52" rx="5" ry="3.4" fill="${stroke}"/>${smile(58)}`,
  ),
  frog: svg(
    `<circle cx="24" cy="28" r="10" fill="#67b34a" stroke="${stroke}" stroke-width="3"/><circle cx="56" cy="28" r="10" fill="#67b34a" stroke="${stroke}" stroke-width="3"/><circle cx="24" cy="28" r="3.2" fill="${stroke}"/><circle cx="56" cy="28" r="3.2" fill="${stroke}"/><ellipse cx="40" cy="50" rx="24" ry="18" fill="#7bc85c" stroke="${stroke}" stroke-width="3"/><path d="M28 52c4 8 20 8 24 0" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>`,
  ),
  cat: svg(
    `<path d="M18 40 26 14l10 16" fill="#f2c14e"/><path d="M62 40 54 14 44 30" fill="#f2c14e"/><circle cx="40" cy="46" r="24" fill="#f6d56a" stroke="${stroke}" stroke-width="3"/>${eyes(44)}<path d="M40 48v6" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/><path d="M18 48h10M52 48h10" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>${smile(58)}`,
  ),
  panda: svg(
    `<circle cx="20" cy="26" r="10" fill="${stroke}"/><circle cx="60" cy="26" r="10" fill="${stroke}"/><circle cx="40" cy="46" r="24" fill="#fffdf8" stroke="${stroke}" stroke-width="3"/><ellipse cx="29" cy="44" rx="7" ry="8" fill="${stroke}"/><ellipse cx="51" cy="44" rx="7" ry="8" fill="${stroke}"/><circle cx="30" cy="45" r="2.4" fill="#fffdf8"/><circle cx="52" cy="45" r="2.4" fill="#fffdf8"/><ellipse cx="40" cy="54" rx="4" ry="3" fill="${stroke}"/>`,
  ),
  lion: svg(
    `<circle cx="40" cy="42" r="30" fill="#e2a13a"/><circle cx="40" cy="46" r="20" fill="#f6d56a" stroke="${stroke}" stroke-width="3"/>${eyes(44)}<ellipse cx="40" cy="52" rx="4" ry="3" fill="${stroke}"/>${smile(56)}`,
  ),
  penguin: svg(
    `<ellipse cx="40" cy="46" rx="22" ry="26" fill="${stroke}"/><ellipse cx="40" cy="50" rx="12" ry="16" fill="#fffdf8"/><circle cx="32" cy="38" r="3" fill="#fffdf8"/><circle cx="48" cy="38" r="3" fill="#fffdf8"/><circle cx="33" cy="39" r="1.5" fill="${stroke}"/><circle cx="49" cy="39" r="1.5" fill="${stroke}"/><path d="M36 46h8l-4 5z" fill="#f28a2e"/>`,
  ),
  bunny: svg(
    `<ellipse cx="28" cy="22" rx="7" ry="16" fill="#f3b7c8" stroke="${stroke}" stroke-width="3"/><ellipse cx="52" cy="22" rx="7" ry="16" fill="#f3b7c8" stroke="${stroke}" stroke-width="3"/><circle cx="40" cy="50" r="22" fill="#f7c9d4" stroke="${stroke}" stroke-width="3"/>${eyes(48)}<ellipse cx="40" cy="56" rx="3.4" ry="2.4" fill="#e25b32"/>${smile(60)}`,
  ),
  turtle: svg(
    `<circle cx="40" cy="44" r="20" fill="#3f8f62" stroke="${stroke}" stroke-width="3"/><path d="M40 28v32M24 44h32M28 32c8 6 16 6 24 0M28 56c8-6 16-6 24 0" fill="none" stroke="${stroke}" stroke-width="2.2"/><circle cx="18" cy="58" r="7" fill="#8fd18a" stroke="${stroke}" stroke-width="3"/>${eyes(40).replaceAll('cy="40"', 'cy="36"')}`,
  ),
  star: svg(
    `<path d="M40 8 48 28h22L54 42l6 22-20-12-20 12 6-22L10 28h22z" fill="#f2b134" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>${eyes(36)}${smile(46)}`,
  ),
  rocket: svg(
    `<path d="M40 8c10 10 14 24 14 36H26C26 32 30 18 40 8z" fill="#4aa3d8" stroke="${stroke}" stroke-width="3"/><circle cx="40" cy="32" r="6" fill="#fffdf8" stroke="${stroke}" stroke-width="3"/><path d="M26 44 16 58l14-6M54 44l10 14-14-6" fill="#f28a2e" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/><path d="M34 62h12l-6 10z" fill="#e25b32"/>`,
  ),
};

export function avatarMarkup(id: string): string {
  return AVATAR_ART[id] ?? AVATAR_ART.fox;
}
