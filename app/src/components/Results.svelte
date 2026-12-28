<script lang="ts">
  // The end of a round, the same in every mode: the score, what it means, your
  // stats for that mode (best, day streak, …), the details only that mode has,
  // then three ways on: play again, share, and "Up next", the next step of
  // today's plan. Up next is what keeps you moving from a finished round to
  // the next thing instead of back to a menu.
  //
  // It takes its color from the page's --m (each drill and game sets one).
  import { onMount, type Snippet } from 'svelte';
  import { loadToday, planSteps, upNext, type PlanStep, type StepId } from '../lib/plan';
  import { routes } from '../lib/routes';
  import Icon from './Icon.svelte';

  type Stat = { value: string | number; label: string };

  let {
    eyebrow,
    title,
    score,
    perfect = false,
    badge,
    note,
    stats = [],
    step,
    again,
    shareText,
    onShare,
    children,
    actions,
  }: {
    /** A short line above the score, e.g. "Round over" or the level's name. */
    eyebrow: string;
    /** What the round means, in a few words. */
    title: string;
    /** The round's score, e.g. 8 of 10 "right first try". */
    score?: { value: number; total?: number; label: string };
    /** Every point scored: the score turns green. */
    perfect?: boolean;
    /** A ribbon over the score, e.g. "New best!" or "Level passed". */
    badge?: string;
    note?: string;
    /** This mode's numbers, e.g. best round and day streak. */
    stats?: Stat[];
    /** The plan step this mode is, so Up next doesn't offer it again. */
    step?: StepId;
    /** The main button. `key` is shown on it as the keyboard shortcut (the page handles the key). */
    again?: { label: string; onclick: () => void; key?: string };
    /** Text to share: the button shares it, or copies it where sharing isn't available. */
    shareText?: string;
    /** Instead of shareText, the mode's own share (Sign Five's picture). */
    onShare?: () => void;
    /** What only this mode shows: the words, the board, what was missed. */
    children?: Snippet;
    /** More buttons, after Play again and Share. */
    actions?: Snippet;
  } = $props();

  let next = $state<PlanStep>();
  let planDone = $state(false);
  let shareNote = $state('');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    // The finished round may still be saving; Up next leaves this mode's own step out either way.
    loadToday()
      .then((d) => {
        next = upNext(planSteps(d), step);
        planDone = !next;
      })
      .catch(() => {});
    return () => clearTimeout(noteTimer);
  });

  async function share() {
    if (onShare) return onShare();
    if (!shareText) return;
    try {
      if (navigator.share) {
        await navigator.share({ text: shareText });
        return;
      }
      await navigator.clipboard.writeText(shareText);
      shareNote = 'Copied. Paste it anywhere.';
    } catch (e) {
      // Closing the share sheet is not an error worth showing.
      if ((e as Error)?.name === 'AbortError') return;
      shareNote = "Couldn't share or copy this time.";
    }
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (shareNote = ''), 3000);
  }
</script>

