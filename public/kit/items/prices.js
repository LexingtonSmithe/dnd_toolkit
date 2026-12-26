// What magic items cost, in gold pieces, from "Sane Magical Prices": the list by Saidoro, laid out by SalmonSquire, with help from Giant in the Playground, r/DnDNext and EN World.
// The prices and the five lists are theirs, and the names are the ones in magic.js and beyond.js. A name can be a whole family, such as every Ring of Resistance.
// An item priced by the piece has the price of each instead of one number, and `per` is what the price is for.
export const SOURCE = 'Sane Magical Prices, by Saidoro';

export const LISTS = {
  consumable: 'Used up a set number of times, then gone.',
  combat: 'Mostly for killing things, or not being killed.',
  noncombat: 'Mostly for solving problems without a fight.',
  summoning: 'Brings creatures to fight or help.',
  gamechanging: 'Can change how the campaign is played, so decide whether to allow it first.',
};

const fireballs = { '1 bead': 300, '2 beads': 480, '3 beads': 960, '4 beads': 1600, '5 beads': 3840, '6 beads': 7680 };

export const prices = {
  consumable: {
    'Spell Scroll (Cantrip)': 10, 'Spell Scroll (1st level)': 60, 'Spell Scroll (2nd level)': 120, 'Spell Scroll (3rd level)': 200, 'Spell Scroll (4th level)': 320, 'Spell Scroll (5th level)': 640,
    'Spell Scroll (6th level)': 1280, 'Spell Scroll (7th level)': 2560, 'Spell Scroll (8th level)': 5120, 'Spell Scroll (9th level)': 10240, 'Scroll of Protection': 180,
    'Ammunition, +1': { price: 25, per: 'piece' }, 'Ammunition, +2': { price: 100, per: 'piece' }, 'Ammunition, +3': { price: 400, per: 'piece' }, 'Arrow of Slaying': { price: 600, per: 'arrow' },
    'Potion of Healing': 50, 'Potion of Greater Healing': 150, 'Potion of Superior Healing': 450, 'Potion of Supreme Healing': 1350,
    'Potion of Animal Friendship': 200, 'Potion of Clairvoyance': 960, 'Potion of Climbing': 180, 'Potion of Diminution': 270, 'Potion of Fire Breath': 150, 'Potion of Flying': 500, 'Potion of Gaseous Form': 300,
    'Potion of Growth': 270, 'Potion of Heroism': 180, 'Potion of Invisibility': 180, 'Potion of Invulnerability': 3840, 'Potion of Mind Reading': 180, 'Potion of Poison': 100, 'Potion of Resistance': 300,
    'Potion of Speed': 400, 'Potion of Vitality': 960, 'Potion of Water Breathing': 180, 'Philter of Love': 90, 'Elixir of Health': 120, 'Oil of Etherealness': 1920, 'Oil of Sharpness': 3200, 'Oil of Slipperiness': 480,
    'Anchor Feather Token': 50, 'Bird Feather Token': 3000, 'Fan Feather Token': 250, 'Swan Boat Feather Token': 3000, 'Whip Feather Token': 250,
    'Bead of Force': 960, 'Chime of Opening': 1500, 'Deck of Illusions': 6120, 'Dust of Disappearance': 300, 'Dust of Dryness': { price: 120, per: 'pellet' }, 'Dust of Sneezing and Choking': 480, 'Elemental Gem': 960,
    'Gem of Brightness': 5000, 'Horn of Blasting': 450, 'Ioun Stone of Absorption': 2400, 'Ioun Stone of Greater Absorption': 31000, 'Marvellous Pigments': 200, 'Necklace of Fireballs': { prices: fireballs },
    'Restorative Ointment': { price: 120, per: 'dose' }, 'Robe of Useful Items': { note: 'Five times what its patches are worth.' }, 'Rod of Absorption': 50000, 'Sovereign Glue': 400, 'Universal Solvent': 300,
    'Talisman of Pure Good': 71680, 'Talisman of Ultimate Evil': 61440,
  },
  combat: {
    'Weapon, +1': 1000, 'Weapon, +2': 4000, 'Weapon, +3': 16000, 'Vicious Weapon': 350, 'Weapon of Warning': 60000, 'Dagger of Venom': 2500, 'Dancing Sword': 2000, 'Dragon Slayer': 8000, 'Dwarven Thrower': 18000, 'Flame Tongue': 5000,
    'Frost Brand': 2200, 'Giant Slayer': 7000, 'Hammer of Thunderbolts': 16000, 'Holy Avenger': 165000, 'Javelin of Lightning': 1500, 'Mace of Disruption': 8000, 'Mace of Smiting': 7000, 'Mace of Terror': 8000,
    'Nine Lives Stealer': { price: 8000, note: 'With all of its charges.' }, 'Oathbow': 3500, 'Scimitar of Speed': 6000, 'Sun Blade': 12000, 'Sword of Answering': 36000, 'Sword of Life Stealing': 1000, 'Sword of Sharpness': 1700,
    'Sword of Wounding': 2000, 'Vorpal Sword': 24000,
    'Adamantine Armour': 500, 'Animated Shield': 6000, 'Armour of Resistance': 6000, 'Arrow-Catching Shield': 6000, 'Dragon Scale Mail': 4000, 'Efreeti Chain': 20000, 'Elven Chain': 4000, 'Glamoured Studded Leather Armour': 2000,
    'Mithral Armour': 800, 'Sentinel Shield': 20000, 'Shield of Missile Attraction': 6000, 'Spellguard Shield': 50000,
    'Amulet of Health': 8000, 'Belt of Dwarvenkind': 6000, 'Boots of Speed': 4000, 'Bracers of Archery': 1500, 'Bracers of Defence': 6000, 'Brooch of Shielding': 7500, 'Circlet of Blasting': 1500, 'Cloak of Displacement': 60000,
    'Cloak of Protection': 3500, 'Gauntlets of Ogre Power': 8000, 'Gloves of Missile Snaring': 3000, 'Headband of Intellect': 8000, 'Iron Bands of Binding': 4000, 'Mantle of Spell Resistance': 30000, 'Pearl of Power': 6000,
    'Necklace of Prayer Beads': { prices: { Blessing: 2000, Curing: 4000, Favour: 32000, Smiting: 1500, Summons: 128000, 'Wind walking': 96000 }, per: 'bead' },
    'Periapt of Wound Closure': 5000, 'Pipes of Haunting': 6000, 'Pipes of the Sewers': 2000, 'Robe of Scintillating Colours': 6000, 'Robe of Stars': 60000, 'Rope of Entanglement': 4000, 'Saddle of the Cavalier': 2000,
    'Scarab of Protection': 36000, 'Stone of Good Luck (Luckstone)': 4200, 'Wind Fan': 1500,
    'Instrument of the Bards (Anstruth Harp)': 109000, 'Instrument of the Bards (Canaith Mandolin)': 30000, 'Instrument of the Bards (Cli Lyre)': 35000, 'Instrument of the Bards (Doss Lute)': 28500,
    'Instrument of the Bards (Fochlucan Bandore)': 26500, 'Instrument of the Bards (Mac-Fuirmidh Cittern)': 27000, 'Instrument of the Bards (Ollamh Harp)': 125000,
    'Ioun Stone of Agility': 3000, 'Ioun Stone of Awareness': 12000, 'Ioun Stone of Fortitude': 3000, 'Ioun Stone of Insight': 3000, 'Ioun Stone of Intellect': 3000, 'Ioun Stone of Leadership': 3000, 'Ioun Stone of Mastery': 15000,
    'Ioun Stone of Protection': 1200, 'Ioun Stone of Regeneration': 4000, 'Ioun Stone of Reserve': 6000, 'Ioun Stone of Strength': 3000,
    'Ring of Evasion': 5000, 'Ring of Fire Elemental Command': 17000, 'Ring of Free Action': 20000, 'Ring of Protection': 3500, 'Ring of Resistance': 6000, 'Ring of Shooting Stars': 14000, 'Ring of Spell Storing': 24000,
    'Ring of Spell Turning': 30000, 'Ring of Water Elemental Command': 25000, 'Ring of the Ram': 5000,
    'Rod of Alertness': 25000, 'Rod of Lordly Might': 28000, 'Rod of the Pact Keeper, +1': 12000, 'Rod of the Pact Keeper, +2': 16000, 'Rod of the Pact Keeper, +3': 28000, 'Tentacle Rod': 5000,
    'Staff of Charming': 12000, 'Staff of Fire': 16000, 'Staff of Frost': 26000, 'Staff of Healing': 13000, 'Staff of Striking': 21000, 'Staff of Swarming Insects': 16000, 'Staff of Thunder and Lightning': 10000,
    'Staff of Withering': 3000, 'Staff of the Adder': 1800, 'Staff of the Woodlands': 44000,
    'Wand of Binding': 10000, 'Wand of Enemy Detection': 4000, 'Wand of Fear': 10000, 'Wand of Fireballs': 32000, 'Wand of Lightning Bolts': 32000, 'Wand of Magic Missiles': 8000, 'Wand of Paralysis': 16000, 'Wand of Polymorph': 32000,
    'Wand of Web': 8000, 'Wand of the War Mage, +1': 1200, 'Wand of the War Mage, +2': 4800, 'Wand of the War Mage, +3': 19200,
  },
  noncombat: {
    'Amulet of Proof against Detection and Location': 20000, 'Apparatus of the Crab': 10000, 'Bag of Holding': 4000, 'Boots of Elvenkind': 2500, 'Boots of Levitation': 4000, 'Boots of Striding and Springing': 5000,
    'Boots of the Winterlands': 10000, 'Cap of Water Breathing': 1000, 'Cape of the Mountebank': 8000, 'Cloak of Arachnida': 5000, 'Cloak of Elvenkind': 5000, 'Cloak of the Bat': 6000, 'Cloak of the Manta Ray': 6000, 'Cube of Force': 16000,
    'Dimensional Shackles': 3000, 'Driftglobe': 750, 'Efficient Quiver': 1000, 'Eversmoking Bottle': 1000, 'Eyes of Charming': 3000, 'Eyes of Minute Seeing': 2500, 'Eyes of the Eagle': 2500, 'Folding Boat': 10000, 'Gem of Seeing': 32000,
    'Gloves of Swimming and Climbing': 2000, 'Gloves of Thievery': 5000, 'Goggles of Night': 1500, 'Handy Haversack': 2000, 'Hat of Disguise': 5000, 'Helm of Comprehending Languages': 500, 'Helm of Telepathy': 12000,
    'Horseshoes of Speed': 5000, 'Horseshoes of a Zephyr': 1500, 'Immovable Rod': 5000, 'Ioun Stone of Sustenance': 1000, 'Lantern of Revealing': 5000, 'Mariner\'s Armour': 1500, 'Medallion of Thoughts': 3000, 'Mirror of Life Trapping': 18000,
    'Necklace of Adaptation': 1500, 'Periapt of Health': 5000, 'Periapt of Proof against Poison': 5000, 'Plate Armour of Etherealness': 48000, 'Portable Hole': 8000, 'Ring of Animal Influence': 4000, 'Ring of Feather Falling': 2000,
    'Ring of Invisibility': 10000, 'Ring of Jumping': 2500, 'Ring of Mind Shielding': 16000, 'Ring of Swimming': 3000, 'Ring of Warmth': 1000, 'Ring of Water Walking': 1500, 'Ring of X-ray Vision': 6000, 'Robe of Eyes': 30000,
    'Rod of Rulership': 16000, 'Rope of Climbing': 2000, 'Slippers of Spider Climbing': 5000, 'Trident of Fish Command': 800, 'Wand of Magic Detection': 1500, 'Wand of Secrets': 1500,
  },
  summoning: {
    'Bowl of Commanding Water Elementals': 8000, 'Brazier of Commanding Fire Elementals': 8000, 'Censer of Controlling Air Elementals': 8000, 'Stone of Controlling Earth Elementals': 8000, 'Staff of the Python': 2000,
    'Silver Horn of Valhalla': 5600, 'Brass Horn of Valhalla': 8400, 'Bronze Horn of Valhalla': 11200, 'Iron Horn of Valhalla': 14000,
    'Golden Lions Figurine of Wondrous Power': { price: 600, per: 'lion' }, 'Ivory Goats Figurine of Wondrous Power': { prices: { Travail: 400, Travelling: 1000, Terror: 20000 }, per: 'goat' },
    'Marble Elephant Figurine of Wondrous Power': 6000, 'Onyx Dog Figurine of Wondrous Power': 3000, 'Silver Raven Figurine of Wondrous Power': 5000,
  },
  gamechanging: {
    'Armour, +1': 1500, 'Armour, +2': 6000, 'Armour, +3': 24000, 'Shield, +1': 1500, 'Shield, +2': 6000, 'Shield, +3': 24000, 'Armour of Invulnerability': 18000, 'Defender': 24000, 'Dwarven Plate': 9000,
    'Alchemy Jug': 6000, 'Amulet of the Planes': 160000, 'Bronze Griffon Figurine of Wondrous Power': 8000, 'Ebony Fly Figurine of Wondrous Power': 6000, 'Obsidian Steed Figurine of Wondrous Power': 128000,
    'Serpentine Owl Figurine of Wondrous Power': 8000, 'Broom of Flying': 8000, 'Carpet of Flying': 12000, 'Cloak of Invisibility': 80000, 'Crystal Ball': 50000, 'Cubic Gate': 40000, 'Decanter of Endless Water': 135000,
    'Helm of Teleportation': 64000, 'Instant Fortress': 75000, 'Potion of Longevity': 9000, 'Ring of Air Elemental Command': 35000, 'Ring of Earth Elemental Command': 31000, 'Ring of Regeneration': 12000, 'Ring of Telekinesis': 80000,
    'Robe of the Archmagi': 34000, 'Rod of Security': 90000, 'Sending Stones': 2000, 'Sphere of Annihilation': 15000, 'Staff of Power': 95500, 'Talisman of the Sphere': 20000, 'Winged Boots': 8000, 'Wings of Flying': 5000,
  },
};

