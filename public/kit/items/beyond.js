// Magic items that have a price in prices.js, but aren't in the open rules. These are short summaries in original wording, so check the book for the full rules.
// Do not paste in text from the Dungeon Master's Guide.
const item = (name, kind, rarity, text, details = {}) => ({ name, kind, rarity, ...details, text, summary: true });
const attuned = { attunement: true };

const instrument = (name, rarity, spells) => item(`Instrument of the Bards (${name})`, 'Wondrous item', rarity,
  `Play it to cast Fly, Invisibility, Levitate or Protection from Evil and Good, or this one's own spells: ${spells}. Each works once a day. Charming somebody with a spell cast through it gives them disadvantage on the save. Anybody who plays it without being attuned may take psychic damage.`,
  { family: 'Instrument of the Bards', attunement: 'a bard' });
const pactRod = (bonus, rarity) => item(`Rod of the Pact Keeper, +${bonus}`, 'Rod', rarity, `+${bonus} to spell attacks and to the save DC of warlock spells. Once a day it gives back one warlock spell slot.`, { family: 'Rod of the Pact Keeper', attunement: 'a warlock' });

export default [
  item('Alchemy Jug', 'Wondrous item', 'Uncommon', 'Once a day, name a liquid from its list and pour it out. It has everything from water, beer and mayonnaise to small amounts of acid and poison.'),
  item('Cap of Water Breathing', 'Wondrous item', 'Uncommon', 'Speak its command word underwater for a bubble of air around your head.'),
  item('Cloak of Invisibility', 'Wondrous item', 'Legendary', 'Pull up the hood to turn invisible, along with everything you carry. It lasts up to 2 hours in all, and wins that time back slowly while you don\'t use it.', attuned),
  item('Driftglobe', 'Wondrous item', 'Uncommon', 'A glass ball that glows like the Light spell, or like Daylight once a day. On command it floats and follows you.'),
  item('Efreeti Chain', 'Armour', 'Legendary', '+3 to AC and immunity to fire. You speak Primordial, and can walk on molten rock as if it were solid ground.', { ...attuned, madeFrom: 'chain mail', base: 'Chain Mail' }),
  item('Elixir of Health', 'Potion', 'Rare', 'Cures any disease, and ends being blinded, deafened, paralysed or poisoned.'),
  item('Gloves of Thievery', 'Wondrous item', 'Uncommon', 'They can\'t be seen while you wear them, and give +5 to Sleight of Hand and to picking locks.'),
  instrument('Anstruth Harp', 'Very rare', 'Control Weather, Cure Wounds at 5th level and Wall of Thorns'),
  instrument('Canaith Mandolin', 'Rare', 'Cure Wounds at 3rd level, Dispel Magic and Protection from Energy against lightning'),
  instrument('Cli Lyre', 'Rare', 'Stone Shape, Wall of Fire and Wind Wall'),
  instrument('Doss Lute', 'Uncommon', 'Animal Friendship, Protection from Energy against fire and Protection from Poison'),
  instrument('Fochlucan Bandore', 'Uncommon', 'Entangle, Faerie Fire, Shillelagh and Speak with Animals'),
  instrument('Mac-Fuirmidh Cittern', 'Uncommon', 'Barkskin, Cure Wounds and Fog Cloud'),
  instrument('Ollamh Harp', 'Legendary', 'Confusion, Control Weather and Fire Storm'),
  item('Mariner\'s Armour', 'Armour', 'Uncommon', 'Swim as fast as you walk. If you are at 0 hit points underwater, it lifts you towards the surface.', { madeFrom: 'light, medium, or heavy' }),
  item('Potion of Fire Breath', 'Potion', 'Uncommon', 'For an hour, breathe fire at somebody within 30 feet as a bonus action, up to three times: 4d6 fire damage, or half with a DC 13 Dexterity save.'),
  item('Potion of Invulnerability', 'Potion', 'Rare', 'Resistance to all damage for a minute.'),
  item('Potion of Longevity', 'Potion', 'Very rare', 'Grow 1d6 + 6 years younger. Each one after the first has a growing chance of making you older instead.'),
  item('Potion of Vitality', 'Potion', 'Very rare', 'Ends exhaustion, disease and poison. For the next 24 hours, Hit Dice give back as much as they can.'),
  pactRod(1, 'Uncommon'), pactRod(2, 'Rare'), pactRod(3, 'Very rare'),
  item('Saddle of the Cavalier', 'Wondrous item', 'Uncommon', 'Nobody can knock you off your mount while you are conscious, and attacks against the mount have disadvantage.'),
  item('Scroll of Protection', 'Scroll', 'Rare', 'Read it for a barrier that moves with you for 5 minutes and keeps out one kind of creature, such as fiends or undead.'),
  item('Sending Stones', 'Wondrous item', 'Uncommon', 'A pair of stones. Once a day, whoever holds one can cast Sending to whoever holds the other.'),
  item('Sentinel Shield', 'Armour', 'Uncommon', 'Advantage on initiative and on Perception checks.', { madeFrom: 'shield', base: 'Shield' }),
  item('Staff of the Adder', 'Staff', 'Uncommon', 'The head turns into a living snake for a minute. Its bite adds 3d6 poison damage unless the target makes a DC 15 Constitution save.', { attunement: 'a cleric, druid, or warlock' }),
  item('Sword of Answering', 'Weapon', 'Legendary', 'A +3 longsword. When somebody within reach hurts you, strike back as a reaction with advantage, past any resistance or immunity. There is one for each alignment.', { attunement: 'a creature with the same alignment as the sword', madeFrom: 'longsword', base: 'Longsword' }),
  item('Tentacle Rod', 'Rod', 'Rare', 'Three tentacles attack somebody within 15 feet. If all three hit, a failed DC 15 Constitution save leaves the target slowed for a minute.', attuned),
  item('Weapon of Warning', 'Weapon', 'Uncommon', 'Advantage on initiative. It wakes you and your companions at the first sign of danger, and none of you nearby can be surprised.', { ...attuned, madeFrom: 'any' }),
];
