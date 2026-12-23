// The best spells of each level for the 'optimal' choice after level 1, whichever classes
// get them. The highest level a character can cast comes first.
export const strongSpells = [
  // level 1, for paladins and rangers, whose first spells come later
  'Absorb Elements', 'Bless', 'Cure Wounds', 'Divine Favour', 'Ensnaring Strike', 'Goodberry', "Hunter's Mark", 'Shield of Faith',
  // level 2
  'Aid', 'Blindness/Deafness', 'Find Steed', 'Hold Person', 'Invisibility', 'Lesser Restoration', 'Mirror Image', 'Misty Step',
  'Moonbeam', 'Pass without Trace', 'Scorching Ray', 'Spike Growth', 'Spiritual Weapon', 'Suggestion', 'Web',
  // level 3
  "Aura of Vitality", 'Call Lightning', 'Conjure Animals', 'Counterspell', 'Dispel Magic', 'Fireball', 'Fly', 'Haste',
  'Hypnotic Pattern', 'Mass Healing Word', 'Revivify', 'Spirit Guardians',
  // level 4
  'Banishment', 'Death Ward', 'Dimension Door', 'Freedom of Movement', 'Greater Invisibility', 'Guardian of Nature', 'Polymorph', 'Wall of Fire',
  // level 5
  'Animate Objects', 'Cone of Cold', 'Flame Strike', 'Greater Restoration', 'Hold Monster', 'Mass Cure Wounds', 'Synaptic Static', 'Wall of Force',
  // level 6
  'Chain Lightning', 'Disintegrate', 'Heal', "Heroes' Feast", 'Mass Suggestion', 'Sunbeam', 'Transport via Plants',
  // level 7
  'Fire Storm', 'Forcecage', 'Plane Shift', 'Regenerate', 'Teleport',
  // level 8
  'Dominate Monster', 'Feeblemind', 'Holy Aura', 'Sunburst',
  // level 9
  'Foresight', 'Mass Heal', 'Meteor Swarm', 'Power Word Kill', 'Shapechange', 'Wish',
];

// What a class wants most at level 1, for the 'optimal' spell choice. Those under `core`
// are always taken, in order, as far as the numbers go. The rest come at random from `good`.
// The first is always a cantrip that deals damage at range.
export default {
  Artificer: {
    core: ['Fire Bolt', 'Cure Wounds', 'Faerie Fire'],
    good: ['Guidance', 'Mending', 'Mage Hand', 'Absorb Elements', 'Catapult', 'Grease', 'Sanctuary', "Tasha's Caustic Brew"],
  },
  Bard: {
    core: ['Vicious Mockery', 'Healing Word', 'Dissonant Whispers'],
    good: [
      'Mage Hand', 'Minor Illusion', 'Prestidigitation',
      'Charm Person', 'Faerie Fire', 'Heroism', 'Sleep', "Tasha's Hideous Laughter", 'Thunderwave',
    ],
  },
  Cleric: {
    core: ['Sacred Flame', 'Guidance', 'Cure Wounds', 'Bless', 'Guiding Bolt'],
    good: [
      'Light', 'Spare the Dying', 'Thaumaturgy', 'Toll the Dead',
      'Command', 'Healing Word', 'Inflict Wounds', 'Sanctuary', 'Shield of Faith',
    ],
  },
  Druid: {
    core: ['Produce Flame', 'Entangle', 'Goodberry'],
    good: [
      'Druidcraft', 'Guidance', 'Shillelagh', 'Thorn Whip',
      'Absorb Elements', 'Cure Wounds', 'Faerie Fire', 'Healing Word', 'Speak with Animals', 'Thunderwave',
    ],
  },
  Sorcerer: {
    core: ['Fire Bolt', 'Chaos Bolt'],
    good: [
      'Light', 'Mage Hand', 'Mind Sliver', 'Minor Illusion', 'Prestidigitation', 'Ray of Frost', 'Shocking Grasp',
      'Absorb Elements', 'Magic Missile', 'Shield', 'Sleep',
    ],
  },
  Warlock: {
    core: ['Eldritch Blast', 'Hex'],
    good: [
      'Chill Touch', 'Mage Hand', 'Minor Illusion', 'Prestidigitation',
      'Armour of Agathys', 'Arms of Hadar', 'Hellish Rebuke',
    ],
  },
  Wizard: {
    core: ['Fire Bolt', 'Mage Armour', 'Shield', 'Magic Missile', 'Find Familiar'],
    good: [
      'Light', 'Mage Hand', 'Minor Illusion', 'Prestidigitation', 'Ray of Frost',
      'Absorb Elements', 'Burning Hands', 'Detect Magic', 'Identify', 'Sleep', 'Thunderwave',
    ],
  },
};