// No price on purpose. The reasons are the list's own, in short, and "not on the list" is where it says nothing.
const wishes = 'It can grant wishes.';
const levelUp = 'Better given to the whole party as a reward than sold.';
const cursed = 'It is cursed.';
const strength = 'Strength this high breaks the limits the rules are built on.';
const golems = 'It is a blueprint, so its price depends on what golems cost to make.';
const unlisted = 'Not on the list.';
export const unpriced = {
  'Armour of Vulnerability': cursed, 'Bag of Beans': 'Too random.', 'Bag of Devouring': cursed, 'Bag of Tricks': 'Making living creatures for good would upset the economy.', 'Belt of Giant Strength': strength, 'Berserker Axe': cursed,
  'Candle of Invocation': 'Too easy to abuse.', 'Crystal Ball of Mind Reading': unlisted, 'Crystal Ball of Telepathy': unlisted, 'Crystal Ball of True Seeing': unlisted, 'Deck of Many Things': 'Too random.', 'Demon Armour': cursed,
  'Efreeti Bottle': wishes, 'Helm of Brilliance': 'Too random.', 'Iron Flask': wishes, 'Luck Blade': wishes, 'Manual of Bodily Health': levelUp, 'Manual of Gainful Exercise': levelUp, 'Manual of Golems': golems, 'Manual of Quickness of Action': levelUp,
  'Orb of Dragonkind': unlisted, 'Potion of Giant Strength': strength, 'Ring of Djinni Summoning': 'Nobody would sell it.', 'Ring of Three Wishes': wishes, 'Staff of the Magi': 'Too powerful.',
  'Tome of Clear Thought': levelUp, 'Tome of Leadership and Influence': levelUp, 'Tome of Understanding': levelUp, 'Tree Feather Token': unlisted, 'Wand of Wonder': 'Too random.', 'Well of Many Worlds': 'It belongs to the DM.',
};
