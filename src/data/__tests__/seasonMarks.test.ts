import { seasonMarks } from '../seasonMarks';
import { microseasons } from '../microseasons';

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Every absolute point a path reaches (end points and control points). */
function absolutePoints(d: string): Array<[number, number]> {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const pts: Array<[number, number]> = [];
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let cmd = '';
  let args: number[] = [];
  const flush = () => {
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    if (C === 'H') x = args[0] + ox;
    else if (C === 'V') y = args[0] + oy;
    else if (C === 'A') {
      x = args[5] + ox;
      y = args[6] + oy;
    } else {
      for (let i = 0; i < args.length - 2; i += 2) pts.push([args[i] + ox, args[i + 1] + oy]);
      x = args[args.length - 2] + ox;
      y = args[args.length - 1] + oy;
    }
    pts.push([x, y]);
    if (C === 'M') {
      sx = x;
      sy = y;
      cmd = rel ? 'l' : 'L';
    }
    args = [];
  };
  for (const t of tokens) {
    if (/[A-Za-z]/.test(t)) {
      cmd = t;
      if (t.toUpperCase() === 'Z') {
        x = sx;
        y = sy;
      }
      continue;
    }
    args.push(Number(t));
    if (args.length === ARGS[cmd.toUpperCase()]) flush();
  }
  return pts;
}

describe('seasonMarks', () => {
  it('has one mark for each of the 72 seasons, in order', () => {
    expect(seasonMarks).toHaveLength(72);
    seasonMarks.forEach((m, i) => expect(m.id).toBe(i + 1));
    expect(seasonMarks.map((m) => m.id)).toEqual(microseasons.map((s) => s.id));
  });

  it('gives each mark a short plain subject', () => {
    for (const m of seasonMarks) {
      const words = m.subject.trim().split(/\s+/).length;
      expect(words).toBeGreaterThanOrEqual(2);
      expect(words).toBeLessThanOrEqual(5);
    }
  });

  it('uses only plain path commands', () => {
    for (const m of seasonMarks) {
      for (const d of m.paths) {
        expect(d).toMatch(/^[MLHVCSQTAZmlhvcsqtaz0-9.,\s-]+$/);
        expect(d.trim()[0]).toMatch(/[Mm]/);
      }
    }
  });

  it('keeps every point inside the 2 to 46 box', () => {
    for (const m of seasonMarks) {
      for (const d of m.paths) {
        for (const [x, y] of absolutePoints(d)) {
          if (x < 2 || x > 46 || y < 2 || y > 46) throw new Error(`mark ${m.id} goes outside the box at ${x},${y}`);
        }
      }
    }
  });

  it('has 1 to 7 paths per mark and under 900 characters of path text', () => {
    for (const m of seasonMarks) {
      expect(m.paths.length).toBeGreaterThanOrEqual(1);
      expect(m.paths.length).toBeLessThanOrEqual(7);
      expect(m.paths.join('').length).toBeLessThan(900);
    }
  });

  it('never repeats a drawing', () => {
    const seen = new Set(seasonMarks.map((m) => m.paths.join('|')));
    expect(seen.size).toBe(72);
  });
});
