// Druid and ranger subclasses. See index.js for what each part means.
import { by, proficiency, feature } from '../steps.js';

export default {
  Druid: {
    // Xanathar's Guide to Everything
    'Dreams': {
      description: "Druids of the Circle of Dreams have ties to the Feywild and its gentler side. They look after the tired and the hurt, and the places they camp are oddly peaceful.",
      features: [
        feature(2, 'Balm Of The Summer Court', ({ level }) => `You have ${level} d6s of fey energy, which return after a long rest. As a bonus action, choose a creature within 120 feet and spend up to ${Math.floor(level / 2)} of them. It regains the total in hit points, and gains 1 temporary hit point for each die.`),
        feature(6, 'Hearth Of Moonlight And Shadow', "During a short or long rest, you can shelter a 30-foot-radius sphere from notice. Inside it, you and your allies have a +5 bonus to Stealth and Perception checks, and light from fires can't be seen from outside."),
        feature(10, 'Hidden Paths', "As a bonus action, you can teleport up to 60 feet to a space you can see. Or as an action, you can teleport a willing creature you touch up to 30 feet.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."),
        feature(14, 'Walker In Dreams', "After a short rest, you can cast one of these without a slot or materials: dream, with you as the messenger; scrying; or teleportation circle, leading to where you last finished a long rest on this plane.\nYou must finish a long rest before you can do so again."),
      ],
    },
    'Shepherd': {
      description: "Druids of the Circle of the Shepherd speak for animals and fey that can't speak for themselves. They are rarely alone, and never short of help.",
      features: [
        feature(2, 'Speech Of The Woods', "You can speak, read and write Sylvan, which you can add to your languages by hand. Beasts understand your speech, and you can make out their noises and movements."),
        feature(2, 'Spirit Totem', ({ level }) => `As a bonus action, you summon a spirit within 60 feet for 1 minute. It affects creatures of your choice within 30 feet of it:\n* Bear: each gains ${5 + level} temporary hit points at once, and has advantage on Strength checks and saves\n* Hawk: you can use your reaction to give advantage on an attack against a target in the area, and each has advantage on Perception checks\n* Unicorn: each has advantage on checks to detect creatures there, and regains ${level} hit points when you use a slot to heal anyone in the area\nYou must finish a short or long rest before you can do so again.`),
        feature(6, 'Mighty Summoner', "Beasts and fey you summon with a spell have 2 more hit points for each Hit Die, and their natural weapons count as magical."),
        feature(10, 'Guardian Spirit', ({ level }) => `A beast or fey you summoned with a spell regains ${Math.floor(level / 2)} hit points when it ends its turn in your Spirit Totem's area.`),
        feature(14, 'Faithful Summons', "If you drop to 0 hit points or are incapacitated against your will, four beasts of challenge rating 2 or lower appear within 20 feet to protect you, as if by a 9th-level conjure animals. They last an hour.\nYou must finish a long rest before this can happen again."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Spores': {
      description: "Druids of the Circle of Spores find beauty in mould, rot and what grows from them. Death is only a stage in the cycle to them, and they don't see why it should be the last one.",
      gives: [
        [2, 'Chill Touch'], [3, 'Blindness/Deafness'], [3, 'Gentle Repose'], [5, 'Animate Dead'], [5, 'Gaseous Form'],
        [7, 'Blight'], [7, 'Confusion'], [9, 'Cloudkill'], [9, 'Contagion'],
      ],
      features: [
        feature(2, 'Halo Of Spores', ({ level }) => `When a creature moves into a space within 10 feet of you or starts its turn there, you can use your reaction to deal it 1d${by(level, [[2, 4], [6, 6], [10, 8], [14, 10]])} necrotic damage unless it succeeds on a Constitution saving throw.`),
        feature(2, 'Symbiotic Entity', ({ level }) => `As an action, you can spend a use of Wild Shape to gain ${4 * level} temporary hit points for 10 minutes instead of changing shape. While you have them, you roll your Halo Of Spores damage twice and add it up, and your melee weapon attacks deal an extra 1d6 necrotic damage.`),
        feature(6, 'Fungal Infestation', "When a Small or Medium beast or humanoid dies within 10 feet, you can use your reaction to raise it as a zombie with 1 hit point for an hour. It obeys you but can only attack once a turn.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."),
        feature(10, 'Spreading Spores', "While your Symbiotic Entity lasts, you can use a bonus action to throw spores into a 10-foot cube within 30 feet for 1 minute. A creature that enters or starts its turn there saves against your Halo Of Spores damage, once a turn. You can't use the reaction while the cube lasts."),
        feature(14, 'Fungal Body', "You can't be blinded, deafened, frightened or poisoned. A critical hit against you counts as a normal hit unless you are incapacitated."),
      ],
    },
    'Stars': {
      description: "Druids of the Circle of Stars read the night sky and write down what it tells them. In a fight they take on the shape of a constellation, which at least makes them easy to find.",
      gives: [[2, 'Guidance'], [2, 'Guiding Bolt']],
      features: [
        feature(2, 'Star Map', ({ level }) => `You have made a star chart, which you can use as a focus. While you hold it, you know guidance and always have guiding bolt prepared, both included in your spell list.\nYou can cast guiding bolt without a slot ${proficiency(level)} times between long rests.`),
        feature(2, 'Starry Form', ({ level }) => `As a bonus action, you can spend a use of Wild Shape to become a glowing figure for 10 minutes instead of a beast. Choose a constellation${level >= 10 ? ', and change it at the start of each turn if you like' : ''}:\n* Archer: at once, and as a bonus action on later turns, make a ranged spell attack within 60 feet for ${level >= 10 ? 2 : 1}d8 + your Wisdom modifier radiant damage\n* Chalice: when you heal with a spell slot, you or a creature within 30 feet regains ${level >= 10 ? 2 : 1}d8 + your Wisdom modifier hit points\n* Dragon: on Intelligence and Wisdom checks, and saves to keep concentration, a d20 roll of 9 or lower counts as a 10${level >= 10 ? ', and you have a flying speed of 20 feet' : ''}`),
        feature(6, 'Cosmic Omen', ({ level }) => `After a long rest, roll a die. Until your next, you can use your reaction when a creature within 30 feet makes an attack roll, ability check or saving throw:\n* Weal (even): add 1d6 to the roll\n* Woe (odd): take 1d6 from the roll\nYou can do this ${proficiency(level)} times between long rests.`),
        feature(10, 'Twinkling Constellations', "The constellations of your Starry Form are stronger, and you can change between them at the start of each of your turns."),
        feature(14, 'Full Of Stars', "While in your Starry Form, you have resistance to bludgeoning, piercing and slashing damage."),
      ],
    },
    'Wildfire': {
      description: "Druids of the Circle of Wildfire know that some forests need to burn. They share their lives with a spirit of flame, and they are as interested in what grows afterwards.",
      spells: ['Burning Hands', 'Cure Wounds', 'Flaming Sphere', 'Scorching Ray', 'Plant Growth', 'Revivify', 'Aura of Life', 'Fire Shield', 'Flame Strike', 'Mass Cure Wounds'],
      features: [
        feature(2, 'Summon Wildfire Spirit', ({ level }) => `As an action, you can spend a use of Wild Shape to summon a spirit of fire within 30 feet for an hour. Each other creature within 10 feet of it makes a Dexterity saving throw or takes 2d6 fire damage.\nIt has ${5 + 5 * level} hit points, acts after you and obeys you, but only Dodges unless you use a bonus action to command it.`),
        feature(6, 'Enhanced Bond', "While your wildfire spirit is with you, you add 1d8 to one roll of any spell that deals fire damage or restores hit points. You can cast spells with a range as if from the spirit's space."),
        feature(10, 'Cauterising Flames', "When a Small or larger creature dies within 30 feet of you or your spirit, a flame stays there for 1 minute. When a creature enters its space, you can use your reaction to put it out, and either heal the creature or deal it fire damage of 2d10 + your Wisdom modifier.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
        feature(14, 'Blazing Revival', "If you drop to 0 hit points while your spirit is within 120 feet, it can drop to 0 instead. You then regain half your hit points and stand up.\nYou must finish a long rest before this can happen again."),
      ],
    },
  },

  Ranger: {
    // Xanathar's Guide to Everything
    'Gloom Stalker': {
      description: "Gloom Stalkers are at home in the dark places others avoid. They wait in caves, alleys and under dead trees for things that think the dark belongs to them.",
      gives: [[3, 'Disguise Self'], [5, 'Rope Trick'], [9, 'Fear'], [13, 'Greater Invisibility'], [17, 'Seeming']],
      features: [
        feature(3, 'Dread Ambusher', "You add your Wisdom modifier to initiative rolls. The initiative on this sheet already includes it.\nOn your first turn in combat, your speed is 10 feet higher, and you can make one more attack in your Attack action. If it hits, it deals an extra 1d8 damage."),
        feature(3, 'Umbral Sight', "You have darkvision out to 60 feet, or 30 feet further than you already had. Creatures that rely on darkvision to see you in darkness can't."),
        feature(7, 'Iron Mind', "You are proficient in Wisdom saving throws. The saves on this sheet already include it.", { saves: ['Wisdom'] }),
        feature(11, "Stalker's Flurry", "Once on each of your turns when you miss with a weapon attack, you can make another."),
        feature(15, 'Shadowy Dodge', "When a creature attacks you without advantage, you can use your reaction to give the roll disadvantage."),
      ],
    },
    'Horizon Walker': {
      description: "Horizon Walkers guard the doors between worlds. They follow threats through portals, close them behind them and always seem to know a shorter way round.",
      gives: [[3, 'Protection from Evil and Good'], [5, 'Misty Step'], [9, 'Haste'], [13, 'Banishment'], [17, 'Teleportation Circle']],
      features: [
        feature(3, 'Detect Portal', "As an action, you sense the distance and direction to the closest portal to another plane within 1 mile.\nYou must finish a short or long rest before you can do so again."),
        feature(3, 'Planar Warrior', ({ level }) => `As a bonus action, choose a creature within 30 feet. The next time you hit it with a weapon this turn, all the attack's damage becomes force damage, and it takes an extra ${level >= 11 ? 2 : 1}d8.`),
        feature(7, 'Ethereal Step', "As a bonus action, you can cast etherealness without a slot, but it ends at the end of the turn.\nYou must finish a short or long rest before you can do so again."),
        feature(11, 'Distant Strike', "When you take the Attack action, you can teleport up to 10 feet before each attack. If you attack at least two different creatures, you can make one more attack against a third."),
        feature(15, 'Spectral Defence', "When an attack damages you, you can use your reaction to have resistance to all of its damage."),
      ],
    },
    'Monster Slayer': {
      description: "Monster Slayers hunt vampires, dragons, evil fey and anything else with a legend attached. They prepare carefully, since the ones who didn't are part of the legend.",
      gives: [[3, 'Protection from Evil and Good'], [5, 'Zone of Truth'], [9, 'Magic Circle'], [13, 'Banishment'], [17, 'Hold Monster']],
      features: [
        feature(3, "Hunter's Sense", "As an action, choose a creature within 60 feet to learn its damage immunities, resistances and vulnerabilities. If it is hidden from divination, you sense that it has none.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."),
        feature(3, "Slayer's Prey", "As a bonus action, choose a creature within 60 feet. The first time on each of your turns that you hit it with a weapon, it takes an extra 1d6 damage. This lasts until you rest or choose another."),
        feature(7, 'Supernatural Defence', "When the target of your Slayer's Prey makes you roll a saving throw or a check to escape its grapple, you add 1d6."),
        feature(11, "Magic-User's Nemesis", "When a creature within 60 feet casts a spell or teleports, you can use your reaction to stop it unless it succeeds on a Wisdom saving throw.\nYou must finish a short or long rest before you can do so again."),
        feature(15, "Slayer's Counter", "When the target of your Slayer's Prey makes you roll a saving throw, you can use your reaction to attack it with a weapon first. If you hit, you also succeed on the save."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Fey Wanderer': {
      description: "Fey Wanderers have been touched by the Feywild and never quite left it. They are charming, a little uncanny, and flowers sometimes grow where they have slept.",
      gives: [[3, 'Charm Person'], [5, 'Misty Step'], [9, 'Dispel Magic'], [11, 'Summon Fey'], [13, 'Dimension Door'], [17, 'Mislead']],
      features: [
        feature(3, 'Dreadful Strikes', ({ level }) => `When you hit a creature with a weapon, you can deal it an extra 1d${level >= 11 ? 6 : 4} psychic damage, once a turn for each creature.`),
        feature(3, 'Otherworldly Glamour', "You add your Wisdom modifier (minimum of +1) to Charisma checks, which the skills on this sheet already include.\nYou are also proficient in one more skill, which is already included.", { choose_skills: ['Deception', 'Performance', 'Persuasion'] }),
        feature(7, 'Beguiling Twist', "You have advantage on saves against being charmed or frightened.\nWhen you or a creature within 120 feet succeeds on such a save, you can use your reaction to make another creature within 120 feet of you save against Wisdom, or be charmed or frightened by you for 1 minute."),
        feature(11, 'Fey Reinforcements', "You know the summon fey spell, on top of the usual number. You can cast it without its material component, and once between long rests without a slot. You can also choose to cast it without concentration, but it then lasts only 1 minute."),
        feature(15, 'Misty Wanderer', "You can cast misty step without a slot as many times as your Wisdom modifier (at least once) between long rests. Each time, you can bring a willing creature within 5 feet with you."),
      ],
    },
    'Swarmkeeper': {
      description: "Swarmkeepers are never alone. A cloud of insects, birds, twigs or tiny fey goes everywhere with them, and it has strong opinions about their enemies.",
      gives: [[3, 'Faerie Fire'], [3, 'Mage Hand'], [5, 'Web'], [9, 'Gaseous Form'], [13, 'Arcane Eye'], [17, 'Insect Plague']],
      features: [
        feature(3, 'Gathered Swarm', ({ level }) => `Once on each of your turns, straight after you hit a creature, your swarm can do one of these:\n* Deal it 1d${level >= 11 ? 8 : 6} piercing damage\n* Move it up to 15 feet sideways unless it succeeds on a Strength saving throw${level >= 11 ? ', and knock it prone' : ''}\n* Move you 5 feet sideways${level >= 11 ? ', and give you half cover until your next turn starts' : ''}`),
        feature(3, 'Swarmkeeper Magic', "You know the mage hand cantrip, and your swarm takes the place of the hand. It and your other swarmkeeper spells are included in your spell list."),
        feature(7, 'Writhing Tide', "As a bonus action, your swarm lifts you. For 1 minute you have a flying speed of 10 feet and can hover.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
        feature(11, 'Mighty Swarm', "Your Gathered Swarm is stronger. It deals more damage, knocks down creatures it moves and gives you cover when it moves you."),
        feature(15, 'Swarming Dispersal', "When you take damage, you can use your reaction to have resistance to it, vanish into your swarm and teleport up to 30 feet.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
      ],
    },
  },
};
