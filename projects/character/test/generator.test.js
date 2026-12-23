import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../server.js';
import { createCharacter, readOptions, rollName, listOptions, suggestAbility, CHOICE_NAMES, OptionError } from '../public/generator/builder.js';
import { SKILLS, modifier } from '../public/generator/character.js';
import races from '../public/generator/library/races.js';
import classes from '../public/generator/library/classes.js';
import subraces from '../public/generator/library/subraces.js';
import subclasses from '../public/generator/library/subclasses.js';
import backgrounds from '../public/generator/library/backgrounds.js';

const seeds = Array.from({ length: 3000 }, (_, i) => `seed-${i}`);
const options = listOptions();

test('the sheet adds up for thousands of characters in a row', () => {
  for (const seed of seeds) {
    const c = createCharacter({ seed });
    const skills = c['Proficient Skills'];
    assert.equal(new Set(skills).size, skills.length, `${seed}: repeated skill`);
    assert.deepEqual(Object.keys(c.Skills), Object.keys(SKILLS));
    assert.ok(c['Expert Skills'].every((skill) => skills.includes(skill)), `${seed}: doubled without proficiency`);
    for (const [skill, ability] of Object.entries(SKILLS)) {
      const expected = modifier(c['Ability Scores'][ability]) + (skills.includes(skill) ? 2 : 0)
        + (c['Expert Skills'].includes(skill) ? 2 : 0);
      assert.equal(c.Skills[skill], expected, `${seed}: ${skill}`);
    }
    for (const list of ['Languages', 'Proficiencies', 'Tool Proficiencies']) {
      assert.equal(new Set(c[list]).size, c[list].length, `${seed}: repeat in ${list}`);
    }
    assert.ok(!c.Alignment.Alignment.endsWith('Evil'));
    // A spell without a material component has null there.
    assert.ok(!JSON.stringify({ ...c, 'Spell List': [] }).includes('null'), `${seed}: missing value`);
  }
});

test('each class keeps its full number of skills', () => {
  const expected = { Rogue: 6, Bard: 5, Ranger: 5, Druid: 5 };
  for (const { name } of options.classes) {
    for (const seed of seeds.slice(0, 200)) {
      // The Life domain adds no skills of its own.
      const c = createCharacter({ seed, class: name, race: 'Human', subclass: name === 'Cleric' ? 'Life' : undefined });
      assert.equal(c['Proficient Skills'].length, expected[name] || 4, name);
    }
  }
});

test('spell save DC uses the finished ability score', () => {
  const c = createCharacter({ seed: 'a', class: 'Wizard', race: 'Gnome' });
  assert.equal(c['Ability Scores'].Intelligence, 17);
  assert.equal(c['Spell Casting']['Spell save DC'], 13);
  assert.equal(c['Spell Casting']['Spell attack modifier'], 5);
});

test('every subrace and subclass named by a parent exists and can be asked for', () => {
  for (const race of options.races) {
    for (const subrace of race.subraces) {
      assert.ok(subraces.some((entry) => entry.name === subrace), subrace);
      assert.equal(createCharacter({ race: race.name, subrace }).Race['Sub-Race'], subrace);
    }
  }
  for (const entry of options.classes) {
    for (const subclass of entry.subclasses) {
      assert.ok(subclasses.some((item) => item.name === subclass), subclass);
      assert.equal(createCharacter({ class: entry.name, subclass, level: entry.subclass_level }).Class['Sub-Class'], subclass);
    }
  }
});

test('subraces and subclasses appear only where they belong, and all turn up', () => {
  const seen = new Set();
  for (const seed of seeds) {
    const c = createCharacter({ seed, exotic: true });
    const race = options.races.find((entry) => entry.name === c.Race.Race);
    const charClass = options.classes.find((entry) => entry.name === c.Class.Class);
    assert.ok((race.subraces.length ? race.subraces : ['None']).includes(c.Race['Sub-Race']));
    assert.ok((charClass.subclass_level === 1 ? charClass.subclasses : ['None']).includes(c.Class['Sub-Class']));
    seen.add(c.Race['Sub-Race']).add(c.Class['Sub-Class']);
  }
  for (const { name, subclasses: later, subclass_level: level } of options.classes.filter((entry) => entry.subclass_level > 1)) {
    const c = createCharacter({ seed: 'a', class: name, level });
    assert.ok(later.includes(c.Class['Sub-Class']), name);
    assert.equal(createCharacter({ seed: 'a', class: name, level: level - 1 }).Class['Sub-Class'], 'None');
    for (const seed of seeds.slice(0, 60)) seen.add(createCharacter({ seed, class: name, level }).Class['Sub-Class']);
  }
  for (const entry of [...subraces, ...subclasses]) assert.ok(seen.has(entry.name), entry.name);
});

