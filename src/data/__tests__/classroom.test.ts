import {
  cellExpectations,
  classroomLessons,
  classroomStatus,
  kitParts,
  readingRecord,
  termPlan,
} from '../classroom';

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

  it('links each lesson to the MESSAI lessons page', () => {
    expect(classroomLessons.length).toBeGreaterThanOrEqual(3);
    classroomLessons.forEach((l) => expect(l.href).toMatch(/^https:\/\/messai\.io\/learn\/lessons/));
  });

  it('plans the term from building to sharing', () => {
    expect(termPlan[0].focus.toLowerCase()).toContain('build');
    expect(termPlan[termPlan.length - 1].activity.toLowerCase()).toContain('share');
  });
});
