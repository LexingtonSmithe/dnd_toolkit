// How each enemy fights: how it opens, who it goes for, and when it stops. Each is worked out from its own stat block, by
// asking what something with those abilities, instincts and wits would do. That way of thinking is from Keith Ammann's
// "The Monsters Know What They're Doing", but the words are not: don't paste any in from there.
export default {
  // Goblins and other raiders
  Goblin: 'Shoots from cover and hides again in the same turn, so it is rarely in sight when the party acts. Uses the scimitar only on somebody alone. Slips away once it is hurt or found.',
  Wolf: 'Circles until a friend is beside the target, then bites to drag it down. Picks whoever is smallest or furthest from help. Runs when badly hurt, because a wolf wants a meal and not a war.',
  Worg: 'Uses its speed to get past the front line, and knocks down somebody at the back. Clever enough to leave a hard target for a softer one. Runs when the riders or goblins it came with are losing.',
  Bugbear: 'Everything is in the first blow, so it waits in the dark and hits before anybody has acted. After that it is only a brute with a morningstar. Backs off to hide again if it can.',
  Ogre: 'Walks up to the nearest person and hits them until they stop moving. Throws a javelin only if it can’t reach anybody. Easy to taunt or trick, and lumbers off when it hurts too much.',
  Troll: 'Charges in and ignores its wounds, since they close again. Goes for anybody using fire or acid as soon as it has felt it, or backs away until it is healing again. Nothing else scares it.',
  'Hill Giant': 'Throws rocks on the way in, then swings at whoever is closest. Keeps the food in mind, and may grab the fallen and leave. Too dim to see a trap, but knows when it is losing.',
  'Stone Giant': 'Stands still against the rock until the party is in range, then throws from high ground for as long as it can. Its club has a very long reach, so it steps back rather than be surrounded. Would rather drive people off than kill them.',
  'Adult White Dragon': 'Hunts like an animal. Bursts from ice or snow, breathes on as many as it can, then bites whoever is weakest. Beats its wings when surrounded. Flies off when badly hurt, and remembers the smell.',
  'Ancient White Dragon': 'Waits under the ice for the party to walk over it, then opens with its breath. Uses its wings to break up a crowd, and stays aloft until it can breathe again. Leaves before it is in danger, and comes back when they are asleep.',
  Kobold: 'Never fights alone or fairly. Swarms one person so that everybody has the advantage, and uses the sling from cover until then. Avoids sunlight. Runs as soon as there are too few left to swarm.',
  'Giant Lizard': 'Bites what is in front of it, or whatever its rider points it at. Climbs a wall to get out of trouble. Leaves once it is hurt, unless it is cornered.',
  'Green Dragon Wyrmling': 'Talks first, to get the party standing close together. Breathes on them, then flies or swims out of reach until it can again. Gives up quickly, and will promise anything to be let go.',
  Wyvern: 'Dives, stings and climbs away again, with whoever it attacks out in the open. The sting is what kills, so it always uses it. Not clever enough to change its plan, but leaves when badly hurt.',
  'Young Green Dragon': 'Keeps them talking while it works out who is the healer. Opens with its breath on the tightest group, then fights from trees or water. Bargains when hurt, and flies away while they think about it.',
  'Young Red Dragon': 'Stays in the air and burns the group, then lands beside whoever insulted it. Pride makes it stay a little too long. Flies for its hoard when it is badly hurt.',
  'Adult Green Dragon': 'Turns the party against each other before it turns on them. Frightens them, breathes on those left in a group, then isolates one. Uses its wings to avoid being surrounded. Always has a way out, and takes it in good time.',
  'Ancient Green Dragon': 'Has planned this fight, and chosen the ground. Breathes from water or thick trees and only comes near those too frightened to hit back. Takes a hostage over a kill. Leaves as soon as the plan fails.',
  'Ancient Red Dragon': 'Circles overhead and burns everybody, again and again, landing only to finish somebody important. Beats its wings if it is crowded. Will not be driven from its own hoard, but will retreat from anywhere else.',

  // Bandits and killers
  Bandit: 'Shoots from cover while telling people to drop their purses, and only draws the scimitar when somebody gets close. Wants money and an easy day. Surrenders or runs once hurt, or when the leader falls.',
  Thug: 'Works in pairs, with one on each side of the same person. Uses the crossbow only until there is somebody to gang up on. Paid too little to die, so leaves when it is no longer two against one.',
  Scout: 'Stays as far away as the longbow allows and shoots twice at whoever has no cover. Moves back whenever somebody comes near. Would rather get away with news than win.',
  Spy: 'Strikes whoever is already busy with somebody else, then uses Cunning Action to step away or hide. Never stands and trades blows. Gone as soon as there is nobody to hide behind.',
  'Bandit Captain': 'Fights beside others, picking off whoever they have worn down. Parries the biggest hit. Reads a fight well, so offers terms while still ahead and abandons everybody when it turns.',
  Veteran: 'Shoots while the party closes, then holds a doorway or a corner so that only one or two can get at it. Finishes one person before starting on the next. Falls back in good order when badly hurt.',
  Gladiator: 'Picks the best fighter and makes a show of it. Knocks them down with the shield first, then uses the spear while they are on the ground. Parries when it counts. Yields with dignity, and expects the same.',
  Mage: 'Opens with fireball or cone of cold while the party is still close together, then becomes invisible or flies. Keeps counterspell for the healer. Uses misty step when anybody gets near, and is gone well before the end.',
  Assassin: 'All of it is in the first round: hidden, from behind, at whoever is most dangerous. If the target lives, shoots from cover or somebody else’s side. Has a way out planned, and takes it when the surprise is spent.',
  Archmage: 'Arrives with the protective spells already up. Splits the party with wall of force, banishes the strongest and counters the healer. Saves time stop for getting ready or getting away. Teleports out when hurt, and never dies for a grudge.',

  // Gnolls and demons
  Gnoll: 'Shoots only until it can smell blood, then rushes whoever is most hurt. Dropping somebody lets it move and bite again, so it looks for the weakest. Never thinks to retreat.',
  Hyena: 'Hangs back until something is hurt, then bites from behind with the pack around it. Goes for the fallen if nobody stops it. Runs from fire or a good fright.',
  'Giant Hyena': 'Goes for whoever is nearly down, because one kill carries it on to the next. Otherwise bites what is nearest. Runs when badly hurt, if there is nothing left to eat.',
  'Gnoll Pack Leader': 'Throws itself recklessly at the strongest, howling for the others to follow. Never defends itself, so it is easy to hit. Dies fighting.',
  Chimera: 'Flies in, breathes fire on a group and lands to bite, butt and claw whoever is left standing. The heads don’t agree, so it changes targets for no reason. Flies off when badly hurt.',
  Vrock: 'Lands in the middle of the party, screeches to stun them and lets its spores spread. Tears at whoever is stunned, then flies to the next. Greedy enough to be distracted by something shiny.',
  Glabrezu: 'Would rather tempt than fight. Failing that, stuns the strongest with a word, grabs two people in its pincers and crushes them. Keeps darkness for covering a retreat, and leaves if nobody can be bought.',
  Nalfeshnee: 'Teleports into the crowd to frighten all of them with its nimbus, then picks out whoever stayed brave. Teleports away again when surrounded. Thinks too highly of itself to die here.',

  // Temples and their fallen
  Acolyte: 'Stands behind the others, with bless on the best fighters first and healing after that. Uses sacred flame on whoever hides behind cover. Surrenders when there is nobody left to look after.',
  Guard: 'Keeps in a line with the others and calls for help before anything else. Throws the spear only if somebody runs. Has a post to hold and a home to go to, so gives up when badly hurt.',
  Priest: 'Casts spirit guardians and walks into the fight with it, or keeps a spiritual weapon busy from further back. Heals whoever has fallen. Will talk at almost any point, and yields before the faithful are all dead.',
  'Fallen Knight': 'Gives orders first, so that everybody near hits harder, then challenges the best fighter by name. Parries the blow that matters. Has nothing to go back to, so doesn’t yield.',
  'Restless Saint': 'Comes up through the floor beside whoever prays loudest and drains the life out of them. Goes back into the stone between attacks. Raises the dead to serve it. Avoids sunlight, and nothing else.',
  'Fallen Angel': 'Flies straight to whoever leads the party, and hits very hard. Watches for the healer and deals with them next. Heals itself instead of falling back. Leaves when its point is made, not when it is losing.',
  'Guardian Naga': 'Gives a warning. Then holds or banishes the strongest and drops flame strike on the rest, with its poison for anybody who comes close. Lets people go if they leave. Won’t give up its post, because it comes back from death.',
  'Mummy Lord': 'Fills the room with insects or silences the casters, then freezes somebody with a glare and hits them with a rotting fist. Turns to sand to escape a crowd. Never leaves its tomb, and expects to return.',
  'Fallen Archangel': 'Starts out of sight and high up, with a longbow that can kill outright. Lets its sword fly at one person while it shoots another. Blinds whoever is most use to the party. Can’t be hurried or fooled.',

  // Orcs, ogres and giants
  Orc: 'Rushes at once, using Aggressive to reach somebody in the first round. Goes for whoever looks strongest, because that is who is worth beating. Falls back only if the leader does.',
  'Orc Champion': 'Attacks recklessly from the first turn, which makes it as easy to hit as to be hit by. Wants the biggest target, and ignores arrows and insults from anybody else. Fights to the death.',
  Ettin: 'Wades in and swings at two people at once, one for each head. Almost impossible to surprise, but the heads argue, and can be set against each other. Leaves when both agree that it hurts.',
  Bulette: 'Burrows underneath and leaps out onto as many people as it can land on. Bites whoever it knocked over, then digs down and does it again. Goes home once it has eaten or been badly hurt.',
  'Frost Giant': 'Throws rocks only until somebody is worth the walk, then uses the reach of its axe on the strongest. Fire makes it angry. Respects a good fight, and would rather die than be seen to run.',
  Behir: 'Drops from a wall or ceiling, breathes lightning down the length of the passage, then wraps around one person and swallows them. Climbs out of reach to digest. Leaves with one meal.',
  'Ancient Blue Dragon': 'Fights from very high up, with lightning along the longest line of people it can find. Comes down only through the sand, underneath somebody alone. Patient enough to leave and try tomorrow.',

  // Hobgoblins and soldiers
  Hobgoblin: 'Fights shoulder to shoulder, since it hits far harder with a friend beside the target. Those at the back use longbows. Drops casters first when told to. Falls back in order, and never in a panic.',
  'Hobgoblin Captain': 'Stands where the line needs it and shouts who to attack next. Shoots first, then holds the narrowest place. Will trade soldiers for a better position, and retreats to win later.',
  'Hell Hound': 'Breathes fire over the group as soon as it is close, then bites whoever the pack has surrounded. Breathes again whenever it can. Follows orders and doesn’t run without them.',
  'Barbed Devil': 'Throws fire from a distance until somebody comes to stop it, then claws them. Anybody who grapples it is hurt by its barbs. Guards one place or thing, and can’t be lured from it. Only its orders matter.',
  'Fire Giant': 'Keeps a good position and throws rocks until the party has to come to it. Then uses its reach to hold them there. Fights as it was trained to, in formation. Retreats in order, if ordered.',
  'Ice Devil': 'Cuts the party in half with a wall of ice, and deals with the smaller half. Keeps its tail’s reach between itself and strong fighters. Has a plan for each of them, and changes it when it fails.',

  // Bullywugs and the swamp
  Bullywug: 'Hides in the reeds, shoots, and hides again somewhere else. Comes out to jab at somebody if the boss is watching. Runs at the first real wound, loudly blaming another bullywug.',
  'Giant Frog': 'Leaps out of the water, grabs somebody small and swallows them. Then goes straight back in with its meal. Drops everything and leaves if it is hurt.',
  'Giant Toad': 'Sits still until something edible comes close, then leaps, grabs and swallows. Heads for the water once it is full. Not brave enough for anything that fights back.',
  'Bullywug Royal': 'Gives grand orders from behind the others, which do in fact help. Fights only when somebody insults the crown, and parries to look good. Offers a bargain, a title or a cousin when losing.',
  'Giant Crocodile': 'Bites and holds one person while its tail knocks away their friends. Drags them into deep water if there is any. Won’t let go, and has no interest in anybody else.',
  'Shambling Mound': 'Looks like rot until somebody steps beside it. Slams them twice, pulls them in and smothers them while it moves on to another. Lightning only helps it. Doesn’t stop.',
  Hydra: 'Bites a different person with every head. Losing one makes it worse, unless there is fire. Never sleeps, never plans, and stays near its water. Too stupid to run until it is nearly dead.',
  'Purple Worm': 'Follows footsteps from underneath, comes up and swallows the first person it touches. Stings whatever is still moving. Goes back down when hurt from the inside.',

  // Drow and things in the dark
  Drow: 'Lights the target up with faerie fire, or puts the party in the dark, then shoots poisoned bolts from hiding. Ties up whoever falls asleep. Runs from sunlight and from a fair fight.',
  'Giant Spider': 'Waits above. Webs somebody at a distance, then climbs down to bite while they are stuck. Goes back up when anybody else comes near. Gives up on a meal that hurts it.',
  'Drow Duellist': 'Shoots from the dark, then steps out to meet one person and nobody else. Uses pillars and doorways to keep it that way. Leaves the others behind when it is losing.',
  'Phase Spider': 'Appears beside whoever is at the back, bites, and is on the Ethereal Plane again before they can answer. Best caught by waiting for it. Doesn’t come back once badly hurt.',
  Drider: 'Climbs out of reach and shoots, with darkness or faerie fire to make it easier. Comes down only for somebody already poisoned or alone. Bitter enough to stay for revenge on any elf.',
  'Drow Mage': 'Unseen when the fireball lands, and invisible after it. Counters any light or healing. Sends others forward and stays near the way out. Uses them as cover when leaving.',
  'Drow Assassin': 'Shoots from complete darkness at whoever carries the light. Without surprise it is half as dangerous, so it hides and waits for another chance. Leaves rather than be seen.',
  'Drow Archmage': 'Uses wall of force to choose who is allowed into the fight. Banishes one, burns the rest and counters whatever they try. Treats its followers as something to stand behind. Teleports when bored or hurt.',

  // Lizardfolk and old beasts
  Lizardfolk: 'Attacks from the water, or lies still beside it. Throws javelins, then uses teeth and shield together on whoever is easiest. Leaves once there is enough to eat, or when it is no longer worth it.',
  Crocodile: 'Looks like a log until somebody is at the water’s edge. Bites, holds on and pulls them under. Lets go only when badly hurt.',
  'Lizardfolk Shaman': 'Entangles the party first, so that the others can attack people who can’t move. Pushes back anybody close with thunderwave. Slips into the water when its guards are gone.',
  Triceratops: 'Charges from a distance, tosses somebody down and tramples them. Then moves off to do it again. Only wants the danger gone, so it stops when people back away.',
  'Tyrannosaurus Rex': 'Bites and holds the biggest piece of food in sight, and swats another with its tail. Goes after whatever moves. Leaves when badly hurt, or when it has something to carry off.',
  'Young Black Dragon': 'Lies underwater with only its eyes showing, then spits acid down a line of people. Drags off whoever is weakest and enjoys it. Goes back into the swamp at the first bad wound.',
  'Adult Black Dragon': 'Attacks from dark water when the party is up to its knees in it. Breathes, frightens them, and picks off whoever runs. Goes under to wait for its next breath. Has no shame about leaving.',
  'Ancient Black Dragon': 'Spoils the light, the path and the water before anybody arrives. Breathes from the murk, goes under, and comes up somewhere else. Leaves the hurt alive a little longer than it needs to. Gone at the first sign of danger.',

  // Water
  Merfolk: 'Stays in deep water and throws spears at anybody near the edge. Won’t come ashore, where it can hardly move. Dives and is gone if hurt.',
  'Reef Shark': 'Comes in with others from different sides and bites whoever they surround. Doesn’t follow anybody out of the water. Leaves when hurt.',
  'Giant Octopus': 'Invisible against the rocks until it grabs somebody from a long way off, and holds them there. Squirts ink and flees the moment it is hurt.',
  Merrow: 'Harpoons somebody on the bank or the deck and hauls them in, then bites and claws where they can’t breathe. Stupid and cruel. Swims off when the hunt gets hard.',
  'Hunter Shark': 'Passes once, bites, and passes again. Any blood in the water sends it into a frenzy, and it turns on whoever is bleeding. Hard to put off after that.',
  'Water Elemental': 'Flows over two or more people and carries them off to drown while it hits the others. Cold slows it down. Feels nothing, and stops only when destroyed or released.',
  'Giant Shark': 'Bites whoever is hurt, and ignores everybody else. Can finish almost anybody in two bites. Leaves with what it has caught.',
  Aboleth: 'Never needs to be near. Enslaves the strongest fighter and lets the party deal with that, while its tentacles spoil anybody who enters the water. Sinks out of reach when threatened, and has all the time in the world.',
  'Storm Giant': 'Speaks before it fights. Throws lightning into the group from far away, then rocks, and uses its great sword on those who reach it. Listens to a good argument at any time. Will not chase.',
  'Dragon Turtle': 'Comes up under the ship. Steams everybody on deck, then breaks it and bites those in the water. Can be paid to stop, and prefers gold. Dives when badly hurt.',
  Sahuagin: 'Waits until somebody bleeds, then all of them go for that person in a frenzy. Commands any sharks nearby. Returns to the water before it dries out, but doesn’t leave a wounded enemy.',
  'Sahuagin Priestess': 'Holds one person still so that the others can tear them apart. Keeps a spiritual weapon between herself and the party. Ready to die for the god, and readier for others to.',
  'Sahuagin Baron': 'Knocks somebody off their feet with the shield, stabs them, and leaves them to the others. Goes for the strongest to prove a point. Can’t retreat in front of its own people.',
  Kraken: 'Grabs from very far away, throws people out of the ship and into each other, and brings down lightning on the rest. Swallows whoever is a real threat. Hides in its ink if anything goes wrong.',

  // Cults, devils and fire
  Cultist: 'Runs at the nearest enemy to keep them away from the leader. Not much of a fighter, and doesn’t care. Never surrenders while the leader stands, but may waver after.',
  Imp: 'Invisible until it stings, and again straight after. Picks on whoever is weakest against poison. Reports to its master instead of dying, so it leaves when hurt.',
  'Cult Fanatic': 'Casts hold person on the toughest fighter and lets the others at them. Uses a spiritual weapon while the faithful stand in front. Would rather die than explain itself.',
  'Cult Leader': 'Uses fireball early, and doesn’t mind who else is standing there. Turns invisible to finish the ritual. Counters whatever would stop it. Leaves by misty step, with the followers as cover.',
  Rakshasa: 'Pretends to be somebody they trust for as long as it can. Dominates a fighter and disappears. Weaker spells don’t touch it, so it ignores casters and claws at anybody with a holy weapon. Leaves early, and holds a grudge.',
  'Prince of Ash': 'Drags people one by one into its burning aura with the whip, and cuts them down with the sword. Teleports to whoever is healing. Knows that its death explodes, and makes sure that they are close.',

  // Undead
  Zombie: 'Walks straight at the nearest living thing and hits it. Doesn’t avoid fire, pits or blades, and often gets up again. Never stops.',
  Ghoul: 'Claws first, to paralyse, then bites whoever can’t move. Leaves elves alone if there is something easier. Too hungry to be careful, but may drag a body away to eat.',
  Ghast: 'Lets its stench weaken everybody close before it claws. Clever enough to send ghouls ahead and paralyse the healer itself. Runs to feed another night if it is losing.',
  Wight: 'Shoots from the shadows, then closes on one person and drains them so that they can’t be healed properly. Those it kills serve it as zombies a day later. Fights like the soldier it was, and retreats like one.',
  Ghost: 'Appears where everybody can see it and frightens them, then possesses whoever would do the most harm. Moves out of the body when it is beaten, and into a wall. Can’t be ended until its business is finished.',
  Wraith: 'Comes through a wall, drains one person and goes back into it. Prefers whoever is already weak, because their spirit becomes its servant. Hates the living too much to stay away for long, but hides from the sun.',
  'Vampire Spawn': 'Drops from the ceiling, seizes one person and drinks, which heals it. Climbs away to recover if hurt. Obeys its master, and falls back only from sunlight, running water or an order.',
  Vampire: 'Charms the strongest fighter before anybody knows there is a fight. Calls wolves or bats to keep the rest busy. Moves without being hit, bites whoever it has hold of, and turns to mist when it must.',

  // Mephits and elementals
  'Steam Mephit': 'Flies in and breathes on as many as it can, then claws whoever is weakest. Can’t resist showing off, so stays too long. Bursts beside somebody if it can.',
  'Dust Mephit': 'Blinds a group with its breath, so that the others can hit them freely. Stays in the air and out of reach after that. Bursts into dust when it dies.',
  'Magma Mephit': 'Pretends to be a puddle of magma, then breathes fire at close range. Doesn’t think any further than that. Dies in a burst of lava, so it is best killed from a distance.',
  Azer: 'Stands in line and lets anybody who gets close burn themselves on it. Hammers whoever is nearest, and hits harder for the heat. Won’t give ground from its forge.',
  Gargoyle: 'Doesn’t move until the party has walked past, then drops on whoever is last. Flies up to do it again. Enjoys itself too much to be quick, and leaves if it is badly cracked.',
  'Fire Elemental': 'Runs through as many people as it can, and sets them all alight. Doesn’t stop to fight one. Avoids water and nothing else. Burns until it is put out.',
  'Air Elemental': 'Sweeps into the group as a whirlwind and throws them about, then slams whoever lands alone. Flies faster than anybody can follow. Feels nothing and doesn’t retreat.',
  Salamander: 'Catches one person in its tail and holds them against its burning body while it stabs. Throws spears only at those who won’t come near. Proud, cruel, and slow to give up.',
  'Invisible Stalker': 'Has one target and ignores everybody else, except to go around them. Never seen, so it can wait until that person is alone. Resents its orders, and stops exactly when they are done.',
  Efreeti: 'Puts a wall of fire through the middle of the party, then throws more from the air. Lands to finish somebody who has surrendered too late. Vanishes as smoke if it is losing, and wants an apology.',

  // Skeletons and their kings
  Skeleton: 'Shoots at the nearest enemy, and changes to the sword when they arrive. Keeps to its last orders, even when they make no sense. Doesn’t retreat.',
  'Warhorse Skeleton': 'Runs down whoever is nearest, or carries its rider past the front line. Too fast to escape on foot. Doesn’t tire, and doesn’t stop.',
  'Minotaur Skeleton': 'Charges the length of the room to throw somebody down, then uses the axe. Backs up and charges again if there is space. Has no fear and no other ideas.',
  'Spirit Naga': 'Dominates a fighter or holds the toughest still, then sends lightning along the rest. Bites only those who get past. Leaves through a dimension door when hurt, since it plans to live forever anyway.',
  'Bone Lord': 'Lets its soldiers fill the room while it casts from the throne. Silences the casters, freezes somebody with a glare, and withers the healing of everybody near. Doesn’t leave, and death is only a delay.',
  Lich: 'Has had centuries to prepare this room. Counters the first big spell, takes over or stuns the strongest, and kills whoever is badly hurt with a single word. Never lets anybody get near. Leaves by dimension door, and isn’t gone while its phylactery is safe.',

  // Rats and sewers
  'Giant Rat': 'Comes from a gap with several others and bites whoever they surround. Scatters from fire, noise or a dead rat or two.',
  'Swarm of Rats': 'Pours over the nearest person and stays on them. Weaker once it is half gone. Weapons do little to it, but it runs from fire.',
  Wererat: 'Shoots from round a corner, or stabs in the back and slips off. Knows that only silver or magic hurts it, so goes for whoever has them. Leaves by the drains when it stops being easy.',
  Otyugh: 'Waits under the filth with only its eye showing, then grabs two people and slams them together. Eats anybody too stunned to get away. Keeps what it has caught, and sinks out of sight when hurt.',
  Oni: 'Friendly and human until the lights go out. Opens with cone of cold, then turns invisible, flies and strikes again from elsewhere. Heals quickly, so it leaves to recover and returns that night.',

  // The fey and their woods
  Fairy: 'Invisible until it shoots, and its arrows put people to sleep. Tests what is in their hearts first, and may let good people pass. Flies away from anybody who gets close.',
  'Blink Dog': 'Bites and teleports away before anybody can answer. Works in a pack to separate the wicked from their friends. Rarely fights to kill, and stops when it understands.',
  Dryad: 'Charms the biggest fighter into guarding her, and entangles the others. Steps into one tree and out of another. Doesn’t want a fight at all, and stops if the trees are left alone.',
  'Green Hag': 'Uses a voice or a face that they know to draw one of them away. Claws only when there is nobody to help. Turns invisible the moment it goes badly, and offers a bargain later.',
  Unicorn: 'Charges the worst of them and gores them. Then teleports or heals instead of being held. Protects somebody more often than it attacks, and lets anybody leave who is sorry.',
  Treant: 'Can’t be told from a tree until it moves. Wakes two others to block the way, throws rocks at those who run, and crushes anybody with an axe. Fire comes first. Lets them go if they leave the wood.',
  'Fey Dragon': 'Treats it as a game, with rules that it doesn’t explain. Breathes when somebody breaks one. Moves off with a beat of its wings and appears somewhere prettier. Leaves when it is bored or bleeding.',

  // Nobles and their servants
  Noble: 'Stands behind whoever is paid to be in front, and talks. Parries well but rarely needs to. Offers money, then names, then surrenders, in that order.',
  Knight: 'Uses Leadership at once, while there are people left to lead. Then holds the front against the best fighter, parrying. Accepts a surrender, and gives one if it is honourable.',
  Champion: 'Fights for somebody else’s honour and enjoys it. Bashes the target down, then attacks while they are on the ground. Stops when the noble says so, or when a clean loss is offered.',
  'Court Wizard': 'Protects the employer first, with counterspell and shield always ready. Uses suggestion before fire, since the curtains are expensive. Flies or steps out of reach, and won’t die for a salary.',
  'Stone Golem': 'Walks at whoever its orders name and hits them. Slows everybody close when it can. Spells hardly work on it. Never stops, and never does more than it was told.',
  'Iron Golem': 'Fills the room with poison, then uses the reach of its sword. Fire mends it. Follows its orders to the letter, so the wording is the way past. Doesn’t know what losing is.',

  // Satyrs, centaurs and other company
  Satyr: 'Starts with a joke and a drink. Then shoots while running, and butts somebody for the fun of it. Doesn’t want to hurt or be hurt, and bows out as soon as it is.',
  Centaur: 'Gallops past at a distance with the longbow, then charges with the pike and keeps going. Never stands still in a crowd. Leaves when badly hurt, too fast to be followed.',
  Isolde: 'Comes as somebody harmless, and puts them to sleep before the claws are out. Weakens the strongest with a ray. Turns ethereal the moment it goes wrong, and finishes it in their dreams.',
  Androsphinx: 'Asks its question first, and only fights those who fail or cheat. Each roar is worse than the last, so by the third most of them can’t move. Teleports around the rest. Stops as soon as they have learned something.',

  // Werewolves and hunters
  'Dire Wolf': 'Knocks down whoever strays from the group, and holds them there for the pack. Doesn’t bother with anybody in heavy armour if there is another choice. Leaves when the hunt costs too much.',
  Werewolf: 'Knows that ordinary weapons don’t hurt it, and walks through them. Bites somebody it would like to keep. Goes for whoever holds silver or magic, and runs if they are any good.',
  'Winter Wolf': 'Unseen in the snow until it breathes frost over the group. Then the pack drags down whoever is slowest. Clever enough to speak, to mock, and to leave.',
  Weretiger: 'Stalks from the shadows, shoots, then pounces to bring down one person. Would rather be left alone, so gives one warning. Leaves when it is hurt, and knows the ground better.',
  Werebear: 'Tells them to go. Then stands between them and what it is guarding, and swings its axe at whoever comes. Tries hard not to bite. Doesn’t chase, but doesn’t move either.',
  'Blood Hunter': 'Has studied one of them for days, and strikes that one first, from hiding. Uses the wolves to hold the others. Withdraws if the first strike fails, and tracks them again.',
  'Lord of Wolves': 'Calls the wolves and lets them find out who is weak. Walks in when somebody is alone, and drinks. Climbs, moves without being hit, and makes them chase. Becomes mist before it is beaten.',

  // Spiders and what keeps them
  'Giant Wolf Spider': 'Runs from hiding, bites and lets the poison do the rest. Faster than most, on walls as well. Runs from anything that isn’t dead quickly.',
  'Swarm of Spiders': 'Drops or crawls onto the nearest person and covers them. Weaker once it is half gone. Weapons do little to it, and fire does a lot.',
  Ettercap: 'Webs somebody from the trees and cuts them off from their friends before it bites. Lets its spiders do the rest. Hides from strong groups, and burns easily.',
  Cloaker: 'Hangs like a cloak until somebody is last in line, then wraps around their head. Any blow at it hurts them as well. Moans to scare off friends, and makes copies of itself. Flees from light.',
  'Spider Queen': 'Holds the best fighter in her coils and uses every sword on them, while parrying everybody else. Teleports to whoever thinks that they are safe. Will spend all of her children before leaving.',

  // Devils
  Lemure: 'Shuffles at whatever is nearest and hits it. Has no thoughts at all, and is only here to be in the way. Doesn’t stop.',
  'Bearded Devil': 'Leaps in eagerly with the glaive, whose wounds keep bleeding, and pokes its poisoned beard into anybody close so that they can’t be healed. Braver beside other devils. Doesn’t retreat.',
  'Chain Devil': 'Makes the chains in the room come alive, then grabs somebody with each. Shows the face of someone they loved to anybody who comes close. Takes its time, because this is the part it likes.',
  'Bone Devil': 'Stays in the air and stings from the edge of its reach. Goes for whoever is most sure of themselves. Drives lesser devils forward and thinks nothing of losing them. Goes back to its master before it is destroyed.',
  Erinyes: 'Shoots poisoned arrows from the air and only lands to finish somebody. Parries the best fighter with ease. Holds to the order that she was given, and leaves when it is done.',
  'Pit Fiend': 'Throws fireballs at will from the back, with a wall of fire to keep them there. Holds the strongest still, then walks over with the mace while fear does the rest. Would rather they signed something, and always has a way home.',

  // Demons
  Dretch: 'Lets off its cloud as soon as it is in the crowd, then bites whatever is near. Too stupid to choose. Runs from pain, and back again from fear of its master.',
  Quasit: 'Invisible, or a bat, until it can frighten somebody away from the others. Scratches with poison and vanishes again. A coward that leaves when it is hurt.',
  'Gibbering Mouther': 'Babbles until people can’t control what they do, blinds them and pulls down whoever is stuck in the ground around it. Hardly moves, so it can be left behind. Doesn’t know how to stop.',
  Hezrou: 'Walks into the middle of them, where its smell is worst, and bites and claws the nearest. Easily led into a trap. Doesn’t retreat, because nobody told it to.',
  Marilith: 'Holds one enemy in her tail and gives them every sword, and still has a parry for everybody who comes to help. Teleports to choose who is next. The one demon with a plan, and with another if that fails.',
  Balor: 'Drags them into its fire with the whip, then cuts at whoever is worst hurt. Teleports behind the line to reach the healer. Its death explodes, so it is happy to die in good company.',

  // Constructs
  'Flying Sword': 'Hangs on the wall until somebody touches the wrong thing, then attacks the nearest. Flies over any front line. Falls to anything that ends magic, and otherwise never stops.',
  'Animated Armor': 'Stands as a decoration until its orders are met, then hits whoever is closest. Doesn’t follow beyond the place that it guards. Has no sense of danger.',
  'Rug of Smothering': 'Waits to be walked on. Rolls around that person and squeezes, and every blow at it hurts them as well. Holds on until one of them is done.',
  'Flesh Golem': 'Attacks whoever it was told to, until it is badly hurt and goes berserk. Then it is anybody, on either side. Afraid of fire, and healed by lightning.',
  'Shield Guardian': 'Stays within a step of whoever wears its amulet, and takes the blows meant for them. Lets off its stored spell when told. Heals itself, and stops only when the amulet changes hands.',
  'Clay Golem': 'Speeds itself up, then beats one person with fists that no simple spell can heal. Acid mends it. Once badly hurt it may go berserk, and then nobody is in charge of it.',

  // Plants
  'Awakened Shrub': 'Scratches ankles, and is very brave for a bush. Best used to be in the way. Catches fire easily, and knows it.',
  'Violet Fungus': 'Looks like any other mushroom until somebody is within reach. Lashes out at whatever is nearest and hardly moves, so stepping back is enough. Doesn’t know that it is being hurt.',
  'Awakened Tree': 'Stands still until they are underneath, then swings its branches. Blocks the path to whoever woke it. Goes for anybody with fire or an axe. Loyal to the end.',
  'Old Rotwood': 'Its roots feel every footstep. Comes up under the loudest of them and swallows somebody whole, then lashes at the rest. Sinks back into the earth if it is hurt from inside.',

  // Pirates
  Pirate: 'Shoots from the rigging, then drops in where it is most crowded. Would rather push somebody overboard than fight them. Jumps, runs or changes sides when it stops paying.',
  Bosun: 'Shouts at the crew and hits whoever they have surrounded. Drags cowards back into it by the collar. Gives up when there is no crew left to shout at.',
  'Pirate Captain': 'Fights where everybody can see, with a blade in each hand and a parry for the big one. Goes for the leader, to end it quickly. Bargains well, and always knows where the boat is.',
  'First Mate': 'Does the real fighting while the captain talks. Holds the stairs or the gangplank so that they come one at a time. Takes over if the captain falls, and is more sensible.',
  'Sea Champion': 'Bashes somebody over with the shield, near the edge if there is one, then uses the spear. Looks for the strongest. Fights fair, by the standards of the sea.',
  'Storm Caller': 'Throws ice storm or fireball while they are bunched together, then flies above the mast. Counters whoever answers. Leaves when somebody finds a way up there.',
  'Knife in the Dark': 'Was among them all along, and strikes the most dangerous one first. Has no use for a second round in the open. Over the side or into the crowd as soon as it is done.',
  'Drowned Giant': 'Rises beside them with the water still pouring off, and sends lightning through anybody wet. Its sword reaches right across a deck. Sinks when badly hurt, and the weather stays.',

  // Giants and their people
  'Hired Brute': 'Hits whoever the others are already hitting. Hangs back from anybody who looks like trouble. Leaves when the pay no longer covers it.',
  'Giant Goat': 'Charges, knocks somebody down and trots off to do it again. Best near a drop. Loses interest when they stay out of its way.',
  Herder: 'Shouts for something bigger, and pokes at people from behind it. Throws the spear and runs if that doesn’t come. Only wants the animals back.',
  'Cloud Giant': 'Throws rocks from high up, or lifts one person with telekinesis and lets go. Hides in fog when they get close. Finds all of this rather beneath it, and can be bought or flattered.',

  // Vampires and their thralls
  Thrall: 'Throws itself in front of its master, without any skill. Can’t be scared or reasoned with. Stops at once if the vampire is destroyed, and has questions.',
  'Swarm of Bats': 'Covers the nearest person, or whoever holds the light. Doesn’t need to see. Weaker once it is half gone, and leaves then if nobody is ordering it to stay.',
  'Thrall Knight': 'Still gives orders like a knight, and then guards the vampire’s door. Parries and doesn’t give ground. Won’t surrender, though a part of it would like to.',
  'Blood Mage': 'Begins with cone of cold or fireball, and doesn’t mind thralls being in it. Goes invisible and keeps counterspell for holy magic. Leaves to warn the master before it is too late.',
  'Night Blade': 'Strikes from the dark at whoever carries the holy symbol. Then shoots from the balcony while the thralls are in the way. Fades out when the light gets too close.',

  // The rest of the dead
  Shadow: 'Hides in dim light, reaches for whoever is weakest in the arm and drains their strength. Those who die of it join it. Backs into the dark if anybody makes it bright.',
  Spectre: 'Flies straight through people and walls to touch one of them. Has no plan and no patience, only hatred. Avoids sunlight, and doesn’t stop otherwise.',
  'Ogre Zombie': 'Lumbers to the nearest one and swings. Good at being in a doorway. Often gets up after the last blow. Never stops.',
  Mummy: 'Freezes the one who took something with a glare, then hits them with a fist that rots. Slow, so it guards a room with one way out. Terrified of nothing, though it burns well.',

  // Fire
  Magmin: 'Runs up laughing and sets light to whatever burns, people included. Doesn’t understand why they mind. Explodes when it dies, so it is best not to be near.',
  'Red Dragon Wyrmling': 'Breathes fire at once, because it can’t wait. Then bites whoever laughed. Sulks off into the air when it is hurt, and tells its mother.',
  'Adult Red Dragon': 'Announces itself. Terrifies them from the air, burns the group, and lands on whoever is still brave. Beats its wings to get clear, then breathes again. Too proud to go until it is nearly too late.',

  // Winter
  'Ice Mephit': 'Looks like a lump of ice until they are close, then breathes frost on a few of them. Flits off to jeer. Bursts into splinters when it dies.',
  'White Dragon Wyrmling': 'Pounces from the snow, breathes cold and bites whoever is slowest. Acts like the hungry animal that it is. Burrows or flies off when hurt.',
  'Polar Bear': 'Walks up and mauls one person. Stands over what it has caught. Leaves if it is badly hurt, unless there are cubs.',
  'Sabre-Toothed Tiger': 'Creeps close, then pounces on somebody at the edge of the group and bites while they are down. If the first leap fails, it may look for another day.',
  Mammoth: 'Charges to scare them off, and tramples whoever doesn’t move. Uses its long reach on those who surround it. Goes when the herd is safe.',
  'Young White Dragon': 'Ambushes from a snowdrift with its breath, then goes for whoever is weakest. Easily taunted, and not much of a planner. Flies home when badly hurt.',
  Remorhaz: 'Bursts up through the ice, grabs one person and swallows them. Anybody who touches it burns, and so may their friends with short weapons. Goes back down with its meal.',

  // The sky
  'Blood Hawk': 'Dives with the flock at whoever stands alone, and at the face. Doesn’t mind armour, but does mind fire. Scatters after losing a few.',
  Hippogriff: 'Protects its nest and little else. Swoops with beak and claws at whoever is nearest to it. Flies off when hurt, or when they back away.',
  Harpy: 'Sings from a ledge, so that people walk off the edge on the way to her. Claws only those who are still listening. Flies away from anybody with a bow and a clear head.',
  Griffon: 'Drops on horses first, and on people only if they are in the way. Tears with beak and claws, then lifts off. Leaves when it has eaten or been hurt.',
  Manticore: 'Stays in the air and shoots tail spikes until it has none left. Will take food or a promise instead. Lands only for somebody helpless, and flies off when hit hard.',
  'Blue Dragon Wyrmling': 'Lies under the sand until they are in a line, then breathes lightning along it. Bites and digs down again. Vain enough to fall for flattery.',
  'Young Blue Dragon': 'Fights from the air and waits for them to line up for its lightning. Goes for spellcasters and archers, who can reach it. Would rather leave than be brought down.',
  Djinni: 'Sets a whirlwind on the most troublesome of them and stays above the rest. Would much rather be amused or thanked. Turns to vapour when it is losing, and takes offence for a century.',
  Roc: 'Takes one person, or a horse, and flies away with it. Drops whatever struggles. Has no interest in a fight, only in lunch.',
  'Adult Blue Dragon': 'Circles so high that only bows can answer, with lightning down any line of people. Dives at casters. Burrows to come up behind them. Patient, organised and hard to anger.',

  // The deep
  'Sea Hag': 'Hides her face until they are close, then shows it. Whoever is frightened may drop dead at a glare. Jealous of anything beautiful, so goes for that. Dives if they don’t scare.',
  Chuul: 'Waits underwater, grabs one with its pincers and paralyses them with its tentacles. Senses magic, and goes for whoever carries the most. Holds on to what it has, and goes back under.',

  // Bog, caves and ruins
  'Swarm of Insects': 'Settles on whoever is nearest or smells of food. Weaker once it is half gone. Weapons do little to it, but smoke and fire will move it.',
  'Black Dragon Wyrmling': 'Spits acid from the reeds and goes under. Follows whoever is worst hurt and tries again. Runs from anything that isn’t losing.',
  "Will-o'-Wisp": 'Bobs just out of reach, over the worst ground. When somebody sinks or falls it is on them, because the dying feed it. Goes dark and leaves if anybody can hit it.',
  Owlbear: 'Charges whatever it saw first and tears at it. Always angry, never clever, and won’t change targets. Leaves only when it is nearly dead.',
  'Giant Ape': 'Climbs out of reach and throws rocks, then drops down to beat whoever is loudest. Can be calmed. Goes back up when it is hurt.',
  Darkmantle: 'Hangs like a stalactite, drops over somebody’s head and makes everything dark. Doesn’t need eyes itself. Lets go and flaps away if hurt.',
  'Grey Ooze': 'Looks like a wet patch until it is stepped in. Eats metal, so armour and swords suffer with every touch. Slow and mindless. Doesn’t stop.',
  Duergar: 'Invisible until it is among them, and then twice the size. Uses its war pick on whoever is in front, in a disciplined line. Hates sunlight. Retreats if the numbers are wrong.',
  'Gelatinous Cube': 'Nobody sees it until they have walked into it. Rolls over as many as fit and digests them. Very slow, so it is easy to leave. Doesn’t know that it can lose.',
  Grick: 'Looks like stone until somebody passes, then grabs with its tentacles and finishes with its beak. Hard to hurt without magic. Drags off its catch, and retreats into a crack.',
  Minotaur: 'Charges from the far end of the passage, then attacks recklessly. Never lost, so it goes around to come from behind. Follows blood, and doesn’t give up.',
  'Black Pudding': 'Oozes from the ceiling onto the nearest thing. Eats armour, wood and blades. Cutting it only makes two. Doesn’t think, and doesn’t stop.',
  Roper: 'Looks like a stalagmite and is happy to wait. Catches several people from far off, reels them in and bites the first to arrive. Can hardly move, so it lets go of whoever costs too much.',
  Xorn: 'Comes up through solid rock, and is really here for the gems. Snatches and claws at whoever has them. Takes a bribe gladly, and sinks back into the stone when hurt.',

  // Thieves, haunts and legends
  Doppelganger: 'Is one of their friends until it matters. Strikes first, and hardest, before anybody understands. Reads their thoughts to stay convincing. Runs, and becomes somebody else.',
  'Silent Partner': 'Lets others do the talking and the dying. When it stands up, it holds the strongest still and burns the room. Offers terms at every stage, each worse than the last, and leaves when the deal is off.',
  'Horned Devil': 'Hovers and throws fire, and uses the reach of its fork on whoever comes close. Its tail leaves a wound that doesn’t stop bleeding. Lazy, but frightened of its betters, so it stays.',
  'Night Hag': 'Puts them to sleep and picks one. Claws only if she is cornered, and slips onto the Ethereal Plane at the first sign of trouble. Prefers to visit their dreams, night after night.',
  Mimic: 'Is a chest, a door or a chair until it is touched. Then they are stuck to it, and it bites. Doesn’t chase. Can be reasoned with, if somebody has food.',
  Cockatrice: 'Pecks at whatever frightens it, which is everything. Has no idea what it does to people. Flutters off if it is given room to.',
  Basilisk: 'Doesn’t need to do anything but be looked at. Bites those who keep their eyes shut. Slow and not bright, and eats the statues afterwards.',
  Lamia: 'Shows them something lovely and touches them, so that they can’t think straight. Then asks for things. Runs well, and leaves those who see through it to her servants.',
  Gorgon: 'Breathes over the group to start them turning to stone, then charges whoever can still move. Tramples what it knocks down. Bad-tempered, and doesn’t know when to stop.',
  Medusa: 'Lets them come close and meet her eyes, or shoots those who won’t. Knows every corner of her own ruins, and uses them. Watches for mirrors. Hides instead of being cornered.',
  Gynosphinx: 'Waits for an answer, and fights only for a wrong or a rude one. Banishes the strongest and teleports away from the others. Turns invisible instead of trading blows. Stops if they get it right.',
  'Giant Vulture': 'Circles until somebody is down or nearly down, then lands with the others. Avoids anybody standing and armed. Flies off at the first real blow, but not very far.',
  'Giant Scorpion': 'Grabs somebody in each claw and stings whoever is held. Hides under the sand until it feels steps. Doesn’t let go for a new target, and backs off when badly hurt.',

  // Dragons and their followers
  Pseudodragon: 'Stings to put somebody to sleep, and flies off to watch. Fights only for a friend. Hides rather than be caught, and may change its mind for a good meal.',
  'Dragon Zealot': 'Crowds one person with the others, shouting about the dragon. Stands clear when it takes a breath, usually. Braver while it is watching, and much less so after.',
  'Dragon Knight': 'Breathes fire as soon as two or three are close together. Then holds the front like the veteran it is, and shoots at those who hang back. Falls back to the dragon, not from it.',
};
