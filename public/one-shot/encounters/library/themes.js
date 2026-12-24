// What a fight is about, when that is more than one kind of creature. They work like the groups in factions.js, and can have the same enemies in them.
// An enemy from factions.js only needs its name. A new one can have a `block`, as it can there, the first time that it comes up.
export default [
  { id: 'undead', name: 'The Restless Dead', style: 'They feel no pain and never retreat. The clever ones stand at the back and let the rest wear you down.', members: [
    { name: 'Skeleton' }, { name: 'Zombie' }, { name: 'Shadow' }, { name: 'Ghoul' }, { name: 'Spectre', block: 'Specter' }, { name: 'Ogre Zombie' }, { name: 'Ghast' },
    { name: 'Mummy' }, { name: 'Wight' }, { name: 'Ghost' }, { name: 'Wraith' }, { name: 'Vampire' }, { name: 'Mummy Lord' }, { name: 'Lich' }] },
  { id: 'fire', name: 'Fire and Ash', style: 'They burn whatever you are standing on or hiding behind, then wait for you to come out.', members: [
    { name: 'Steam Mephit' }, { name: 'Magma Mephit' }, { name: 'Magmin' }, { name: 'Azer' }, { name: 'Hell Hound' }, { name: 'Red Dragon Wyrmling' }, { name: 'Fire Elemental' },
    { name: 'Salamander' }, { name: 'Fire Giant' }, { name: 'Young Red Dragon' }, { name: 'Efreeti' }, { name: 'Adult Red Dragon' }, { name: 'Balor' }, { name: 'Ancient Red Dragon' }] },
  { id: 'winter', name: 'Deep Winter', style: 'They are at home in the cold and in no hurry. They separate the slowest and let the weather help.', members: [
    { name: 'Wolf' }, { name: 'Ice Mephit' }, { name: 'White Dragon Wyrmling' }, { name: 'Polar Bear' }, { name: 'Sabre-Toothed Tiger', block: 'Saber-Toothed Tiger' }, { name: 'Winter Wolf' },
    { name: 'Mammoth' }, { name: 'Young White Dragon' }, { name: 'Frost Giant' }, { name: 'Remorhaz' }, { name: 'Adult White Dragon' }, { name: 'Ice Devil' }, { name: 'Ancient White Dragon' }] },
  { id: 'storm', name: 'Storm and Sky', style: 'They stay out of reach, dive at whoever is alone and are gone again before anybody can hit back.', members: [
    { name: 'Blood Hawk' }, { name: 'Dust Mephit' }, { name: 'Hippogriff' }, { name: 'Harpy' }, { name: 'Griffon' }, { name: 'Manticore' }, { name: 'Blue Dragon Wyrmling' }, { name: 'Air Elemental' },
    { name: 'Wyvern' }, { name: 'Young Blue Dragon' }, { name: 'Djinni' }, { name: 'Roc' }, { name: 'Storm Giant' }, { name: 'Adult Blue Dragon' }, { name: 'Ancient Blue Dragon' }] },
  { id: 'deep-sea', name: 'From the Deep', style: 'They grab, hold and drag. Whoever is nearest the edge goes first.', members: [
    { name: 'Merfolk' }, { name: 'Sahuagin' }, { name: 'Merrow' }, { name: 'Sahuagin Priestess' }, { name: 'Sea Hag' }, { name: 'Chuul' }, { name: 'Water Elemental' },
    { name: 'Aboleth' }, { name: 'Drowned Giant' }, { name: 'Dragon Turtle' }, { name: 'Kraken' }] },
  { id: 'swamp', name: 'Bog and Rot', style: 'They lie still until you are on top of them, then pull you down into the mud.', members: [
    { name: 'Giant Frog' }, { name: 'Crocodile' }, { name: 'Lizardfolk' }, { name: 'Swarm of Insects' }, { name: 'Giant Toad' }, { name: 'Black Dragon Wyrmling' }, { name: 'Will-o\'-Wisp' }, { name: 'Green Hag' },
    { name: 'Giant Crocodile' }, { name: 'Shambling Mound' }, { name: 'Young Black Dragon' }, { name: 'Hydra' }, { name: 'Adult Black Dragon' }, { name: 'Ancient Black Dragon' }] },
  { id: 'wild', name: 'The Wild Fights Back', style: 'They want you gone more than they want you dead. Anybody with fire or an axe is hunted first.', members: [
    { name: 'Wolf' }, { name: 'Satyr' }, { name: 'Dire Wolf' }, { name: 'Dryad' }, { name: 'Awakened Tree' }, { name: 'Centaur' }, { name: 'Owlbear' }, { name: 'Werebear' }, { name: 'Unicorn' },
    { name: 'Giant Ape' }, { name: 'Young Green Dragon' }, { name: 'Treant' }, { name: 'Old Rotwood' }, { name: 'Adult Green Dragon' }, { name: 'Ancient Green Dragon' }] },
  { id: 'underground', name: 'Under the Mountain', style: 'They see in the dark and you do not. They drop from above, or come up through the floor.', members: [
    { name: 'Swarm of Bats' }, { name: 'Darkmantle' }, { name: 'Grey Ooze', block: 'Gray Ooze' }, { name: 'Duergar' }, { name: 'Giant Spider' }, { name: 'Gelatinous Cube' }, { name: 'Grick' }, { name: 'Minotaur' },
    { name: 'Black Pudding' }, { name: 'Roper' }, { name: 'Xorn' }, { name: 'Drider' }, { name: 'Cloaker' }, { name: 'Behir' }, { name: 'Purple Worm' }] },
  { id: 'underworld', name: 'Thieves and Killers', style: 'One of them talks while the others get behind you. They leave as soon as it stops paying.', members: [
    { name: 'Bandit' }, { name: 'Thug' }, { name: 'Scout' }, { name: 'Spy' }, { name: 'Bandit Captain' }, { name: 'Wererat' }, { name: 'Doppelganger' }, { name: 'Veteran' }, { name: 'Gladiator' },
    { name: 'Mage' }, { name: 'Oni' }, { name: 'Assassin' }, { name: 'Archmage' }, { name: 'Rakshasa' }, { name: 'Silent Partner', block: 'Pit Fiend', unique: true }] },
  { id: 'army', name: 'An Army on the March', style: 'Shields in front, bows behind and something enormous on the way. They follow orders until nobody is left to give them.', members: [
    { name: 'Goblin' }, { name: 'Orc' }, { name: 'Hobgoblin' }, { name: 'Worg' }, { name: 'Orc Champion' }, { name: 'Ogre' }, { name: 'Hobgoblin Captain' }, { name: 'Manticore' }, { name: 'Hill Giant' },
    { name: 'Troll' }, { name: 'Chimera' }, { name: 'Fire Giant' }, { name: 'Horned Devil' }, { name: 'Adult Blue Dragon' }] },
  { id: 'ritual', name: 'Dark Rituals', style: 'Every one of them that falls was willing to. What they called up is less loyal.', members: [
    { name: 'Cultist' }, { name: 'Acolyte' }, { name: 'Shadow' }, { name: 'Imp' }, { name: 'Quasit' }, { name: 'Cult Fanatic' }, { name: 'Gibbering Mouther' }, { name: 'Night Hag' }, { name: 'Cult Leader' },
    { name: 'Chain Devil' }, { name: 'Glabrezu' }, { name: 'Archmage' }, { name: 'Horned Devil' }, { name: 'Prince of Ash' }, { name: 'Pit Fiend' }] },
  { id: 'haunted', name: 'Haunted House', style: 'They put out the lights, split you up and take their time. Nothing in the room is only furniture.', members: [
    { name: 'Thrall' }, { name: 'Swarm of Bats' }, { name: 'Flying Sword' }, { name: 'Shadow' }, { name: 'Spectre' }, { name: 'Animated Armor' }, { name: 'Mimic' }, { name: 'Rug of Smothering' }, { name: 'Werewolf' },
    { name: 'Ghost' }, { name: 'Vampire Spawn' }, { name: 'Flesh Golem' }, { name: 'Night Hag' }, { name: 'Vampire' }, { name: 'Lord of Wolves' }, { name: 'Lich' }] },
  { id: 'wizardry', name: 'A Wizard’s Work', style: 'The made things stand in the way and the wizard stays behind them. Nobody else has been told how to turn them off.', members: [
    { name: 'Flying Sword' }, { name: 'Animated Armor' }, { name: 'Gargoyle' }, { name: 'Mimic' }, { name: 'Rug of Smothering' }, { name: 'Flesh Golem' }, { name: 'Mage' }, { name: 'Invisible Stalker' },
    { name: 'Shield Guardian' }, { name: 'Clay Golem' }, { name: 'Stone Golem' }, { name: 'Archmage' }, { name: 'Iron Golem' }, { name: 'Lich' }] },
  { id: 'myths', name: 'Monsters of Legend', style: 'Each of them has a trick that has killed heroes before. Work it out quickly, or join the statues.', members: [
    { name: 'Cockatrice' }, { name: 'Satyr' }, { name: 'Harpy' }, { name: 'Centaur' }, { name: 'Griffon' }, { name: 'Basilisk' }, { name: 'Minotaur' }, { name: 'Lamia' }, { name: 'Gorgon' }, { name: 'Medusa' },
    { name: 'Chimera' }, { name: 'Hydra' }, { name: 'Roc' }, { name: 'Gynosphinx' }, { name: 'Androsphinx' }, { name: 'Kraken' }] },
  { id: 'desert', name: 'Tomb in the Sand', style: 'The heat and the sand have done half the work. The guardians let you in, and object to you leaving.', members: [
    { name: 'Skeleton' }, { name: 'Hyena' }, { name: 'Dust Mephit' }, { name: 'Giant Hyena' }, { name: 'Giant Vulture' }, { name: 'Giant Scorpion' }, { name: 'Mummy' }, { name: 'Lamia' }, { name: 'Blue Dragon Wyrmling' },
    { name: 'Guardian Naga' }, { name: 'Young Blue Dragon' }, { name: 'Gynosphinx' }, { name: 'Mummy Lord' }, { name: 'Purple Worm' }, { name: 'Adult Blue Dragon' }, { name: 'Androsphinx' }, { name: 'Ancient Blue Dragon' }] },
  { id: 'dragons', name: 'Here Be Dragons', style: 'The small ones are there to impress the big one. It breathes first, then takes off and waits to breathe again.', members: [
    { name: 'Kobold' }, { name: 'Pseudodragon' }, { name: 'Dragon Zealot', block: 'Thug' }, { name: 'Red Dragon Wyrmling' }, { name: 'Green Dragon Wyrmling' }, { name: 'Dragon Knight', block: 'Half-Red Dragon Veteran' }, { name: 'Wyvern' }, { name: 'Young Green Dragon' },
    { name: 'Young Blue Dragon' }, { name: 'Young Red Dragon' }, { name: 'Adult Green Dragon' }, { name: 'Adult Blue Dragon' }, { name: 'Adult Red Dragon' }, { name: 'Ancient Green Dragon' }, { name: 'Ancient Blue Dragon' }, { name: 'Ancient Red Dragon' }] },
];
