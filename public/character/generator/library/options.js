// Lists that features gained after level 1 choose from, by the name in advancement.js.
//
// Rules text is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html) where it covers
// the entry. Everything else is original. Each description follows its name in a list, so it
// starts in lower case and has no full stop at the end.
//
// `level` is the lowest level that can choose an entry. `needs` is anything else it asks
// for: it is given what the character has, and the level the choice is made at. `skills`
// are gained by choosing it.

const hasBlast = (known, level) => known.cantripsAt(level).includes('Eldritch Blast');
const hasBoon = (boon) => (known, level) => level >= 3 && known.boon === boon;

const pools = {
  metamagic: {
    choice: 'metamagic',
    label: 'Option',
    options: [
      { name: 'Careful Spell', description: 'spend 1 point when others must save against your spell, and as many as your Charisma modifier succeed automatically' },
      { name: 'Distant Spell', description: 'spend 1 point to double a spell\'s range, or give a touch spell a range of 30 feet' },
      { name: 'Empowered Spell', description: 'spend 1 point to reroll as many damage dice as your Charisma modifier, even with another option' },
      { name: 'Extended Spell', description: 'spend 1 point to double a duration of 1 minute or longer, up to 24 hours' },
      { name: 'Heightened Spell', description: 'spend 3 points to give one target disadvantage on its first save against the spell' },
      { name: 'Quickened Spell', description: 'spend 2 points to cast a 1-action spell as a bonus action' },
      { name: 'Subtle Spell', description: 'spend 1 point to cast without spoken words or gestures' },
      { name: 'Twinned Spell', description: 'spend points equal to the spell\'s level (1 for a cantrip) to aim a spell that targets only one creature at a second as well' },
    ],
  },
  invocations: {
    choice: 'invocation',
    label: 'Invocation',
    options: [
      { name: 'Agonising Blast', needs: hasBlast, description: 'add your Charisma modifier to the damage of each eldritch blast that hits' },
      { name: 'Armour Of Shadows', description: 'cast mage armour on yourself at will' },
      { name: 'Ascendant Step', level: 9, description: 'cast levitate on yourself at will' },
      { name: 'Beast Speech', description: 'cast speak with animals at will' },
      { name: 'Beguiling Influence', skills: ['Deception', 'Persuasion'], description: 'you are proficient in Deception and Persuasion, already included on this sheet' },
      { name: 'Bewitching Whispers', level: 7, description: 'cast compulsion once between long rests, using a slot' },
      { name: 'Book Of Ancient Secrets', needs: hasBoon('Pact Of The Tome'), description: 'write rituals in your Book Of Shadows, starting with two of 1st level, and cast them as rituals' },
      { name: 'Chains Of Carceri', level: 15, needs: hasBoon('Pact Of The Chain'), description: 'cast hold monster at will on celestials, fiends and elementals, once between long rests for each creature' },
      { name: 'Devil\'s Sight', description: 'see normally in darkness, both magical and nonmagical, for 120 feet' },
      { name: 'Dreadful Word', level: 7, description: 'cast confusion once between long rests, using a slot' },
      { name: 'Eldritch Sight', description: 'cast detect magic at will' },
      { name: 'Eldritch Spear', needs: hasBlast, description: 'eldritch blast has a range of 300 feet' },
      { name: 'Eyes Of The Rune Keeper', description: 'read all writing' },
      { name: 'Fiendish Vigour', description: 'cast false life on yourself at will, as a 1st-level spell' },
      { name: 'Gaze Of Two Minds', description: 'touch a willing humanoid as an action to use its senses until the end of your next turn, and keep doing so with further actions' },
      { name: 'Lifedrinker', level: 12, needs: hasBoon('Pact Of The Blade'), description: 'your pact weapon deals extra necrotic damage equal to your Charisma modifier (minimum of 1)' },
      { name: 'Mask Of Many Faces', description: 'cast disguise self at will' },
      { name: 'Master Of Myriad Forms', level: 15, description: 'cast alter self at will' },
      { name: 'Minions Of Chaos', level: 9, description: 'cast conjure elemental once between long rests, using a slot' },
      { name: 'Mire The Mind', level: 5, description: 'cast slow once between long rests, using a slot' },
      { name: 'Misty Visions', description: 'cast silent image at will' },
      { name: 'One With Shadows', level: 5, description: 'in dim light or darkness, use your action to turn invisible until you move, act or react' },
      { name: 'Otherworldly Leap', level: 9, description: 'cast jump on yourself at will' },
      { name: 'Repelling Blast', needs: hasBlast, description: 'eldritch blast can push a creature it hits 10 feet away' },
      { name: 'Sculptor Of Flesh', level: 7, description: 'cast polymorph once between long rests, using a slot' },
      { name: 'Sign Of Ill Omen', level: 5, description: 'cast bestow curse once between long rests, using a slot' },
      { name: 'Thief Of Five Fates', description: 'cast bane once between long rests, using a slot' },
      { name: 'Thirsting Blade', level: 5, needs: hasBoon('Pact Of The Blade'), description: 'attack twice with your pact weapon when you take the Attack action' },
      { name: 'Visions Of Distant Realms', level: 15, description: 'cast arcane eye at will' },
      { name: 'Voice Of The Chain Master', needs: hasBoon('Pact Of The Chain'), description: 'speak and sense through your familiar anywhere on the same plane' },
      { name: 'Whispers Of The Grave', level: 9, description: 'cast speak with dead at will' },
      { name: 'Witch Sight', level: 15, description: 'see the true form of any shapechanger or disguised creature within 30 feet' },
    ],
  },
  infusions: {
    choice: 'infusion',
    label: 'Infusion',
    options: [
      { name: 'Arcane Propulsion Armour', level: 14, description: 'armour that adds 5 feet to speed and has gauntlets that can be fired as magic weapons for 1d8 force damage' },
      { name: 'Armour Of Magical Strength', description: 'armour with 6 charges, spent to add your Intelligence modifier to a Strength check or save, or to avoid being knocked prone' },
      { name: 'Boots Of The Winding Path', level: 6, description: 'boots that teleport the wearer 15 feet, as a bonus action, to a space they were in earlier that turn' },
      { name: 'Enhanced Arcane Focus', description: 'a focus that adds 1 to spell attack rolls (2 from level 10) and ignores half cover' },
      { name: 'Enhanced Defence', description: 'armour or a shield that adds 1 to AC, or 2 from level 10' },
      { name: 'Enhanced Weapon', description: 'a weapon that adds 1 to its attack and damage rolls, or 2 from level 10' },
      { name: 'Helm Of Awareness', level: 10, description: 'a helmet that gives advantage on initiative and stops its wearer being surprised' },
      { name: 'Homunculus Servant', description: 'a gem that becomes the heart of a tiny construct, which obeys you' },
      { name: 'Mind Sharpener', description: 'armour or robes with 4 charges, each spent to keep concentration after a failed save' },
      { name: 'Radiant Weapon', level: 6, description: 'a glowing weapon that adds 1 to its attack and damage rolls, and can blind an attacker' },
      { name: 'Repeating Shot', description: 'a ranged weapon that adds 1 to its attack and damage rolls and makes its own ammunition' },
      { name: 'Repulsion Shield', level: 6, description: 'a shield that adds 1 to AC and can push an attacker 15 feet away' },
      { name: 'Resistant Armour', level: 6, description: 'armour that gives resistance to one damage type, picked when you infuse it' },
      { name: 'Returning Weapon', description: 'a thrown weapon that adds 1 to its attack and damage rolls and flies back to the hand' },
      { name: 'Spell-Refuelling Ring', level: 6, description: 'a ring that restores one spell slot of up to 3rd level each day' },
    ],
  },
  huntersPrey: {
    choice: 'hunters_prey',
    label: 'Technique',
    options: [
      { name: 'Colossus Slayer', description: 'once per turn, your weapon deals an extra 1d8 damage to a creature that is below its hit point maximum' },
      { name: 'Giant Killer', description: 'when a Large or larger creature within 5 feet attacks you, you can use your reaction to attack it straight after' },
      { name: 'Horde Breaker', description: 'once on each of your turns, you can make another attack with the same weapon against a different creature within 5 feet of the first' },
    ],
  },
  defensiveTactics: {
    choice: 'defensive_tactics',
    label: 'Tactic',
    options: [
      { name: 'Escape The Horde', description: 'opportunity attacks against you have disadvantage' },
      { name: 'Multiattack Defence', description: 'when a creature hits you, you gain a +4 bonus to AC against its other attacks that turn' },
      { name: 'Steel Will', description: 'you have advantage on saving throws against being frightened' },
    ],
  },
  multiattack: {
    choice: 'multiattack',
    label: 'Attack',
    options: [
      { name: 'Volley', description: 'as an action, make a ranged attack against every creature within 10 feet of a point in range, with ammunition for each' },
      { name: 'Whirlwind Attack', description: 'as an action, make a melee attack against every creature within 5 feet of you' },
    ],
  },
  huntersDefence: {
    choice: 'hunters_defence',
    label: 'Defence',
    options: [
      { name: 'Evasion', description: 'when a Dexterity save would halve damage, you take none if you succeed and half if you fail' },
      { name: 'Stand Against The Tide', description: 'when a melee attack misses you, you can use your reaction to turn it on another creature' },
      { name: 'Uncanny Dodge', description: 'when an attacker you can see hits you, you can use your reaction to halve the damage' },
    ],
  },
};

const boons = {
  'Pact Of The Blade': 'You can use your action to create a pact weapon in your empty hand, in any melee form you like. You are proficient with it, and it counts as magical.',
  'Pact Of The Chain': 'You can cast find familiar as a ritual, and your familiar can also be an imp, pseudodragon, quasit or sprite. When you attack, you can give up one of your attacks to let it attack with its reaction.',
  'Pact Of The Tome': 'Your patron gives you a Book Of Shadows with three cantrips from any class. While you carry it, you can cast them at will. They are included in your spell list.',
};

export { pools, boons };
