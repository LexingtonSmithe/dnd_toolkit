// What classes and subclasses gain after level 1 (2014 rules).
//
// Rules text is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html) where it covers
// the entry. Everything else is original.
//
// A description is text, or a function of { level } for a feature that keeps growing, so
// the sheet only says what applies now. `pool` names a list in options.js to choose from,
// with `at` giving the level each choice is made.

// The entry for the highest level reached, from pairs of [level, value].
const by = (level, steps) => steps.filter(([from]) => level >= from).at(-1)[1];

// Levels that raise ability scores or give a feat.
const improvementLevels = { Fighter: [4, 6, 8, 12, 14, 16, 19], Rogue: [4, 8, 10, 12, 16, 19] };
const improvementsFor = (className) => improvementLevels[className] ?? [4, 8, 12, 16, 19];

const extraAttack = { level: 5, name: 'Extra Attack', description: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' };
const evasion = { level: 7, name: 'Evasion', description: 'When an effect lets you make a Dexterity saving throw to take only half damage, you take no damage if you succeed, and only half if you fail.' };

const destroyUndead = ({ level }) => `When an undead fails its saving throw against your Turn Undead, it is destroyed at once if its challenge rating is ${by(level, [[5, '1/2'], [8, '1'], [11, '2'], [14, '3'], [17, '4']])} or lower.`;

const strike = (type) => ({
  level: 8,
  name: 'Divine Strike',
  description: ({ level }) => `Once on each of your turns when you hit a creature with a weapon attack, you can deal an extra ${level >= 14 ? 2 : 1}d8 ${type} damage.`,
});
const potentSpellcasting = { level: 8, name: 'Potent Spellcasting', description: 'You add your Wisdom modifier to the damage you deal with any cleric cantrip.' };

// How good a chef's treats are, and how many they make.
const proficiency = (level) => 1 + Math.ceil(level / 4);
const CHEF_SKILLS = ['Medicine', 'Nature', 'Perception', 'Performance', 'Sleight Of Hand', 'Survival'];

// A feature can also have `saves` and `skills` it makes the character proficient in.
const classFeatures = {
  Artificer: [
    { level: 2, name: 'Infuse Item', pool: 'infusions', at: [2, 2, 2, 2, 6, 6, 10, 10, 14, 14, 18, 18], description: ({ level }) => `After a long rest, you can turn nonmagical objects into magic items by touching them. Up to ${by(level, [[2, 'two'], [6, 'three'], [10, 'four'], [14, 'five'], [18, 'six']])} can be infused at once, each with a different infusion you know.` },
    { level: 3, name: 'The Right Tool For The Job', description: 'With thieves\' tools or artisan\'s tools in hand, you can spend an hour, such as during a rest, to make one set of artisan\'s tools from nothing. It vanishes when you make another.' },
    { level: 6, name: 'Tool Expertise', description: 'Your proficiency bonus is doubled for any ability check that uses a tool you are proficient with.' },
    { level: 7, name: 'Flash Of Genius', description: 'When you or a creature you can see within 30 feet makes an ability check or saving throw, you can use your reaction to add your Intelligence modifier to the roll.\nYou have as many uses as your Intelligence modifier (at least one), and they return after a long rest.' },
    { level: 10, name: 'Magic Item Adept', description: ({ level }) => `You can attune to up to ${by(level, [[10, 'four'], [14, 'five'], [18, 'six']])} magic items at once.\nYou craft common and uncommon magic items in a quarter of the usual time, for half the usual gold.` },
    { level: 11, name: 'Spell-Storing Item', description: 'After a long rest, you can store a 1st or 2nd-level artificer spell that takes 1 action to cast in a weapon or focus you touch. Whoever holds it can use an action to produce the spell with your spellcasting ability.\nIt can be used twice your Intelligence modifier times (at least twice).' },
    { level: 14, name: 'Magic Item Savant', description: 'You ignore any class, race, spell and level requirements on attuning to or using a magic item.' },
    { level: 20, name: 'Soul Of Artifice', description: 'You gain a +1 bonus to all saving throws for each magic item you are attuned to.\nWhen you are reduced to 0 hit points but not killed outright, you can use your reaction to end one of your infusions and drop to 1 hit point instead.' },
  ],
  Barbarian: [
    { level: 2, name: 'Reckless Attack', description: 'When you make your first attack on your turn, you can attack recklessly. You then have advantage on melee weapon attack rolls using Strength this turn, but attack rolls against you have advantage until your next turn.' },
    { level: 2, name: 'Danger Sense', description: 'You have advantage on Dexterity saving throws against effects you can see, such as traps and spells, unless you are blinded, deafened or incapacitated.' },
    extraAttack,
    { level: 5, name: 'Fast Movement', description: 'Your speed increases by 10 feet while you aren\'t wearing heavy armour. The speed on this sheet already includes it.' },
    { level: 7, name: 'Feral Instinct', description: 'You have advantage on initiative rolls.\nIf you are surprised at the start of combat, you can still act normally on your first turn if you enter your rage before doing anything else.' },
    { level: 9, name: 'Brutal Critical', description: ({ level }) => `You roll ${by(level, [[9, 'one additional weapon damage die'], [13, 'two additional weapon damage dice'], [17, 'three additional weapon damage dice']])} for the extra damage of a critical hit with a melee attack.` },
    { level: 11, name: 'Relentless Rage', description: 'If you drop to 0 hit points while raging and don\'t die outright, you can make a DC 10 Constitution saving throw to drop to 1 hit point instead.\nThe DC rises by 5 each time you use this, and returns to 10 after a short or long rest.' },
    { level: 15, name: 'Persistent Rage', description: 'Your rage only ends early if you fall unconscious or choose to end it.' },
    { level: 18, name: 'Indomitable Might', description: 'If your total for a Strength check is less than your Strength score, you can use the score instead.' },
    { level: 20, name: 'Primal Champion', description: 'Your Strength and Constitution scores increase by 4, to a maximum of 24. The scores on this sheet already include it.' },
  ],
  Bard: [
    { level: 2, name: 'Jack Of All Trades', description: 'You add half your proficiency bonus, rounded down, to any ability check that doesn\'t already include it.\nThe skills and initiative on this sheet already do.' },
    { level: 2, name: 'Song Of Rest', description: ({ level }) => `When you or friendly creatures who can hear you regain hit points by spending Hit Dice during a short rest, each regains an extra 1d${by(level, [[2, 6], [9, 8], [13, 10], [17, 12]])} hit points.` },
    { level: 3, name: 'Expertise', description: 'Your proficiency bonus is doubled for any ability check you make that uses one of the chosen skills.\nThe skills on this sheet already include it.' },
    { level: 5, name: 'Font Of Inspiration', description: 'You regain all your expended uses of Bardic Inspiration when you finish a short or long rest.' },
    { level: 6, name: 'Countercharm', description: 'As an action, you can perform until the end of your next turn. You and friendly creatures within 30 feet who can hear you have advantage on saving throws against being frightened or charmed.' },
    { level: 10, name: 'Magical Secrets', description: ({ level }) => `You have learned ${by(level, [[10, 'two'], [14, 'four'], [18, 'six']])} spells that can come from any class. They count as bard spells for you, and are included in your spells known.` },
    { level: 20, name: 'Superior Inspiration', description: 'When you roll initiative and have no uses of Bardic Inspiration left, you regain one use.' },
  ],
  Chef: [
    { level: 2, name: 'Gourmet Senses', description: 'You have advantage on Wisdom and Intelligence checks that rely on smell or taste.' },
    { level: 3, name: 'Healing Dish', description: ({ level }) => `You can cast goodberry without a slot, ${Math.floor(level / 2) === 1 ? 'once' : `${Math.floor(level / 2)} times`} between long rests. ${level >= 5 ? `Each of your berries restores ${by(level, [[5, 2], [10, 3], [15, 4], [20, 5]])} hit points instead of 1.` : 'It is included in your spell list.'}` },
    { level: 5, name: 'Practised Chef', description: ({ level }) => `You have the benefits of the Chef feat.\nDuring a short rest, you can cook for up to ${4 + proficiency(level)} creatures. Each that spends a Hit Die to regain hit points regains an extra 1d8.\nWith an hour's work, or during a long rest, you can bake ${level >= 8 ? 'treats, as described under Speedy Treats' : `${proficiency(level)} treats that last 8 hours. Eating one is a bonus action and gives ${proficiency(level)} temporary hit points`}.` },
    { level: 8, name: 'Speedy Treats', description: ({ level }) => `You make ${2 * proficiency(level)} treats at a time, and they never go off. Eating one is a bonus action and gives ${Math.floor(1.5 * proficiency(level))} temporary hit points.` },
    { level: 10, name: 'Fast Food', description: 'During a long rest, you can make extra recipes equal to half your Wisdom modifier, rounded down (at least one). They spoil 10 minutes after the rest ends.\nThe spell slots on this sheet leave these out.' },
    { level: 12, name: 'Well Fed Soldiers Will Win The War', description: 'While you are with your party, they travel twice as fast, finish long rests in half the time and can\'t be surprised.' },
    { level: 16, name: 'Enchanted Entrée', description: 'You can make up to three entrées between long rests. Whoever eats one:\n* Regains the use of one ability that returns after a short rest\n* Regains one spell slot of 5th level or lower\n* Adds 2 to one ability score of their choice for 5 minutes' },
    { level: 20, name: 'Master Chef', skills: CHEF_SKILLS, description: 'Once a day during a short rest, you can replace as many recipes eaten since your last long rest as your Wisdom modifier.\nYou are proficient in every skill a chef can choose, which are already included on this sheet.' },
  ],
  Cleric: [
    { level: 2, name: 'Channel Divinity', description: ({ level }) => `You can channel divine energy to fuel magical effects: Turn Undead, and one from your domain.\nYou can do this ${by(level, [[2, 'once'], [6, 'twice'], [18, 'three times']])} between rests. You regain expended uses after a short or long rest.` },
    { level: 2, name: 'Channel Divinity: Turn Undead', description: 'As an action, you present your holy symbol. Each undead within 30 feet that can see or hear you must make a Wisdom saving throw or be turned for 1 minute, or until it takes any damage.\nA turned creature must spend its turns moving as far from you as it can, and can\'t take reactions.' },
    { level: 5, name: 'Destroy Undead', description: destroyUndead },
    { level: 10, name: 'Divine Intervention', description: ({ level }) => (level >= 20
      ? 'As an action, you can call on your deity to intervene, and it always works. The DM chooses what form the help takes.\nYou then can\'t use this again for 7 days.'
      : `As an action, you can call on your deity to intervene. Roll percentile dice: if the result is ${level} or lower, your deity helps. The DM chooses what form the help takes.\nIf it works, you can't use this again for 7 days. Otherwise, you can try again after a long rest.`) },
  ],
  Druid: [
    { level: 2, name: 'Wild Shape', description: ({ level }) => `As an action${level >= 20 ? '' : ', twice between rests'}, you can magically take the shape of a beast you have seen before, with a challenge rating of ${by(level, [[2, '1/4 or lower and no flying or swimming speed'], [4, '1/2 or lower and no flying speed'], [8, '1 or lower']])}.\nYou can stay in that shape for ${Math.floor(level / 2) === 1 ? '1 hour' : `${Math.floor(level / 2)} hours`}, and return to your own as a bonus action or by dropping to 0 hit points.\nYou use the beast's statistics, but keep your mind, personality and proficiencies.${level >= 18 ? '' : ' You can\'t cast spells in beast shape.'}` },
    { level: 18, name: 'Timeless Body', description: 'For every 10 years that pass, your body ages only 1 year.' },
    { level: 18, name: 'Beast Spells', description: 'You can cast many of your druid spells while in beast shape, performing their spoken words and gestures. You can\'t provide material components.' },
    { level: 20, name: 'Archdruid', description: 'You can use your Wild Shape as often as you like.\nYou can ignore the spoken words and gestures of your druid spells, and any material components that have no cost and aren\'t consumed.' },
  ],
  Fighter: [
    { level: 2, name: 'Action Surge', description: ({ level }) => `On your turn, you can take one additional action.\n${level >= 17 ? 'You can do this twice, but only once on the same turn, before' : 'Once you do this,'} you must finish a short or long rest ${level >= 17 ? 'to do it' : 'before you can do it'} again.` },
    { level: 5, name: 'Extra Attack', description: ({ level }) => `You can attack ${by(level, [[5, 'twice'], [11, 'three times'], [20, 'four times']])}, instead of once, whenever you take the Attack action on your turn.` },
    { level: 9, name: 'Indomitable', description: ({ level }) => `You can reroll a saving throw that you fail, and must use the new roll.\nYou can use this ${by(level, [[9, 'once'], [13, 'twice'], [17, 'three times']])} between long rests.` },
  ],
  Monk: [
    { level: 2, name: 'Ki', description: ({ level }) => `You have ${level} ki points to spend. They return after a short or long rest that includes 30 minutes of meditation. Your ki save DC is 8 + your proficiency bonus + your Wisdom modifier.\nYou can spend 1 ki point on any of these:\n* Flurry Of Blows: after you take the Attack action, make two unarmed strikes as a bonus action\n* Patient Defence: take the Dodge action as a bonus action\n* Step Of The Wind: take the Disengage or Dash action as a bonus action, and double your jump distance for the turn` },
    { level: 2, name: 'Unarmoured Movement', description: ({ level }) => `Your speed increases by ${by(level, [[2, 10], [6, 15], [10, 20], [14, 25], [18, 30]])} feet while you aren't wearing armour or using a shield. The speed on this sheet already includes it.${level >= 9 ? '\nOn your turn, you can move along walls and across liquids without falling.' : ''}` },
    { level: 3, name: 'Deflect Missiles', description: ({ level }) => `When you are hit by a ranged weapon attack, you can use your reaction to reduce the damage by 1d10 + your Dexterity modifier + ${level}.\nIf that reduces it to 0 and you have a free hand, you can catch the missile. You can then spend 1 ki point to throw it back as a monk weapon, with a range of 20/60 feet.` },
    { level: 4, name: 'Slow Fall', description: ({ level }) => `When you fall, you can use your reaction to reduce the falling damage by ${level * 5}.` },
    extraAttack,
    { level: 5, name: 'Stunning Strike', description: 'When you hit a creature with a melee weapon attack, you can spend 1 ki point. It must succeed on a Constitution saving throw or be stunned until the end of your next turn.' },
    { level: 6, name: 'Ki-Empowered Strikes', description: 'Your unarmed strikes count as magical for overcoming resistance and immunity to nonmagical attacks.' },
    evasion,
    { level: 7, name: 'Stillness Of Mind', description: 'You can use your action to end one effect on yourself that is making you charmed or frightened.' },
    { level: 10, name: 'Purity Of Body', description: 'You are immune to disease and poison.' },
    { level: 13, name: 'Tongue Of The Sun And Moon', description: 'You understand all spoken languages, and any creature that understands a language can understand you.' },
    { level: 14, name: 'Diamond Soul', description: 'You are proficient in all saving throws. The saves on this sheet already include it.\nWhen you fail a saving throw, you can spend 1 ki point to reroll it, and must take the second result.' },
    { level: 15, name: 'Timeless Body', description: 'You don\'t suffer the frailty of old age, can\'t be aged magically and no longer need food or water. You can still die of old age.' },
    { level: 18, name: 'Empty Body', description: 'You can use your action to spend 4 ki points and become invisible for 1 minute. In that time you also have resistance to all damage but force damage.\nYou can spend 8 ki points to cast astral projection on yourself, without material components.' },
    { level: 20, name: 'Perfect Self', description: 'When you roll initiative and have no ki points left, you regain 4.' },
  ],
  Paladin: [
    { level: 2, name: 'Divine Smite', description: 'When you hit a creature with a melee weapon attack, you can expend a spell slot to deal extra radiant damage. This is 2d8 for a 1st-level slot, plus 1d8 for each slot level above that, up to 5d8.\nThe damage increases by 1d8 if the target is an undead or a fiend.' },
    { level: 3, name: 'Divine Health', description: 'The divine magic flowing through you makes you immune to disease.' },
    { level: 3, name: 'Channel Divinity', description: 'You can channel divine energy to fuel the effects your oath gives you.\nOnce you do, you must finish a short or long rest before you can do it again.' },
    extraAttack,
    { level: 6, name: 'Aura Of Protection', description: ({ level }) => `You and friendly creatures within ${level >= 18 ? 30 : 10} feet of you gain a bonus to saving throws equal to your Charisma modifier (minimum of +1) while you are conscious.\nThe saves on this sheet already include it.` },
    { level: 10, name: 'Aura Of Courage', description: ({ level }) => `You and friendly creatures within ${level >= 18 ? 30 : 10} feet of you can't be frightened while you are conscious.` },
    { level: 11, name: 'Improved Divine Smite', description: 'Whenever you hit a creature with a melee weapon, it takes an extra 1d8 radiant damage.' },
    { level: 14, name: 'Cleansing Touch', description: 'You can use your action to end one spell on yourself or on one willing creature you touch.\nYou have as many uses as your Charisma modifier (at least one), and they return after a long rest.' },
  ],
  Ranger: [
    { level: 3, name: 'Primeval Awareness', description: 'You can use your action and expend a spell slot to focus on the region around you. For 1 minute per slot level, you sense whether any aberrations, celestials, dragons, elementals, fey, fiends or undead are within 1 mile, or 6 miles in your favoured terrain.\nYou don\'t learn how many there are or where.' },
    extraAttack,
    { level: 8, name: 'Land\'s Stride', description: 'Moving through nonmagical difficult terrain costs you no extra movement, and nonmagical plants don\'t slow or hurt you.\nYou have advantage on saving throws against plants magically created or manipulated to impede movement.' },
    { level: 10, name: 'Hide In Plain Sight', description: 'You can spend 1 minute camouflaging yourself with natural materials. While you stay still against a solid surface, you gain a +10 bonus to Dexterity (Stealth) checks.' },
    { level: 14, name: 'Vanish', description: 'You can Hide as a bonus action on your turn. You can\'t be tracked by nonmagical means unless you choose to leave a trail.' },
    { level: 18, name: 'Feral Senses', description: 'You don\'t have disadvantage on attack rolls against creatures you can\'t see.\nYou know the location of any invisible creature within 30 feet that isn\'t hidden from you, unless you are blinded or deafened.' },
    { level: 20, name: 'Foe Slayer', description: 'Once on each of your turns, you can add your Wisdom modifier to the attack roll or the damage roll of an attack against one of your favoured enemies.' },
  ],
  Rogue: [
    { level: 2, name: 'Cunning Action', description: 'You can take a bonus action on each of your turns in combat to Dash, Disengage or Hide.' },
    { level: 5, name: 'Uncanny Dodge', description: 'When an attacker you can see hits you with an attack, you can use your reaction to halve the damage.' },
    evasion,
    { level: 11, name: 'Reliable Talent', description: 'Whenever you make an ability check that includes your proficiency bonus, you can treat a d20 roll of 9 or lower as a 10.' },
    { level: 14, name: 'Blindsense', description: 'If you can hear, you know the location of any hidden or invisible creature within 10 feet of you.' },
    { level: 15, name: 'Slippery Mind', description: 'You are proficient in Wisdom saving throws. The saves on this sheet already include it.' },
    { level: 18, name: 'Elusive', description: 'No attack roll has advantage against you while you aren\'t incapacitated.' },
    { level: 20, name: 'Stroke Of Luck', description: 'If your attack misses a target within range, you can turn the miss into a hit. Or if you fail an ability check, you can treat the d20 roll as a 20.\nOnce you do either, you must finish a short or long rest before you can do it again.' },
  ],
  Sorcerer: [
    { level: 2, name: 'Font Of Magic', description: ({ level }) => `You have ${level} sorcery points, which return after a long rest. On your turn, as a bonus action, you can do either of these:\n* Turn points into a spell slot: 2 points for 1st level, 3 for 2nd, 5 for 3rd, 6 for 4th or 7 for 5th\n* Turn a spell slot into as many points as its level` },
    { level: 3, name: 'Metamagic', pool: 'metamagic', at: [3, 3, 10, 17], description: 'You can twist your spells to suit your needs. You can use only one of these on a spell when you cast it, unless it says otherwise.' },
    { level: 20, name: 'Sorcerous Restoration', description: 'You regain 4 expended sorcery points whenever you finish a short rest.' },
  ],
  Warlock: [
    { level: 2, name: 'Eldritch Invocations', pool: 'invocations', at: [2, 2, 5, 7, 9, 12, 15, 18], description: 'Your studies have uncovered fragments of forbidden knowledge that give you lasting magical abilities.' },
    { level: 3, name: 'Pact Boon', description: 'Your patron has given you a gift for your loyal service.' },
    { level: 11, name: 'Mystic Arcanum', description: ({ level }) => `Your patron has given you a magical secret. You can cast ${level >= 13 ? 'each of your spells' : 'your one spell'} of 6th level or higher once without a slot, and must finish a long rest before doing so again.` },
    { level: 20, name: 'Eldritch Master', description: 'You can spend 1 minute entreating your patron to regain all your expended spell slots. You must finish a long rest before you can do so again.' },
  ],
  Wizard: [
    { level: 18, name: 'Spell Mastery', description: 'You have mastered a 1st-level and a 2nd-level spell from your spellbook. While you have them prepared, you can cast them at their lowest level without a slot.' },
    { level: 20, name: 'Signature Spells', description: 'You have two 3rd-level spells that you always have prepared, on top of the usual number. You can cast each of them once at 3rd level without a slot, and must finish a short or long rest before doing so again.' },
  ],
};

const subclassFeatures = {
  // artificer
  Alchemist: [
    { level: 3, name: 'Experimental Elixir', description: ({ level }) => `After a long rest, you can brew ${by(level, [[3, 'one elixir'], [6, 'two elixirs'], [15, 'three elixirs']])} in empty flasks. You can make more by spending an action and a spell slot on each.\nRoll a d6 for what an elixir does when drunk:\n* 1: restores 2d4 + your Intelligence modifier hit points\n* 2: adds 10 feet to speed for an hour\n* 3: adds 1 to AC for 10 minutes\n* 4: adds 1d4 to attack rolls and saving throws for a minute\n* 5: gives a flying speed of 10 feet for 10 minutes\n* 6: works as alter self for 10 minutes` },
    { level: 5, name: 'Alchemical Savant', description: 'When you cast a spell through your alchemist\'s supplies, you add your Intelligence modifier (minimum of +1) to one roll that restores hit points or deals acid, fire, necrotic or poison damage.' },
    { level: 9, name: 'Restorative Reagents', description: 'Anyone who drinks one of your elixirs also gains 2d6 + your Intelligence modifier temporary hit points.\nYou can cast lesser restoration without a slot as many times as your Intelligence modifier (at least once) between long rests.' },
    { level: 15, name: 'Chemical Mastery', description: 'You have resistance to acid and poison damage, and can\'t be poisoned.\nYou can cast greater restoration and heal once each between long rests, without a slot or materials.' },
  ],
  // barbarian
  Berserker: [
    { level: 3, name: 'Frenzy', description: 'When you rage, you can go into a frenzy. While it lasts, you can make a single melee weapon attack as a bonus action on each of your turns after this one.\nWhen your rage ends, you suffer one level of exhaustion.' },
    { level: 6, name: 'Mindless Rage', description: 'You can\'t be charmed or frightened while raging. If you already are when you enter your rage, the effect is suspended until it ends.' },
    { level: 10, name: 'Intimidating Presence', description: 'You can use your action to menace a creature within 30 feet. It must succeed on a Wisdom saving throw (DC 8 + your proficiency bonus + your Charisma modifier) or be frightened of you until the end of your next turn. You can use your action on later turns to extend this.\nIf it succeeds, you can\'t use this on it again for 24 hours.' },
    { level: 14, name: 'Retaliation', description: 'When you take damage from a creature within 5 feet of you, you can use your reaction to make a melee weapon attack against it.' },
  ],
  // bard
  Lore: [
    { level: 3, name: 'Bonus Proficiencies', description: 'You are proficient in three more skills, which are already included on this sheet.' },
    { level: 3, name: 'Cutting Words', description: 'When a creature you can see within 60 feet makes an attack roll, ability check or damage roll, you can use your reaction and a use of Bardic Inspiration to subtract the die from it.\nIt has no effect if the creature can\'t hear you or can\'t be charmed.' },
    { level: 6, name: 'Additional Magical Secrets', description: 'You have learned two more spells that can come from any class. They count as bard spells for you, and are included in your spells known.' },
    { level: 14, name: 'Peerless Skill', description: 'When you make an ability check, you can use Bardic Inspiration on yourself, adding the die to the check. You can choose to after rolling, but before you are told whether you succeed.' },
  ],
  // chef
  'Head Chef': [
    { level: 3, name: 'Leading Chef', saves: ['Charisma'], description: 'You are proficient in Charisma saving throws. The saves on this sheet already include it.\nYou have advantage on attack rolls while an ally is within 5 feet of you.' },
    { level: 5, name: 'Cook Commander', description: ({ level }) => `When you take the Attack action, you can give up one of your attacks and use a bonus action to direct a friendly creature who can see or hear you. It makes one weapon attack at once, adding your proficiency bonus to the damage.\nYou can do this ${proficiency(level)} times between long rests.` },
    { level: 10, name: 'Chef\'s Assistant', description: 'A willing creature can use an action to help you prepare food. You then make twice as many treats, goodberries or recipes, or three times as many if it is proficient with cook\'s utensils.' },
    { level: 14, name: 'Chef Patron', skills: ['Deception', 'Intimidation', 'Persuasion'], description: ({ level }) => `You are proficient in Deception, Intimidation and Persuasion, which are already included on this sheet.\nYou can summon ${level >= 17 ? 'two chef assistants, who act' : 'a chef assistant, who acts'} on your turn and can be given orders as a bonus action. ${level >= 17 ? 'They have' : 'It has'} the statistics of a thug, but with your alignment, proficiency with cook's utensils, and chef's knives and a pan for weapons.` },
    { level: 17, name: 'Culinary Captain', description: 'Two creatures can help you prepare food at once. You then make three times as many items, or four times as many if either is proficient with cook\'s utensils.' },
  ],
  'War Chef': [
    { level: 3, name: 'Butcher\'s Blade', saves: ['Strength'], description: 'You have a greatsword in the shape of a carving knife, and are proficient with it. It is listed with your weapons.\nWhen you score a critical hit with it, the target must succeed on a DC 14 Constitution saving throw or bleed, taking 1d6 damage at the start of its next turn.\nYou are also proficient in Strength saving throws. The saves on this sheet already include it.' },
    { level: 5, name: 'Salt In The Wound', description: ({ level }) => `Your chef's knives deal an extra ${by(level, [[5, 2], [10, 3], [14, 4], [17, 5]])}d4 acid damage, but only on the first hit if you attack more than once. A creature hit this way has disadvantage on the saving throw to keep its concentration.` },
    { level: 10, name: 'Violent Chopping', description: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' },
    { level: 14, name: 'Dextrous Hands', description: 'You can fight with two weapons using any melee weapons that aren\'t two-handed.\nYou can draw or stow two of your cook\'s utensils at a time instead of one.' },
    { level: 17, name: 'Corpse Butcher', description: 'Whenever you kill a creature that isn\'t a construct, you can have a creature near you regain hit points equal to half the slain creature\'s hit point maximum.' },
  ],
  // cleric
  Knowledge: [
    { level: 2, name: 'Channel Divinity: Knowledge Of The Ages', description: 'As an action, you pick one skill or tool and are proficient with it for the next 10 minutes.' },
    { level: 6, name: 'Channel Divinity: Read Thoughts', description: 'As an action, choose a creature you can see within 60 feet. If it fails a Wisdom saving throw, you can read its surface thoughts for a minute while it is within that distance.\nDuring that time you can end the effect to cast suggestion on it without a slot, and it automatically fails its save.' },
    potentSpellcasting,
    { level: 17, name: 'Visions Of The Past', description: 'By meditating for a minute or more, you can see events from the recent past that involve an object you hold or the place you are in.\nYou can do this once between short or long rests.' },
  ],
  Life: [
    { level: 2, name: 'Channel Divinity: Preserve Life', description: ({ level }) => `As an action, you restore up to ${level * 5} hit points, divided as you like among creatures within 30 feet of you. This can't take a creature above half its hit point maximum, and doesn't work on undead or constructs.` },
    { level: 6, name: 'Blessed Healer', description: 'When you cast a spell of 1st level or higher that restores hit points to another creature, you regain hit points equal to 2 + the spell\'s level.' },
    strike('radiant'),
    { level: 17, name: 'Supreme Healing', description: 'When you would roll dice to restore hit points with a spell, you use the highest number possible for each die instead.' },
  ],
  Light: [
    { level: 2, name: 'Channel Divinity: Radiance Of The Dawn', description: ({ level }) => `As an action, you dispel magical darkness within 30 feet and sear your enemies there. Each makes a Constitution saving throw, taking 2d10 + ${level} radiant damage if it fails, or half if it passes.` },
    { level: 6, name: 'Improved Flare', description: 'You can also use your Warding Flare when a creature you can see within 30 feet attacks someone other than you.' },
    potentSpellcasting,
    { level: 17, name: 'Corona Of Light', description: 'As an action, you shine with sunlight for a minute: bright for 60 feet and dim for 30 feet beyond. Enemies in the bright light have disadvantage on saves against spells that deal fire or radiant damage.' },
  ],
  Nature: [
    { level: 2, name: 'Channel Divinity: Charm Animals And Plants', description: 'As an action, each beast and plant creature within 30 feet that can see you makes a Wisdom saving throw. Those that fail are charmed by you for a minute or until they take damage, and are friendly to anyone you choose.' },
    { level: 6, name: 'Dampen Elements', description: 'When you or a creature within 30 feet takes acid, cold, fire, lightning or thunder damage, you can use your reaction to give resistance to it.' },
    strike('cold, fire or lightning'),
    { level: 17, name: 'Master Of Nature', description: 'As a bonus action, you can tell creatures charmed by your Charm Animals And Plants what each will do on its next turn.' },
  ],
  Tempest: [
    { level: 2, name: 'Channel Divinity: Destructive Wrath', description: 'When you roll lightning or thunder damage, you can deal the maximum instead of rolling.' },
    { level: 6, name: 'Thunderbolt Strike', description: 'When you deal lightning damage to a Large or smaller creature, you can also push it up to 10 feet away.' },
    strike('thunder'),
    { level: 17, name: 'Stormborn', description: 'You have a flying speed equal to your walking speed whenever you are outdoors and above ground.' },
  ],
  Trickery: [
    { level: 2, name: 'Channel Divinity: Invoke Duplicity', description: ({ level }) => `As an action, you create ${level >= 17 ? 'up to four perfect illusions' : 'a perfect illusion'} of yourself within 30 feet for a minute, while you concentrate. As a bonus action, you can move ${level >= 17 ? 'any of them' : 'it'} 30 feet.\nYou can cast spells as if from an illusion's space, and have advantage on attacks against a creature that both you and an illusion are within 5 feet of.` },
    { level: 6, name: 'Channel Divinity: Cloak Of Shadows', description: 'As an action, you turn invisible until the end of your next turn, or until you attack or cast a spell.' },
    strike('poison'),
  ],
  War: [
    { level: 2, name: 'Channel Divinity: Guided Strike', description: 'When you make an attack roll, you can add 10 to it. You can decide after seeing the roll, but before hearing whether it hits.' },
    { level: 6, name: 'Channel Divinity: War God\'s Blessing', description: 'When a creature within 30 feet makes an attack roll, you can use your reaction to add 10 to it. You can decide after seeing the roll, but before hearing whether it hits.' },
    strike('weapon'),
    { level: 17, name: 'Avatar Of Battle', description: 'You have resistance to bludgeoning, piercing and slashing damage from nonmagical weapons.' },
  ],
  // druid
  Land: [
    { level: 2, name: 'Bonus Cantrip', description: 'You know one more druid cantrip, which is included in your spell list.' },
    { level: 2, name: 'Natural Recovery', description: ({ level }) => `Once a day during a short rest, you can recover expended spell slots with a combined level of up to ${Math.ceil(level / 2)}. None can be 6th level or higher.` },
    { level: 3, name: 'Circle Spells', description: 'The land where you became a druid gives you spells that are always prepared, on top of the usual number. They are included in your spell list.' },
    { level: 6, name: 'Land\'s Stride', description: 'Moving through nonmagical difficult terrain costs you no extra movement, and nonmagical plants don\'t slow or hurt you.\nYou have advantage on saving throws against plants magically created or manipulated to impede movement.' },
    { level: 10, name: 'Nature\'s Ward', description: 'You can\'t be charmed or frightened by elementals or fey, and you are immune to poison and disease.' },
    { level: 14, name: 'Nature\'s Sanctuary', description: 'When a beast or plant creature attacks you, it must succeed on a Wisdom saving throw against your spell save DC, or choose a different target or miss.\nIf it succeeds, it is immune to this for 24 hours.' },
  ],
  // fighter
  Champion: [
    { level: 3, name: 'Improved Critical', description: ({ level }) => `Your weapon attacks score a critical hit on a roll of ${level >= 15 ? '18, 19 or 20' : '19 or 20'}.` },
    { level: 7, name: 'Remarkable Athlete', description: 'You add half your proficiency bonus, rounded up, to any Strength, Dexterity or Constitution check that doesn\'t already include it. The skills and initiative on this sheet already do.\nYour running long jump also covers more feet, equal to your Strength modifier.' },
    { level: 18, name: 'Survivor', description: 'At the start of each of your turns, you regain hit points equal to 5 + your Constitution modifier if you have no more than half your hit points left, but at least 1.' },
  ],
  // monk
  'Open Hand': [
    { level: 3, name: 'Open Hand Technique', description: 'When you hit a creature with a Flurry Of Blows attack, you can do one of these to it:\n* Knock it prone unless it succeeds on a Dexterity saving throw\n* Push it up to 15 feet away unless it succeeds on a Strength saving throw\n* Stop it taking reactions until the end of your next turn' },
    { level: 6, name: 'Wholeness Of Body', description: ({ level }) => `As an action, you can regain ${level * 3} hit points. You must finish a long rest before you can do so again.` },
    { level: 11, name: 'Tranquility', description: 'At the end of a long rest, you gain the effect of a sanctuary spell that can last until your next long rest. Its save DC is 8 + your Wisdom modifier + your proficiency bonus.' },
    { level: 17, name: 'Quivering Palm', description: 'When you hit a creature with an unarmed strike, you can spend 3 ki points to start vibrations in its body that last 17 days. They are harmless until you use an action to end them.\nThe creature then makes a Constitution saving throw. If it fails, it drops to 0 hit points. If it succeeds, it takes 10d10 necrotic damage.' },
  ],
  // paladin
  Devotion: [
    { level: 3, name: 'Channel Divinity: Sacred Weapon', description: 'As an action, you imbue a weapon you hold with positive energy for 1 minute. You add your Charisma modifier (minimum of +1) to attack rolls with it, and it sheds bright light for 20 feet.' },
    { level: 3, name: 'Channel Divinity: Turn The Unholy', description: 'As an action, each fiend or undead within 30 feet that can hear you must make a Wisdom saving throw or be turned for 1 minute, or until it takes damage.\nA turned creature must spend its turns moving as far from you as it can, and can\'t take reactions.' },
    { level: 7, name: 'Aura Of Devotion', description: ({ level }) => `You and friendly creatures within ${level >= 18 ? 30 : 10} feet of you can't be charmed while you are conscious.` },
    { level: 15, name: 'Purity Of Spirit', description: 'You are always under the effects of a protection from evil and good spell.' },
    { level: 20, name: 'Holy Nimbus', description: 'As an action, you can shine with sunlight for 1 minute, bright for 30 feet. An enemy that starts its turn in the bright light takes 10 radiant damage.\nYou also have advantage on saving throws against spells cast by fiends or undead. You must finish a long rest before you can use this again.' },
  ],
  // ranger
  Hunter: [
    { level: 3, name: 'Hunter\'s Prey', pool: 'huntersPrey', at: [3], description: 'You have learned a way to bring down your quarry.' },
    { level: 7, name: 'Defensive Tactics', pool: 'defensiveTactics', at: [7], description: 'You have learned a way to stay alive.' },
    { level: 11, name: 'Multiattack', pool: 'multiattack', at: [11], description: 'You have learned to attack several enemies at once.' },
    { level: 15, name: 'Superior Hunter\'s Defence', pool: 'huntersDefence', at: [15], description: 'You have learned a better way to stay alive.' },
  ],
  // rogue
  Thief: [
    { level: 3, name: 'Fast Hands', description: 'You can also use your Cunning Action to make a Dexterity (Sleight Of Hand) check, use thieves\' tools to disarm a trap or open a lock, or take the Use an Object action.' },
    { level: 3, name: 'Second-Storey Work', description: 'Climbing no longer costs you extra movement.\nWhen you make a running jump, you cover extra feet equal to your Dexterity modifier.' },
    { level: 9, name: 'Supreme Sneak', description: 'You have advantage on a Dexterity (Stealth) check if you move no more than half your speed on the same turn.' },
    { level: 13, name: 'Use Magic Device', description: 'You ignore all class, race and level requirements on using magic items.' },
    { level: 17, name: 'Thief\'s Reflexes', description: 'You can take two turns during the first round of any combat, the second at your initiative minus 10. You can\'t do this when you are surprised.' },
  ],
  // sorcerer
  'Draconic Bloodline': [
    { level: 6, name: 'Elemental Affinity', description: 'When you cast a spell that deals the damage type of your dragon ancestor, you can add your Charisma modifier to one damage roll of that spell.\nYou can also spend 1 sorcery point to gain resistance to that damage type for 1 hour.' },
    { level: 14, name: 'Dragon Wings', description: 'As a bonus action, you can sprout dragon wings that give you a flying speed equal to your current speed. They last until you dismiss them.\nYou can\'t do this in armour that isn\'t made for it.' },
    { level: 18, name: 'Draconic Presence', description: 'As an action, you can spend 5 sorcery points to give off an aura of awe or fear for 60 feet, for 1 minute while you concentrate. Each enemy that starts its turn there must succeed on a Wisdom saving throw or be charmed or frightened until the aura ends.\nA creature that succeeds is immune to your aura for 24 hours.' },
  ],
  'Wild Magic': [
    { level: 6, name: 'Bend Luck', description: 'When another creature you can see makes an attack roll, ability check or saving throw, you can use your reaction and 2 sorcery points to roll 1d4 and add it to, or take it from, their roll.' },
    { level: 14, name: 'Controlled Chaos', description: 'When you roll on the Wild Magic Surge table, you can roll twice and use either number.' },
    { level: 18, name: 'Spell Bombardment', description: 'Once a turn, when you roll the highest number possible on any of a spell\'s damage dice, you can roll one of those dice again and add it to the damage.' },
  ],
  // warlock
  'The Archfey': [
    { level: 6, name: 'Misty Escape', description: 'When you take damage, you can use your reaction to turn invisible and teleport up to 60 feet to a space you can see. You stay invisible until your next turn starts, or until you attack or cast a spell.\nYou get this back after a short or long rest.' },
    { level: 10, name: 'Beguiling Defences', description: 'You can\'t be charmed. When a creature tries, you can use your reaction to turn it back: the creature makes a Wisdom saving throw or is charmed by you for a minute, or until it takes damage.' },
    { level: 14, name: 'Dark Delirium', description: 'As an action, choose a creature within 60 feet. If it fails a Wisdom saving throw, it is charmed or frightened by you for a minute while you concentrate, lost in a misty realm that only it can see.\nIt ends early if the creature takes damage. You get this back after a short or long rest.' },
  ],
  'The Fiend': [
    { level: 6, name: 'Dark One\'s Own Luck', description: 'When you make an ability check or a saving throw, you can add a d10 to your roll, after seeing it but before any of its effects occur.\nYou must finish a short or long rest before you can do so again.' },
    { level: 10, name: 'Fiendish Resilience', description: 'When you finish a short or long rest, you can choose one damage type to have resistance to until you choose another. Damage from magical or silver weapons ignores this.' },
    { level: 14, name: 'Hurl Through Hell', description: 'When you hit a creature with an attack, you can send it hurtling through the lower planes. It returns at the end of your next turn, and takes 10d10 psychic damage if it isn\'t a fiend.\nYou must finish a long rest before you can do so again.' },
  ],
  'The Great Old One': [
    { level: 6, name: 'Entropic Ward', description: 'When a creature attacks you, you can use your reaction to give the roll disadvantage. If it misses, your next attack against that creature has advantage if you make it before the end of your next turn.\nYou get this back after a short or long rest.' },
    { level: 10, name: 'Thought Shield', description: 'Your thoughts can\'t be read unless you allow it. You have resistance to psychic damage, and any creature that deals it to you takes the same amount.' },
    { level: 14, name: 'Create Thrall', description: 'As an action, you can touch an incapacitated humanoid to charm it. This lasts until it is freed by remove curse or a similar effect, or until you do this again.\nYou can speak with it by telepathy while you are on the same plane.' },
  ],
  // wizard
  Evocation: [
    { level: 2, name: 'Evocation Savant', description: 'Copying an evocation spell into your spellbook takes half the usual time and gold.' },
    { level: 2, name: 'Sculpt Spells', description: 'When you cast an evocation spell that affects creatures you can see, you can protect as many of them as 1 + the spell\'s level. They automatically succeed on their saves against it, and take no damage if they would normally take half.' },
    { level: 6, name: 'Potent Cantrip', description: 'When a creature succeeds on a saving throw against your cantrip, it still takes half the damage, but none of the cantrip\'s other effects.' },
    { level: 10, name: 'Empowered Evocation', description: 'You can add your Intelligence modifier to one damage roll of any wizard evocation spell you cast.' },
    { level: 14, name: 'Overchannel', description: 'When you cast a wizard spell of 1st to 5th level that deals damage, you can deal maximum damage with it.\nIf you do this again before a long rest, you take 2d12 necrotic damage for each level of the spell. That rises by 1d12 with every further use, and ignores resistance and immunity.' },
  ],
};

// How features gained at level 1 read later on. Each is given the original description.
const grown = {
  // classes
  'Tools Required': (text, { level }) => text
    .replace('new set of 1st-level artificer spells. The number is your Intelligence modifier (minimum of 1).', `new set of artificer spells, of any level you have slots for. The number is your Intelligence modifier + ${Math.floor(level / 2)} (minimum of 1).`),
  'Recipes': (text, { level }) => text.replace('Wisdom modifier + 1 (', `Wisdom modifier + ${Math.ceil(level / 2)} (`),
  'Rage': (text, { level }) => text
    .replace('gain a +2 bonus', `gain a +${by(level, [[1, 2], [9, 3], [16, 4]])} bonus`)
    .replace('You can rage twice before you must finish a long rest.', level >= 20
      ? 'You can rage as often as you like.'
      : `You can rage ${by(level, [[1, 'twice'], [3, 'three times'], [6, 'four times'], [12, 'five times'], [17, 'six times']])} before you must finish a long rest.`),
  'Bardic Inspiration': (text, { level }) => text
    .replace('a d6', `a d${by(level, [[1, 6], [5, 8], [10, 10], [15, 12]])}`)
    .replace('when you finish a long rest', level >= 5 ? 'when you finish a short or long rest' : 'when you finish a long rest'),
  'Second Wind': (text, { level }) => text.replace('1d10 + 1', `1d10 + ${level}`),
  'Martial Arts': (text, { level }) => text.replace('a d4', `a d${by(level, [[1, 4], [5, 6], [11, 8], [17, 10]])}`),
  'Lay On Hands': (text, { level }) => text.replace('a total of 5 hit points', `a total of ${level * 5} hit points`),
  'Favoured Enemy': (text, { level }) => text
    .replace('one type of enemy', by(level, [[1, 'one type of enemy'], [6, 'two types of enemy'], [14, 'three types of enemy']]))
    .replace('You also learn one language that is spoken by your favoured enemies', level >= 6
      ? 'For each type, you also learn one language that they speak' : 'You also learn one language that is spoken by your favoured enemies'),
  'Natural Explorer': (text, { level }) => text
    .replace('one type of terrain', by(level, [[1, 'one type of terrain'], [6, 'two types of terrain'], [10, 'three types of terrain']])),
  'Expertise': (text, { level }) => (level >= 6 ? text.replace('either of the chosen', 'any of the chosen') : text),
  'Sneak Attack': (text, { level }) => text.replace('1d6', `${Math.ceil(level / 2)}d6`),
  'Spellbook': (text, { level }) => text
    .replace('six 1st-level wizard spells of your choice', `${4 + level * 2} wizard spells of your choice`)
    .replace('another 1st-level wizard spell', 'another wizard spell of a level you have slots for')
    .replace('The process takes 2 hours and costs 50 gp.', 'For each level of the spell, the process takes 2 hours and costs 50 gp.')
    .replace('for only 1 hour and 10 gp', 'for only 1 hour and 10 gp a level'),
  'Arcane Recovery': (text, { level }) => (level < 3 ? text : text
    .replace('one expended 1st-level spell slot.', `expended spell slots with a combined level of up to ${Math.ceil(level / 2)}. None can be 6th level or higher.`)),
  // subclasses
  'Draconic Resilience': (text, { level }) => text.replace('increases by 1.', `increases by ${level}.`),
  'Disciple Of Life': (text) => text
    .replace('a 1st-level spell', 'a spell of 1st level or higher')
    .replace('3 additional hit points', 'additional hit points equal to 2 + the spell\'s level'),
  'Dark One\'s Blessing': (text, { level }) => text.replace('modifier + 1 ', `modifier + ${level} `),
  // races
  'Dwarven Toughness': (text, { level }) => text.replace('increases by 1.', `increases by ${level}.`),
  'Infernal Legacy': (text, { level }) => text.replace('the thaumaturgy cantrip.', `the thaumaturgy cantrip.${level >= 3 ? `\nOnce each between long rests, without a slot, you can cast hellish rebuke as a 2nd-level spell${level >= 5 ? ' and darkness' : ''}.` : ''}`)
    .replace('for it.', level >= 3 ? 'for these.' : 'for it.'),
  'Drow Magic': (text, { level }) => text.replace('the dancing lights cantrip.', `the dancing lights cantrip.${level >= 3 ? `\nOnce each between long rests, without a slot, you can cast faerie fire${level >= 5 ? ' and darkness' : ''}.` : ''}`)
    .replace('for it.', level >= 3 ? 'for these.' : 'for it.'),
  'Breath Weapon': (text, { level }) => text.replace('2d6', `${by(level, [[1, 2], [6, 3], [11, 4], [16, 5]])}d6`),
};

export { by, improvementsFor, classFeatures, subclassFeatures, grown };