test('high elves receive their cantrip', () => {
  const c = createCharacter({ race: 'Elf', subrace: 'High Elf' });
  assert.ok(c['Racial Abilities'].some((trait) => trait.name.startsWith('High Elf Cantrip')));
});

// Saved characters pick from these lists by position, so their lengths must not change.
test('adding a class leaves most old characters in theirs', () => {
  // Classes these seeds gave before the artificer and chef were added.
  const before = {
    'old-1': 'Bard',
    'old-2': 'Warlock',
    'old-3': 'Bard',
    'old-4': 'Sorcerer',
    'old-5': 'Monk',
  };
  for (const [seed, name] of Object.entries(before)) assert.equal(createCharacter({ seed }).Class.Class, name, seed);
  const counts = {};
  for (const seed of seeds) {
    const { Class: name } = createCharacter({ seed }).Class;
    counts[name] = (counts[name] || 0) + 1;
  }
  const fair = seeds.length / options.classes.length;
  for (const { name } of options.classes) assert.ok(Math.abs(counts[name] - fair) < fair * 0.35, `${name}: ${counts[name]}`);
});

test('every background has its full set of personality lines', () => {
  for (const entry of backgrounds) {
    const counts = ['personality_trait', 'ideals', 'bond', 'flaws'].map((part) => new Set(Object.values(entry[part])).size);
    assert.deepEqual(counts, [8, 6, 6, 6], entry.name);
  }
});

test('elves and half-elves have Fey Ancestry', () => {
  for (const race of ['Elf', 'Half-Elf']) {
    const traits = createCharacter({ race })['Racial Abilities'].map((trait) => trait.name);
    assert.equal(traits.filter((name) => name === 'Fey Ancestry').length, 1, race);
  }
});

test('the same seed repeats, and fixing the race leaves other choices alone', () => {
  const first = createCharacter({ seed: 'repeat' });
  assert.deepEqual(createCharacter({ seed: 'repeat' }), first);
  const other = first.Race.Race === 'Elf' ? 'Human' : 'Elf';
  const changed = createCharacter({ seed: 'repeat', race: other });
  assert.equal(changed.Class.Class, first.Class.Class);
  assert.deepEqual(changed.Personality, first.Personality);
});

test('evil is opt-in, and naming an alignment overrides no_evil', () => {
  const found = seeds.some((seed) => createCharacter({ seed, no_evil: false }).Alignment.Alignment.endsWith('Evil'));
  assert.ok(found);
  assert.equal(createCharacter({ alignment: 'Chaotic Evil' }).Alignment.Alignment, 'Chaotic Evil');
});

test('every class starts with weapons and armour it can use', () => {
  for (const { name } of options.classes) {
    for (const seed of seeds.slice(0, 300)) {
      const c = createCharacter({ seed, class: name });
      assert.ok(c.Weapons.length, name);
      for (const weapon of c.Weapons) {
        const base = Math.max(modifier(c['Ability Scores'].Strength), modifier(c['Ability Scores'].Dexterity));
        assert.equal(weapon['Damage Code'].length, 4);
        assert.ok(weapon['To Hit'] <= base + 4 && Number.isInteger(weapon['To Hit']), weapon.Name);
        assert.match(weapon.Damage, /^\dd\d+([+-]\d+)?$/);
      }
    }
  }
});

