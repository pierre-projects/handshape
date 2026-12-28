<script lang="ts">
  // Play (#/play): the games, each a short round with a win, a score and a
  // streak. Sign Five, the daily word game, leads with today's board; Sign the
  // answer follows with its best round. The drills are under Practice.
  import { onMount } from 'svelte';
  import { getStore } from '../lib/app';
  import { routes } from '../lib/routes';
  import { loadSettings, prefs } from '../lib/settings.svelte';
  import type { SignFiveSave } from '../lib/types';
  import { dailyStatus, dayKey, describeDaily, MAX_GUESSES, scoreGuess, WORD_LENGTH, type Mark } from '../lib/guess';
  import { currentStreak } from '../lib/rounds';
  import { ROUND_LENGTH } from '../lib/sums';
  import Icon from '../components/Icon.svelte';

  let five = $state<SignFiveSave>();
  let loaded = $state(false);

  // Sign Five: how today's game stands, and its board so far.
  const today = $derived(dailyStatus(five));
  const fiveStats = $derived(five?.stats);
  type Tile = { letter: string; mark?: Mark };
  const blank: Tile[] = Array.from({ length: WORD_LENGTH }, () => ({ letter: '' }));
  /** Today's guesses, colored, with empty rows after them. Before the first guess, the game's name stands in. */
  const board = $derived.by((): Tile[][] => {
    const daily = five?.daily?.key === dayKey() ? five.daily : undefined;
    const rows: Tile[][] = (daily?.guesses ?? []).map((g) => {
      const marks = daily?.answer ? scoreGuess(g, daily.answer) : [];
      return g.split('').map((letter, i) => ({ letter, mark: marks[i] }));
    });
    if (!rows.length) {
      const demo: Mark[] = ['hit', 'near', 'miss', 'hit', 'near'];
      rows.push('SIGN5'.split('').map((letter, i) => ({ letter, mark: demo[i] })));
    }
    while (rows.length < MAX_GUESSES) rows.push(blank);
    return rows;
  });
  const fiveCta = $derived(
    { unplayed: "Play today's word", playing: 'Keep playing', won: 'Play a practice word', lost: 'Play a practice word' }[today.state],
  );

  // Sign the answer: its rounds so far.
  const sums = $derived(prefs.value?.rounds?.sums);
  const sumsStreak = $derived(currentStreak(sums));

  onMount(async () => {
    const store = await getStore();
    await loadSettings();
    five = await store.signFive();
    loaded = true;
  });
</script>

<header class="hub-head">
  <h1>Play</h1>
  <p class="muted">Quick games you play with your hands. A round takes a minute or two.</p>
</header>

