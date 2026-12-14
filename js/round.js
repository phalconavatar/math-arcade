/* One round of play. Every mode asks it for problems and reports answers the same way. */
(function (root) {
  'use strict';
  const MG = (root.MG = root.MG || {});
  const ROUND_SECONDS = 150; // sets how many problems a round has for a kid working at par
  const MIN_SECONDS = 120;   // quick kids keep getting problems until here
  const MAX_SECONDS = 300;   // and slow rounds stop here

  // What it takes to open the next level (also 2 stars). Par is 5 s for a basic fact, more for bigger numbers.
  const PASS_RIGHT = 0.7;  // share of answers that must be right
  const PASS_PACE = 3;     // a typical answer may take up to this many times par
  const PASS_ANSWERS = 8;  // fewest answers that count as a real try

  class Round {
    /** opts: { recipe, mode: {style, travel}, profile, clock: () => seconds of unpaused play, rng } */
    constructor(opts) {
      this.stream = new MG.engine.ProblemStream(opts.recipe, opts.rng);
      this.recipe = this.stream.recipe;
      this.mode = opts.mode;
      this.profile = opts.profile;
      this.clock = opts.clock;
      this.minSeconds = MIN_SECONDS; // modes with a fixed board set this to 0
      this.asked = 0;
      this.right = 0;
      this.wrong = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.score = 0;
      this.newlyMastered = 0;
      this.paces = []; // seconds over or under par, per right answer
      this.times = [];
      this.missed = new Map();
      const probe = Array.from({ length: 8 }, () => MG.engine.generate(this.recipe, Math.random));
      const par = probe.reduce((s, p) => s + p.par, 0) / probe.length;
      this.total = MG.engine.clamp(Math.round(ROUND_SECONDS / (par + this.mode.travel + 1.5)), 8, 24);
    }
    get answered() { return this.right + this.wrong; }
    get over() { 
      const t = this.clock();
      return (this.asked >= this.total && t >= this.minSeconds) || t >= MAX_SECONDS;
    }
    /** 0 to 1, for the progress bar. */
    get progress() {
      const byCount = this.answered / this.total, byTime = this.minSeconds ? this.clock() / this.minSeconds : 1;
      return Math.min(1, Math.max(Math.min(byCount, byTime), this.clock() / MAX_SECONDS));
    }

    /** The next problem, or null when the round is done. */
    next() {
      if (this.over) return null;
      this.asked++;
      const p = this.stream.next();
      p.shownAt = this.clock();
      return p;
    }
    /** An extra problem for modes that need several at once (card hands, memory boards). May return null. */
    extra(wanted) {
      for (let i = 0; i < 150; i++) {
        const p = MG.engine.generate(this.recipe, this.stream.rng);
        if (wanted(p)) { p.shownAt = this.clock(); return p; }
      }
      return null;
    }
    /** Return a problem the kid chose not to take; a missed one still has to come back. */
    putBack(p) {
      if (p.comeback) this.stream.comeback.push({ due: this.stream.turn + 2, problem: p });
    }
    choices(p, count) { return MG.engine.choices(p, count || MG.engine.choiceCount(this.recipe), this.stream.rng); }

    /**
     * Record an answer. opts.timed=false when time says nothing about the math (memory cards);
     * opts.math=false when a slip wasn't a math mistake, so the fact map stays as it is.
     */
    answer(p, ok, opts) {
      const o = Object.assign({ timed: true, math: true }, opts);
      const secs = this.clock() - p.shownAt;
      const over = secs - this.mode.travel - p.par;
      const fast = o.timed && over <= 0;
      let points = 0;
      if (ok) {
        this.right++;
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        points = 10 * this.multiplier + (fast && this.recipe.timer !== 'off' ? 5 : 0);
        this.score += points;
        if (o.timed) { this.paces.push(over / p.par); this.times.push(secs); }
      } else {
        this.wrong++;
        this.streak = 0;
        if (o.math) this.missed.set(p.full, p);
      }
      if (o.math) {
        this.stream.report(p, ok);
        if (MG.store.recordFact(this.profile, p.key, ok, { style: this.mode.style, fast })) this.newlyMastered++;
      }
      return { points, fast };
    }
    get multiplier() { return this.streak >= 10 ? 4 : this.streak >= 6 ? 3 : this.streak >= 3 ? 2 : 1; }

    /** 1 star for finishing, 2 for passing (opens the next level), 3 for 95% and quick. */
    result() {
      const accuracy = this.answered ? this.right / this.answered : 0;
      const sorted = this.paces.slice().sort((a, b) => a - b);
      const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
      const noClock = this.recipe.timer === 'off' || !sorted.length;
      const enough = this.answered >= Math.min(PASS_ANSWERS, this.total);
      const passed = enough && accuracy >= PASS_RIGHT && (noClock || median <= PASS_PACE - 1);
      const stars = !this.answered ? 0 : passed && accuracy >= 0.95 && (noClock || median <= 0) ? 3 : passed ? 2 : 1;
      return {
        stars, passed, accuracy, score: this.score, right: this.right, wrong: this.wrong, bestStreak: this.bestStreak,
        avgSeconds: this.times.length ? this.times.reduce((a, b) => a + b, 0) / this.times.length : null,
        newlyMastered: this.newlyMastered, missed: [...this.missed.keys()], missedProblems: [...this.missed.values()],
      };
    }
  }
  MG.Round = Round;
  if (typeof module !== 'undefined') module.exports = MG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