test('armour class follows what is worn', () => {
  const scores = [10, 14, 14, 10, 16, 10];
  const build = (extra, i = 0) => createCharacter({
    seed: `ac-${i}`, race: 'Tiefling', stat_generation: 'roll_in_order', scores, ...extra,
  });
  assert.equal(build({ class: 'Barbarian' }).Stats['Armour Class'], 14);
  assert.equal(build({ class: 'Monk' }).Stats['Armour Class'], 15);
  assert.equal(build({ class: 'Wizard' }).Stats['Armour Class'], 12);
  assert.equal(build({ class: 'Sorcerer', subclass: 'Draconic Bloodline' }).Stats['Armour Class'], 15);
  assert.equal(build({ class: 'Rogue' }).Stats['Armour Class'], 13);

  const expected = {
    'Leather Armour, Shield': 15, 'Scale Mail, Shield': 18, 'Chain Mail, Shield': 18,
  };
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const { Stats: stats } = build({ class: 'Cleric', subclass: 'Life' }, i);
    assert.equal(stats['Armour Class'], expected[stats.Armour], stats.Armour);
    // Chain mail needs Strength 13, so this character is slowed by it.
    assert.equal(stats.Speed, stats.Armour.startsWith('Chain') ? 20 : 30);
    seen.add(stats.Armour);
  }
  assert.equal(seen.size, 3);

  // Without heavy armour proficiency, chain mail and warhammers are not offered.
  for (let i = 0; i < 60; i++) {
    const c = build({ class: 'Cleric', subclass: 'Light' }, i);
    assert.ok(!c.Stats.Armour.includes('Chain Mail'));
    assert.ok(!c.Weapons.some((weapon) => weapon.Name === 'Warhammer'));
  }
});

test('everything carried is either equipped or in the backpack', () => {
  for (const { name } of options.classes) {
    for (const seed of seeds.slice(0, 300)) {
      const c = createCharacter({ seed, class: name });
      const slots = Object.fromEntries(c.Equipped.map((entry) => [entry.Slot, entry.Item]));
      assert.deepEqual(Object.keys(slots), ['Armour', 'Weapon 1', 'Weapon 2', 'Shield', 'Magic item 1', 'Magic item 2']);
      const worn = Object.values(slots).filter((item) => item !== 'None');
      assert.deepEqual([...worn, ...c.Backpack].sort(), [...c['Starting Equipment']].sort());
      assert.equal([slots.Armour, slots.Shield].filter((item) => item !== 'None').join(', ') || 'None', c.Stats.Armour);
      assert.ok(slots['Weapon 1'] !== 'None', name);
      assert.ok(c.Equipped.every((entry) => entry.Attuned === false));

      const twoHanded = (weapon) => weapon.Properties.includes('Two-handed');
      const main = c.Weapons.find((weapon) => slots['Weapon 1'].split(' x')[0] === weapon.Name);
      const held = c.Weapons.filter((weapon) => weapon.Name !== 'Unarmed Strike');
      if (slots.Shield !== 'None' && !held.every(twoHanded)) assert.ok(!twoHanded(main), `${seed} ${name}`);
      for (const weapon of c.Weapons) {
        assert.match(weapon.Range, /^(Melee|(Melee or )?\d+\/\d+ft)$/);
        if (weapon.Properties.some((property) => property.startsWith('Thrown'))) assert.match(weapon.Range, /ft$/, weapon.Name);
      }
      const near = c.Weapons.map((weapon) => Number(weapon.Range.match(/\d+/)?.[0] ?? 0));
      assert.deepEqual(near, [...near].sort((a, b) => a - b), `${seed} ${name}`);
      assert.equal(c.Stats['Passive Insight'], 10 + c.Skills.Insight);
    }
  }
});

test('descriptions are laid out in tidy paragraphs and lists', () => {
  const texts = new Set(seeds.flatMap((seed) => {
    const c = createCharacter({ seed });
    return [c.Race, c.Class, c.Background, c.Alignment].map((part) => part.Description)
      .concat([...c['Racial Abilities'], ...c['Class Abilities']].map((trait) => trait.description));
  }));
  for (const text of texts) {
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      const inList = (other) => Boolean(other?.startsWith('* '));
      assert.ok(line && line === line.trim(), text);
      if (inList(line)) {
        assert.ok(inList(lines[i - 1]) || lines[i - 1]?.endsWith(':'), `List without an introduction: ${text}`);
        assert.ok(inList(lines[i - 1]) || inList(lines[i + 1]), `List of one: ${text}`);
        assert.doesNotMatch(line, /[.;,]$/, text);
      } else if (line.endsWith(':')) {
        assert.ok(inList(lines[i + 1]), `Introduction without a list: ${text}`);
      }
    });
  }
});