<a class="feature five" href={routes.signFive}>
  <span class="feature-text">
    <span class="kicker">Daily word game</span>
    <span class="feature-title">Sign Five</span>
    <span class="feature-desc">Guess the five-letter word in six tries, fingerspelling each guess to your camera.</span>
    <span class="feature-status">
      {#if loaded}
        <b>{describeDaily(today)}.</b>
        {#if fiveStats?.played}
          <span class="chip">{fiveStats.streak} day streak</span>
          <span class="chip">{fiveStats.won} of {fiveStats.played} won</span>
        {/if}
      {:else}
        &nbsp;
      {/if}
    </span>
    <span class="feature-go">{fiveCta}<Icon name="arrow-right" size={18} /></span>
  </span>
  <span class="board" class:fresh={today.state === 'unplayed'} aria-hidden="true">
    {#each board as row}
      {#each row as t}<i class={t.mark ?? ''} class:filled={!!t.letter}>{t.letter}</i>{/each}
    {/each}
  </span>
</a>

<a class="feature sums" href={routes.sums}>
  <span class="feature-text">
    <span class="kicker">Numbers game</span>
    <span class="feature-title">Sign the answer</span>
    <span class="feature-desc">A sum appears and you sign the answer to your camera. {ROUND_LENGTH} sums a round.</span>
    <span class="feature-status">
      {#if loaded && sums?.played}
        <b>Best round: {sums.best} of {ROUND_LENGTH}.</b>
        {#if sumsStreak}<span class="chip">{sumsStreak} day streak</span>{/if}
        <span class="chip">{sums.played} {sums.played === 1 ? 'round' : 'rounds'} played</span>
      {:else if loaded}
        <b>No rounds yet.</b>
      {:else}
        &nbsp;
      {/if}
    </span>
    <span class="feature-go">{sums?.played ? 'Beat your best' : 'Start counting'}<Icon name="arrow-right" size={18} /></span>
  </span>
  <span class="sum-art" aria-hidden="true">
    <span>3 + 4 =</span><i>7</i>
  </span>
</a>

<p class="small muted more">
  Want to work on one thing at a time? The drills are in <a href={routes.practice}>Practice</a>.
</p>

<style>
  .hub-head { margin: 4px 0 16px; }
  .hub-head h1 { margin: 0 0 4px; }
  .hub-head p { margin: 0; }

  /* Each game is a full-width banner in its own color. */
  .five { --c: var(--spell); }
  .sums { --c: var(--accent); }
  .feature {
    --tile: 34px;
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 28px;
    margin-bottom: 18px; padding: 26px 30px; border-radius: calc(var(--radius) + 4px);
    background: linear-gradient(135deg, var(--c), color-mix(in srgb, var(--c) 62%, #0b1020));
    color: #fff; text-decoration: none;
    box-shadow: 0 10px 24px -10px color-mix(in srgb, var(--c) 70%, transparent);
    transition: transform 0.15s, box-shadow 0.15s;
  }
  .feature:hover { transform: translateY(-2px); box-shadow: 0 16px 30px -12px color-mix(in srgb, var(--c) 80%, transparent); }
  .feature:focus-visible { outline: 3px solid var(--spell-glow); outline-offset: 3px; }
  .feature-text { display: grid; gap: 6px; justify-items: start; min-width: 0; }
  .kicker {
    font-size: 0.75rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: rgb(255 255 255 / 0.78);
  }
  .feature-title { font-size: 2.3rem; font-weight: 750; line-height: 1.05; letter-spacing: -0.03em; }
  .feature-desc { max-width: 44ch; color: rgb(255 255 255 / 0.88); }
  .feature-status { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin-top: 4px; min-height: 1.6em; font-size: 0.9rem; }
  .chip { padding: 2px 9px; border-radius: 999px; background: rgb(255 255 255 / 0.16); font-variant-numeric: tabular-nums; }
  .feature-go {
    display: inline-flex; align-items: center; gap: 8px; margin-top: 10px; padding: 11px 18px;
    border-radius: var(--radius-sm); background: #fff; color: var(--c); font-weight: 700;
  }

  .board { display: grid; grid-template-columns: repeat(5, var(--tile)); gap: 4px; flex: none; }
  .board i {
    display: grid; place-items: center; width: var(--tile); height: var(--tile); border-radius: 5px;
    font-style: normal; font-weight: 750; font-size: calc(var(--tile) * 0.5); color: #fff;
    background: rgb(255 255 255 / 0.1); box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.22);
  }
  .board i.filled { background: rgb(255 255 255 / 0.24); box-shadow: none; }
  .board i.hit { background: var(--cam-match); }
  .board i.near { background: #e0a800; }
  .board i.miss { background: rgb(11 16 32 / 0.45); }
  /* Before the first guess the empty rows fade away, so the name row reads as the game's sign. */
  .board.fresh i:nth-child(n + 16) { opacity: 0.55; }

  .sum-art {
    display: flex; align-items: center; gap: 12px; padding-right: 6px;
    font-size: 2.4rem; font-weight: 750; font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .sum-art i {
    display: grid; place-items: center; width: 1.5em; height: 1.5em; border-radius: var(--radius);
    font-style: normal; background: var(--cam-match); color: #fff;
  }

  .more { margin: 8px 0 0; text-align: center; }

  @media (max-width: 760px) {
    .feature { --tile: 26px; padding: 20px; gap: 16px; }
    .feature-title { font-size: 1.9rem; }
    .sum-art { font-size: 1.8rem; }
  }
  @media (max-width: 480px) {
    .feature { --tile: 19px; padding: 18px 16px; gap: 12px; align-items: start; }
    .board { gap: 3px; margin-top: 4px; }
    .feature-title { font-size: 1.7rem; }
    .feature-desc { font-size: 0.92rem; }
    .sum-art { display: none; }
    .feature.sums { grid-template-columns: 1fr; }
  }
</style>
