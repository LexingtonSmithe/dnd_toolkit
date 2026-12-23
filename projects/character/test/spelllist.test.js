import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../server.js';
import { createSpellList } from '../public/generator/spelllist.js';
import { spellLimits } from '../public/generator/spellcasting.js';
import progression, { landSpells, subclassGives, subclassKinds, subclassSpells } from '../public/generator/library/spellcasting.js';
import classes from '../public/generator/library/classes.js';
import library from '../public/generator/library/spells.js';
import { createCharacter, readOptions, OptionError } from '../public/generator/builder.js';
import coreSpells, { strongSpells } from '../public/generator/library/corespells.js';

const levels = Array.from({ length: 20 }, (_, i) => i + 1);
const list = (className, level, modifier = 3, seed = 'a') => (
  createSpellList({ class: className, level, modifier, seed }).spells);
const count = (spells, test) => spells.filter(test).length;

test('every class and level gets the right number of spells', () => {
  for (const name of Object.keys(progression)) {
    for (const level of levels) {
      for (const seed of ['a', 'b', 'c', 'd', 'e']) {
        const limits = spellLimits(name, level, 3);
        const spells = list(name, level, 3, seed).filter((spell) => !spell.granted_by);
        const label = `${name} ${level} ${seed}`;
        const highest = Math.max(0, ...Object.keys(limits.slots));
        const levelled = spells.filter((spell) => spell.level > 0 && !spell.once_a_day);

        assert.equal(new Set(spells.map((spell) => spell.name)).size, spells.length, label);
        assert.equal(count(spells, (spell) => spell.level === 0), limits.cantrips, label);
        assert.ok(spells.every((spell) => spell.level > 0 || spell.prepared), label);
        assert.ok(levelled.every((spell) => spell.level <= highest), label);
        assert.equal(count(levelled, (spell) => spell.prepared), limits.known ?? limits.prepared, label);
        if (limits.known !== null) assert.equal(levelled.length, limits.known, label);
        if (limits.spellbook !== null) assert.equal(levelled.length, limits.spellbook, label);
        assert.deepEqual(spells.filter((spell) => spell.once_a_day).map((spell) => spell.level), limits.once_a_day, label);
        if (name !== 'Bard' || level < 10) assert.ok(spells.every((spell) => spell.classes.includes(name)), label);
      }
    }
  }
});

test('spells are only learned once they could be cast', () => {
  for (let i = 0; i < 200; i++) {
    for (const [name, total] of [['Wizard', (level) => 6 + 2 * (level - 1)], ['Sorcerer', (level) => level + 1]]) {
      // By level 9, only what was learned at that level can be 5th level.
      const high = count(list(name, 9, 3, `s${i}`), (spell) => spell.level === 5);
      assert.ok(high <= total(9) - total(8), `${name} s${i}`);
    }
  }
});

test('ritual casting follows the class', () => {
  const rituals = (name) => levels.flatMap((level) => list(name, level)).filter((spell) => spell.ritual);
  for (const name of ['Artificer', 'Bard', 'Cleric', 'Druid']) {
    assert.ok(rituals(name).some((spell) => spell.ritual_casting), name);
    assert.ok(rituals(name).every((spell) => spell.ritual_casting === spell.prepared), name);
  }
  assert.ok(rituals('Wizard').length && rituals('Wizard').every((spell) => spell.ritual_casting));
  for (const name of ['Paladin', 'Ranger', 'Sorcerer', 'Warlock']) {
    assert.ok(rituals(name).every((spell) => !spell.ritual_casting), name);
  }
});

test('wizards prepare rituals only when nothing else is left', () => {
  for (const level of levels) {
    for (const modifier of [0, 5, 10]) {
      const spells = list('Wizard', level, modifier).filter((spell) => spell.level > 0);
      if (spells.some((spell) => spell.ritual && spell.prepared)) {
        assert.ok(spells.every((spell) => spell.ritual || spell.prepared));
      }
      const { prepared, spellbook } = spellLimits('Wizard', level, modifier);
      assert.equal(count(spells, (spell) => spell.prepared), Math.min(prepared, spellbook));
    }
  }
});

