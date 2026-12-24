// Who the party is up against.
// `block` names the open-rules stat block, where it differs from the name. `mindless` groups can't be bribed, tricked or questioned. `beast` means a villain would command it, not be it.
// Anything that `swims` can only fight in water, so it never comes up by itself, but can be added. `only` is for Rapid One-Shot Maker: the settings a group is found in.
export default [
  { id: 'goblins', name: 'Goblins', style: 'Shoot, then hide. They run the moment they are outnumbered, and come back with friends.', members: [
    { name: 'Goblin' }, { name: 'Wolf' }, { name: 'Worg' }, { name: 'Bugbear' }, { name: 'Ogre' },
    { name: 'Troll' }, { name: 'Hill Giant' }, { name: 'Stone Giant' }, { name: 'Adult White Dragon' }, { name: 'Ancient White Dragon' }] },
  { id: 'kobolds', name: 'Kobolds', style: 'Swarm one target for the advantage, and never fight fair ground if a trap is nearby.', members: [
    { name: 'Kobold' }, { name: 'Giant Lizard' }, { name: 'Green Dragon Wyrmling' }, { name: 'Wyvern' },
    { name: 'Young Green Dragon' }, { name: 'Young Red Dragon' }, { name: 'Adult Green Dragon' },
    { name: 'Ancient Green Dragon' }, { name: 'Ancient Red Dragon' }] },
  { id: 'bandits', name: 'Bandits', style: 'They want money, not a grave. Half of them surrender once the leader is down.', members: [
    { name: 'Bandit' }, { name: 'Thug' }, { name: 'Scout' }, { name: 'Spy' }, { name: 'Bandit Captain' },
    { name: 'Veteran' }, { name: 'Gladiator' }, { name: 'Mage' }, { name: 'Assassin' }, { name: 'Archmage' }] },
  { id: 'gnolls', name: 'Gnolls', style: 'They go for whoever is already bleeding, and never retreat from food.', members: [
    { name: 'Gnoll' }, { name: 'Hyena' }, { name: 'Giant Hyena' }, { name: 'Gnoll Pack Leader', block: 'Berserker' },
    { name: 'Chimera' }, { name: 'Vrock' }, { name: 'Glabrezu' }, { name: 'Nalfeshnee' }] },
  { id: 'acolytes', name: 'Acolytes', style: 'The faithful shield their leader and heal each other. Break the faith and you break the line.', members: [
    { name: 'Acolyte' }, { name: 'Guard' }, { name: 'Priest' }, { name: 'Fallen Knight', block: 'Knight' },
    { name: 'Restless Saint', block: 'Wraith' }, { name: 'Fallen Angel', block: 'Deva' }, { name: 'Guardian Naga' }, { name: 'Mummy Lord' },
    { name: 'Fallen Archangel', block: 'Solar', unique: true }] },
  { id: 'orcs', name: 'Orcs', style: 'They charge the biggest threat first. Backing down in front of the others is unthinkable.', members: [
    { name: 'Orc' }, { name: 'Worg' }, { name: 'Orc Champion', block: 'Berserker' }, { name: 'Ogre' }, { name: 'Ettin' },
    { name: 'Bulette' }, { name: 'Frost Giant' }, { name: 'Behir' }, { name: 'Ancient Blue Dragon' }] },
  { id: 'hobgoblins', name: 'Hobgoblins', style: 'They hold a line, fight in pairs and fall back in good order to the next position.', members: [
    { name: 'Hobgoblin' }, { name: 'Worg' }, { name: 'Hobgoblin Captain', block: 'Veteran' }, { name: 'Bugbear' },
    { name: 'Hell Hound', beast: true }, { name: 'Barbed Devil' }, { name: 'Fire Giant' }, { name: 'Ice Devil' }] },
  { id: 'bullywugs', name: 'Bullywugs', style: 'They leap in, strike and leap out. All of them want to be seen impressing the boss.', members: [
    { name: 'Bullywug', block: 'Goblin' }, { name: 'Giant Frog' }, { name: 'Giant Toad' }, { name: 'Bullywug Royal', block: 'Knight' },
    { name: 'Giant Crocodile' }, { name: 'Shambling Mound' }, { name: 'Hydra' }, { name: 'Purple Worm' }] },
  { id: 'drow', name: 'Drow', style: 'Poison and darkness first, blades second. They take prisoners when they can.', members: [
    { name: 'Drow' }, { name: 'Giant Spider' }, { name: 'Drow Duellist', block: 'Veteran' }, { name: 'Phase Spider' },
    { name: 'Drider' }, { name: 'Drow Mage', block: 'Mage' }, { name: 'Drow Assassin', block: 'Assassin' }, { name: 'Drow Archmage', block: 'Archmage' }] },
  { id: 'lizardfolk', name: 'Lizardfolk', style: 'Cold and practical. They drag the fallen away rather than finish the fight.', members: [
    { name: 'Lizardfolk' }, { name: 'Crocodile' }, { name: 'Lizardfolk Shaman', block: 'Druid' }, { name: 'Triceratops' },
    { name: 'Wyvern' }, { name: 'Tyrannosaurus Rex' }, { name: 'Young Black Dragon' }, { name: 'Adult Black Dragon' }, { name: 'Ancient Black Dragon' }] },
  { id: 'merfolk', only: ['harbour-ship', 'swamp', 'sewers', 'frozen-lake', 'river-crossing', 'beach'], name: 'Merfolk', style: 'They keep their distance, use the water and try to pull people under.', members: [
    { name: 'Merfolk' }, { name: 'Reef Shark', swims: true }, { name: 'Giant Octopus', swims: true }, { name: 'Merrow' }, { name: 'Hunter Shark', swims: true },
    { name: 'Water Elemental' }, { name: 'Giant Shark', swims: true }, { name: 'Aboleth' }, { name: 'Storm Giant' }, { name: 'Dragon Turtle' }] },
  { id: 'sahuagin', only: ['harbour-ship', 'swamp', 'sewers', 'frozen-lake', 'river-crossing', 'beach'], name: 'Sahuagin', style: 'Blood drives them wild. Once somebody is hurt, all of them turn on that person.', members: [
    { name: 'Sahuagin' }, { name: 'Reef Shark', swims: true }, { name: 'Sahuagin Priestess', block: 'Cult Fanatic' }, { name: 'Hunter Shark', swims: true },
    { name: 'Sahuagin Baron', block: 'Gladiator' }, { name: 'Giant Shark', swims: true }, { name: 'Hydra' }, { name: 'Storm Giant' }, { name: 'Kraken', unique: true }] },
  { id: 'cultists', name: 'Cultists', style: 'They will die for the cause and throw themselves in front of their leader to do it.', members: [
    { name: 'Cultist' }, { name: 'Imp' }, { name: 'Cult Fanatic' }, { name: 'Cult Leader', block: 'Mage' },
    { name: 'Barbed Devil' }, { name: 'Glabrezu' }, { name: 'Rakshasa' },
    { name: 'Prince of Ash', block: 'Balor', unique: true }] },
  { id: 'ghouls', name: 'Ghouls', mindless: true, style: 'They pin down whoever they paralyse and start eating, whatever else is going on.', members: [
    { name: 'Zombie' }, { name: 'Ghoul' }, { name: 'Ghast' }, { name: 'Wight' }, { name: 'Ghost' },
    { name: 'Wraith' }, { name: 'Vampire Spawn' }, { name: 'Vampire' }, { name: 'Mummy Lord' }] },
  { id: 'mephits', name: 'Mephits', style: 'Spiteful and airborne. They breathe on groups, and burst when they die.', members: [
    { name: 'Steam Mephit' }, { name: 'Dust Mephit' }, { name: 'Magma Mephit' }, { name: 'Azer' }, { name: 'Gargoyle' },
    { name: 'Fire Elemental' }, { name: 'Air Elemental' }, { name: 'Salamander' }, { name: 'Invisible Stalker' }, { name: 'Efreeti' }] },
  { id: 'skeletons', name: 'Skeletons', mindless: true, style: 'No fear and no ideas. They attack the nearest living thing until told otherwise.', members: [
    { name: 'Skeleton' }, { name: 'Warhorse Skeleton', beast: true }, { name: 'Minotaur Skeleton', beast: true }, { name: 'Wight' },
    { name: 'Ghost' }, { name: 'Spirit Naga' }, { name: 'Bone Lord', block: 'Mummy Lord' }, { name: 'Lich' }] },
  { id: 'rats', name: 'Giant Rats', mindless: true, style: 'They come out of every gap at once and scatter from fire or loud noise.', members: [
    { name: 'Giant Rat' }, { name: 'Swarm of Rats' }, { name: 'Wererat' }, { name: 'Otyugh' }, { name: 'Vampire Spawn' },
    { name: 'Oni' }, { name: 'Vampire' }] },
  { id: 'fairies', name: 'Fairies', style: 'They would rather humiliate than kill, and keep any bargain to the letter.', members: [
    { name: 'Fairy', block: 'Sprite' }, { name: 'Blink Dog', beast: true }, { name: 'Dryad' }, { name: 'Green Hag' },
    { name: 'Unicorn', beast: true }, { name: 'Treant' }, { name: 'Fey Dragon', block: 'Adult Green Dragon' }] },
  { id: 'nobles', name: 'Nobles', style: 'Hired hands go first. The nobles offer money, then threats, then a duel.', members: [
    { name: 'Noble' }, { name: 'Guard' }, { name: 'Knight' }, { name: 'Veteran' }, { name: 'Champion', block: 'Gladiator' },
    { name: 'Court Wizard', block: 'Mage' }, { name: 'Stone Golem' }, { name: 'Iron Golem' }] },
  { id: 'satyrs', name: 'Satyrs', style: 'It is all a party until somebody spoils it. They charm first and butt heads second.', members: [
    { name: 'Satyr' }, { name: 'Dryad' }, { name: 'Centaur' }, { name: 'Green Hag' },
    { name: 'Isolde', block: 'Night Hag', unique: true }, { name: 'Treant' }, { name: 'Androsphinx' }] },
  { id: 'werewolves', name: 'Werewolves', style: 'They circle, knock somebody down and all pile on. Silver makes them think twice.', members: [
    { name: 'Wolf' }, { name: 'Dire Wolf' }, { name: 'Werewolf' }, { name: 'Winter Wolf' }, { name: 'Weretiger' },
    { name: 'Werebear' }, { name: 'Blood Hunter', block: 'Assassin' }, { name: 'Lord of Wolves', block: 'Vampire' }] },
  { id: 'spiders', name: 'Spiders', mindless: true, style: 'They wait above, web the strongest and drag off the smallest.', members: [
    { name: 'Giant Wolf Spider' }, { name: 'Swarm of Spiders' }, { name: 'Giant Spider' }, { name: 'Ettercap' }, { name: 'Phase Spider' },
    { name: 'Drider' }, { name: 'Cloaker' }, { name: 'Spider Queen', block: 'Marilith' }] },
  { id: 'devils', name: 'Devils', style: 'Disciplined and polite. They offer a contract before the fight, and again when they are winning.', members: [
    { name: 'Lemure' }, { name: 'Imp' }, { name: 'Bearded Devil' }, { name: 'Barbed Devil' }, { name: 'Hell Hound', beast: true },
    { name: 'Chain Devil' }, { name: 'Bone Devil' }, { name: 'Erinyes' }, { name: 'Ice Devil' }, { name: 'Pit Fiend' }] },
  { id: 'demons', name: 'Demons', style: 'Pure appetite. They attack the closest thing, and that can be made to include each other.', members: [
    { name: 'Dretch' }, { name: 'Quasit' }, { name: 'Gibbering Mouther' }, { name: 'Vrock' }, { name: 'Hezrou' },
    { name: 'Glabrezu' }, { name: 'Nalfeshnee' }, { name: 'Marilith' }, { name: 'Balor' }] },
  { id: 'constructs', name: 'Constructs', mindless: true, style: 'They follow their orders exactly. Work out the wording and you can walk straight past.', members: [
    { name: 'Flying Sword' }, { name: 'Animated Armor' }, { name: 'Rug of Smothering' }, { name: 'Flesh Golem' },
    { name: 'Shield Guardian' }, { name: 'Clay Golem' }, { name: 'Stone Golem' }, { name: 'Iron Golem' }] },
  { id: 'plants', name: 'Twisted Plants', mindless: true, style: 'Perfectly still until somebody is in reach. They hold on, and they are in no hurry.', members: [
    { name: 'Awakened Shrub' }, { name: 'Violet Fungus' }, { name: 'Awakened Tree' }, { name: 'Shambling Mound' },
    { name: 'Treant' }, { name: 'Old Rotwood', block: 'Purple Worm', unique: true }] },
  { id: 'pirates', name: 'Pirates', style: 'Loud, quick and dirty. They cut ropes, throw sand and aim for the exits.', members: [
    { name: 'Pirate', block: 'Bandit' }, { name: 'Bosun', block: 'Thug' }, { name: 'Pirate Captain', block: 'Bandit Captain' }, { name: 'First Mate', block: 'Veteran' },
    { name: 'Sea Champion', block: 'Gladiator' }, { name: 'Storm Caller', block: 'Mage' }, { name: 'Knife in the Dark', block: 'Assassin' }, { name: 'Drowned Giant', block: 'Storm Giant' }] },
  { id: 'giants', name: 'Giants', style: 'They throw things first and wade in second. Small, quick targets infuriate them.', members: [
    { name: 'Hired Brute', block: 'Thug' }, { name: 'Giant Goat' }, { name: 'Herder', block: 'Guard' }, { name: 'Ogre' }, { name: 'Ettin' },
    { name: 'Hill Giant' }, { name: 'Stone Giant' }, { name: 'Frost Giant' }, { name: 'Cloud Giant' }, { name: 'Storm Giant' }] },
  { id: 'vampires', name: 'Vampires', style: 'Thralls soak up the first round while the vampires choose who they want.', members: [
    { name: 'Thrall', block: 'Cultist' }, { name: 'Swarm of Bats' }, { name: 'Zombie' }, { name: 'Thrall Knight', block: 'Knight' }, { name: 'Vampire Spawn' },
    { name: 'Blood Mage', block: 'Mage' }, { name: 'Night Blade', block: 'Assassin' }, { name: 'Vampire' }] },
];
