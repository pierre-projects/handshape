import { describe, expect, it } from 'vitest';
import { EMPTY_TODAY, planSteps, upNext, type TodayData } from '../app/src/lib/plan';
import { routes } from '../app/src/lib/routes';

const day = (o: Partial<TodayData>): TodayData => ({ ...EMPTY_TODAY, started: true, ...o });

describe("today's plan", () => {
  it('is review, read, then Sign Five', () => {
    expect(planSteps(EMPTY_TODAY).map((s) => s.id)).toEqual(['review', 'read', 'five']);
  });

  it('offers the first step not yet done', () => {
    const steps = planSteps(day({ due: 3 }));
    expect(upNext(steps)?.id).toBe('review');
    expect(upNext(planSteps(day({ readToday: false })))?.id).toBe('read');
  });

  it('leaves out the step just finished, even before it has been saved', () => {
    expect(upNext(planSteps(day({ due: 3 })), 'review')?.id).toBe('read');
  });

  it('goes on to Sign Five once review and reading are done', () => {
    const next = upNext(planSteps(day({ readToday: true })));
    expect(next?.id).toBe('five');
    expect(next?.href).toBe(routes.signFive);
  });

  it('has nothing up next once every step is done', () => {
    expect(upNext(planSteps(day({ readToday: true, five: { state: 'won', guesses: 3 } })))).toBeUndefined();
  });
});