test('subclass spells exist, two for each spell level', () => {
  // A genie warlock has half of theirs from the kind of genie.
  const { 'The Genie': shared, ...rest } = subclassSpells;
  const kinds = Object.values(subclassKinds['The Genie']).map((spells) => ['The Genie', [...shared, ...spells]]);
  assert.equal(kinds.length, 4);
  for (const [name, names] of [...Object.entries(rest), ...kinds]) {
    assert.ok(classes.some((entry) => entry.subclasses.includes(name)), name);
    const found = names.map((spell) => library.find((entry) => entry.name === spell));
    assert.ok(found.every(Boolean), name);
    assert.deepEqual(found.map((spell) => spell.level).filter(Boolean).sort(), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5], name);
  }
});

test('clerics always have their domain spells ready, on top of the usual number', () => {
  const { subclasses } = classes.find((entry) => entry.name === 'Cleric');
  for (const subclass of subclasses) {
    for (const level of levels) {
      const limits = spellLimits('Cleric', level, 2);
      const { spells } = createSpellList({ class: 'Cleric', subclass, level, modifier: 2, seed: 'a' });
      const domain = spells.filter((spell) => spell.from_subclass);
      const extraCantrips = { Arcana: 2, Grave: 1, Light: 1, Nature: 1 }[subclass] ?? 0;
      assert.ok(domain.every((spell) => spell.prepared), subclass);
      assert.equal(count(domain, (spell) => spell.level > 0), 2 * Math.min(5, Object.keys(limits.slots).length), subclass);
      assert.equal(count(spells, (spell) => spell.level === 0), limits.cantrips + extraCantrips, subclass);
      assert.equal(count(spells, (spell) => spell.prepared && spell.level > 0 && !spell.from_subclass), limits.prepared, subclass);
      assert.equal(new Set(spells.map((spell) => spell.name)).size, spells.length, subclass);
    }
  }
});

test('free subclass spells exist and arrive when they should', () => {
  for (const [subclass, spells] of Object.entries(subclassGives)) {
    const { name: className } = classes.find((entry) => entry.subclasses.includes(subclass));
    for (const [from, name] of spells) {
      assert.ok(library.some((spell) => spell.name === name), `${subclass}: ${name}`);
      const has = (level) => createSpellList({ class: className, subclass, level, modifier: 3, seed: 'g' }).spells
        .some((spell) => spell.name === name && spell.prepared && spell.from_subclass && spell.granted_by === `${className} (${subclass})`);
      assert.ok(has(from), `${subclass}: ${name}`);
      if (from > 1) assert.ok(!has(from - 1), `${subclass}: ${name}`);
    }
  }
});

test('warlocks can learn patron spells but are not given them', () => {
  let learned = 0;
  for (let i = 0; i < 100; i++) {
    const { spells } = createSpellList({ class: 'Warlock', subclass: 'The Fiend', level: 5, modifier: 3, seed: `w${i}` });
    assert.equal(count(spells, (spell) => spell.level > 0), 6);
    learned += count(spells, (spell) => spell.from_subclass);
  }
  assert.ok(learned > 0);
});

test('a nature cleric’s chosen cantrip is on the spell list', () => {
  const c = createCharacter({ seed: 'n', class: 'Cleric', subclass: 'Nature', nature_cantrip: 'Shillelagh' });
  assert.ok(c['Spell List'].some((spell) => spell.name === 'Shillelagh' && spell.from_subclass && spell.prepared));
});

test('races give their cantrip to any class, on top of the usual number', () => {
  const races = [
    [{ race: 'Tiefling' }, 'Thaumaturgy'], [{ race: 'Elf', subrace: 'Dark Elf (Drow)' }, 'Dancing Lights'],
    [{ race: 'Gnome', subrace: 'Forest Gnome' }, 'Minor Illusion'], [{ race: 'Elf', subrace: 'High Elf' }, null],
    [{ race: 'Human' }, undefined],
  ];
  for (const [race, cantrip] of races) {
    for (const { name } of classes) {
      for (let i = 0; i < 30; i++) {
        const c = createCharacter({ ...race, class: name, seed: `r${i}` });
        const list = c['Spell List'];
        const label = `${JSON.stringify(race)} ${name} r${i}`;
        const free = list.filter((spell) => spell.granted_by && !spell.from_subclass);
        const elfTrait = c['Racial Abilities'].find((trait) => trait.name.startsWith('High Elf Cantrip: '));
        const expected = cantrip === null ? elfTrait.name.split(': ')[1] : cantrip;
        // A nature cleric could choose the same cantrip as a high elf already has.
        if (!list.some((spell) => spell.from_subclass && spell.name === expected)) {
          assert.deepEqual(free.map((spell) => spell.name), expected ? [expected] : [], label);
        }
        assert.ok(list.filter((spell) => spell.granted_by).every((spell) => spell.prepared), label);
        assert.equal(new Set(list.map((spell) => spell.name)).size, list.length, label);
        const chosen = list.filter((spell) => spell.level === 0 && !spell.granted_by).length;
        assert.equal(chosen, c['Spell Casting'].Cantrips ?? 0, label);
      }
    }
  }
});

