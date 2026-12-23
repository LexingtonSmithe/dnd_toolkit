// Ability score improvements: at certain levels a character raises their scores or takes a feat.
import { ABILITIES } from './character.js';
import feats from './library/feats.js';

const MAX_SCORE = 20;
const SCORES = 'Ability scores';
const canRise = (scores) => (ability) => scores[ability] < MAX_SCORE;
const isOdd = (score) => score % 2 === 1; // so one more point raises its modifier

/**
 * Suggests where to put two points, given abilities from most to least important.
 * They go on the most important ability that can still rise. If one point is enough to
 * raise its modifier, the other goes elsewhere: to an ability it would also raise the
 * modifier of, if there is one.
 */
function suggestPoints(scores, priority, first = priority.find(canRise(scores))) {
  if (!first) return [];
  const others = priority.filter((ability) => ability !== first && canRise(scores)(ability));
  const again = scores[first] + 1 < MAX_SCORE ? first : undefined;
  const second = isOdd(scores[first])
    ? others.find((ability) => isOdd(scores[ability])) ?? others[0] ?? again
    : again ?? others[0];
  return [first, second].filter(Boolean);
}

// A feat can raise one of its abilities. An odd score is worth the most.
function suggestFeatAbility(scores, priority, abilities) {
  const options = priority.filter((ability) => abilities.includes(ability) && canRise(scores)(ability));
  return options.find((ability) => isOdd(scores[ability])) ?? options[0];
}

const joined = (points) => (points[0] === points[1]
  ? `+2 ${points[0]}` : points.map((ability) => `+1 ${ability}`).join(' and '));

/**
 * Settles the improvement gained at `level`, changing the scores, feats and saves in
 * `known`. Scores are the usual pick until the most important ability is at its highest,
 * and from then on it is a feat. `later` lists the levels of improvements still to come.
 */
function settleImprovement({ choose, picked }, stream, known, level, later) {
  const { scores, priority } = known;
  const name = `improvement_${level}`;
  const points = [`ability_${level}_1`, `ability_${level}_2`];
  const open = feats.filter((feat) => !known.feats.includes(feat.name)
    && (!feat.needs || feat.needs(known))
    && (!feat.abilities || feat.abilities.some(canRise(scores))));

  const rng = stream(name);
  const wantsFeat = rng.int(1, 3) === 1 || scores[priority[0]] >= MAX_SCORE;
  const suited = open.filter((feat) => !feat.suits || feat.suits(known)).map((feat) => feat.name);
  const order = [...(wantsFeat ? rng.sample(suited, suited.length) : []), SCORES];
  const [improvement] = choose([{ name, label: 'Improvement' }], [SCORES, ...open.map((feat) => feat.name)], {
    order, reserved: later.map((next) => picked(`improvement_${next}`)),
  });
  const choices = [improvement];
  const raise = (choice, label, options, suggested) => {
    const [made] = choose([{ name: choice, label }], options, { order: [suggested] });
    scores[made.value] += 1;
    choices.push(made);
    return made.value;
  };

  if (improvement.value === SCORES) {
    const before = { ...scores };
    const first = raise(points[0], 'First point', ABILITIES.filter(canRise(scores)), suggestPoints(before, priority)[0]);
    const second = raise(points[1], 'Second point', ABILITIES.filter(canRise(scores)), suggestPoints(before, priority, first)[1]);
    return {
      name: `Level ${level} Improvement: ${joined([first, second])}`,
      description: `${joined([first, second])}. The scores on this sheet already include this.`,
      choices,
    };
  }

  const feat = open.find((entry) => entry.name === improvement.value);
  known.feats.push(feat.name);
  let { description } = feat;
  if (feat.abilities) {
    const options = feat.abilities.filter(canRise(scores));
    // Nobody picks a saving throw they are already good at.
    const fresh = feat.newSave ? options.filter((ability) => !known.saves.includes(ability)) : [];
    const ability = raise(points[0], 'Ability', options, suggestFeatAbility(scores, priority, fresh.length ? fresh : options));
    if (feat.newSave && !known.saves.includes(ability)) known.saves.push(ability);
    description += `\n+1 ${ability}. The scores on this sheet already include this.`;
  }
  return { name: `Level ${level} Improvement: ${feat.name}`, description, choices };
}

export { SCORES, suggestPoints, suggestFeatAbility, settleImprovement };
