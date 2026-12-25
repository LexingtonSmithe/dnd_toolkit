// What somebody fights with, wears for protection and speaks. Their profession decides it: most people are commoners with something
// simple, and only `fighters` have more. `weapons` reads after "has" and `armour` after "over", unless they start with "none".
// A good part of each list is plain on purpose, and some of those are in there twice. Name the weapon or armour as the rules do, as equip.js reads it from the text to work out their AC and attacks.
export default {
  // Harmless, capable and dangerous, for everybody who isn't below. They keep their simple gear, however well they fight.
  civilian: ['Commoner', 'Thug', 'Veteran'],
  // Professions that fight, or cast spells: their own three stat blocks, and which one is `usual`.
  fighters: [
    { blocks: ['Commoner', 'Guard', 'Veteran'], usual: 'capable', jobs: ['retired soldier', 'caravan guard', 'night watch officer', 'bodyguard', 'disgraced guard', 'city guard', 'palace guard', 'standard bearer', 'scout captain', 'coach guard', 'deserter', 'warder'] },
    { blocks: ['Commoner', 'Guard', 'Gladiator'], usual: 'capable', jobs: ['fencing teacher', 'mercenary'] },
    { blocks: ['Commoner', 'Thug', 'Berserker'], usual: 'capable', jobs: ['hired thug', 'enforcer', 'tavern bouncer', 'debt collector'] },
    { blocks: ['Commoner', 'Bandit', 'Assassin'], usual: 'capable', jobs: ['smuggler', 'burglar', 'cutpurse', 'tomb robber', 'black market courier'] },
    { blocks: ['Commoner', 'Scout', 'Veteran'], usual: 'capable', jobs: ['hunter', 'forester', 'fur trapper', 'caravan guide', 'mountain guide'] },
    { blocks: ['Commoner', 'Acolyte', 'Priest'], usual: 'capable', jobs: ['junior priest', 'travelling preacher', 'army chaplain', 'prison chaplain', 'wandering friar', 'desert monk'] },
    { blocks: ['Commoner', 'Druid', 'Mage'], usual: 'capable', jobs: ['hedge witch', 'bog witch'] },
    { blocks: ['Commoner', 'Noble', 'Knight'], usual: 'capable', jobs: ['landowner', 'ambassador', 'lady or lord in waiting'] },
    { blocks: ['Commoner', 'Mage', 'Archmage'], usual: 'harmless', jobs: ['apprentice wizard', 'runaway apprentice', 'court astrologer'] },
    { blocks: ['Commoner', 'Spy', 'Assassin'], usual: 'harmless', jobs: ['court jester', 'actor', 'royal messenger', 'lookout', 'pickpocket'] },
  ],
  simple: ['none, just {{their}} fists', 'none, only {{their}} fists', 'none but {{their}} fists', 'a dagger', 'a small dagger', 'a plain dagger', 'a club', 'a wooden club', 'a quarterstaff', 'a plain quarterstaff', 'a dagger that has never been used', 'a knotted club for scaring off dogs', 'a walking stick as thick as a club', 'none, though {{their}} fists are bigger than most'],
  // What one commoner in five has instead. Nothing for a battlefield, such as a spear and a shield.
  good: ['a shortsword', 'a longsword', 'a rapier', 'a scimitar', 'a handaxe', 'a mace', 'a hand crossbow', 'a light crossbow', 'a shortbow', 'a sling', 'a silver dagger and a shortsword', 'a very good shortsword', 'a longsword wrapped in an old blanket', 'a longsword that belonged to {{their}} mother', 'a rapier won in a bet', 'a hand crossbow of the kind that is illegal in most towns', 'a battleaxe with somebody else\'s name on it', 'a warhammer, supposedly for tent pegs', 'a whip', 'a scimitar from a much more exciting life'],
  // Where they keep any of those, which is added to the end. `belt` is for smaller weapons, and `staff` for anything long.
  places: {
    dagger: ['hanging from {{their}} belt', 'on {{their}} belt', 'tucked into {{their}} belt', 'tucked into one boot', 'tucked into {{their}} pack', 'in a sheath on {{their}} belt'],
    club: ['hanging from {{their}} belt', 'tucked into {{their}} belt', 'sticking out of {{their}} pack', 'tied to {{their}} pack'],
    belt: ['hanging from {{their}} belt', 'on {{their}} belt', 'tied to {{their}} pack'],
    staff: ['strapped to {{their}} pack', 'slung across {{their}} back', 'in one hand'],
  },
  // For each kind of work, along with anything from `simple`.
  work: {
    craft: ['a rolling pin that would do as a club', 'a work dagger with a stained handle', 'a mallet that would do as a club'],
    labour: ['a broken tool handle that makes a good club', 'a quarterstaff that was part of a cart', 'none but {{their}} fists, which are like shovels'],
    arms: ['a dagger kept very sharp', 'a club with a leather grip', 'a quarterstaff used for drill'],
    learning: ['a dagger used mostly for opening letters', 'a quarterstaff with measurements marked on it', 'none but {{their}} fists, and {{they}} would only hurt {{themself}}'],
    faith: ['a quarterstaff with a bell on top', 'a club carved with a short prayer', 'a small dagger for cutting herbs'],
    crime: ['a dagger with a notched blade', 'a thin black dagger', 'a short club wrapped in cloth'],
    land: ['a shepherd\'s crook, as good as a quarterstaff', 'a dagger for gutting fish', 'a heavy stick, which is a club when it has to be'],
    court: ['a dagger with a silver handle', 'a staff of office, which is a quarterstaff underneath', 'none but {{their}} fists, and {{they}} would send for somebody else'],
    stage: ['a dagger that is a prop, but a sharp one', 'a juggling club', 'a quarterstaff painted with stripes'],
  },
  // Spells for one person in five, whatever they do, along with the ones for their kind of work. They are for the DM to know, and not in
  // the first impression. public/spells.js has what each of them does.
  magic: ['light', 'mending', 'mage hand', 'minor illusion', 'prestidigitation', 'fire bolt', 'ray of frost', 'shocking grasp', 'light and mending', 'fire bolt and light', 'mage hand and minor illusion', 'sleep', 'shield', 'charm person', 'cure wounds', 'disguise self', 'mending and mage hand, from a book with most of the pages missing', 'fire bolt, which {{they}} found out about by accident', 'sleep, and {{they}} swear{{s}} it was only used on the dog'],
  workMagic: {
    craft: ['mending', 'mending and light', 'fire bolt, mostly for lighting the stove'],
    labour: ['thunderwave', 'light', 'feather fall, learned on the second fall'],
    arms: ['shield', 'shield and shocking grasp', 'fire bolt'],
    learning: ['magic missile', 'detect magic and light', 'fire bolt and shield', 'burning hands'],
    faith: ['cure wounds', 'sacred flame', 'sacred flame and cure wounds', 'bless', 'thaumaturgy and healing word'],
    crime: ['disguise self', 'misty step', 'minor illusion and sleep', 'mage hand'],
    land: ['speak with animals', 'entangle', 'druidcraft and animal friendship', 'poison spray'],
    court: ['charm person', 'message', 'shield', 'detect magic'],
    stage: ['dancing lights', 'vicious mockery', 'disguise self', 'minor illusion and prestidigitation'],
  },
  // The least and the most gold on somebody, for each kind of work. Silver and copper are from 0 to 9 for everybody.
  gold: { craft: [2, 20], labour: [0, 6], arms: [1, 15], learning: [2, 20], faith: [0, 10], crime: [0, 30], land: [0, 10], court: [15, 80], stage: [0, 12] },
  // Mostly nothing.
  simpleArmour: ['none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none, beyond a thick shirt', 'leather armour', 'old leather armour'],
  // For fighters. `hidden` leaves both out of the first impression. `placed` gives the weapon one of `places`. `magic` is for blocks with spells of their own. `languages` is how many the block has, and `tongue` is one more that only they would know.
  blocks: {
    Commoner: { languages: 1 },
    Guard: { languages: 1, armour: ['leather armour', 'leather armour', 'a chain shirt', 'leather armour stamped with a number', 'leather armour, worn thin at the elbows', 'leather armour with a badge pinned to it', 'a chain shirt with a few rings missing'],
      weapons: ['a spear', 'a spear and a shield', 'a shortsword', 'a club', 'a spear with a red ribbon below the head', 'a plain spear, used mostly for leaning on', 'a spear, and a round shield with the paint scratched off', 'a club and a very loud whistle', 'a shortsword that has been sharpened too often', 'a spear with notches cut in the shaft'] },
    Veteran: { languages: 1, armour: ['studded leather armour', 'a chain shirt', 'splint armour', 'leather armour, patched many times', 'studded leather armour with half of the studs gone', 'a chain shirt that has been mended by somebody in a hurry', 'splint armour, scarred all down the left side'],
      weapons: ['a longsword', 'a longsword and a shortsword', 'a longsword and a heavy crossbow', 'a longsword with a worn grip', 'a longsword on one hip and a shortsword on the other', 'a well-oiled longsword, and a heavy crossbow in a canvas cover', 'a longsword, and a shortsword with a chipped tip'] },
    Thug: { languages: 1, armour: ['leather armour', 'leather armour', 'none', 'none, beyond a thick neck', 'leather armour with mismatched buckles', 'leather armour that creaks'],
      weapons: ['a mace', 'a club', 'none, just {{their}} fists', 'a club with a nail through it', 'an iron mace, swinging from one wrist', 'a mace made from a pipe', 'none, and those fists do not need any help', 'a heavy crossbow that looks stolen, and a club'] },
    Berserker: { languages: 1, armour: ['hide armour', 'hide armour', 'hide armour with the fur still on', 'hide armour stitched with red cord', 'hide armour that used to be a bear'],
      weapons: ['a greataxe', 'a greataxe', 'a greataxe with a name carved in the handle', 'a greataxe, held like a walking stick', 'a greataxe with a chip out of the blade', 'a greataxe wrapped in sacking, badly'] },
    Gladiator: { languages: 1, armour: ['studded leather armour', 'studded leather armour', 'studded leather armour made to be looked at', 'studded leather armour with painted suns on it', 'studded leather armour, patched after every fight'],
      weapons: ['a spear and a shield', 'a spear and a shield', 'a long-bladed spear and a shield painted with a grinning face', 'a spear with a gilded head, and a shield with a spiked rim', 'a heavy spear and a shield covered in tally marks'] },
    Mage: { languages: 4, magic: ['wizard spells, listed with the stat block'], armour: ['none, apart from a mage armour spell', 'none, but there is always time to cast mage armour', 'none, apart from a mage armour spell', 'none that can be seen, but mage armour hums around {{them}} when {{they}} {{are}} worried'],
      weapons: ['a dagger', 'a dagger', 'a dagger used mostly for opening letters', 'a silver dagger with writing down the blade', 'a dagger with something sticky on it', 'a small dagger stuck through a book as a marker'] },
    Archmage: { languages: 6, magic: ['wizard spells, listed with the stat block'], armour: ['none, but mage armour that never seems to be off', 'none, apart from mage armour cast out of habit', 'none, but mage armour that makes the air look oily'],
      weapons: ['a dagger', 'a dagger', 'a dagger of black glass', 'a dagger that floats a little when nobody is holding it', 'a very old bronze dagger', 'a dagger with a hilt shaped like a hand'] },
    Acolyte: { languages: 1, magic: ['a few prayers that work, listed with the stat block'], placed: true, armour: ['none', 'none', 'none', 'none, beyond a thick robe', 'none, and {{they}} {{have}} never needed any'],
      weapons: ['a club', 'a club', 'a wooden club', 'a blessed club, still with some bark on it', 'a club carved with a short prayer', 'a club that was the handle of a bell'] },
    Priest: { languages: 2, magic: ['prayers that work, listed with the stat block'], armour: ['none', 'a chain shirt', 'none', 'none, beyond a thick robe', 'none, and {{they}} {{have}} never needed any', 'a chain shirt, very old and very well kept'],
      weapons: ['a mace', 'a mace', 'a mace shaped like a closed flower', 'a silver-headed mace', 'a mace with a holy symbol on each side', 'a heavy mace that has also been used on nails'] },
    Bandit: { languages: 1, armour: ['none', 'leather armour', 'leather armour', 'none', 'leather armour with somebody else\'s name in it', 'leather armour, dyed black and fading to green', 'leather armour with a patched hole over the ribs'],
      weapons: ['a scimitar', 'a dagger', 'a scimitar and a light crossbow', 'a scimitar with a brass guard', 'a rusty scimitar', 'a dagger on each hip', 'a dagger, and a light crossbow held together with wire', 'a scimitar without a sheath, and a light crossbow'] },
    Spy: { languages: 2, hidden: true, armour: ['none', 'none', 'none, as it would only draw attention', 'none, just very good reflexes', 'none, and that is on purpose'],
      weapons: ['a hidden shortsword', 'a hidden shortsword and a hand crossbow', 'a shortsword hidden down the back, and a hand crossbow inside the coat', 'a shortsword disguised as a cane, and a hand crossbow in a false book', 'a shortsword under the cloak, and a hand crossbow folded flat at the belt'] },
    Assassin: { languages: 2, tongue: 'Thieves\' cant', hidden: true, armour: ['studded leather armour', 'studded leather armour', 'studded leather armour, under everything else', 'studded leather armour that makes no sound at all', 'studded leather armour with the studs on the inside'],
      weapons: ['a shortsword and a light crossbow, both poisoned', 'a hidden shortsword, poisoned', 'a poisoned shortsword under the cloak, and a light crossbow in pieces in a bag', 'a shortsword with a dull black blade, and a light crossbow in a lute case, both poisoned', 'a thin shortsword along the spine, and a light crossbow rolled in a blanket, with a vial of poison for each'] },
    Scout: { languages: 1, armour: ['leather armour', 'leather armour', 'none', 'leather armour the colour of dead leaves', 'leather armour rubbed with mud', 'leather armour with grass stuck in the seams'],
      weapons: ['a longbow and a shortsword', 'a longbow and a dagger', 'a shortbow and a dagger', 'a longbow with a grip of red thread, and a dagger', 'a longbow taller than most people, and a plain shortsword', 'a well-used longbow, and a shortsword with a bone handle', 'a shortbow and a dagger'] },
    Druid: { languages: 2, magic: ['druid spells, listed with the stat block'], tongue: 'Druidic', armour: ['none, apart from a barkskin spell', 'none, until a barkskin spell turns {{their}} skin rough', 'none, apart from a barkskin spell', 'none, but barkskin comes with a muttered word'],
      weapons: ['a quarterstaff', 'a quarterstaff', 'a quarterstaff that has started to sprout', 'a quarterstaff wound with ivy', 'a quarterstaff worn smooth in the middle', 'a crooked quarterstaff with a feather tied to it'] },
    Noble: { languages: 2, armour: ['none', 'none', 'none, as it would spoil the outfit', 'none, as there are people for that', 'none', 'a breastplate that has never been hit'],
      weapons: ['a rapier', 'a rapier', 'a rapier with a jewelled hilt', 'a rapier that was a birthday present', 'a slim rapier in a velvet sheath', 'a rapier, worn on the wrong side'] },
    Knight: { languages: 1, armour: ['plate armour', 'chain mail', 'plate armour that shines', 'plate armour with one borrowed shoulder piece', 'a chain shirt with a crest on it', 'chain mail, polished every morning'],
      weapons: ['a greatsword', 'a greatsword', 'a greatsword and a heavy crossbow', 'a greatsword across the shoulders, and a heavy crossbow on a strap', 'a greatsword with a ribbon on the hilt, and a heavy crossbow', 'a greatsword nearly as tall as a door, and a plain heavy crossbow'] },
  },
  // Everybody speaks Common, and most speak this as well. Humans have picked up something from the neighbours.
  spoken: { elf: 'Elvish', dwarf: 'Dwarvish', halfling: 'Halfling', gnome: 'Gnomish', 'half-elf': 'Elvish', 'half-orc': 'Orc', orc: 'Orc', goliath: 'Giant', tiefling: 'Infernal', dragonborn: 'Draconic', goblin: 'Goblin' },
  neighbours: ['Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'],
  learned: ['Abyssal', 'Celestial', 'Draconic', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon'],
  // Reads after the languages and a comma, one time in four.
  speech: ['with a strong accent', 'and speaks very fast', 'and swears in whichever is rudest', 'and writes beautifully', 'and mixes them up when tired', 'and always counts in the wrong one', 'and sings in a better accent than {{they}} speak{{s}}', 'and corrects other people\'s grammar'],
};
