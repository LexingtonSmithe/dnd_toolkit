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