test('features only say what applies at level 1', () => {
  for (const part of [...races, ...subraces, ...classes, ...subclasses]) {
    for (const { name, description: text } of [...(part.traits ?? []), ...(part.choose_one ?? [])]) {
      const description = typeof text === 'function' ? text({ level: 1 }) : text;
      const label = `${part.name}, ${name}: ${description}`;
      assert.doesNotMatch(description, /\b([2-9]|1\d)(nd|rd|th)[- ]level|gain (a|\w+ )?levels?\b|level up|your \w+ level\b/i, label);
    }
  }
});

test('artificers get their armour, tools and spellcasting', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const c = createCharacter({
      seed: `art-${i}`, class: 'Artificer', race: 'Tiefling', stat_generation: 'roll_in_order', scores: [10, 16, 14, 15, 10, 10],
    });
    const expected = { 'Studded Leather Armour': 15, 'Scale Mail': 16 };
    assert.equal(c.Stats['Armour Class'], expected[c.Stats.Armour], c.Stats.Armour);
    assert.equal(c.Stats['Max Health'], 10);
    assert.deepEqual(c['Proficient Saves'], ['Constitution', 'Intelligence']);
    assert.equal(c['Spell Casting']['Spell save DC'], 13);
    assert.equal(c.Weapons.length, 3); // two simple weapons and a crossbow
    for (const tool of ['Thieves tools', 'Tinkers tools']) assert.ok(c['Tool Proficiencies'].includes(tool));
    seen.add(c.Stats.Armour);
  }
  assert.equal(seen.size, 2);
});

test('attacks use the right ability', () => {
  const scores = [16, 12, 10, 10, 10, 10];
  const base = { race: 'Half-Orc', stat_generation: 'roll_in_order', scores };
  const find = (c, name) => c.Weapons.find((weapon) => weapon.Name === name);
  const ranger = createCharacter({ ...base, seed: 'r', class: 'Ranger' });
  assert.deepEqual([find(ranger, 'Longbow')['To Hit'], find(ranger, 'Longbow').Damage], [3, '1d8+1']);
  const barbarian = createCharacter({ ...base, seed: 'b', class: 'Barbarian' });
  assert.deepEqual([find(barbarian, 'Javelin')['To Hit'], find(barbarian, 'Javelin').Damage], [6, '1d6+4']);
  assert.equal(find(barbarian, 'Javelin').Quantity, 4);
  const monk = createCharacter({ ...base, seed: 'm', class: 'Monk', scores: [8, 16, 10, 10, 10, 10], race: 'Gnome' });
  assert.deepEqual([find(monk, 'Unarmed Strike')['To Hit'], find(monk, 'Unarmed Strike').Damage], [5, '1d4+3']);
});

test('money can be set, and changes nothing else', () => {
  const before = createCharacter({ seed: 'm' });
  const after = createCharacter(readOptions({ seed: 'm', money: '1,0,250,999999' }));
  assert.deepEqual(after.Money, { Platinum: 1, Gold: 0, Silver: 250, Copper: 999999 });
  assert.deepEqual({ ...after, Money: before.Money }, before);
  for (const money of ['1,2,3', '1,2,3,-4', '1,2,3,4.5', '1,2,3,1000000', '1,2,3,', 'lots']) {
    assert.throws(() => readOptions({ money }), OptionError, money);
  }
  for (const money of [[1, 2, 3], [1, 2, 3, -4], [1, 2, 3, 4.5], [1, 2, 3, 1000000]]) {
    assert.throws(() => createCharacter({ money }), OptionError);
  }
});

test('rolled scores are used in order, before race bonuses', () => {
  const scores = [3, 18, 10, 11, 12, 13];
  for (const stat_generation of ['roll_for_class', 'roll_in_order']) {
    const c = createCharacter({ race: 'Dwarf', subrace: 'Hill Dwarf', stat_generation, scores });
    assert.deepEqual(Object.values(c['Ability Scores']), [3, 18, 12, 11, 13, 13]);
  }
});

