export default {
  "guardianTactics": [
    {"name":"Barricade","text":"They fight from behind cover and have a way to raise the alarm. If anyone escapes, room 4 is ready for the party."},
    {"name":"Bored sentries","text":"They are arguing over a dice game. A DC {{dc}} Stealth check gives the party surprise."},
    {"name":"Toll keepers","text":"They would rather be paid than bleed. A decent bribe or a DC {{dc}} Persuasion check gets the party through."},
    {"name":"False welcome","text":"They take the party for expected guests. A DC {{dc}} Deception check keeps it up; a wrong answer starts the fight."},
    {"name":"Ambush","text":"They are hidden above the entrance. Passive Perception {{dc}} or higher spots them first."},
    {"name":"Unwilling guard","text":"One of them wants out. A DC {{dc}} Insight check spots it, and they will switch sides for a promise of safety."}
  ],
  "puzzles": [
    {"name":"The four braziers","text":"Four unlit braziers stand before a sealed door, marked with a seed, a leaf, a bare branch and a snowflake.","solution":"Light them in the order of the seasons: seed, leaf, bare branch, snowflake.","hints":["The floor mosaic shows a tree four times.","Lighting a wrong one snuffs out the rest with a cold gust."],"skip":"DC {{dcHard}} Arcana to unpick the ward, or DC {{dcHard}} Athletics to force the door."},
    {"name":"The honest statues","text":"Two statues flank two doors. One always lies and one always tells the truth. The party may ask one question between them.","solution":"Ask either statue which door the other would call safe, then take the opposite door.","hints":["A plaque reads: 'Ask one about the other.'","The liar's nose is worn away by visitors rubbing it."],"skip":"DC {{dcHard}} Investigation finds fresh tracks at the safe door."},
    {"name":"The weighing scales","text":"A huge set of scales blocks the way. One pan holds a feather made of gold. The inscription asks for 'the weight of what you carry'.","solution":"Someone puts a spoken secret or regret on the empty pan. Objects never balance it.","hints":["The pan dips slightly whenever someone tells a truth nearby.","Carvings show people whispering into the pan."],"skip":"DC {{dcHard}} Sleight of Hand to jam the mechanism."},
    {"name":"The missing name","text":"A door carries a riddle: 'I am given to you, yet others use me more than you do. Speak me to pass.'","solution":"A name. Anyone who says their own name aloud may walk through.","hints":["The door hums when someone is addressed by name.","Old visitors have scratched their names into the frame."],"skip":"DC {{dcHard}} Thieves' Tools to open it, which wakes the hinges with a shriek."},
    {"name":"The light bridge","text":"A chasm with no bridge. Mirrors on stands are scattered about the ledge, and one thin beam of light comes from above.","solution":"Angle three mirrors to throw the beam across the gap. Where it lands, a solid bridge of light appears.","hints":["Dust drifting through the beam comes to rest on it.","The mirror stands have worn grooves at the correct angles."],"skip":"DC {{dcHard}} Athletics or Acrobatics to cross by rope."},
    {"name":"The musical lock","text":"Five hanging chimes of different lengths and a door with no handle. A faint tune plays in the distance every few minutes.","solution":"Repeat the distant tune: longest, shortest, middle, shortest, longest.","hints":["The tune is the same forwards and backwards.","The chimes used most are polished by hands."],"skip":"DC {{dcHard}} Performance to improvise something the door likes better."}
  ],
  "roleplay": [
    {"name":"The reluctant gatekeeper","text":"{{npc}} holds the only key to the way forward and will not hand it over for nothing.","approach":"Offer what they want, prove the party can be trusted, or convince them the {{factionLower}} are the bigger threat.","fail":"They hand it over at a price: a favour to be called in later."},
    {"name":"The prisoner's bargain","text":"{{npc}} is locked in a cage and knows a safe route to {{villain}}. They are clearly leaving something out.","approach":"A DC {{dc}} Insight check reveals the secret. Kindness gets it without a roll.","fail":"They give the route, but not the warning. The party has disadvantage on initiative in room 4."},
    {"name":"The trial","text":"{{npc}} is holding a mock court, and the party has just been charged with trespass. A jury of locals is watching.","approach":"Let each player make one argument. Three good ones, or three DC {{dc}} Charisma checks, win the crowd.","fail":"The sentence is to leave behind one valued item, returned at the end if {{villain}} is stopped."},
    {"name":"The grieving guardian","text":"{{npc}} blocks the path, mourning someone the {{factionLower}} took. They trust nobody.","approach":"Listen first. Sharing a loss of your own earns advantage on a DC {{dc}} Persuasion check.","fail":"They step aside in silence, but will not help later."},
    {"name":"The rival party","text":"{{npc}} leads another band of adventurers after the same prize, and they got here first.","approach":"Strike a deal, set a wager or trick them. A DC {{dc}} check in whichever skill fits settles it.","fail":"They go ahead alone, and turn up in room 4 at the worst moment."},
    {"name":"The double agent","text":"{{npc}} claims to be working against {{villain}} from the inside and needs the party to prove whose side they are on.","approach":"Answer three pointed questions about why they came. Honesty works better than flattery.","fail":"They give half the plan, and the party must find the rest in room 4."}
  ],
  "setbacks": [
    {"name":"The floor plan was wrong","text":"The way ahead looks clear, but it is a trap. The {{hazard}} strikes: {{hazardEffect}}","out":"A DC {{dc}} Survival or Investigation check finds a safe way round.","cost":"Those caught arrive in room 4 one round late."},
    {"name":"False victory","text":"{{villain}} appears to be here, alone and unready. It is an illusion or a decoy, and springing it seals the exits and sets off the {{hazard}}.","out":"A DC {{dc}} Perception check notices the decoy casts no shadow.","cost":"{{hazardEffect}}"},
    {"name":"Someone gets separated","text":"The way closes behind the first two characters. Run two short scenes side by side while the {{hazard}} closes in on both groups.","out":"Three DC {{dc}} checks between the two groups reunites them.","cost":"Each failure triggers the hazard: {{hazardEffect}}"},
    {"name":"The hostage","text":"A frightened local is caught in the {{hazard}} and calling for help. Saving them takes time {{patron}} said the party did not have.","out":"A DC {{dc}} check and a clever idea frees them quickly.","cost":"If they stop, the enemy is ready. If they do not, everyone will hear about it."},
    {"name":"The stolen edge","text":"A thief working for the {{factionLower}} snatches something the party needs and runs through the {{hazard}}.","out":"A three-check chase at DC {{dc}}. Two successes catch them.","cost":"If they get away, {{villain}} starts room 4 holding the item. The hazard: {{hazardEffect}}"},
    {"name":"The moral toll","text":"The way forward opens only if a character gives up something that matters: a memory, a keepsake or a drop of blood.","out":"A DC {{dc}} Religion or Arcana check finds a loophole.","cost":"Refusing means going the long way, through the {{hazard}}: {{hazardEffect}}"}
  ],
  "climaxTactics": [
    {"name":"Protect the work","text":"Half the enemies fight while the rest try to {{goal}}. The party must choose who to stop first."},
    {"name":"Second wind","text":"When the leader first drops to half health, {{villain}} calls out and every remaining enemy may immediately move."},
    {"name":"Hostage on the line","text":"An innocent is in the middle of the fight. {{villain}} will use them to buy time to escape."},
    {"name":"Moving battlefield","text":"At the start of round 3 part of the room breaks apart. Everyone must move at least 15 feet or be knocked prone."},
    {"name":"The offer","text":"Before blades are drawn, {{villain}} offers one character exactly what they want. The offer is real."},
    {"name":"Not all loyal","text":"One enemy hesitates each round. A DC {{dc}} Persuasion or Intimidation check makes them leave the fight."}
  ],
  "rewards": [
    {"name":"The hoard","type":"treasure","text":"Behind the fight is a locked chest, and the key is on {{villain}}. Everything inside was stolen from local people.","hook":"Somebody out there is still missing what was in that chest."},
    {"name":"The grateful guest","type":"treasure","text":"{{patron}} pays what was promised, then adds a family heirloom they had said was lost.","hook":"The heirloom {{patron}} talks about carries the enemy's mark."},
    {"name":"The weapon on the wall","type":"treasure","text":"One item in the room answers when a character touches it, as if it has been waiting for them.","hook":"Something in that room whispered a name, and nobody knows it."},
    {"name":"The letter","type":"revelation","text":"A letter on {{villain}} shows they were taking orders from someone else, and is signed with a symbol the party has seen today.","hook":"{{villain}} was taking orders, and whoever gave them is still out there."},
    {"name":"The older map","type":"revelation","text":"A map on the wall shows {{setting}} is one of five sites. Three are already crossed out.","hook":"There are five sites, and nobody has said where the fifth one is."},
    {"name":"The last words","type":"revelation","text":"{{villain}} was trying to stop something worse, and with their last breath tells the party what it is.","hook":"Something worse is coming, and it will be here by the new moon."},
    {"name":"The patron's lie","type":"twist","text":"{{patron}} knew all along. They needed {{villain}} gone so they could finish the work themselves.","hook":"{{patron}} does not look relieved. They look ready to begin."},
    {"name":"The wrong villain","type":"twist","text":"The body changes. It is not {{villain}} but an innocent person wearing a magical disguise.","hook":"The real {{villain}} walked past you at the entrance, and smiled."},
    {"name":"Family","type":"twist","text":"{{villain}} is wearing the other half of a keepsake that one of the characters has carried since childhood.","hook":"Two halves of the same keepsake now sit in one hand."}
  ]
};
