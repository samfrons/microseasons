import {
  cellExpectations,
  classroomLessons,
  classroomStatus,
  kitParts,
  readingRecord,
  sensorIdeas,
  sensorNotes,
  sensorStatus,
  termPlan,
} from '../classroom';
import { LESSON_LOADS, MODEL_CELL, ONE_CELL_LIMIT_V, TWIN_CELLS, loadedVolts, ohmLabel, twinReading, workOut } from '../../lib/mudCellModel';

describe('classroom blueprint data', () => {
  it('says plainly that nothing has been built or measured yet', () => {
    expect(classroomStatus.toLowerCase()).toContain('nothing');
    expect(classroomStatus.toLowerCase()).toContain('measured');
  });

  it('never claims more than about 1.1 V from one cell', () => {
    // One microbial fuel cell cannot exceed ~1.1 V (acetate/oxygen); more needs cells in series.
    const text = cellExpectations.map((e) => `${e.label} ${e.value} ${e.note}`).join(' ');
    const volts = [...text.matchAll(/(\d+(?:\.\d+)?)\s*V\b/g)].map((m) => Number(m[1]));
    expect(volts.length).toBeGreaterThan(0);
    volts.forEach((v) => expect(v).toBeLessThanOrEqual(1.1));
  });

  it('does not promise that the cells power the lights', () => {
    const power = cellExpectations.find((e) => e.label.toLowerCase().includes('power'));
    expect(power).toBeDefined();
    expect(power!.note.toLowerCase()).toMatch(/battery|mains/);
  });

  it('records what another class needs to compare a reading', () => {
    const fields = readingRecord.map((f) => f.field.toLowerCase());
    ['voltage', 'resistor', 'temperature', 'electrode area', 'days since'].forEach((needed) =>
      expect(fields.some((f) => f.includes(needed))).toBe(true)
    );
    readingRecord.forEach((f) => expect(f.why.length).toBeGreaterThan(10));
  });

  it('gives every kit part a role', () => {
    expect(kitParts.length).toBeGreaterThanOrEqual(6);
    kitParts.forEach((p) => expect(p.role.length).toBeGreaterThan(10));
  });

  it('writes every lesson out in full on the page, with no outside links', () => {
    expect(classroomLessons.length).toBeGreaterThanOrEqual(3);
    const slugs = classroomLessons.map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    classroomLessons.forEach((l) => {
      expect(l.slug).toMatch(/^lesson-[a-z-]+$/);
      expect(l.materials.length).toBeGreaterThan(0);
      expect(l.steps.length).toBeGreaterThanOrEqual(3);
      expect(l.prediction.answer.length).toBeGreaterThan(20);
      expect(l.quiz.length).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(l)).not.toMatch(/https?:\/\//);
    });
  });

  it('keeps every lesson inside one cell’s limits', () => {
    const text = JSON.stringify(classroomLessons);
    const volts = [...text.matchAll(/(\d+(?:\.\d+)?)\s*V\b/g)].map((m) => Number(m[1]));
    // 5 V appears only as the quiz question whose answer is "no".
    volts.filter((v) => v !== 5).forEach((v) => expect(v).toBeLessThanOrEqual(1.1));
  });

  it('plans the term from building to sharing', () => {
    expect(termPlan[0].focus.toLowerCase()).toContain('build');
    expect(termPlan[termPlan.length - 1].activity.toLowerCase()).toContain('share');
  });

  it('offers the sensors as ideas, each with a caution, and never as something built', () => {
    expect(sensorStatus.toLowerCase()).toMatch(/none of them built/);
    expect(new Set(sensorIdeas.map((s) => s.id)).size).toBe(sensorIdeas.length);
    sensorIdeas.forEach((s) => {
      expect(s.why.length).toBeGreaterThan(20);
      expect(s.watch.length).toBeGreaterThan(20);
      expect(JSON.stringify(s)).not.toMatch(/https?:\/\//);
    });
    // The logger is never powered by the cell, and nobody is photographed.
    expect(sensorNotes.join(' ').toLowerCase()).toMatch(/usb/);
    expect(sensorNotes.join(' ').toLowerCase()).toMatch(/no names/);
  });
});

describe('the made-up cell behind the on-screen activities', () => {
  it('matches the worked example in the lessons: 0.30 V across 1 kΩ is 0.30 mA and 90 µW', () => {
    const v = loadedVolts(1000);
    expect(v).toBeCloseTo(0.3, 6);
    const w = workOut(v, 1000)!;
    expect(w.milliamps).toBeCloseTo(0.3, 6);
    expect(w.microwatts).toBeCloseTo(90, 6);
  });

  it('matches the quiz: 0.40 V across 1 kΩ is 0.40 mA and 160 µW', () => {
    const w = workOut(0.4, 1000)!;
    expect(w.milliamps).toBeCloseTo(0.4, 6);
    expect(w.microwatts).toBeCloseTo(160, 6);
  });

  it('stays inside one cell’s limits and always reads less with a load', () => {
    expect(MODEL_CELL.openV).toBeLessThanOrEqual(ONE_CELL_LIMIT_V);
    LESSON_LOADS.forEach((r) => expect(loadedVolts(r)).toBeLessThan(MODEL_CELL.openV));
  });

  it('draws the most power from a resistor in the middle', () => {
    const power = LESSON_LOADS.map((r) => workOut(loadedVolts(r), r)!.microwatts);
    const best = power.indexOf(Math.max(...power));
    expect(best).toBeGreaterThan(0);
    expect(best).toBeLessThan(LESSON_LOADS.length - 1);
    expect(LESSON_LOADS[best]).toBe(MODEL_CELL.internalOhm);
  });

  it('gives power per square centimetre only when an area is given', () => {
    expect(workOut(0.3, 1000)!.microwattsPerCm2).toBeNull();
    expect(workOut(0.3, 1000, 90)!.microwattsPerCm2).toBeCloseTo(1, 6);
    expect(workOut(0.3, 0)).toBeNull();
  });

  it('labels resistors the way the lessons do', () => {
    expect(LESSON_LOADS.map(ohmLabel)).toEqual(['100 Ω', '470 Ω', '1 kΩ', '4.7 kΩ', '10 kΩ']);
  });

  it('gives twin cells that wobble less than they differ, the same for every visitor', () => {
    const [a, b] = TWIN_CELLS;
    const ra = [0, 1, 2, 3, 4, 5].map((n) => twinReading(a, n));
    const rb = [0, 1, 2, 3, 4, 5].map((n) => twinReading(b, n));
    expect(ra).toEqual([0, 1, 2, 3, 4, 5].map((n) => twinReading(a, n)));
    expect(Math.max(...ra)).toBeLessThan(Math.min(...rb));
    expect(new Set(ra).size).toBeGreaterThan(1);
    [...ra, ...rb].forEach((v) => expect(v).toBeLessThanOrEqual(ONE_CELL_LIMIT_V));
  });
});