const casters = ['Artificer', 'Bard', 'Cleric', 'Druid', 'Sorcerer', 'Warlock', 'Wizard'];
const names = (spells, test = () => true) => spells.filter(test).map((spell) => spell.name);

test('optimal spells after level 1 are the strong ones', () => {
  for (const spell of strongSpells) assert.ok(library.some((entry) => entry.name === spell), spell);
  const wizard = createCharacter({ class: 'Wizard', spells: 'optimal', seed: 'o', level: 5 });
  const third = wizard['Spell List'].filter((spell) => spell.level === 3);
  assert.equal(third.length, 2);
  assert.ok(third.every((spell) => strongSpells.includes(spell.name)));
});

test('druids of the land always have the spells of their circle', () => {
  for (const [land, spells] of Object.entries(landSpells)) {
    assert.deepEqual(spells.map((name) => library.find((entry) => entry.name === name)?.level), [2, 2, 3, 3, 4, 4, 5, 5], land);
    const c = createCharacter({ class: 'Druid', subclass: 'Land', level: 9, circle_land: land, seed: 'l' });
    for (const name of spells) assert.ok(c['Spell List'].some((spell) => spell.name === name && spell.prepared && spell.granted_by), name);
  }
});

test('optimal spells are the class’s core ones, with a ranged damage cantrip', () => {
  for (const [name, { core, good }] of Object.entries(coreSpells)) {
    for (const spell of [...core, ...good]) {
      const found = library.find((entry) => entry.name === spell);
      assert.ok(found?.level < 2 && found.classes.includes(name), `${name}: ${spell}`);
    }
  }
  for (const name of casters) {
    for (let i = 0; i < 60; i++) {
      const c = createCharacter({ class: name, spells: 'optimal', seed: `o${i}` });
      const limits = c['Spell Casting'];
      const spells = c['Spell List'];
      const chosen = spells.filter((spell) => !spell.granted_by);
      const label = `${name} o${i}`;
      assert.equal(count(chosen, (spell) => spell.level === 0 && spell.known), limits.Cantrips, label);
      assert.equal(count(chosen, (spell) => spell.level > 0 && spell.prepared), limits.Prepared ?? limits.Known, label);
      const attack = spells.find((spell) => spell.name === coreSpells[name].core[0]);
      assert.ok(attack?.level === 0 && attack.known && /damage/.test(attack.description), label);
      if (name === 'Cleric') assert.ok(spells.some((spell) => spell.name === 'Cure Wounds' && spell.prepared), label);
    }
  }
});

test('with no spells picked, everything on offer is listed', () => {
  for (const name of casters) {
    const c = createCharacter({ class: name, race: 'Tiefling', spells: 'none', seed: 'n' });
    const spells = c['Spell List'];
    const onList = library.filter((spell) => spell.level < 2 && spell.classes.includes(name));
    assert.ok(onList.every((spell) => spells.some((entry) => entry.name === spell.name)), name);
    const wholeList = ['Artificer', 'Cleric', 'Druid'].includes(name);
    for (const spell of spells) {
      assert.equal(spell.known, Boolean(spell.granted_by) || (wholeList && spell.level > 0), `${name}: ${spell.name}`);
      assert.equal(spell.prepared, Boolean(spell.granted_by), `${name}: ${spell.name}`);
      if (!spell.known) assert.ok(!spell.ritual_casting, `${name}: ${spell.name}`);
    }
  }
});