<section class="results" class:perfect aria-labelledby="results-title">
  <p class="eyebrow">{eyebrow}</p>

  {#if score}
    <div class="score">
      {#if badge}<span class="badge"><Icon name="check" size={13} />{badge}</span>{/if}
      <span class="score-num">{score.value}{#if score.total !== undefined}<small>/{score.total}</small>{/if}</span>
      <span class="score-label">{score.label}</span>
    </div>
  {:else if badge}
    <span class="badge"><Icon name="check" size={13} />{badge}</span>
  {/if}

  <h2 id="results-title">{title}</h2>
  {#if note}<p class="note small muted">{note}</p>{/if}

  {#if stats.length}
    <div class="stats" style="--n: {stats.length}">
      {#each stats as s}
        <div><b>{s.value}</b><span>{s.label}</span></div>
      {/each}
    </div>
  {/if}

  {#if children}<div class="detail">{@render children()}</div>{/if}

  <div class="actions">
    {#if again}
      <button class="primary" onclick={again.onclick}>
        <Icon name="play" size={14} />{again.label}{#if again.key}<kbd>{again.key}</kbd>{/if}
      </button>
    {/if}
    {#if onShare || shareText}
      <button onclick={share}><Icon name="arrow-right" size={14} />Share</button>
    {/if}
    {@render actions?.()}
  </div>
  {#if shareNote}<p class="small muted share-note" aria-live="polite">{shareNote}</p>{/if}

  {#if next}
    <a class="up-next" href={next.href}>
      <span class="up-icon"><Icon name={next.icon} size={20} /></span>
      <span class="up-text">
        <span class="up-kicker">Up next on today's plan</span>
        <b>{next.title}</b>
        <span class="small">{next.detail}</span>
      </span>
      <Icon name="arrow-right" size={20} />
    </a>
  {:else if planDone}
    <a class="up-next done" href={routes.play}>
      <span class="up-icon"><Icon name="check" size={20} /></span>
      <span class="up-text">
        <span class="up-kicker">Today's plan is done</span>
        <b>Keep playing</b>
        <span class="small">Sign Five practice words and Sign the answer, as many rounds as you like</span>
      </span>
      <Icon name="arrow-right" size={20} />
    </a>
  {/if}
</section>

<style>
  .results {
    --tone: var(--m, var(--accent));
    --tone-soft: var(--m-soft, var(--accent-soft));
    display: grid; justify-items: center; gap: 12px; text-align: center; padding: 8px 0 4px;
  }
  .results > p, .results h2 { margin: 0; }
  .eyebrow { color: var(--tone); }
  .results h2 { font-size: 1.35rem; letter-spacing: -0.01em; }
  .note { max-width: 46ch; }

  .score { position: relative; display: grid; justify-items: center; gap: 2px; padding-top: 4px; animation: pop 0.35s ease-out; }
  .score-num { font-size: 3.4rem; font-weight: 750; line-height: 1; color: var(--tone); font-variant-numeric: tabular-nums; }
  .score-num small { font-size: 1.5rem; color: var(--ink-3); }
  .score-label { color: var(--ink-2); font-weight: 600; }
  .perfect .score-num { color: var(--good); }
  @keyframes pop { 0% { transform: scale(0.85); opacity: 0; } 60% { transform: scale(1.06); opacity: 1; } }

  .badge {
    display: inline-flex; align-items: center; gap: 5px; margin-bottom: 6px; padding: 3px 10px; border-radius: 999px;
    background: var(--good); color: #fff; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.02em;
  }

  .stats {
    display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 8px; width: min(100%, 420px);
  }
  .stats div {
    display: grid; gap: 1px; padding: 8px 4px; border-radius: var(--radius-sm); background: var(--surface-2);
  }
  .stats b { font-size: 1.3rem; font-variant-numeric: tabular-nums; }
  .stats span { font-size: 0.75rem; color: var(--ink-3); }

  .detail { width: 100%; display: grid; justify-items: center; gap: 10px; }

  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 4px; }
  .actions kbd { margin-left: 4px; }
  .share-note { margin: -4px 0 0; }

  .up-next {
    display: flex; align-items: center; gap: 12px; width: min(100%, 460px); margin-top: 6px; padding: 12px 14px;
    border: 1px solid var(--tone); border-radius: var(--radius); background: var(--tone-soft);
    color: var(--ink); text-decoration: none; text-align: left;
    transition: transform 0.15s, box-shadow 0.15s;
  }
  .up-next:hover { transform: translateY(-1px); box-shadow: var(--shadow-lift); }
  .up-next.done { border-color: var(--good); background: var(--good-soft); }
  .up-icon {
    flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%;
    background: var(--surface); color: var(--tone);
  }
  .up-next.done .up-icon { color: var(--good); }
  .up-text { display: grid; gap: 1px; flex: 1; min-width: 0; }
  .up-text .small { color: var(--ink-3); }
  .up-kicker { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--tone); }
  .up-next.done .up-kicker { color: var(--good); }

  @media (prefers-reduced-motion: reduce) {
    .score { animation: none; }
    .up-next { transition: none; }
  }
</style>
