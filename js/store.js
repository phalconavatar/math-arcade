/* Profiles and progress. Everything stays in this browser's local storage; nothing is ever sent anywhere. */
(function (root) {
  'use strict';
  const MG = (root.MG = root.MG || {});
  const KEY = 'kids-math-game.v1';
  const FAST_RUN = 3; // quick right answers in a row that master a fact in a choice mode

  const blank = () => ({ version: 1, profiles: [], current: null, settings: { sound: false, pin: null } });
  let data = blank();
  let saveFailed = false;

  function load() {
    try {
      const raw = JSON.parse(root.localStorage.getItem(KEY));
      if (raw && raw.version === 1 && Array.isArray(raw.profiles)) {
        data = Object.assign(blank(), raw);
        data.settings = Object.assign(blank().settings, raw.settings);
        data.profiles = raw.profiles.map((p) => Object.assign(newProfile('', 0, 'K'), p));
      }
    } catch (e) { data = blank(); }
    return data;
  }
  function save() {
    try { root.localStorage.setItem(KEY, JSON.stringify(data)); saveFailed = false; }
    catch (e) { saveFailed = true; } // private window or full disk: keep playing, just don't remember
  }

  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function newProfile(name, avatar, grade) {
    return {
      id: newId(), name, avatar, grade,
      topic: null, // 'time', 'money' or 'fractions' when the home screen shows one of those instead of the grade
      unlockAll: false,
      levels: {},  // levelId -> { stars, passed }
      customs: [], // { id, name, recipe, pinned }
      facts: {},   // factKey -> { right, wrong, run, mastered }
      bests: {},   // "modeId|levelId" -> score
      look: { ship: 0, card: 0, city: 0, car: 0 },
      ghosts: {},  // levelId -> best Math Racer lap: { secs, marks }
    };
  }
  function addProfile(name, avatar, grade) {
    const p = newProfile(String(name).trim().slice(0, 12) || 'Player', avatar, grade);
    data.profiles.push(p);
    data.current = p.id;
    save();
    return p;
  }
  function removeProfile(id) {
    data.profiles = data.profiles.filter((p) => p.id !== id);
    if (data.current === id) data.current = null;
    save();
  }
  const current = () => data.profiles.find((p) => p.id === data.current) || null;

  /**
   * Record one answer against the fact map.
   * A fact is mastered by a right answer in a Type-it or Build-it mode, or by several
   * quick right answers in a row in a choice mode. A miss sends it back to practicing.
   */
  function recordFact(profile, key, ok, how) {
    if (!key) return false;
    const f = profile.facts[key] || (profile.facts[key] = { right: 0, wrong: 0, run: 0, mastered: false });
    const before = f.mastered;
    if (ok) {
      f.right++;
      f.run = how.fast ? f.run + 1 : 0;
      if (how.style !== 'choice' || f.run >= FAST_RUN) f.mastered = true;
    } else {
      f.wrong++;
      f.run = 0;
      f.mastered = false;
    }
    return f.mastered && !before;
  }
  const factState = (profile, key) => {
    const f = profile.facts[key];
    return !f ? 'new' : f.mastered ? 'mastered' : 'practicing';
  };
  const masteredCount = (profile) => Object.values(profile.facts).filter((f) => f.mastered).length;

  function saveResult(profile, levelId, modeId, result) {
    const l = profile.levels[levelId] || (profile.levels[levelId] = { stars: 0, passed: false });
    l.stars = Math.max(l.stars, result.stars);
    l.passed = l.passed || result.passed;
    const key = `${modeId}|${levelId}`;
    const best = profile.bests[key] || 0;
    if (result.score > best) profile.bests[key] = result.score;
    save();
    return result.score > best && best > 0;
  }
  function isUnlocked(profile, level) {
    if (profile.unlockAll || level.index === 0) return true;
    const prev = MG.levels.grade(level.grade).levels[level.index - 1];
    return !!(profile.levels[prev.id] && profile.levels[prev.id].passed);
  }
  /** Prizes come from level stars and mastered facts, so replaying an easy level earns nothing extra. */
  const prizeStars = (profile) =>
    Object.values(profile.levels).reduce((n, l) => n + l.stars, 0) + Math.floor(masteredCount(profile) / 10);

  MG.store = {
    load, save, addProfile, removeProfile, current, recordFact, factState, masteredCount,
    saveResult, isUnlocked, prizeStars, newProfile, newId, FAST_RUN,
    get data() { return data; },
    get saveFailed() { return saveFailed; },
  };
  if (typeof module !== 'undefined') module.exports = MG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
