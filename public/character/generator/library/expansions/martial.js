// Barbarian, fighter, monk and rogue subclasses. See index.js for what each part means.
import { by, proficiency, feature } from '../steps.js';

const psionicDie = (level) => by(level, [[3, 6], [5, 8], [11, 10], [17, 12]]);

export default {
  Barbarian: {
    // Sword Coast Adventurer's Guide
    'Battlerager': {
      description: "Battleragers wear armour covered in spikes and throw themselves at the enemy, armour first. The tradition is a dwarven one, and other dwarves tend to give it plenty of room.",
      features: [
        feature(3, 'Battlerager Armour', "You can use spiked armour as a weapon. While you wear it and rage, you can use a bonus action to attack with the spikes, dealing 1d4 piercing damage and using Strength.\nWhen you grapple a creature, the spikes deal 3 piercing damage to it."),
        feature(6, 'Reckless Abandon', "When you use Reckless Attack while raging, you gain temporary hit points equal to your Constitution modifier (minimum of 1). They vanish when your rage ends."),
        feature(10, 'Battlerager Charge', "You can Dash as a bonus action while you rage."),
        feature(14, 'Spiked Retribution', "When a creature within 5 feet hits you with a melee attack, it takes 3 piercing damage. You must be raging, wearing spiked armour and not incapacitated."),
      ],
    },
    // Xanathar's Guide to Everything
    'Ancestral Guardian': {
      description: "Ancestral Guardians carry their dead with them. When they rage, the spirits of old warriors gather round, and they take a dim view of anyone who threatens the family.",
      features: [
        feature(3, 'Ancestral Protectors', "While you rage, the first creature you hit on your turn is hounded by spirits until your next turn starts. It has disadvantage on attacks against anyone but you, and anyone else it hits has resistance to the damage."),
        feature(6, 'Spirit Shield', ({ level }) => `While you rage, when a creature within 30 feet takes damage, you can use your reaction to reduce it by ${by(level, [[6, 2], [10, 3], [14, 4]])}d6.`),
        feature(10, 'Consult The Spirits', "You can cast augury or clairvoyance without a slot or materials, using Wisdom. Clairvoyance summons an unseen spirit rather than a sensor.\nYou must finish a short or long rest before you can do so again."),
        feature(14, 'Vengeful Ancestors', "When you reduce damage with your Spirit Shield, the attacker takes that much force damage."),
      ],
    },
    'Storm Herald': {
      description: "Storm Heralds have learned to let their rage out into the world around them, where it becomes weather. Their mood is easy to judge from a distance, and best judged from there.",
      features: [
        feature(3, 'Storm Aura', "While you rage, a 10-foot aura surrounds you. Its effect happens when you enter your rage, and again as a bonus action on each of your turns.", { pool: 'stormAura', at: [3] }),
        feature(6, 'Storm Soul', "The storm protects you even when you aren't raging. You have resistance to fire damage for the desert, lightning damage for the sea or cold damage for the tundra.\nYou can also ignore extreme heat, breathe underwater with a swimming speed of 30 feet, or ignore extreme cold, in the same order."),
        feature(10, 'Shielding Storm', "Creatures of your choice in your Storm Aura share the damage resistance from your Storm Soul."),
        feature(14, 'Raging Storm', "Your storm lashes out, in a way that depends on your environment:\n* Desert: when a creature in your aura hits you, use your reaction to deal it fire damage equal to half your level, or none if it succeeds on a Dexterity save\n* Sea: when you hit a creature in your aura, use your reaction to knock it prone unless it succeeds on a Strength save\n* Tundra: when your aura takes effect, one creature in it has a speed of 0 until your next turn unless it succeeds on a Strength save"),
      ],
    },
    'Zealot': {
      description: "Zealots rage because a god has filled them with it. They fight with terrible joy, and since the god isn't finished with them yet, they have a habit of coming back.",
      features: [
        feature(3, 'Divine Fury', ({ level }) => `While you rage, the first creature you hit with a weapon on each of your turns takes an extra 1d6 + ${Math.floor(level / 2)} damage. Choose necrotic or radiant when you gain this feature.`),
        feature(3, 'Warrior Of The Gods', "Any spell that would bring you back to life, but not as an undead, needs no material components."),
        feature(6, 'Fanatical Focus', "Once during each rage, you can reroll a saving throw that you fail, and must use the new roll."),
        feature(10, 'Zealous Presence', "As a bonus action, up to ten creatures of your choice within 60 feet that can hear you have advantage on attack rolls and saving throws until your next turn starts.\nYou must finish a long rest before you can do so again."),
        feature(14, 'Rage Beyond Death', "While you rage, having 0 hit points doesn't knock you unconscious. You still make death saving throws, but if you fail the third you only die when your rage ends, and only if you still have 0 hit points."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Beast': {
      description: "There is an animal inside those who follow the Path of the Beast, and rage lets it out. It may come from a curse, a spirit or a grandparent nobody talks about.",
      features: [
        feature(3, 'Form Of The Beast', ({ level }) => `When you rage, you grow one natural weapon, which counts as a simple melee weapon and uses Strength:\n* Bite: 1d8 piercing, and once a turn you regain hit points equal to your proficiency bonus if you have less than half left\n* Claws: 1d6 slashing, with one more claw attack when you use them in the Attack action\n* Tail: 1d8 piercing with a reach of 10 feet, and a reaction that adds 1d8 to your AC against a hit${level >= 6 ? '\nThese count as magical.' : ''}`),
        feature(6, 'Bestial Soul', "Your natural weapons count as magical. After a short or long rest, choose one benefit until your next:\n* A swimming speed equal to your walking speed, and breathing underwater\n* A climbing speed equal to your walking speed, even on ceilings\n* A Strength (Athletics) check when you jump, adding the total in feet to the distance"),
        feature(10, 'Infectious Fury', "When you hit a creature with a natural weapon while raging, it makes a Wisdom saving throw against DC 8 + your Constitution modifier + your proficiency bonus. If it fails, it either uses its reaction to attack another creature you choose, or takes 2d12 psychic damage.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
        feature(14, 'Call The Hunt', "When you rage, choose willing creatures within 30 feet, as many as your Constitution modifier (at least one). You gain 5 temporary hit points for each. Until the rage ends, each can add 1d6 to the damage of one hit on each of its turns.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
      ],
    },
    'Path Of Wild Magic': {
      description: "Barbarians on this path have been soaked in raw magic at some point, often by growing up somewhere strange. When they lose their temper, reality loses its temper as well.",
      features: [
        feature(3, 'Magic Awareness', "As an action, until the end of your next turn you know where any spell or magic item is within 60 feet, unless it is behind total cover. You learn a spell's school.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
        feature(3, 'Wild Surge', "When you enter your rage, roll a d8 on the Wild Magic table for something strange to happen. Your DM has the table.\nIf an effect asks for a saving throw, the DC is 8 + your proficiency bonus + your Constitution modifier."),
        feature(6, 'Bolstering Magic', ({ level }) => `As an action, you touch a creature, or yourself, and do one of these:\n* It adds 1d3 to attack rolls and ability checks for 10 minutes\n* It rolls 1d3 and regains a spell slot of that level or lower, once between long rests for each creature\nYou have ${proficiency(level)} uses, and they return after a long rest.`),
        feature(10, 'Unstable Backlash', "While you rage, when you take damage or fail a saving throw, you can use your reaction to roll on the Wild Magic table. The new effect replaces the current one."),
        feature(14, 'Controlled Surge', "When you roll on the Wild Magic table, you can roll twice and choose either effect. If both dice match, you can choose any effect on the table."),
      ],
    },
  },

  Fighter: {
    // Sword Coast Adventurer's Guide
    'Purple Dragon Knight': {
      description: "Purple Dragon Knights come from the kingdom of Cormyr, though other lands have their own and call them bannerets. They lead from the front, and people fight better for having them there.",
      features: [
        feature(3, 'Rallying Cry', ({ level }) => `When you use your Second Wind, up to three allies within 60 feet who can see or hear you each regain ${level} hit points.`),
        feature(7, 'Royal Envoy', "You are proficient in Persuasion, and your proficiency bonus is doubled for it. The skills on this sheet already include both.", { skills: ['Persuasion'], expertise: ['Persuasion'] }),
        feature(10, 'Inspiring Surge', ({ level }) => `When you use your Action Surge, ${level >= 18 ? 'two allies' : 'one ally'} within 60 feet who can see or hear you can use a reaction to make one weapon attack.`),
        feature(15, 'Bulwark', "When you use Indomitable to reroll an Intelligence, Wisdom or Charisma saving throw, one ally within 60 feet who failed against the same effect can reroll too."),
      ],
    },
    // Xanathar's Guide to Everything
    'Arcane Archer': {
      description: "Arcane Archers weave magic into their arrows, using a technique the elves worked out centuries ago. They need fewer arrows than most, and what the arrows do is harder to explain.",
      features: [
        feature(3, "Arcane Archer's Lore", "You are proficient in one more skill, already included on this sheet. You also learn a cantrip, using Intelligence, which is on the Spells tab.", { choose_skills: ['Arcana', 'Nature'], choose_spells: { count: 1, label: 'Cantrip', options: { Druidcraft: 'Druidcraft', Prestidigitation: 'Prestidigitation' } } }),
        feature(3, 'Arcane Shot', "Once a turn when you hit with an arrow from a shortbow or longbow, you can give it one of these effects. The save DC is 8 + your proficiency bonus + your Intelligence modifier.\nYou can do this twice between short or long rests.", { pool: 'arcaneShots', at: [3, 3, 7, 10, 15, 18] }),
        feature(7, 'Magic Arrow', "Nonmagical arrows you fire from a shortbow or longbow count as magical."),
        feature(7, 'Curving Shot', "When you miss with a magic arrow, you can use a bonus action to reroll the attack against a different target within 60 feet of the first."),
        feature(15, 'Ever-Ready Shot', "If you roll initiative with no uses of Arcane Shot left, you regain one."),
      ],
    },
    'Cavalier': {
      description: "Cavaliers are at their best on horseback, but it is the protecting that matters, not the horse. Anyone who wants to reach their friends has to get past them first.",
      features: [
        feature(3, 'Bonus Proficiency', "You are proficient in one more skill, already included on this sheet.", { choose_skills: ['Animal Handling', 'History', 'Insight', 'Performance', 'Persuasion'] }),
        feature(3, 'Born To The Saddle', "You have advantage on saves to avoid falling off your mount. If you fall no more than 10 feet from one, you land on your feet.\nMounting or dismounting costs only 5 feet of movement."),
        feature(3, 'Unwavering Mark', ({ level }) => `When you hit a creature with a melee weapon, you can mark it until the end of your next turn. While within 5 feet of you, it has disadvantage on attacks against anyone else.\nIf it damages someone else, you can use a bonus action on your next turn to attack it with advantage, dealing ${Math.floor(level / 2)} extra damage. You can make this attack as many times as your Strength modifier (at least once) between long rests.`),
        feature(7, 'Warding Manoeuvre', "When you or a creature within 5 feet is hit, you can use your reaction to add 1d8 to the target's AC against that attack. If it still hits, the target has resistance to the damage.\nYou need a melee weapon or shield. You have as many uses as your Constitution modifier (at least one), and they return after a long rest."),
        feature(10, 'Hold The Line', "Creatures provoke an opportunity attack from you when they move 5 feet or more within your reach. If you hit, their speed is 0 until the end of the turn."),
        feature(15, 'Ferocious Charger', "If you move at least 10 feet in a straight line before hitting a creature, it makes a Strength saving throw (DC 8 + your proficiency bonus + your Strength modifier) or is knocked prone. You can do this once a turn."),
        feature(18, 'Vigilant Defender', "In combat, you get a special reaction on every creature's turn but your own. You can only use it for an opportunity attack."),
      ],
    },
    'Samurai': {
      description: "Samurai fight with a resolve that is very hard to break. They are as polite in court as they are relentless in battle, and enemies learn to give way or be worn down.",
      features: [
        feature(3, 'Bonus Proficiency', "You are proficient in one more skill, already included on this sheet.", { choose_skills: ['History', 'Insight', 'Performance', 'Persuasion'] }),
        feature(3, 'Fighting Spirit', ({ level }) => `As a bonus action, you have advantage on weapon attack rolls until the end of your turn, and gain ${by(level, [[3, 5], [10, 10], [15, 15]])} temporary hit points.\nYou can do this three times between long rests.`),
        feature(7, 'Elegant Courtier', "You add your Wisdom modifier to Charisma (Persuasion) checks, which the skills on this sheet already include.\nYou are also proficient in Wisdom saving throws. The saves on this sheet already include it.", { saves: ['Wisdom'] }),
        feature(10, 'Tireless Spirit', "If you roll initiative with no uses of Fighting Spirit left, you regain one."),
        feature(15, 'Rapid Strike', "When you have advantage on an attack in your Attack action, you can give it up to make one more attack against the same target. You can do this once a turn."),
        feature(18, 'Strength Before Death', "When you drop to 0 hit points without being killed outright, you can use your reaction to take an extra turn at once. You still make death saving throws if you are hurt during it.\nYou must finish a long rest before you can do so again."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Psi Warrior': {
      description: "Psi Warriors back up a sword arm with the power of the mind. They shove enemies about without touching them, and stop blows with nothing but a hard stare.",
      features: [
        feature(3, 'Psionic Power', ({ level }) => `You have ${2 * proficiency(level)} psionic energy dice, which are d${psionicDie(level)}s. They return after a long rest, and you can regain one as a bonus action once between short or long rests. Your save DC is 8 + your proficiency bonus + your Intelligence modifier.\nSpend a die on any of these:\n* Protective Field: use your reaction to reduce damage to you or a creature within 30 feet by the roll + your Intelligence modifier\n* Psionic Strike: after a weapon hit within 30 feet, deal force damage equal to the roll + your Intelligence modifier\n* Telekinetic Movement: move a Large or smaller loose object or willing creature up to 30 feet, free once between short or long rests`),
        feature(7, 'Telekinetic Adept', "You have two more uses for your power:\n* Psi-Powered Leap: as a bonus action, gain a flying speed of twice your walking speed until the end of the turn, free once between short or long rests and then for a die\n* Telekinetic Thrust: a creature damaged by your Psionic Strike makes a Strength saving throw, or is knocked prone or moved up to 10 feet"),
        feature(10, 'Guarded Mind', "You have resistance to psychic damage. If you start your turn charmed or frightened, you can spend a psionic energy die to end every effect doing so."),
        feature(15, 'Bulwark Of Force', "As a bonus action, creatures of your choice within 30 feet, as many as your Intelligence modifier (at least one), have half cover for 1 minute.\nYou can do this once between long rests, and again for a psionic energy die."),
        feature(18, 'Telekinetic Master', "You can cast telekinesis without a slot or components, using Intelligence. While you concentrate on it, you can make one weapon attack as a bonus action on each of your turns.\nYou can do this once between long rests, and again for a psionic energy die."),
      ],
    },
    'Rune Knight': {
      description: "Rune Knights carve the old runes of giants into their gear, and the magic answers. It also rubs off on them, which is why their boots never seem to fit for long.",
      features: [
        feature(3, 'Bonus Proficiencies', "You are proficient with smith's tools. You also learn to speak, read and write Giant, which you can add to your languages by hand.", { name: 'Giant Craft', tools: ['Smiths tools'] }),
        feature(3, 'Rune Carver', ({ level }) => `After a long rest, you carve each rune you know on a different weapon, suit of armour, shield or other item you carry. A rune has a lasting benefit, and you can invoke each ${level >= 15 ? 'twice' : 'once'} between short or long rests. The save DC is 8 + your proficiency bonus + your Constitution modifier.`, { pool: 'runes', at: [3, 3, 7, 10, 15] }),
        feature(3, "Giant's Might", ({ level }) => `As a bonus action, for 1 minute you become ${level >= 18 ? 'Huge' : 'Large'} if there is room, have advantage on Strength checks and saves, and deal an extra 1d${by(level, [[3, 6], [10, 8], [18, 10]])} damage with one weapon hit on each of your turns.\nYou can do this ${proficiency(level)} times between long rests.`),
        feature(7, 'Runic Shield', "When a creature you can see within 60 feet is hit by an attack, you can use your reaction to make the attacker reroll the d20 and use the new roll.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
        feature(10, 'Great Stature', "You grow 3d4 inches taller for good. The extra damage from your Giant's Might is now higher."),
        feature(15, 'Master Of Runes', "You can invoke each of your runes twice, instead of once, between short or long rests."),
        feature(18, 'Runic Juggernaut', "Your Giant's Might can make you Huge. While you are that size, your reach increases by 5 feet."),
      ],
    },
  },

  Monk: {
    // Sword Coast Adventurer's Guide
    'Long Death': {
      description: "Monks of the Way of the Long Death are fascinated by dying: how it works, what it takes and how to put it off. They are calm company, though not always comforting.",
      features: [
        feature(3, 'Touch Of Death', ({ level }) => `When you reduce a creature within 5 feet to 0 hit points, you gain temporary hit points equal to your Wisdom modifier + ${level} (minimum of 1).`),
        feature(6, 'Hour Of Reaping', "As an action, each creature within 30 feet that can see you makes a Wisdom saving throw or is frightened of you until the end of your next turn."),
        feature(11, 'Mastery Of Death', "When you are reduced to 0 hit points, you can spend 1 ki point to have 1 hit point instead."),
        feature(17, 'Touch Of The Long Death', "As an action, touch a creature within 5 feet and spend 1 to 10 ki points. It makes a Constitution saving throw, taking 2d10 necrotic damage for each point, or half if it succeeds."),
      ],
    },
    // Xanathar's Guide to Everything
    'Drunken Master': {
      description: "Monks of the Way of the Drunken Master sway, stumble and somehow are never where the punch lands. Whether they have actually had a drink is nobody else's business.",
      features: [
        feature(3, 'Bonus Proficiencies', "You are proficient in Performance and with brewer's supplies, which are already included on this sheet.", { name: 'Life Of The Party', skills: ['Performance'], tools: ['Brewers supplies'] }),
        feature(3, 'Drunken Technique', "When you use Flurry Of Blows, you also Disengage, and your walking speed increases by 10 feet until the end of the turn."),
        feature(6, 'Tipsy Sway', "Standing up from prone costs only 5 feet of movement.\nWhen a creature misses you with a melee attack, you can spend 1 ki point and your reaction to make it hit another creature within 5 feet of you instead."),
        feature(11, "Drunkard's Luck", "When you have disadvantage on an attack roll, ability check or saving throw, you can spend 2 ki points to cancel it."),
        feature(17, 'Intoxicated Frenzy', "When you use Flurry Of Blows, you can make up to three more attacks with it, for five in total, if each is against a different creature."),
      ],
    },
    'Kensei': {
      description: "Monks of the Way of the Kensei train with a weapon until it is simply another part of the arm. They treat a good blade the way a calligrapher treats a brush.",
      features: [
        feature(3, 'Path Of The Kensei', ({ level }) => `Choose ${by(level, [[3, 'two'], [6, 'three'], [11, 'four'], [17, 'five']])} types of weapon that aren't heavy or special, at least one melee and one ranged. They are kensei weapons: you are proficient with them and they count as monk weapons. Longbows are allowed too.\nThey also give you these:\n* Agile Parry: if you make an unarmed strike in your Attack action while holding a melee one, you have +2 AC until your next turn starts\n* Kensei's Shot: as a bonus action, your ranged ones deal an extra 1d4 damage this turn\n* Way Of The Brush: you are proficient with calligrapher's supplies or painter's supplies`),
        feature(6, 'One With The Blade', ({ level }) => `Your kensei weapons count as magical.\nOnce on each of your turns when you hit with one, you can spend 1 ki point to deal extra damage equal to your Martial Arts die, a d${by(level, [[6, 6], [11, 8], [17, 10]])}.`),
        feature(11, 'Sharpen The Blade', "As a bonus action, spend up to 3 ki points to give a kensei weapon the same bonus to its attack and damage rolls for 1 minute. It has no effect on a weapon that already has such a bonus."),
        feature(17, 'Unerring Accuracy', "Once on each of your turns, you can reroll an attack with a monk weapon that misses."),
      ],
    },
    'Sun Soul': {
      description: "Monks of the Way of the Sun Soul have learned to turn their inner energy into light, and then to throw it at people. They believe everyone has the same light inside.",
      features: [
        feature(3, 'Radiant Sun Bolt', ({ level }) => `You can throw bolts of light in place of attacks in your Attack action. They are ranged spell attacks with a range of 30 feet, using Dexterity, and you are proficient with them. Each deals 1d${by(level, [[3, 4], [5, 6], [11, 8], [17, 10]])} + your Dexterity modifier radiant damage.\nAfter doing so, you can spend 1 ki point to throw two more as a bonus action.`),
        feature(6, 'Searing Arc Strike', ({ level }) => `Straight after you take the Attack action, you can spend 2 ki points to cast burning hands as a bonus action. Each further point casts it one level higher, up to ${Math.floor(level / 2)} points in all.`),
        feature(11, 'Searing Sunburst', "As an action, you hurl an orb that bursts within 150 feet. Each creature within 20 feet of that point makes a Constitution saving throw or takes 2d6 radiant damage. You can spend up to 3 ki points to add 2d6 for each.\nA creature behind total cover that light can't get through doesn't need to save."),
        feature(17, 'Sun Shield', "You can shine with bright light for 30 feet, and switch it on or off as a bonus action. When a creature hits you with a melee attack while you shine, you can use your reaction to deal it 5 + your Wisdom modifier radiant damage."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Astral Self': {
      description: "Monks of the Way of the Astral Self see the body as a loose fit for what is inside it. With practice they can call the rest of themselves out, usually arms first.",
      features: [
        feature(3, 'Arms Of The Astral Self', ({ level }) => `As a bonus action, spend 1 ki point to summon spectral arms for 10 minutes. Each creature of your choice within 10 feet makes a Dexterity saving throw or takes two rolls of your Martial Arts die, a d${by(level, [[3, 4], [5, 6], [11, 8], [17, 10]])}, in force damage.\nWhile you have the arms:\n* You can use Wisdom in place of Strength for checks and saves\n* Their unarmed strikes have 5 feet more reach on your turn and deal force damage\n* Those strikes can use Wisdom for attack and damage rolls`),
        feature(6, 'Visage Of The Astral Self', "As a bonus action, or together with the arms, spend 1 ki point to summon a spectral mask for 10 minutes:\n* You can see normally in darkness, even magical, out to 120 feet\n* You have advantage on Insight and Intimidation checks\n* You can speak so that only one creature within 60 feet hears, or so that everyone within 600 feet does"),
        feature(11, 'Body Of The Astral Self', "While you have both the arms and the mask, a spectral body appears too:\n* When you take acid, cold, fire, force, lightning or thunder damage, you can use your reaction to reduce it by 1d10 + your Wisdom modifier\n* Once on each of your turns, a hit with the arms deals extra damage equal to your Martial Arts die"),
        feature(17, 'Awakened Astral Self', "As a bonus action, spend 5 ki points to summon the arms, mask and body for 10 minutes. While they last, you have +2 AC, and can attack three times with your Extra Attack if every attack uses the arms."),
      ],
    },
    'Mercy': {
      description: "Monks of the Way of Mercy know the body well enough to mend it or to stop it. They often wear masks when they do either, and people are not always sure which they came for.",
      features: [
        feature(3, 'Implements Of Mercy', "You are proficient in Insight and Medicine, and with a herbalism kit, which are already included on this sheet. You also have a mask of your own.", { skills: ['Insight', 'Medicine'], tools: ['Herbalism kit'] }),
        feature(3, 'Hand Of Healing', ({ level }) => `As an action, spend 1 ki point to touch a creature and restore 1d${by(level, [[3, 4], [5, 6], [11, 8], [17, 10]])} + your Wisdom modifier hit points. When you use Flurry Of Blows, this can replace one of the strikes without costing more ki.${level >= 6 ? '\nIt can also end one disease, or one condition making the creature blinded, deafened, paralysed, poisoned or stunned.' : ''}`),
        feature(3, 'Hand Of Harm', ({ level }) => `Once a turn when you hit with an unarmed strike, spend 1 ki point to deal an extra 1d${by(level, [[3, 4], [5, 6], [11, 8], [17, 10]])} + your Wisdom modifier necrotic damage.${level >= 6 ? ' It can also poison the creature until the end of your next turn.' : ''}`),
        feature(6, "Physician's Touch", "Your Hand Of Healing can end a disease or condition, and your Hand Of Harm can poison."),
        feature(11, 'Flurry Of Healing And Harm', "When you use Flurry Of Blows, you can replace each strike with Hand Of Healing at no extra cost. You can also use Hand Of Harm with one of the strikes for no ki, still once a turn."),
        feature(17, 'Hand Of Ultimate Mercy', "As an action, spend 5 ki points to touch someone who died in the last 24 hours. They return to life with 4d10 + your Wisdom modifier hit points, free of the conditions Hand Of Healing can end.\nYou must finish a long rest before you can do so again."),
      ],
    },
  },

  Rogue: {
    // Xanathar's Guide to Everything
    'Inquisitive': {
      description: "Inquisitives notice things. A scuffed floor, a pause before an answer or a clean cuff on a dirty coat tells them all they need, and they would quite like you to explain it.",
      features: [
        feature(3, 'Ear For Deceit', "When you make a Wisdom (Insight) check to tell whether someone is lying, a d20 roll of 7 or lower counts as an 8."),
        feature(3, 'Eye For Detail', "As a bonus action, you can make a Perception check to spot something hidden, or an Investigation check to find or make sense of clues."),
        feature(3, 'Insightful Fighting', "As a bonus action, make an Insight check against the Deception check of a creature you can see. If you win, for 1 minute you can use Sneak Attack on it without advantage, as long as you don't have disadvantage."),
        feature(9, 'Steady Eye', "You have advantage on Perception and Investigation checks if you move no more than half your speed on the same turn."),
        feature(13, 'Unerring Eye', "As an action, you sense any illusion, disguised shapechanger or other magic meant to deceive within 30 feet, though not what it hides.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."),
        feature(17, 'Eye For Weakness', "Your Sneak Attack deals an extra 3d6 damage to a creature under your Insightful Fighting."),
      ],
    },
    'Mastermind': {
      description: "Masterminds win with secrets, favours and a plan made last week. They are happy to let someone else hold the sword, as long as it is pointed the right way.",
      features: [
        feature(3, 'Master Of Intrigue', "You are proficient with a disguise kit, a forgery kit and one gaming set. You also know two more languages, which you can add by hand.\nYou can copy a creature's speech and accent after hearing it for a minute, if you know the language.", { tools: ['Disguise kit', 'Forgery Kit', 'One type of gaming set'] }),
        feature(3, 'Master Of Tactics', "You can Help as a bonus action. When you help someone attack, the target can be up to 30 feet from you if it can see or hear you."),
        feature(9, 'Insightful Manipulator', "After watching or talking with a creature for a minute outside combat, you learn how it compares with you in two of these: Intelligence, Wisdom, Charisma and class levels."),
        feature(13, 'Misdirection', "When you are attacked while a creature within 5 feet gives you cover, you can use your reaction to make that creature the target instead."),
        feature(17, 'Soul Of Deceit', "Your thoughts can't be read unless you allow it, and you can offer false ones if you win a Deception check against the reader's Insight. Magic always says you are telling the truth if you want it to, and can't make you tell it."),
      ],
    },
    'Scout': {
      description: "Scouts work ahead of everyone else, usually alone and usually outdoors. They come back with a good idea of what is over the hill, and leave no sign that they were there.",
      features: [
        feature(3, 'Skirmisher', "When an enemy ends its turn within 5 feet of you, you can use your reaction to move up to half your speed without provoking opportunity attacks."),
        feature(3, 'Survivalist', "You are proficient in Nature and Survival, and your proficiency bonus is doubled for both. The skills on this sheet already include it.", { skills: ['Nature', 'Survival'], expertise: ['Nature', 'Survival'] }),
        feature(9, 'Superior Mobility', "Your walking speed increases by 10 feet, already included on this sheet. Any climbing or swimming speed you have increases too."),
        feature(13, 'Ambush Master', "You have advantage on initiative rolls. The first creature you hit in the first round of a combat is easier to strike: attacks against it have advantage until your next turn starts."),
        feature(17, 'Sudden Strike', "If you take the Attack action, you can make one more attack as a bonus action. It can use Sneak Attack even if you already have this turn, but not on the same target twice."),
      ],
    },
    'Swashbuckler': {
      description: "Swashbucklers fight as if someone is watching, and prefer it when someone is. Behind the showmanship is a very quick blade and a good sense of when to leave.",
      features: [
        feature(3, 'Fancy Footwork', "A creature you make a melee attack against can't make opportunity attacks against you for the rest of your turn."),
        feature(3, 'Rakish Audacity', "You add your Charisma modifier to initiative rolls. The initiative on this sheet already includes it.\nYou don't need advantage to use Sneak Attack on a creature within 5 feet if nobody else is within 5 feet of you and you don't have disadvantage."),
        feature(9, 'Panache', "As an action, make a Persuasion check against the Insight check of a creature that can hear you and shares a language. If you win, it depends on how it feels about you:\n* Hostile: for 1 minute it has disadvantage on attacks against anyone else, and can't make opportunity attacks against others\n* Not hostile: it is charmed for 1 minute and treats you as a friend"),
        feature(13, 'Elegant Manoeuvre', "As a bonus action, you have advantage on the next Acrobatics or Athletics check you make this turn."),
        feature(17, 'Master Duellist', "When you miss with an attack roll, you can roll it again with advantage.\nYou must finish a short or long rest before you can do so again."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Phantom': {
      description: "Phantoms have some tie to death that they may not have asked for. The dead tell them things and lend them skills, and in return they carry a few small tokens of the departed.",
      features: [
        feature(3, 'Whispers Of The Dead', "After a short or long rest, a ghostly presence gives you proficiency in one skill or tool until you use this again."),
        feature(3, 'Wails From The Grave', ({ level }) => `Straight after you use Sneak Attack, you can deal ${Math.ceil(Math.ceil(level / 2) / 2)}d6 necrotic damage to a second creature within 30 feet of the first.${level >= 17 ? ' The first creature takes it too.' : ''}\nYou have as many uses as your proficiency bonus, and they return after a long rest.`),
        feature(9, 'Tokens Of The Departed', "When a creature you can see dies within 30 feet, you can use your reaction to catch a scrap of its soul as a trinket. You can hold as many as your proficiency bonus. They do these things for you:\n* While you carry one, you have advantage on death saves and Constitution saves\n* Destroy one when you use Sneak Attack to use Wails From The Grave without spending a use\n* Destroy one as an action to ask its spirit a question"),
        feature(13, 'Ghost Walk', "As a bonus action, for 10 minutes you have a flying speed of 10 feet, can hover, and attacks against you have disadvantage. You can move through creatures and objects, but take 1d10 force damage if you end your turn inside one.\nYou can do this once between long rests, or by destroying a soul trinket."),
        feature(17, "Death's Friend", "Your Wails From The Grave hurt both creatures. If you have no soul trinkets after a long rest, one appears in your hand."),
      ],
    },
    'Soulknife': {
      description: "Soulknives carry no weapon that a guard could find. Their blades are made of thought, appear when needed and leave no mark behind.",
      features: [
        feature(3, 'Psionic Power', ({ level }) => `You have ${2 * proficiency(level)} psionic energy dice, which are d${psionicDie(level)}s. They return after a long rest, and you can regain one as a bonus action once between short or long rests.\nUse them for these:\n* Psi-Bolstered Knack: when you fail a check with a skill or tool you are proficient in, add a die, which is only spent if you then succeed\n* Psychic Whispers: as an action, speak by telepathy with as many creatures as your proficiency bonus for hours equal to a die roll, free the first time each day`),
        feature(3, 'Psychic Blades', "When you take the Attack action with an empty hand, you can make a blade of thought and attack with it. It is a simple melee weapon with the finesse and thrown (60 feet) properties, dealing 1d6 psychic damage. It vanishes after the attack.\nIf your other hand is free, you can attack with a second as a bonus action for 1d4 damage. You add your ability modifier to both."),
        feature(9, 'Soul Blades', "You have two more uses for your psionic energy dice:\n* Homing Strikes: when a Psychic Blade misses, add a die to the attack, which is only spent if it then hits\n* Psychic Teleportation: as a bonus action, throw a blade up to 10 feet for each point on a die and teleport to it"),
        feature(13, 'Psychic Veil', "As an action, you turn invisible for up to 1 hour, or until you deal damage or force a saving throw.\nYou can do this once between long rests, and again for a psionic energy die."),
        feature(17, 'Rend Mind', "When you use Sneak Attack with a Psychic Blade, the target makes a Wisdom saving throw (DC 8 + your proficiency bonus + your Dexterity modifier) or is stunned for 1 minute. It repeats the save at the end of each of its turns.\nYou can do this once between long rests, and again for three psionic energy dice."),
      ],
    },
  },
};