test('the player’s own spells replace the generated ones', () => {
  const base = { class: 'Wizard', race: 'Human', seed: 'p' };
  const chosen = { known: ['Light', 'Shield', 'Sleep'], prepared: ['Sleep'] };
  const none = createCharacter({ ...base, spells: 'none', ...chosen })['Spell List'];
  assert.deepEqual(names(none, (spell) => spell.known), ['Light', 'Shield', 'Sleep']);
  assert.deepEqual(names(none, (spell) => spell.prepared), ['Light', 'Sleep']);

  // Marking exactly what was generated changes nothing.
  const random = createCharacter(base)['Spell List'];
  const known = names(random);
  const prepared = names(random, (spell) => spell.level > 0 && spell.prepared);
  assert.deepEqual(createCharacter({ ...base, known, prepared })['Spell List'], random);
  // Dropping a cantrip offers the rest of the cantrips, but no more levelled spells.
  const fewer = createCharacter({ ...base, known: known.slice(1), prepared })['Spell List'];
  assert.equal(count(fewer, (spell) => spell.level === 0), count(library, (spell) => spell.level === 0 && spell.classes.includes('Wizard')));
  assert.equal(count(fewer, (spell) => spell.level === 1), 6);

  const wrong = [
    { known: ['Cure Wounds'] }, { known: ['Fireball'] }, { known: ['Nope'] }, { known: ['Light', 'Light'] },
    { known: ['Light', 'Mending', 'Message', 'Friends'] }, { known: ['Shield'], prepared: ['Sleep'] },
    { class: 'Sorcerer', prepared: ['Shield'] }, { class: 'Cleric', known: ['Bane'] },
    { class: 'Cleric', subclass: 'Life', prepared: ['Bless'] }, { class: 'Fighter', known: [] },
    { race: 'Tiefling', class: 'Cleric', known: ['Thaumaturgy'] }, { spells: 'best' },
  ];
  for (const options of wrong) assert.throws(() => createCharacter({ ...base, ...options }), OptionError, JSON.stringify(options));

  const read = readOptions({ known: 'Light,Shield', prepared: 'none' });
  assert.deepEqual(read, { known: ['Light', 'Shield'], prepared: [] });
  assert.throws(() => readOptions({ known: 'x'.repeat(1501) }), OptionError);
});

test('spell list API', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const get = async (query) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/generateSpellList?${query}`);
    return { status: res.status, body: await res.json() };
  };

  const { status, body } = await get('class=Cleric&level=3&modifier=-1&seed=x');
  assert.equal(status, 200);
  assert.deepEqual([body.data.class, body.data.level, body.data.modifier], ['Cleric', 3, -1]);
  assert.deepEqual(body.data.slots, { 1: 4, 2: 2 });
  assert.equal(count(body.data.spells, (spell) => spell.prepared), 3 + 2);
  assert.deepEqual((await get('class=Cleric&level=3&modifier=-1&seed=x')).body, body);
  assert.notDeepEqual((await get('class=Cleric&level=3&modifier=-1&seed=y')).body.data.spells, body.data.spells);
  assert.ok((await get('class=Bard&level=1&modifier=3')).body.data.seed);
  const light = (await get('class=Cleric&subclass=Light&level=5&modifier=3')).body.data;
  assert.ok(light.spells.some((spell) => spell.name === 'Fireball' && spell.prepared));
  assert.deepEqual((await get('class=Paladin&level=1&modifier=3')).body.data.spells, []);

  for (const query of [
    '', 'class=Warlock&subclass=Life&level=1&modifier=1', 'class=Wizard', 'class=Wizard&level=1', 'class=Robot&level=1&modifier=1', 'class=Fighter&level=1&modifier=1',
    'class=__proto__&level=1&modifier=1', 'class=Wizard&level=0&modifier=1', 'class=Wizard&level=21&modifier=1',
    'class=Wizard&level=1.5&modifier=1', 'class=Wizard&level=1&modifier=11', 'class=Wizard&level=1&modifier=x',
    'class=Wizard&class=Bard&level=1&modifier=1', `class=Wizard&level=1&modifier=1&seed=${'x'.repeat(65)}`,
  ]) {
    const bad = await get(query);
    assert.equal(bad.status, 400, query);
    assert.ok(bad.body.error, query);
  }
});
