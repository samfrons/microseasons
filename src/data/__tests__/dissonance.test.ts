import { SYSTEMS, allReferences, check, checkOverview, dissonances, filesBySystem, overview, type SystemFile } from '@/lib/dissonance';
import sample from '../dissonance/sample.example.json';

describe('dissonance records', () => {
  test.each(SYSTEMS.map((s) => [s.id] as const))('%s.json keeps the form', (id) => {
    expect(check(filesBySystem[id], id)).toEqual([]);
  });

  it('overview.json keeps the form', () => {
    expect(checkOverview(overview)).toEqual([]);
  });

  it('gives every record its own address', () => {
    const slugs = dissonances.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('finds every reference a record cites', () => {
    const missing = dissonances.flatMap((d) => {
      const have = new Set(d.references.map((r) => r.key));
      const cited = [d.cascade.first, d.cascade.second, d.cascade.third, ...d.claims].flatMap((c) => c.refs);
      return cited.filter((k) => !have.has(k)).map((k) => `${d.slug}: ${k}`);
    });
    expect(missing).toEqual([]);
  });

  it('lists each work once in the full reference list', () => {
    const refs = allReferences().map((r) => (r.doi ?? r.url).toLowerCase());
    expect(new Set(refs).size).toBe(refs.length);
  });
});

describe('the check itself', () => {
  const file = sample as unknown as SystemFile;
  const copy = (f: SystemFile): SystemFile => JSON.parse(JSON.stringify(f));

  it('passes the worked example', () => {
    expect(check(file, 'land')).toEqual([]);
  });

  it('refuses a claim marked observed with no reference', () => {
    const bad = copy(file);
    bad.entries[0].claims[0].refs = [];
    expect(check(bad, 'land').join('\n')).toMatch(/needs a reference/);
  });

  it('refuses a reference that is not in the file', () => {
    const bad = copy(file);
    bad.entries[0].cascade.first.refs = ['nobody2099'];
    expect(check(bad, 'land').join('\n')).toMatch(/nobody2099/);
  });

  it('refuses text over its word limit', () => {
    const bad = copy(file);
    bad.entries[0].oneLine = Array(60).fill('word').join(' ');
    expect(check(bad, 'land').join('\n')).toMatch(/oneLine: 60 words/);
  });
});
