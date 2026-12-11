import { answers, application, brief, call, judged, layers, milestones, nextDoors, serves, words } from '../las';

const nextDay = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

describe('LAS application answers', () => {
  test.each(answers.map((a) => [a.id, a] as const))('%s fits its word limit', (id, a) => {
    const count = words(a.draft);
    const over = Math.max(0, count - a.limit);
    // Compared as an object so the failure shows the id, count, limit and overage.
    expect({ id, words: count, limit: a.limit, over }).toEqual({
      id,
      words: count,
      limit: a.limit,
      over: 0,
    });
  });

  it('has unique answer ids', () => {
    const ids = answers.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('LAS milestones', () => {
  it('has four quarters', () => {
    expect(milestones).toHaveLength(4);
  });

  it('runs quarters contiguously', () => {
    for (let i = 1; i < milestones.length; i++) {
      expect(milestones[i].from).toBe(nextDay(milestones[i - 1].to));
    }
  });

  it('starts and ends with the fellowship term', () => {
    expect(milestones[0].from).toBe(application.term.from);
    expect(milestones[milestones.length - 1].to).toBe(application.term.to);
  });

  it('places every mark inside its quarter', () => {
    milestones.forEach((m) => {
      (m.marks ?? []).forEach((mark) => {
        expect(mark.day >= m.from && mark.day <= m.to).toBe(true);
      });
    });
  });
});

describe('LAS money', () => {
  it('splits the total into stipend and project', () => {
    const { total, stipend, project } = application.money;
    expect(stipend + project).toBe(total);
  });
});

describe('LAS layers', () => {
  it('keeps four layers with the expected names', () => {
    expect(layers).toHaveLength(4);
    expect(layers.map((l) => l.name)).toEqual(['From above', 'From below', 'From here', 'Not seen']);
  });
});

describe('who it serves', () => {
  it('answers for the four groups the call names', () => {
    expect(serves.map((g) => g.who)).toEqual(['Citizens', 'Ecologists', 'Scientists', 'Artists']);
  });

  it('says what each group brings and what it takes away', () => {
    serves.forEach((g) => {
      expect(g.brings.length).toBeGreaterThan(0);
      expect(g.gets.length).toBeGreaterThan(0);
    });
  });
});

describe('what comes next', () => {
  it('answers the form question', () => {
    expect(answers.find((a) => a.id === 'next')?.limit).toBe(150);
  });

  it('names who would need to say yes for every door', () => {
    nextDoors.forEach((d) => {
      expect(d.yes.length).toBeGreaterThan(0);
      expect(d.when.length).toBeGreaterThan(0);
    });
  });
});

describe('the call', () => {
  it('gives the fellowship start the application plans for', () => {
    const begins = call.dates.find(([what]) => what === 'Fellowship begins');
    expect(begins?.[1]).toBe('1 Jun 2027');
    expect(application.term.from).toBe('2027-06-01');
  });

  it('answers every clause of the brief for today and for the year', () => {
    expect(brief.length).toBeGreaterThanOrEqual(5);
    brief.forEach((b) => {
      expect(b.today.length).toBeGreaterThan(0);
      expect(b.year.length).toBeGreaterThan(0);
    });
  });

  it('points every judging question at a section of the page', () => {
    judged.forEach((q) => expect(q.where.startsWith('#')).toBe(true));
  });
});

describe('words', () => {
  it('counts runs of non-space characters', () => {
    expect(words('  a  b\nc ')).toBe(3);
  });
});
