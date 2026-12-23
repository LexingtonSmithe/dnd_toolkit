// The Chef's recipes, which work as 1st-level spells that only a Chef can learn.
//
// The rules follow the homebrew Chef class on D&D Wiki (credited in index.html), in words
// original to this site.
//
// They are kept out of spells.js, which is only official spells, so that nothing else that
// picks from every spell can come up with one. Recipes improve at levels 5, 11 and 17, so
// `description` is a function of the character's level, and so is each entry in `recipeShorthand`,
// which is what spellshorthand.js has for other spells: the effect, then who or what it affects.

const STEPS = [1, 5, 11, 17];
// The entry from four that applies at a level.
const at = (level, values) => values[STEPS.filter((from) => level >= from).length - 1];
// The sentences gained by a level, from [level, sentence] pairs.
const gained = (level, sentences) => sentences.filter(([from]) => level >= from).map(([, sentence]) => ` ${sentence}`).join('');

const recipeShorthand = {};

function recipe(name, duration, material, description, shorthand) {
  recipeShorthand[name] = shorthand;
  return {
    name,
    source: 'D&D Wiki',
    level: 1,
    school: 'Recipe',
    casting_time: '1 bonus action',
    ritual: false,
    range: 'Self or 5 feet',
    components: ['M'],
    material,
    duration,
    concentration: false,
    classes: ['Chef'],
    description,
  };
}

// Six recipes each help with one ability, and with its saving throws from level 17.
const abilityBonus = (ability) => `The eater adds the chef's Wisdom modifier to ${ability} checks.`;
const saveBonus = (ability) => `They add the chef's Wisdom modifier to ${ability} saving throws too.`;

