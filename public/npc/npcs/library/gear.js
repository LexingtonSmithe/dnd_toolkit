// What somebody fights with, wears for protection and speaks. Their profession decides it: most people are commoners with something
// simple, and only `fighters` have more. `weapons` reads after "carrying" and `armour` after "over", unless they start with "none".
// Name the weapon or armour as the rules do, as equip.js reads it from the text to work out their AC and attacks.
export default {
  // Harmless, capable and dangerous, for everybody who isn't below. They keep their simple gear, however well they fight.
  civilian: ['Commoner', 'Thug', 'Veteran'],
  // Professions that fight, or cast spells: their own three stat blocks, and which one is `usual`.
  fighters: [
    { blocks: ['Commoner', 'Guard', 'Veteran'], usual: 'capable', jobs: ['retired soldier', 'caravan guard', 'night watch officer', 'fencing teacher', 'mercenary', 'bodyguard', 'disgraced guard', 'city guard', 'palace guard', 'standard bearer', 'scout captain', 'coach guard', 'deserter', 'warder'] },
    { blocks: ['Commoner', 'Thug', 'Berserker'], usual: 'capable', jobs: ['hired thug', 'enforcer', 'tavern bouncer', 'debt collector'] },
    { blocks: ['Commoner', 'Bandit', 'Assassin'], usual: 'capable', jobs: ['smuggler', 'burglar', 'cutpurse', 'tomb robber', 'black market courier'] },
    { blocks: ['Commoner', 'Scout', 'Veteran'], usual: 'capable', jobs: ['hunter', 'forester', 'fur trapper', 'caravan guide', 'mountain guide'] },
    { blocks: ['Commoner', 'Acolyte', 'Priest'], usual: 'capable', jobs: ['junior priest', 'travelling preacher', 'army chaplain', 'prison chaplain', 'wandering friar', 'desert monk'] },
    { blocks: ['Commoner', 'Druid', 'Mage'], usual: 'capable', jobs: ['hedge witch', 'bog witch'] },
    { blocks: ['Commoner', 'Noble', 'Knight'], usual: 'capable', jobs: ['landowner', 'ambassador', 'lady or lord in waiting'] },
    { blocks: ['Commoner', 'Mage', 'Archmage'], usual: 'harmless', jobs: ['apprentice wizard', 'runaway apprentice', 'court astrologer'] },
    { blocks: ['Commoner', 'Spy', 'Assassin'], usual: 'harmless', jobs: ['court jester', 'actor', 'royal messenger', 'lookout', 'pickpocket'] },
  ],
  simple: ['none, just {{their}} fists', 'none, but {{their}} fists are bigger than most', 'none, and {{their}} fists have seen very little use', 'none, though {{they}} would use {{their}} fists if it came to it', 'none but {{their}} fists, and a good loud shout', 'a small dagger, mostly for cutting string', 'a plain dagger that needs sharpening', 'a dagger that was a gift, and has never been used', 'a short dagger on a string', 'a walking stick as thick as a club', 'a knotted club for scaring off dogs', 'a table leg, kept as a club in case of trouble', 'a quarterstaff, for walking and for prodding things', 'a plain quarterstaff worn smooth in the middle'],
  // For each kind of work, along with anything from `simple`.
  work: {
    craft: ['a rolling pin that would do as a club', 'a work dagger with a stained handle', 'a mallet that would do as a club'],
    labour: ['a broken tool handle that makes a good club', 'a quarterstaff that was part of a cart', 'none but {{their}} fists, which are like shovels'],
    arms: ['a dagger kept very sharp', 'a club with a leather grip', 'a quarterstaff used for drill'],
    learning: ['a dagger used mostly for opening letters', 'a quarterstaff with measurements marked on it', 'none but {{their}} fists, and {{they}} would only hurt {{themself}}'],
    faith: ['a quarterstaff with a bell on top', 'a plain wooden club on a cord', 'a small dagger for cutting herbs'],
    crime: ['a dagger worn where everybody can see it', 'a thin dagger, spun between two fingers', 'a short club wrapped in cloth'],
    land: ['a shepherd\'s crook, as good as a quarterstaff', 'a dagger for gutting fish', 'a heavy stick, which is a club when it has to be'],
    court: ['a dagger with a silver handle, for show', 'a staff of office, which is a quarterstaff underneath', 'none but {{their}} fists, and {{they}} would send for somebody else'],
    stage: ['a dagger that is a prop, but a sharp one', 'a juggling club', 'a quarterstaff painted with stripes'],
  },
  // Mostly nothing.
  simpleArmour: ['none', 'none', 'none', 'none, beyond a thick shirt', 'none, and {{they}} {{have}} never needed any', 'none, unless a good coat counts', 'old leather armour that was somebody else\'s'],
  // For fighters. `hidden` leaves both out of the first impression. `languages` is how many the block has, and `tongue` is one more that only they would know.
  blocks: {
    Commoner: { languages: 1 },
    Guard: { languages: 1, armour: ['leather armour stamped with a number', 'leather armour, worn thin at the elbows', 'leather armour with a badge pinned to it', 'a chain shirt with a few rings missing'],
      weapons: ['a spear with a red ribbon below the head', 'a plain spear, used mostly for leaning on', 'a spear, and a round shield with the paint scratched off', 'a club and a very loud whistle', 'a shortsword that has been sharpened too often', 'a spear with notches cut in the shaft'] },
    Veteran: { languages: 1, armour: ['leather armour, patched many times', 'studded leather armour with half of the studs gone', 'a chain shirt that has been mended by somebody in a hurry', 'splint armour, scarred all down the left side'],
      weapons: ['a longsword with a worn grip', 'a longsword on one hip and a shortsword on the other', 'a well-oiled longsword, and a heavy crossbow in a canvas cover', 'a longsword, and a shortsword with a chipped tip'] },
    Thug: { languages: 1, armour: ['none', 'none, beyond a thick neck', 'leather armour with mismatched buckles', 'leather armour that creaks'],
      weapons: ['a club with a nail through it', 'an iron mace, swinging from one wrist', 'a mace made from a pipe', 'none, and those fists do not need any help', 'a heavy crossbow that looks stolen, and a club'] },
    Berserker: { languages: 1, armour: ['hide armour with the fur still on', 'hide armour stitched with red cord', 'hide armour that used to be a bear'],
      weapons: ['a greataxe with a name carved in the handle', 'a greataxe, held like a walking stick', 'a greataxe with a chip out of the blade', 'a greataxe wrapped in sacking, badly'] },
    Gladiator: { languages: 1, armour: ['studded leather armour made to be looked at', 'studded leather armour with painted suns on it', 'studded leather armour, patched after every fight'],
      weapons: ['a long-bladed spear and a shield painted with a grinning face', 'a spear with a gilded head, and a shield with a spiked rim', 'a heavy spear and a shield covered in tally marks'] },
    Mage: { languages: 4, armour: ['none, but there is always time to cast mage armour', 'none, apart from a mage armour spell', 'none that can be seen, but mage armour hums around {{them}} when {{they}} {{are}} worried'],
      weapons: ['a dagger used mostly for opening letters', 'a silver dagger with writing down the blade', 'a dagger with something sticky on it', 'a small dagger stuck through a book as a marker'] },
    Archmage: { languages: 6, armour: ['none, but mage armour that never seems to be off', 'none, apart from mage armour cast out of habit', 'none, but mage armour that makes the air look oily'],
      weapons: ['a dagger of black glass', 'a dagger that floats a little when nobody is holding it', 'a very old bronze dagger', 'a dagger with a hilt shaped like a hand'] },
    Acolyte: { languages: 1, armour: ['none', 'none, beyond a thick robe', 'none, and {{they}} {{have}} never needed any'],
      weapons: ['a blessed club, still with some bark on it', 'a club carved with a short prayer', 'a plain wooden club on a cord', 'a club that was the handle of a bell'] },
    Priest: { languages: 2, armour: ['none', 'none, beyond a thick robe', 'none, and {{they}} {{have}} never needed any', 'a chain shirt, very old and very well kept'],
      weapons: ['a mace shaped like a closed flower', 'a silver-headed mace', 'a mace with a holy symbol on each side', 'a heavy mace that has also been used on nails'] },
    Bandit: { languages: 1, armour: ['none', 'leather armour with somebody else\'s name in it', 'leather armour, dyed black and fading to green', 'leather armour with a patched hole over the ribs'],
      weapons: ['a scimitar with a brass guard', 'a rusty scimitar', 'a dagger on each hip', 'a dagger, and a light crossbow held together with wire', 'a scimitar without a sheath, and a light crossbow'] },
    Spy: { languages: 2, hidden: true, armour: ['none, as it would only draw attention', 'none, just very good reflexes', 'none, and that is on purpose'],
      weapons: ['a shortsword hidden down the back, and a hand crossbow inside the coat', 'a shortsword disguised as a cane, and a hand crossbow in a false book', 'a shortsword under the cloak, and a hand crossbow folded flat at the belt'] },
    Assassin: { languages: 2, tongue: 'Thieves\' cant', hidden: true, armour: ['studded leather armour, under everything else', 'studded leather armour that makes no sound at all', 'studded leather armour with the studs on the inside'],
      weapons: ['a poisoned shortsword under the cloak, and a light crossbow in pieces in a bag', 'a shortsword with a dull black blade, and a light crossbow in a lute case, both poisoned', 'a thin shortsword along the spine, and a light crossbow rolled in a blanket, with a vial of poison for each'] },
    Scout: { languages: 1, armour: ['none', 'leather armour the colour of dead leaves', 'leather armour rubbed with mud', 'leather armour with grass stuck in the seams'],
      weapons: ['a longbow with a grip of red thread, and a dagger', 'a longbow taller than most people, and a plain shortsword', 'a well-used longbow, and a shortsword with a bone handle', 'a shortbow and a dagger'] },
    Druid: { languages: 2, tongue: 'Druidic', armour: ['none, until a barkskin spell turns {{their}} skin rough', 'none, apart from a barkskin spell', 'none, but barkskin comes with a muttered word'],
      weapons: ['a quarterstaff that has started to sprout', 'a quarterstaff wound with ivy', 'a quarterstaff worn smooth in the middle', 'a crooked quarterstaff with a feather tied to it'] },
    Noble: { languages: 2, armour: ['none, as it would spoil the outfit', 'none, as there are people for that', 'none', 'a breastplate that has never been hit'],
      weapons: ['a rapier with a jewelled hilt', 'a rapier that was a birthday present', 'a slim rapier in a velvet sheath', 'a rapier, worn on the wrong side'] },
    Knight: { languages: 1, armour: ['plate armour that shines', 'plate armour with one borrowed shoulder piece', 'a chain shirt with a crest on it', 'chain mail, polished every morning'],
      weapons: ['a greatsword across the shoulders, and a heavy crossbow on a strap', 'a greatsword with a ribbon on the hilt, and a heavy crossbow', 'a greatsword nearly as tall as a door, and a plain heavy crossbow'] },
  },
  // Everybody speaks Common, and most speak this as well. Humans have picked up something from the neighbours.
  spoken: { elf: 'Elvish', dwarf: 'Dwarvish', halfling: 'Halfling', gnome: 'Gnomish', 'half-elf': 'Elvish', 'half-orc': 'Orc', orc: 'Orc', goliath: 'Giant', tiefling: 'Infernal', dragonborn: 'Draconic', goblin: 'Goblin' },
  neighbours: ['Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'],
  learned: ['Abyssal', 'Celestial', 'Draconic', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon'],
  // Reads after the languages and a comma.
  speech: ['with a strong accent', 'and speaks very fast', 'and swears in whichever is rudest', 'and writes beautifully', 'and mixes them up when tired', 'and always counts in the wrong one', 'and sings in a better accent than {{they}} speak{{s}}', 'and corrects other people\'s grammar'],
};
