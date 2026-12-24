// What somebody fights with, wears for protection and speaks. It is listed by stat block and has to match it, so that nobody attacks
// with a spear that was never mentioned. Every weapon in the block is in each of its `weapons`, along with any shield, and the tests check.
// `weapons` reads after "carrying" and `armour` after "over". `hidden` leaves both out of the first impression.
// `languages` is how many the block has, and `tongue` is one more that only they would know.
const unarmoured = ['none', 'none, beyond a thick shirt', 'none, and {{they}} {{have}} never needed any'];

export default {
  blocks: {
    Commoner: { languages: 1, armour: unarmoured,
      weapons: ['a walking stick as thick as a club', 'a knotted club for scaring off dogs', 'a rolling pin that would do as a club', 'a table leg, kept as a club in case of trouble', 'a short club with a loop for the wrist'] },
    Guard: { languages: 1, armour: ['a chain shirt that jingles', 'a chain shirt with a few rings missing', 'a chain shirt, polished at the front only'],
      weapons: ['a spear with a red ribbon below the head, and a round shield', 'a plain ash spear, and a shield with the paint scratched off', 'a spear used mostly for leaning on, and a dented shield', 'a spear with notches cut in the shaft, and a wooden shield'] },
    Veteran: { languages: 1, armour: ['splint armour with one strip replaced', 'splint armour, scarred all down the left side', 'splint armour, blackened to stop it shining'],
      weapons: ['a longsword on one hip, a shortsword on the other and a heavy crossbow slung behind', 'a longsword with a worn grip, a plain shortsword and a heavy crossbow with a name burned into it', 'a well-oiled longsword, a shortsword with a chipped tip and a heavy crossbow in a canvas cover'] },
    Thug: { languages: 1, armour: ['leather armour with mismatched buckles', 'leather armour that creaks', 'leather armour let out at the sides'],
      weapons: ['an iron mace and a heavy crossbow with a bent sight', 'a mace swinging from one wrist, and a heavy crossbow on a strap', 'a mace made from a table leg and nails, and a heavy crossbow that looks stolen'] },
    Berserker: { languages: 1, armour: ['hide armour with the fur still on', 'hide armour stitched with red cord', 'hide armour that used to be a bear'],
      weapons: ['a greataxe with a name carved in the handle', 'a greataxe, held like a walking stick', 'a greataxe with a chip out of the blade', 'a greataxe wrapped in sacking, badly'] },
    Gladiator: { languages: 1, armour: ['studded leather armour made to be looked at', 'studded leather armour with painted suns on it', 'studded leather armour, patched after every fight'],
      weapons: ['a long-bladed spear and a shield painted with a grinning face', 'a spear with a gilded head, and a shield with a spiked rim', 'a heavy spear and a shield covered in tally marks'] },
    Mage: { languages: 4, armour: ['none, but there is always time to cast mage armour', 'none, apart from a mage armour spell', 'none that can be seen, but mage armour hums around {{them}} when {{they}} {{are}} worried'],
      weapons: ['a dagger used mostly for opening letters', 'a silver dagger with writing down the blade', 'a dagger with something sticky on it', 'a small dagger stuck through a book as a marker'] },
    Archmage: { languages: 6, armour: ['none, but mage armour that never seems to be off', 'none, apart from mage armour cast out of habit', 'none, but mage armour that makes the air look oily'],
      weapons: ['a dagger of black glass', 'a dagger that floats a little when nobody is holding it', 'a very old bronze dagger', 'a dagger with a hilt shaped like a hand'] },
    Acolyte: { languages: 1, armour: unarmoured,
      weapons: ['a blessed club, still with some bark on it', 'a club carved with a short prayer', 'a plain wooden club on a cord', 'a club that was the handle of a bell'] },
    Priest: { languages: 2, armour: ['a chain shirt with a prayer on every tenth ring', 'a chain shirt a size too large', 'a chain shirt, very old and very well kept'],
      weapons: ['a mace shaped like a closed flower', 'a silver-headed mace', 'a mace with a holy symbol on each side', 'a heavy mace that has also been used on nails'] },
    Bandit: { languages: 1, armour: ['leather armour with somebody else\'s name in it', 'leather armour, dyed black and fading to green', 'leather armour with a patched hole over the ribs'],
      weapons: ['a scimitar with a brass guard, and a light crossbow', 'a rusty scimitar, and a light crossbow in much better shape', 'a scimitar without a sheath, and a light crossbow held together with wire'] },
    Spy: { languages: 2, hidden: true, armour: ['none, as it would only draw attention', 'none, just very good reflexes', 'none, and that is on purpose'],
      weapons: ['a shortsword hidden down the back, and a hand crossbow inside the coat', 'a shortsword disguised as a cane, and a hand crossbow in a false book', 'a shortsword under the cloak, and a hand crossbow folded flat at the belt'] },
    Assassin: { languages: 2, tongue: 'Thieves\' cant', hidden: true, armour: ['studded leather armour, under everything else', 'studded leather armour that makes no sound at all', 'studded leather armour with the studs on the inside'],
      weapons: ['a poisoned shortsword under the cloak, and a light crossbow in pieces in a bag', 'a shortsword with a dull black blade, and a light crossbow in a lute case, both poisoned', 'a thin shortsword along the spine, and a light crossbow rolled in a blanket, with a vial of poison for each'] },
    Scout: { languages: 1, armour: ['leather armour the colour of dead leaves', 'leather armour rubbed with mud', 'leather armour with grass stuck in the seams'],
      weapons: ['a longbow with a grip of red thread, and a shortsword', 'a longbow taller than most people, and a plain shortsword', 'a well-used longbow, and a shortsword with a bone handle'] },
    Druid: { languages: 2, tongue: 'Druidic', armour: ['none, until a barkskin spell turns {{their}} skin rough', 'none, apart from a barkskin spell', 'none, but barkskin comes with a muttered word'],
      weapons: ['a quarterstaff that has started to sprout', 'a quarterstaff wound with ivy', 'a quarterstaff worn smooth in the middle', 'a crooked quarterstaff with a feather tied to it'] },
    Noble: { languages: 2, armour: ['a breastplate with a family crest on it', 'a breastplate that has never been hit', 'a breastplate engraved with leaves'],
      weapons: ['a rapier with a jewelled hilt', 'a rapier that was a birthday present', 'a slim rapier in a velvet sheath', 'a rapier, worn on the wrong side'] },
    Knight: { languages: 1, armour: ['plate armour with a crest hammered flat', 'plate armour that shines', 'plate armour with one borrowed shoulder piece'],
      weapons: ['a greatsword across the shoulders, and a heavy crossbow on a strap', 'a greatsword with a ribbon on the hilt, and a heavy crossbow', 'a greatsword nearly as tall as a door, and a plain heavy crossbow'] },
  },
  // Everybody speaks Common, and most speak this as well. Humans have picked up something from the neighbours.
  spoken: { elf: 'Elvish', dwarf: 'Dwarvish', halfling: 'Halfling', gnome: 'Gnomish', 'half-elf': 'Elvish', 'half-orc': 'Orc', orc: 'Orc', goliath: 'Giant', tiefling: 'Infernal', dragonborn: 'Draconic', goblin: 'Goblin' },
  neighbours: ['Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'],
  learned: ['Abyssal', 'Celestial', 'Draconic', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon'],
  // Reads after the languages and a comma.
  speech: ['with a strong accent', 'and speaks very fast', 'and swears in whichever is rudest', 'and writes beautifully', 'and mixes them up when tired', 'and always counts in the wrong one', 'and sings in a better accent than {{they}} speak{{s}}', 'and corrects other people\'s grammar'],
};