const recipes = [
  recipe('Black Pepper Jerky', '1 hour', 'Dried meat and peppercorns', (level) => `As an action, the eater can swap places with a willing creature within ${at(level, [15, 30, 45, 60])} feet by teleporting. The other creature must be the chef, or have eaten this chef's jerky too.`,
    (level) => [`Swap places with an ally within ${at(level, [15, 30, 45, 60])}ft`, '1 creature']),
  recipe('Blazing Braised Gizzard', '1 minute', 'Poultry, stock and chilli powder', (level) => `The eater sweats heavily, leaving a pool in every space they move out of. A creature that enters a pool makes a Dexterity save or falls prone. If it succeeds, it can ignore the pools until its next turn starts.${gained(level, [
    [5, 'The pools are difficult terrain.'],
    [17, 'The eater ignores difficult terrain, and can\'t be grappled or restrained by nonmagical means.'],
  ])} Drinking a pint of water or milk ends the effect.${level >= 11 ? '' : ' If it lasts the full minute, the eater gains one level of exhaustion.'}`,
    () => ['Slippery trail, DEX save or fall prone', '1 creature']),
  recipe('Broiled Scorpion on a Stick', '1 hour', 'A scorpion and sweet spices', (level) => `${abilityBonus('Dexterity')}${gained(level, [
    [5, 'They gain a climbing speed equal to their walking speed.'],
    [11, 'They take no damage from a fall of up to 10 feet for each point of the chef\'s Wisdom modifier.'],
    [17, saveBonus('Dexterity')],
  ])}`, () => ['Add WIS mod to DEX checks', '1 creature']),
  recipe('Bull\'s Eye Soup', '1 round', 'A bull\'s eye and salty broth', (level) => `The eater adds ${at(level, ['', '1 + ', '2 + ', '3 + '])}the chef's Wisdom modifier to the next attack roll they make before the end of their next turn.`,
    (level) => [`Add WIS mod${at(level, ['', ' + 1', ' + 2', ' + 3'])} to the next attack roll`, '1 creature']),
  recipe('Creamy Milk Risotto', '1 minute', 'Rice, milk and fresh herbs', () => 'The eater adds the chef\'s Wisdom modifier to Constitution saving throws made to keep concentration.',
    () => ['Add WIS mod to concentration saves', '1 creature']),
  recipe('Croque Madame', '8 hours', 'Bread, ham, cheese and an egg', (level) => `The eater adds the chef's Wisdom modifier to their AC. This can't raise it above ${at(level, [16, 17, 18, 19])}.`,
    (level) => [`Add WIS mod to AC, up to ${at(level, [16, 17, 18, 19])}`, '1 creature']),
  recipe('Devilled Sausage', 'Instantaneous', 'Sausage, garlic, onion and apple', (level) => `The eater can try to regain one expended spell slot, no higher than level ${at(level, [1, 2, 3, 4])}. A warlock's Pact Magic slot can be any level. They must succeed on a Constitution check with a DC of 10 + the slot's level.`,
    (level) => [`Regain a level ${at(level, ['1', '1-2', '1-3', '1-4'])} slot on a CON check`, '1 creature']),
  recipe('Fireball Truffle', '1 minute', 'Chocolate, cayenne and popping candy', (level) => `The eater gives off intense heat in a 5-foot radius. Any creature that ends its turn there makes a Constitution save, taking ${at(level, [1, 2, 3, 4])}d4 + the chef's Wisdom modifier fire damage, or half as much if it succeeds.`,
    (level) => [`${at(level, [1, 2, 3, 4])}d4{mod} fire each turn, CON save halves`, '5ft radius']),
  recipe('Garden Curry', '8 hours', 'Fruit, vegetables and mild spices', (level) => `The eater can speak by telepathy with the chef, and with anyone else who has eaten this chef's curry, while they are within ${at(level, [30, 60, 90, 120])} feet.`,
    (level) => [`Telepathy with other eaters within ${at(level, [30, 60, 90, 120])}ft`, '1 creature']),
  recipe('Herb Grilled Slider', '1 hour', 'Beef mince and four herbs', (level) => `${abilityBonus('Constitution')}${gained(level, [
    [5, 'Their hit point maximum can\'t be reduced, and any reduction they already have is suspended.'],
    [11, 'They are immune to exhaustion, and any they already have is suspended.'],
    [17, saveBonus('Constitution')],
  ])}`, () => ['Add WIS mod to CON checks', '1 creature']),
  recipe('Ipecace', '1 round', 'Mud cake and syrup of ipecac', (level) => `Before the end of their next turn, the eater can use an action to vomit at a creature within 30 feet, using the chef's spell attack bonus. A hit deals 1d6 bludgeoning damage. Hit or miss, the target and each creature within 5 feet of it make a Dexterity save or take ${at(level, [1, 2, 3, 4])}d6 + the chef's Wisdom modifier acid damage. An eater who doesn't do this in time has to on the turn after, hitting themselves and failing the save.`,
    (level) => [`${at(level, [1, 2, 3, 4])}d6{mod} acid, DEX save avoids`, '5ft radius']),
  recipe('Lasagne El Forno', '1 hour', 'Pasta, ricotta, onion and beef', (level) => `${abilityBonus('Wisdom')}${gained(level, [
    [5, 'The eater has darkvision out to 60 feet.'],
    [11, 'They can take the Search action as a bonus action.'],
    [17, 'The bonus also applies to Wisdom saving throws.'],
  ])}`, () => ['Add WIS mod to WIS checks', '1 creature']),
  recipe('Memory Lane Pastry', '1 hour', 'Lemon pie crust, cream and berries', (level) => `${abilityBonus('Intelligence')}${gained(level, [
    [5, 'As an action, they can name a condition or damage type and learn whether a creature they can see resists it, is immune or is vulnerable.'],
    [11, 'They gain one skill or tool proficiency, or one language, of their choice.'],
    [17, saveBonus('Intelligence')],
  ])}`, () => ['Add WIS mod to INT checks', '1 creature']),
  recipe('Oak Smoked Schnitzel', 'Instantaneous', 'Crumbed veal smoked in oak', (level) => `The eater can spend Hit Dice at once to regain hit points, as if finishing a short rest.${gained(level, [
    [11, 'If the chef agrees, they can spend the chef\'s Hit Dice as well.'],
  ])}${level >= 17
    ? ' They can use the chef\'s Wisdom modifier in place of their Constitution modifier for each die.'
    : gained(level, [[5, 'They add the chef\'s Wisdom modifier to the total.']])}`,
    () => ['Spend Hit Dice to heal straight away', '1 creature']),
  recipe('Orange Cake', 'Instantaneous', 'Sponge, orange zest and icing', (level) => `The eater regains ${at(level, [1, 2, 3, 4])}d6 + the chef's Wisdom modifier hit points.`,
    (level) => [`${at(level, [1, 2, 3, 4])}d6{mod} healing`, '1 creature']),
  recipe('Pan Fried Skewer', '1 minute', 'Mixed meats and vegetables', (level) => `Once, when the eater rolls damage, they can add ${at(level, ['', '1d4 + ', '2d4 + ', '3d4 + '])}the chef's Wisdom modifier to it. The extra damage is the same type, and ends the effect.`,
    (level) => [level < 5 ? 'Add WIS mod to one damage roll' : `Add ${at(level, [0, 1, 2, 3])}d4{mod} to one damage roll`, '1 creature']),
  recipe('Red Velvet Cupcake', 'Instantaneous', 'Cocoa and plenty of sugar', (level) => `The eater can at once repeat the saving throw against one effect that has them ${at(level, [
    'charmed or frightened', 'charmed, frightened or poisoned', 'charmed, frightened, poisoned or stunned', 'charmed, frightened, poisoned, stunned, blinded or deafened',
  ])}, adding the chef's Wisdom modifier to the roll.`, () => ['Repeat a save against a condition, with WIS mod', '1 creature']),
  recipe('Salmon Teriyaki', '1 minute', 'Salmon, soy, ginger and maple', (level) => `The eater's speed increases by ${at(level, [10, 15, 20, 25])} feet.`,
    (level) => [`Speed increases by ${at(level, [10, 15, 20, 25])}ft`, '1 creature']),
  recipe('Seasoned Sea Crab', '1 hour', 'Crab, ginger, coriander and garlic', (level) => `${abilityBonus('Charisma')}${gained(level, [
    [5, 'They are under the effect of a disguise self spell.'],
    [11, 'They are also under the effect of a tongues spell.'],
    [17, saveBonus('Charisma')],
  ])}`, () => ['Add WIS mod to CHA checks', '1 creature']),
  recipe('Sodium Rock Lobster', '1 round', 'Lobster tail and sodium rocks', (level) => `Before the end of their next turn, the eater can use an action to belch in a 15-foot cone. Each creature there makes a Constitution save or takes ${at(level, [1, 2, 3, 4])}d8 + the chef's Wisdom modifier poison damage. An eater who doesn't do this in time has to on the turn after, in a random direction.`,
    (level) => [`${at(level, [1, 2, 3, 4])}d8{mod} poison, CON save avoids`, '15ft cone']),
  recipe('Thick \'N\' Juicy Steak', '1 hour', 'Steak, rosemary and red peppercorns', (level) => `${abilityBonus('Strength')}${gained(level, [
    [5, 'They count as one size larger for what they can carry, push, drag or lift.'],
    [11, 'Their jump distance is doubled, and every 2 feet jumped costs only 1 foot of movement.'],
    [17, saveBonus('Strength')],
  ])}`, () => ['Add WIS mod to STR checks', '1 creature']),
  recipe('Veggie Medley Stew', '1 minute', 'Vegetables of every colour', (level) => `The eater has resistance to ${at(level, ['one damage type', 'two damage types', 'three damage types', 'three damage types'])} of their choice.${gained(level, [[17, 'They can choose immunity to one damage type instead.']])}`,
    (level) => [`Resist ${at(level, ['1 damage type', '2 damage types', '3 damage types', '3 damage types, or immune to 1'])}`, '1 creature']),
];

// How long the risotto lasts is the only duration that grows.
const RISOTTO = ['1 minute', '10 minutes', '1 hour', '8 hours'];
const recipeDuration = ({ name, duration }, level) => (name === 'Creamy Milk Risotto' ? at(level, RISOTTO) : duration);

// What to learn first when choosing optimally, like the entries in corespells.js.
const coreRecipes = {
  core: ['Orange Cake', 'Fireball Truffle', 'Croque Madame'],
  good: ['Bull\'s Eye Soup', 'Oak Smoked Schnitzel', 'Pan Fried Skewer', 'Sodium Rock Lobster', 'Veggie Medley Stew'],
};

export { recipeShorthand, recipeDuration, coreRecipes };
export default recipes;