test('suggestions follow the standard array for the class', () => {
  for (const { name, ability_priority: priority } of options.classes) {
    const standard = createCharacter({ class: name, race: 'Tiefling' })['Ability Scores'];
    const bonus = { Intelligence: 1, Charisma: 2 };
    for (const ability of priority) {
      assert.equal(suggestAbility(priority, standard[ability] - (bonus[ability] || 0), priority), ability, name);
    }
  }
  const { ability_priority: cleric } = options.classes.find((entry) => entry.name === 'Cleric');
  assert.equal(suggestAbility(cleric, 18, cleric), 'Wisdom');
  assert.equal(suggestAbility(cleric, 3, cleric), 'Charisma');
  assert.equal(suggestAbility(cleric, 11, cleric), 'Intelligence'); // between 12 and 10
  assert.equal(suggestAbility(cleric, 18, cleric.slice(1)), 'Constitution'); // Wisdom is taken
});

// Finds the choices offered on a character's features, by name.
const choicesOf = (c) => Object.fromEntries([...c['Class Abilities'], ...c['Racial Abilities']]
  .flatMap((trait) => trait.choices || []).map((choice) => [choice.name, choice]));

test('every choice is made, and every option offered can be picked', () => {
  const seen = new Set();
  for (const base of [
    { class: 'Fighter' }, { class: 'Rogue' }, { class: 'Ranger' }, { class: 'Ranger', favoured_enemy: 'Humanoids (two kinds)' },
    { class: 'Cleric', subclass: 'Knowledge' }, { class: 'Cleric', subclass: 'Nature' },
    { class: 'Sorcerer', subclass: 'Draconic Bloodline' }, { class: 'Barbarian', race: 'Elf', subrace: 'High Elf' },
    { class: 'Cleric', subclass: 'Arcana' }, { class: 'Cleric', subclass: 'Order' }, { class: 'Warlock', subclass: 'The Genie' },
    { class: 'Bard', subclass: 'Swords', level: 3 }, { class: 'Barbarian', subclass: 'Storm Herald', level: 3 },
    { class: 'Fighter', subclass: 'Arcane Archer', level: 20 }, { class: 'Fighter', subclass: 'Rune Knight', level: 20 },
    ...['Artificer', 'Chef', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'].map((name) => ({ class: name, level: 20 })),
    ...Object.entries({ Bard: 'Lore', Druid: 'Land', Fighter: 'Champion', Ranger: 'Hunter' }).map(([name, subclass]) => ({ class: name, subclass, level: 20 })),
  ]) {
    for (const seed of seeds.slice(0, base.level ? 2 : 15)) {
      const first = createCharacter({ seed, ...base });
      for (const [name, { value, options: offered }] of Object.entries(choicesOf(first))) {
        seen.add(name);
        assert.ok(offered.includes(value), name);
        for (const option of offered) {
          const picked = createCharacter({ seed, ...base, [name]: option });
          assert.equal(choicesOf(picked)[name].value, option, name);
          for (const other of Object.keys(choicesOf(picked))) seen.add(other);
          assert.equal(picked.Name, first.Name);
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(), [...CHOICE_NAMES].sort());
});

test('choices change the sheet', () => {
  const rogue = { seed: 'x', class: 'Rogue', background: 'Urchin' };
  const stealthy = createCharacter({ ...rogue, expertise_1: 'Stealth' });
  assert.equal(stealthy.Skills.Stealth, modifier(stealthy['Ability Scores'].Dexterity) + 4);
  // A style can change what is worn as well.
  for (const fighting_style of ['Defence', 'Archery', 'Protection']) {
    const { Stats: stats } = createCharacter({ seed: 'x', class: 'Fighter', fighting_style });
    const armour = stats.Armour.startsWith('Chain Mail') ? 16 : 11 + stats.Initiative;
    const expected = armour + (stats.Armour.includes('Shield') ? 2 : 0) + (fighting_style === 'Defence' ? 1 : 0);
    assert.equal(stats['Armour Class'], expected, fighting_style);
  }
  const ranger = createCharacter({ class: 'Ranger', race: 'Dwarf', favoured_enemy: 'Dragons' });
  assert.ok(ranger.Languages.includes('Draconic'));
  const cleric = createCharacter({ class: 'Cleric', race: 'Dwarf', subclass: 'Knowledge', knowledge_skill_1: 'Arcana', knowledge_language_1: 'Infernal' });
  assert.ok(cleric['Proficient Skills'].includes('Arcana') && cleric.Languages.includes('Infernal'));
});

test('unknown and mismatched options are refused', () => {
  for (const bad of [
    { class: 'Fighter', fighting_style: 'Biting' }, { class: 'Wizard', fighting_style: 'Archery' },
    { class: 'Ranger', favoured_enemy: 'Beasts', enemy_kind_1: 'Orcs' },
    { class: 'Rogue', background: 'Urchin', expertise_1: 'Stealth', expertise_2: 'Stealth' },
    { level: 0 }, { level: 21 }, { level: 1.5 }, { class: 'Fighter', subclass: 'Champion' }, { class: 'Fighter', improvement_4: 'Tough' },
    { class: 'Wizard', level: 4, improvement_4: 'Grappler' }, { class: 'Fighter', level: 6, improvement_4: 'Tough', improvement_6: 'Tough' },
    { race: 'Robot' }, { race: 'Elf', subrace: 'Rock Gnome' }, { race: 'Human', subrace: 'High Elf' },
    { subrace: 'High Elf' }, { subclass: 'Life' }, { stat_generation: 'cheat' }, { scores: [10, 10, 10, 10, 10, 10] },
    { stat_generation: 'roll_in_order', scores: [19, 10, 10, 10, 10, 10] }, { race: '__proto__' },
  ]) assert.throws(() => createCharacter(bad), OptionError);
});

test('API', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const get = async (url) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`);
    return { status: res.status, body: await res.text() };
  };

  const full = await get('/api/generateCharacter?race=Elf&class=Bard&seed=x&stat_generation=roll_for_class');
  assert.equal(full.status, 200);
  assert.equal(JSON.parse(full.body).data.Race.Race, 'Elf');

  const lite = JSON.parse((await get('/api/generateCharacterLite')).body).data;
  assert.ok(lite.Name && !('Skills' in lite));

  const stats = JSON.parse((await get('/api/rollStats')).body).stats;
  for (const score of Object.values(stats['Ability Scores'])) assert.ok(score >= 3 && score <= 18);

  for (const url of ['race=Robot', 'race=Elf&race=Human', 'race[a]=b', 'no_evil=maybe', 'level=x', 'level=21', 'stat_generation=roll_in_order&scores=1,2', `seed=${'x'.repeat(65)}`]) {
    const res = await get(`/api/generateCharacter?${url}`);
    assert.equal(res.status, 400, url);
    assert.ok(JSON.parse(res.body).error);
  }
  assert.equal((await get('/api/nope')).status, 404);
  assert.equal((await get('/api/health')).status, 200);
});

test('casters come with a spell list that matches their spellcasting', () => {
  for (const { name } of options.classes) {
    for (const seed of seeds.slice(0, 50)) {
      const c = createCharacter({ seed, class: name });
      const casting = c['Spell Casting'];
      const list = c['Spell List'];
      const chosen = list.filter((spell) => !spell.granted_by);
      const ready = chosen.filter((spell) => spell.prepared && spell.level === 1).length;
      if (!casting.Modifier) {
        assert.ok(list.every((spell) => spell.granted_by && spell.prepared), name);
        continue;
      }
      assert.equal(chosen.filter((spell) => spell.level === 0).length, casting.Cantrips, name);
      assert.equal(ready, casting.Known ?? casting.Prepared, name);
      assert.ok(list.every((spell, i) => i === 0 || list[i - 1].level <= spell.level), name);
    }
  }
});

test('the player’s own name replaces the rolled one and changes nothing else', () => {
  const { Name: rolled, ...rest } = createCharacter({ seed: 'a' });
  const { Name: own, ...same } = createCharacter({ seed: 'a', name: ' Bob the Bold ' });
  assert.equal(own, 'Bob the Bold');
  assert.deepEqual(same, rest);
  assert.equal(createCharacter({ seed: 'a', name: ' ' }).Name, rolled);
});

test('a new name can be rolled for every race', () => {
  for (const { name } of listOptions().races) assert.match(rollName(name), /\S/, name);
});

test('equipment works together and suits the fighting style', () => {
  const styles = {
    Fighter: ['Archery', 'Defence', 'Dueling', 'Great Weapon Fighting', 'Protection', 'Two-weapon Fighting'],
    Paladin: ['Defence', 'Dueling', 'Great Weapon Fighting', 'Protection'],
    Ranger: ['Archery', 'Defence', 'Dueling', 'Two-weapon Fighting'],
  };
  const check = (c, style, label) => {
    const has = (property) => (weapon) => weapon.Properties.some((entry) => entry.startsWith(property));
    const melee = (weapon) => weapon.Range.startsWith('Melee');
    const slots = Object.fromEntries(c.Equipped.map((entry) => [entry.Slot, entry.Item]));
    const [first, second] = [1, 2].map((slot) => c.Weapons.find((weapon) => weapon.Name === slots[`Weapon ${slot}`].split(' x')[0]));
    const shield = slots.Shield !== 'None';
    const small = c.Stats.Size === 'Small';
    if (shield) assert.ok(!c.Weapons.some(has('Two-handed')), `${label}: shield with a two-handed weapon`);
    if (small) assert.ok(!c.Weapons.some(has('Heavy')), `${label}: too heavy`);
    assert.ok(c.Weapons.filter((weapon) => !melee(weapon) && has('Two-handed')(weapon)).length < 2, `${label}: two bows`);
    if (style === 'Archery') assert.ok(!melee(first) && has('Range')(first), label);
    if (c.Weapons.some((weapon) => weapon.Range.startsWith('Melee') && weapon.Name !== 'Unarmed Strike' && weapon.Quantity < 3)) assert.ok(first.Quantity < 3, `${label}: stack`);
    if (style === 'Protection') assert.ok(shield && melee(first), label);
    if (style === 'Dueling') {
      assert.ok(melee(first) && !has('Two-handed')(first), label);
      if (c.Class.Class === 'Ranger') assert.ok(first.Quantity === 1 && !melee(second), label);
      else assert.ok(shield, label);
    }
    if (style === 'Great Weapon Fighting') assert.ok(!shield && melee(first) && has(small ? 'Versatile' : 'Two-handed')(first), label);
    if (style === 'Two-weapon Fighting') {
      const pair = first.Quantity > 1 ? [first] : [first, second];
      assert.ok(!shield && pair.every((weapon) => melee(weapon) && has('Light')(weapon)), label);
    }
  };
  const styleOf = (c) => choicesOf(c).fighting_style?.value;

  for (const { name } of options.classes) {
    for (const seed of seeds.slice(0, 200)) {
      for (const level of [1, 2]) {
        const c = createCharacter({ seed, class: name, level });
        check(c, styleOf(c), `${seed} ${name} ${level}`);
      }
    }
  }
  for (const [name, list] of Object.entries(styles)) {
    for (const style of list) {
      const kits = new Set();
      for (const race of ['Human', 'Halfling']) {
        for (const seed of seeds.slice(0, 100)) {
          const c = createCharacter({ seed, class: name, race, level: 2, fighting_style: style });
          assert.equal(styleOf(c), style);
          check(c, style, `${seed} ${race} ${name} ${style}`);
          kits.add(c.Equipped.map((entry) => entry.Item).join());
        }
      }
      assert.ok(kits.size > 1, `${name} ${style}: always the same`);
    }
  }
  // A champion's second style suits the same equipment.
  for (const seed of seeds.slice(0, 300)) {
    const c = createCharacter({ seed, class: 'Fighter', subclass: 'Champion', level: 10 });
    const second = choicesOf(c).fighting_style_2.value;
    assert.notEqual(second, styleOf(c));
    const shield = c.Stats.Armour.includes('Shield');
    if (second === 'Protection' || second === 'Dueling') assert.ok(shield, seed);
    if (['Archery', 'Great Weapon Fighting', 'Two-weapon Fighting'].includes(second)) assert.ok(!shield, seed);
  }
});
