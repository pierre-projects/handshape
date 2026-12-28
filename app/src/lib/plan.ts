// Today's plan: review, read, play Sign Five, in that order. Today draws it,
// and every results screen uses it to offer the next thing still to do, so a
// finished round leads on to the next step instead of back to a menu.
import { getStore } from './app';
import { content } from './content';
import { buildQueue } from './srs';
import { loadSettings } from './settings.svelte';
import { activityDates, streak } from './stats';
import { spellingSummary, type SpellingSummary } from './spelling';
import { dailyStatus, describeDaily, type DailyState } from './guess';
import { confusions, LEVELS, mixUpLetterCount, nextLevel, passedCount, type Level } from './receptive';
import { routes } from './routes';

export interface TodayData {
  due: number;
  fresh: number;
  newRemaining: number;
  /** Day streak across reviews and drills. */
  days: number;
  started: boolean;
  learned: number;
  spelling: SpellingSummary;
  nextRead?: Level;
  levelsPassed: number;
  /** Whether anything has been read in reading practice today. */
  readToday: boolean;
  five: { state: DailyState; guesses: number };
}

/** What the plan shows before anything has loaded: nothing started, nothing done. */
export const EMPTY_TODAY: TodayData = {
  due: 0, fresh: 0, newRemaining: 0, days: 0, started: false, learned: 0, spelling: spellingSummary([]),
  levelsPassed: 0, readToday: false, five: { state: 'unplayed', guesses: 0 },
};

/** Everything Today and the plan need, read from the device. */
export async function loadToday(now: Date = new Date()): Promise<TodayData> {
  const store = await getStore();
  const [cards, settings, reviews, attempts, signFive] = await Promise.all([
    store.cards(),
    loadSettings(),
    store.reviews(),
    store.attempts(),
    store.signFive(),
  ]);
  const q = buildQueue(content.items, cards, { now, newItemsPerDay: settings.newItemsPerDay });
  const levels = settings.readLevels ?? {};
  return {
    due: q.due.length,
    fresh: new Set(q.fresh.map((c) => c.itemId)).size,
    newRemaining: q.newRemaining,
    days: streak(activityDates(reviews, attempts), now),
    started: cards.size > 0,
    learned: new Set([...cards.values()].map((c) => c.itemId)).size,
    spelling: spellingSummary(attempts),
    nextRead: nextLevel(levels, mixUpLetterCount(confusions(attempts))),
    levelsPassed: passedCount(levels),
    readToday: attempts.some((a) => a.mode === 'receptive' && a.at.toDateString() === now.toDateString()),
    five: dailyStatus(signFive),
  };
}

export type StepId = 'review' | 'read' | 'five';

export interface PlanStep {
  id: StepId;
  title: string;
  detail: string;
  href: string;
  done: boolean;
  icon: 'review' | 'eye' | 'spell';
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** About how long today's review takes: four cards a minute. */
export const reviewMinutes = (d: TodayData) => Math.max(1, Math.round((d.due + d.fresh) / 4));

/** Today's three steps, in the order that works best. */
export function planSteps(d: TodayData): PlanStep[] {
  const todo = d.due + d.fresh;
  const minutes = reviewMinutes(d);
  const reviewDone = d.started && todo === 0;
  const { nextRead } = d;
  return [
    {
      id: 'review',
      title: 'Review your signs',
      detail: reviewDone
        ? 'Done for today'
        : !d.started
          ? `${plural(d.fresh, 'new sign')} to meet · about 5 minutes`
          : `${d.due && d.fresh ? `${d.due} to review, ${d.fresh} new` : d.due ? `${plural(d.due, 'sign')} to review` : `${plural(d.fresh, 'new sign')}`} · about ${plural(minutes, 'minute')}`,
      href: routes.review,
      done: reviewDone,
      icon: 'review',
    },
    {
      id: 'read',
      title: 'Read some fingerspelling',
      detail: d.readToday
        ? `Read today${nextRead ? ` · next level: ${nextRead.title}` : ''}`
        : nextRead
          ? `${d.levelsPassed || nextRead.id !== LEVELS[0].id ? 'Next level' : 'Start with'}: ${nextRead.title} · ten quick reads`
          : 'Every level passed · free practice',
      href: nextRead ? routes.readLevel(nextRead.id) : routes.readFree,
      done: d.readToday,
      icon: 'eye',
    },
    {
      id: 'five',
      title: 'Play Sign Five',
      detail: describeDaily(d.five),
      href: routes.signFive,
      done: d.five.state === 'won' || d.five.state === 'lost',
      icon: 'spell',
    },
  ];
}

/**
 * The first step still to do. `skip` is the step you have just finished, left
 * out even if its result hasn't been saved yet.
 */
export function upNext(steps: PlanStep[], skip?: StepId): PlanStep | undefined {
  return steps.find((s) => !s.done && s.id !== skip);
}
