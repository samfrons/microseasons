import { plates, plateCredit } from '../plates';

describe('Atkins plates', () => {
  const all = Object.values(plates);

  it('credits every plate to Anna Atkins with a date and its Met record', () => {
    expect(all.length).toBeGreaterThanOrEqual(6);
    all.forEach((p) => {
      expect(p.title.length).toBeGreaterThan(3);
      expect(p.date).toMatch(/18\d\d/);
      expect(p.metUrl).toMatch(/^https:\/\/www\.metmuseum\.org\/art\/collection\/search\/\d+$/);
      expect(plateCredit(p)).toContain('Anna Atkins');
      expect(plateCredit(p)).toContain('public domain');
      expect(p.src).toBeDefined();
    });
  });

  it('describes every plate for screen readers', () => {
    all.forEach((p) => expect(p.alt.length).toBeGreaterThan(20));
  });
});
