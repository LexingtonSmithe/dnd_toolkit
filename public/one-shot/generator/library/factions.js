// Who the party is up against. `tier` is the lowest party level an enemy turns up at.
// `block` names the open-rules stat block, where it differs from the name. `mindless` groups can't be bribed, tricked or questioned. `beast` means a villain would command it, not be it.
// `only` lists the settings a group is found in, unless it is asked for. Anything that `swims` needs deep water, so it stays out of fights anywhere else.
export default [
  { id: 'goblins', name: 'Goblins', style: 'Shoot, then hide. They run the moment they are outnumbered, and come back with friends.', members: [
    { tier: 1, name: 'Goblin' }, { tier: 1, name: 'Wolf' }, { tier: 1, name: 'Worg' }, { tier: 3, name: 'Bugbear' }, { tier: 3, name: 'Ogre' },
    { tier: 5, name: 'Troll' }, { tier: 5, name: 'Hill Giant' }, { tier: 10, name: 'Stone Giant' }, { tier: 15, name: 'Adult White Dragon' }] },
  { id: 'kobolds', name: 'Kobolds', style: 'Swarm one target for the advantage, and never fight fair ground if a trap is nearby.', members: [
    { tier: 1, name: 'Kobold' }, { tier: 1, name: 'Giant Lizard' }, { tier: 3, name: 'Green Dragon Wyrmling' }, { tier: 5, name: 'Wyvern' },
    { tier: 5, name: 'Young Green Dragon' }, { tier: 10, name: 'Young Red Dragon' }, { tier: 15, name: 'Adult Green Dragon' }] },
  { id: 'bandits', name: 'Bandits', style: 'They want money, not a grave. Half of them surrender once the leader is down.', members: [
    { tier: 1, name: 'Bandit' }, { tier: 1, name: 'Thug' }, { tier: 1, name: 'Scout' }, { tier: 3, name: 'Spy' }, { tier: 3, name: 'Bandit Captain' },
    { tier: 5, name: 'Veteran' }, { tier: 5, name: 'Gladiator' }, { tier: 5, name: 'Mage' }, { tier: 10, name: 'Assassin' }, { tier: 15, name: 'Archmage' }] },
  { id: 'gnolls', name: 'Gnolls', style: 'They go for whoever is already bleeding, and never retreat from food.', members: [
    { tier: 1, name: 'Gnoll' }, { tier: 1, name: 'Hyena' }, { tier: 3, name: 'Giant Hyena' }, { tier: 3, name: 'Gnoll Pack Leader', block: 'Berserker' },
    { tier: 5, name: 'Chimera' }, { tier: 5, name: 'Vrock' }, { tier: 10, name: 'Glabrezu' }, { tier: 15, name: 'Nalfeshnee' }] },
  { id: 'acolytes', name: 'Acolytes', style: 'The faithful shield their leader and heal each other. Break the faith and you break the line.', members: [
    { tier: 1, name: 'Acolyte' }, { tier: 1, name: 'Guard' }, { tier: 3, name: 'Priest' }, { tier: 3, name: 'Fallen Knight', block: 'Knight' },
    { tier: 5, name: 'Restless Saint', block: 'Wraith' }, { tier: 10, name: 'Fallen Angel', block: 'Deva' }, { tier: 10, name: 'Guardian Naga' }, { tier: 15, name: 'Mummy Lord' }] },
  { id: 'orcs', name: 'Orcs', style: 'They charge the biggest threat first. Backing down in front of the others is unthinkable.', members: [
    { tier: 1, name: 'Orc' }, { tier: 1, name: 'Worg' }, { tier: 3, name: 'Orc Champion', block: 'Berserker' }, { tier: 3, name: 'Ogre' }, { tier: 5, name: 'Ettin' },
    { tier: 5, name: 'Bulette' }, { tier: 10, name: 'Frost Giant' }, { tier: 15, name: 'Behir' }] },
  { id: 'hobgoblins', name: 'Hobgoblins', style: 'They hold a line, fight in pairs and fall back in good order to the next position.', members: [
    { tier: 1, name: 'Hobgoblin' }, { tier: 1, name: 'Worg' }, { tier: 3, name: 'Hobgoblin Captain', block: 'Veteran' }, { tier: 3, name: 'Bugbear' },
    { tier: 5, name: 'Hell Hound', beast: true }, { tier: 5, name: 'Barbed Devil' }, { tier: 10, name: 'Fire Giant' }, { tier: 15, name: 'Ice Devil' }] },
  { id: 'bullywugs', name: 'Bullywugs', style: 'They leap in, strike and leap out. All of them want to be seen impressing the boss.', members: [
    { tier: 1, name: 'Bullywug', block: 'Goblin' }, { tier: 1, name: 'Giant Frog' }, { tier: 3, name: 'Giant Toad' }, { tier: 3, name: 'Bullywug Royal', block: 'Knight' },
    { tier: 5, name: 'Giant Crocodile' }, { tier: 5, name: 'Shambling Mound' }, { tier: 10, name: 'Hydra' }, { tier: 15, name: 'Purple Worm' }] },
  { id: 'drow', name: 'Drow', style: 'Poison and darkness first, blades second. They take prisoners when they can.', members: [
    { tier: 1, name: 'Drow' }, { tier: 1, name: 'Giant Spider' }, { tier: 3, name: 'Drow Duellist', block: 'Veteran' }, { tier: 3, name: 'Phase Spider' },
    { tier: 5, name: 'Drider' }, { tier: 5, name: 'Drow Mage', block: 'Mage' }, { tier: 10, name: 'Drow Assassin', block: 'Assassin' }, { tier: 15, name: 'Drow Archmage', block: 'Archmage' }] },
  { id: 'lizardfolk', name: 'Lizardfolk', style: 'Cold and practical. They drag the fallen away rather than finish the fight.', members: [
    { tier: 1, name: 'Lizardfolk' }, { tier: 1, name: 'Crocodile' }, { tier: 3, name: 'Lizardfolk Shaman', block: 'Druid' }, { tier: 5, name: 'Triceratops' },
    { tier: 5, name: 'Wyvern' }, { tier: 10, name: 'Tyrannosaurus Rex' }, { tier: 10, name: 'Young Black Dragon' }, { tier: 15, name: 'Adult Black Dragon' }] },
  { id: 'merfolk', only: ['harbour-ship', 'swamp', 'sewers', 'frozen-lake'], name: 'Merfolk', style: 'They keep their distance, use the water and try to pull people under.', members: [
    { tier: 1, name: 'Merfolk' }, { tier: 1, name: 'Reef Shark', swims: true }, { tier: 3, name: 'Giant Octopus', swims: true }, { tier: 3, name: 'Merrow' }, { tier: 3, name: 'Hunter Shark', swims: true },
    { tier: 5, name: 'Water Elemental' }, { tier: 5, name: 'Giant Shark', swims: true }, { tier: 10, name: 'Aboleth' }, { tier: 15, name: 'Storm Giant' }] },
  { id: 'sahuagin', only: ['harbour-ship', 'swamp', 'sewers', 'frozen-lake'], name: 'Sahuagin', style: 'Blood drives them wild. Once somebody is hurt, all of them turn on that person.', members: [
    { tier: 1, name: 'Sahuagin' }, { tier: 1, name: 'Reef Shark', swims: true }, { tier: 3, name: 'Sahuagin Priestess', block: 'Cult Fanatic' }, { tier: 3, name: 'Hunter Shark', swims: true },
    { tier: 5, name: 'Sahuagin Baron', block: 'Gladiator' }, { tier: 5, name: 'Giant Shark', swims: true }, { tier: 10, name: 'Hydra' }, { tier: 15, name: 'Storm Giant' }] },
  { id: 'cultists', name: 'Cultists', style: 'They will die for the cause and throw themselves in front of their leader to do it.', members: [
    { tier: 1, name: 'Cultist' }, { tier: 3, name: 'Imp' }, { tier: 3, name: 'Cult Fanatic' }, { tier: 5, name: 'Cult Leader', block: 'Mage' },
    { tier: 5, name: 'Barbed Devil' }, { tier: 10, name: 'Glabrezu' }, { tier: 15, name: 'Rakshasa' }] },
  { id: 'ghouls', name: 'Ghouls', mindless: true, style: 'They pin down whoever they paralyse and start eating, whatever else is going on.', members: [
    { tier: 1, name: 'Zombie' }, { tier: 1, name: 'Ghoul' }, { tier: 3, name: 'Ghast' }, { tier: 5, name: 'Wight' }, { tier: 5, name: 'Ghost' },
    { tier: 10, name: 'Wraith' }, { tier: 10, name: 'Vampire Spawn' }, { tier: 15, name: 'Vampire' }, { tier: 15, name: 'Mummy Lord' }] },
  { id: 'mephits', name: 'Mephits', style: 'Spiteful and airborne. They breathe on groups, and burst when they die.', members: [
    { tier: 1, name: 'Steam Mephit' }, { tier: 1, name: 'Dust Mephit' }, { tier: 1, name: 'Magma Mephit' }, { tier: 3, name: 'Azer' }, { tier: 3, name: 'Gargoyle' },
    { tier: 5, name: 'Fire Elemental' }, { tier: 5, name: 'Air Elemental' }, { tier: 5, name: 'Salamander' }, { tier: 10, name: 'Invisible Stalker' }, { tier: 15, name: 'Efreeti' }] },
  { id: 'skeletons', name: 'Skeletons', mindless: true, style: 'No fear and no ideas. They attack the nearest living thing until told otherwise.', members: [
    { tier: 1, name: 'Skeleton' }, { tier: 1, name: 'Warhorse Skeleton', beast: true }, { tier: 3, name: 'Minotaur Skeleton', beast: true }, { tier: 5, name: 'Wight' },
    { tier: 5, name: 'Ghost' }, { tier: 10, name: 'Spirit Naga' }, { tier: 15, name: 'Bone Lord', block: 'Mummy Lord' }] },
  { id: 'rats', name: 'Giant Rats', mindless: true, style: 'They come out of every gap at once and scatter from fire or loud noise.', members: [
    { tier: 1, name: 'Giant Rat' }, { tier: 1, name: 'Swarm of Rats' }, { tier: 3, name: 'Wererat' }, { tier: 5, name: 'Otyugh' }, { tier: 5, name: 'Vampire Spawn' },
    { tier: 10, name: 'Oni' }, { tier: 15, name: 'Vampire' }] },
  { id: 'fairies', name: 'Fairies', style: 'They would rather humiliate than kill, and keep any bargain to the letter.', members: [
    { tier: 1, name: 'Fairy', block: 'Sprite' }, { tier: 1, name: 'Blink Dog', beast: true }, { tier: 3, name: 'Dryad' }, { tier: 3, name: 'Green Hag' },
    { tier: 5, name: 'Unicorn', beast: true }, { tier: 10, name: 'Treant' }, { tier: 15, name: 'Fey Dragon', block: 'Adult Green Dragon' }] },
  { id: 'nobles', name: 'Nobles', style: 'Hired hands go first. The nobles offer money, then threats, then a duel.', members: [
    { tier: 1, name: 'Noble' }, { tier: 1, name: 'Guard' }, { tier: 3, name: 'Knight' }, { tier: 3, name: 'Veteran' }, { tier: 5, name: 'Champion', block: 'Gladiator' },
    { tier: 5, name: 'Court Wizard', block: 'Mage' }, { tier: 10, name: 'Stone Golem' }, { tier: 15, name: 'Iron Golem' }] },
  { id: 'satyrs', name: 'Satyrs', style: 'It is all a party until somebody spoils it. They charm first and butt heads second.', members: [
    { tier: 1, name: 'Satyr' }, { tier: 3, name: 'Dryad' }, { tier: 3, name: 'Centaur' }, { tier: 3, name: 'Green Hag' },
    { tier: 5, name: 'Isolde', block: 'Night Hag', unique: true }, { tier: 10, name: 'Treant' }, { tier: 15, name: 'Androsphinx' }] },
  { id: 'werewolves', name: 'Werewolves', style: 'They circle, knock somebody down and all pile on. Silver makes them think twice.', members: [
    { tier: 1, name: 'Wolf' }, { tier: 1, name: 'Dire Wolf' }, { tier: 3, name: 'Werewolf' }, { tier: 3, name: 'Winter Wolf' }, { tier: 5, name: 'Weretiger' },
    { tier: 5, name: 'Werebear' }, { tier: 10, name: 'Blood Hunter', block: 'Assassin' }, { tier: 15, name: 'Lord of Wolves', block: 'Vampire' }] },
  { id: 'spiders', name: 'Spiders', mindless: true, style: 'They wait above, web the strongest and drag off the smallest.', members: [
    { tier: 1, name: 'Giant Wolf Spider' }, { tier: 1, name: 'Swarm of Spiders' }, { tier: 1, name: 'Giant Spider' }, { tier: 3, name: 'Ettercap' }, { tier: 3, name: 'Phase Spider' },
    { tier: 5, name: 'Drider' }, { tier: 10, name: 'Cloaker' }, { tier: 15, name: 'Spider Queen', block: 'Marilith' }] },
  { id: 'devils', name: 'Devils', style: 'Disciplined and polite. They offer a contract before the fight, and again when they are winning.', members: [
    { tier: 1, name: 'Lemure' }, { tier: 1, name: 'Imp' }, { tier: 3, name: 'Bearded Devil' }, { tier: 5, name: 'Barbed Devil' }, { tier: 5, name: 'Hell Hound', beast: true },
    { tier: 10, name: 'Chain Devil' }, { tier: 10, name: 'Bone Devil' }, { tier: 15, name: 'Erinyes' }, { tier: 15, name: 'Ice Devil' }] },
  { id: 'demons', name: 'Demons', style: 'Pure appetite. They attack the closest thing, and that can be made to include each other.', members: [
    { tier: 1, name: 'Dretch' }, { tier: 1, name: 'Quasit' }, { tier: 3, name: 'Gibbering Mouther' }, { tier: 5, name: 'Vrock' }, { tier: 10, name: 'Hezrou' },
    { tier: 10, name: 'Glabrezu' }, { tier: 15, name: 'Nalfeshnee' }, { tier: 15, name: 'Marilith' }] },
  { id: 'constructs', name: 'Constructs', mindless: true, style: 'They follow their orders exactly. Work out the wording and you can walk straight past.', members: [
    { tier: 1, name: 'Flying Sword' }, { tier: 1, name: 'Animated Armor' }, { tier: 3, name: 'Rug of Smothering' }, { tier: 5, name: 'Flesh Golem' },
    { tier: 10, name: 'Shield Guardian' }, { tier: 10, name: 'Clay Golem' }, { tier: 15, name: 'Stone Golem' }, { tier: 15, name: 'Iron Golem' }] },
  { id: 'plants', name: 'Twisted Plants', mindless: true, style: 'Perfectly still until somebody is in reach. They hold on, and they are in no hurry.', members: [
    { tier: 1, name: 'Awakened Shrub' }, { tier: 1, name: 'Violet Fungus' }, { tier: 3, name: 'Awakened Tree' }, { tier: 5, name: 'Shambling Mound' },
    { tier: 10, name: 'Treant' }, { tier: 15, name: 'Old Rotwood', block: 'Purple Worm', unique: true }] },
  { id: 'pirates', name: 'Pirates', style: 'Loud, quick and dirty. They cut ropes, throw sand and aim for the exits.', members: [
    { tier: 1, name: 'Pirate', block: 'Bandit' }, { tier: 1, name: 'Bosun', block: 'Thug' }, { tier: 3, name: 'Pirate Captain', block: 'Bandit Captain' }, { tier: 3, name: 'First Mate', block: 'Veteran' },
    { tier: 5, name: 'Sea Champion', block: 'Gladiator' }, { tier: 5, name: 'Storm Caller', block: 'Mage' }, { tier: 10, name: 'Knife in the Dark', block: 'Assassin' }, { tier: 15, name: 'Drowned Giant', block: 'Storm Giant' }] },
  { id: 'giants', name: 'Giants', style: 'They throw things first and wade in second. Small, quick targets infuriate them.', members: [
    { tier: 1, name: 'Hired Brute', block: 'Thug' }, { tier: 1, name: 'Giant Goat' }, { tier: 1, name: 'Herder', block: 'Guard' }, { tier: 3, name: 'Ogre' }, { tier: 5, name: 'Ettin' },
    { tier: 5, name: 'Hill Giant' }, { tier: 10, name: 'Stone Giant' }, { tier: 10, name: 'Frost Giant' }, { tier: 15, name: 'Cloud Giant' }, { tier: 15, name: 'Storm Giant' }] },
  { id: 'vampires', name: 'Vampires', style: 'Thralls soak up the first round while the vampires choose who they want.', members: [
    { tier: 1, name: 'Thrall', block: 'Cultist' }, { tier: 1, name: 'Swarm of Bats' }, { tier: 1, name: 'Zombie' }, { tier: 3, name: 'Thrall Knight', block: 'Knight' }, { tier: 5, name: 'Vampire Spawn' },
    { tier: 10, name: 'Blood Mage', block: 'Mage' }, { tier: 10, name: 'Night Blade', block: 'Assassin' }, { tier: 15, name: 'Vampire' }] },
];
