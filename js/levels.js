/* Grade presets. Each grade is a list of recipes, easy to hard, so presets need no code of their own. */
(function (root) {
  'use strict';
  const MG = (root.MG = root.MG || {});
  const A = ['add'], S = ['sub'], AS = ['add', 'sub'], M = ['mul'], D = ['div'], MD = ['mul', 'div'];

  const GRADES = [
    { id: 'K', name: 'Kindergarten', levels: [
      { name: 'Add to 5', recipe: { ops: A, maxAnswer: 5, choices: 3 } },
      { name: 'Subtract to 5', recipe: { ops: S, maxAnswer: 5, choices: 3 } },
      { name: 'Mix to 5', recipe: { ops: AS, maxAnswer: 5, choices: 3 } },
      { name: 'Add to 10', stretch: true, recipe: { ops: A, maxAnswer: 10, choices: 3 } },
    ] },
    { id: '1', name: 'Grade 1', levels: [
      { name: 'Add to 10', recipe: { ops: A, maxAnswer: 10 } },
      { name: 'Subtract to 10', recipe: { ops: S, maxAnswer: 10 } },
      { name: 'Make 10', recipe: { ops: A, maxAnswer: 10, focusSum: 10 } },
      { name: 'Mix to 20', recipe: { ops: AS, maxAnswer: 20 } },
    ] },
    { id: '2', name: 'Grade 2', levels: [
      { name: 'Mix to 20', recipe: { ops: AS, maxAnswer: 20 } },
      { name: 'Add to 100', recipe: { ops: A, maxAnswer: 100 } },
      { name: 'Subtract to 100', recipe: { ops: S, maxAnswer: 100 } },
      { name: '×2, ×5, ×10', stretch: true, recipe: { ops: M, tables: [2, 5, 10] } },
    ] },
    { id: '3', name: 'Grade 3', levels: [
      { name: '×2, ×5, ×10', recipe: { ops: M, tables: [2, 5, 10] } },
      { name: '×3, ×4', recipe: { ops: M, tables: [3, 4] } },
      { name: '×6 to ×9', recipe: { ops: M, tables: [6, 7, 8, 9] } },
      { name: 'Divide to 100', recipe: { ops: D } },
      { name: '+ and − to 1,000', big: true, recipe: { ops: AS, maxAnswer: 1000, minAnswer: 100 } },
    ] },
    { id: '4', name: 'Grade 4', levels: [
      { name: '× and ÷ to 12', recipe: { ops: MD, maxFactor: 12 } },
      { name: '2-digit × 1-digit', big: true, recipe: { ops: M, mulA: [11, 99], mulB: [2, 9] } },
      { name: 'Bigger division', big: true, recipe: { ops: D, divB: [2, 9], divQ: [11, 99] } },
      { name: 'Big + and −', big: true, recipe: { ops: AS, maxAnswer: 999999, minAnswer: 1000 } },
    ] },
    { id: '5', name: 'Grade 5', levels: [
      { name: 'All four mixed', recipe: { ops: AS.concat(MD), maxAnswer: 100, maxFactor: 12 } },
      { name: '2-digit × 2-digit', big: true, recipe: { ops: M, mulA: [11, 99], mulB: [11, 99] } },
      { name: 'Speed round', recipe: { ops: AS.concat(MD), maxAnswer: 20, maxFactor: 12, timer: 'fast' } },
    ] },
  ];
  GRADES.forEach((g) => g.levels.forEach((l, i) => {
    l.id = `${g.id}-${i + 1}`;
    l.grade = g.id;
    l.index = i;
  }));

  MG.levels = {
    GRADES,
    grade: (id) => GRADES.find((g) => g.id === id) || GRADES[0],
    level: (id) => GRADES.flatMap((g) => g.levels).find((l) => l.id === id),
    /** "Big" recipes are long problems that suit the calm modes better than the fast ones. */
    isBig(recipe) {
      const addSub = recipe.ops.some((o) => o === 'add' || o === 'sub');
      return !!(recipe.mulA || recipe.divB || (addSub && recipe.maxAnswer > 100));
    },
  };
  if (typeof module !== 'undefined') module.exports = MG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
