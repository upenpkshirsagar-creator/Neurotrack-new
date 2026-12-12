import type { Pos } from '../../components/LetterGrid';

export const THEMES: Record<string, string[]> = {
  animals: ['CAT', 'DOG', 'LION', 'BEAR', 'GOAT', 'DEER', 'FROG', 'DUCK', 'WOLF', 'MOUSE', 'TIGER', 'HORSE', 'SHEEP', 'ZEBRA'],
  fruits: ['APPLE', 'MANGO', 'PEAR', 'PLUM', 'GRAPE', 'LEMON', 'KIWI', 'FIG', 'MELON', 'PEACH', 'LIME', 'GUAVA'],
  home: ['DOOR', 'LAMP', 'SOFA', 'BED', 'CUP', 'CLOCK', 'CHAIR', 'TABLE', 'SPOON', 'PLATE', 'SHELF', 'RUG'],
  nature: ['TREE', 'RAIN', 'SUN', 'LEAF', 'ROCK', 'RIVER', 'CLOUD', 'STAR', 'MOON', 'HILL', 'SEED', 'WIND'],
  body: ['HAND', 'NOSE', 'EYE', 'ARM', 'KNEE', 'FOOT', 'HEART', 'MOUTH', 'EAR', 'LEG', 'NECK', 'TOOTH'],
  food: ['RICE', 'BREAD', 'SOUP', 'MILK', 'EGG', 'TEA', 'SALT', 'HONEY', 'CAKE', 'JAM', 'CORN', 'NUTS'],
};

export type Dir = [number, number];
export const E: Dir = [0, 1];
export const S: Dir = [1, 0];
export const SE: Dir = [1, 1];
export const NE: Dir = [-1, 1];

export type RoundCfg = { size: number; words: number; dirs: Dir[] };
export const ROUNDS: RoundCfg[] = [
  { size: 6, words: 3, dirs: [E, S] },
  { size: 7, words: 4, dirs: [E, S, SE] },
  { size: 8, words: 5, dirs: [E, S, SE, NE] },
];

export type Placed = { word: string; from: Pos; to: Pos };
export type Puzzle = { theme: string; rows: string[]; words: Placed[] };

const ALPHA = 'ABCDEFGHIJKLMNOPRSTUVWY';
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

function tryBuild(cfg: RoundCfg, theme: string): Puzzle | null {
  const n = cfg.size;
  const grid: (string | null)[][] = Array.from({ length: n }, () => Array<string | null>(n).fill(null));
  const words = shuffle(THEMES[theme].filter((w) => w.length <= n)).slice(0, cfg.words);
  const placed: Placed[] = [];
  for (const w of words) {
    let ok = false;
    for (let attempt = 0; attempt < 120 && !ok; attempt++) {
      const [dr, dc] = pick(cfg.dirs);
      const r0 = Math.floor(Math.random() * n);
      const c0 = Math.floor(Math.random() * n);
      const r1 = r0 + dr * (w.length - 1);
      const c1 = c0 + dc * (w.length - 1);
      if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
      let fits = true;
      for (let i = 0; i < w.length; i++) {
        const ch = grid[r0 + dr * i][c0 + dc * i];
        if (ch !== null && ch !== w[i]) { fits = false; break; }
      }
      if (!fits) continue;
      for (let i = 0; i < w.length; i++) grid[r0 + dr * i][c0 + dc * i] = w[i];
      placed.push({ word: w, from: [r0, c0], to: [r1, c1] });
      ok = true;
    }
    if (!ok) return null;
  }
  const rows = grid.map((row) => row.map((ch) => ch ?? pick(ALPHA.split(''))).join(''));
  return { theme, rows, words: placed };
}

export function makePuzzle(cfg: RoundCfg, avoid: string[] = []): Puzzle {
  const themes = Object.keys(THEMES).filter((t) => !avoid.includes(t));
  for (let i = 0; i < 50; i++) {
    const p = tryBuild(cfg, pick(themes));
    if (p) return p;
  }
  return tryBuild({ ...cfg, dirs: [E] }, themes[0])!;
}
