// Villains. Everything else about them, such as their looks and voice, is from the NPC maker, in public/npc/npcs/, which only makes ordinary people.
export default {
  // The kinds of villain. `why` is why they want what the quest is about. It follows the goal, and has to suit any of them.
  types: [
    { id: 'noble', name: 'Disgraced noble', why: 'so that the people who cast them out have to come and beg' },
    { id: 'prophet', name: 'Self-made prophet', why: 'because they said it would happen, and everybody laughed' },
    { id: 'general', name: 'Exiled general', why: 'because it could still win the war everyone else gave up on' },
    { id: 'collector', name: 'Collector of forbidden things', why: 'in exchange for the one thing missing from their collection' },
    { id: 'hero', name: 'Former hero', why: 'in exchange for the chance to undo one terrible day' },
    { id: 'scholar', name: 'Bitter scholar', why: 'because their teacher told them it could never be done' },
    { id: 'parent', name: 'Grieving parent', why: 'in exchange for getting their child back' },
    { id: 'survivor', name: 'Only survivor', why: 'so that nobody can ever hurt them again' },
    { id: 'entertainer', name: 'Jealous entertainer', why: 'so that everybody finally has to watch' },
    { id: 'cursed', name: 'Cursed immortal', why: 'in exchange for an end to their curse' },
    { id: 'criminal', name: 'Crime lord', why: 'because nobody for miles would dare to refuse them after that' },
    { id: 'servant', name: 'Faithful servant', why: 'because their master asked them to, long ago, and never took it back' },
  ],
  moods: ['calm', 'smug', 'hostile', 'charming'],
  // A villain has a name, a name and something people call them, or a title and a nickname. The scenes call everybody "they", so any of them will do.
  names: {
    she: ['Drusilla', 'Evandra', 'Grizel', 'Iskandra', 'Jezmira', 'Jocasta', 'Kravenna', 'Leocadia', 'Lucasta', 'Malvolia', 'Narcissa', 'Nyxara', 'Phaedra', 'Ragna', 'Ravenna', 'Seraphine', 'Tindra', 'Vashti', 'Xanthe', 'Zephrine'],
    he: ['Azgrith', 'Balthus', 'Belloc', 'Cazimir', 'Dravik', 'Galt', 'Gharrow', 'Grimshaw', 'Hargrim', 'Kaspar', 'Korvath', 'Lazlo', 'Malachar', 'Mordaunt', 'Osric', 'Tarquin', 'Tiberon', 'Vorrick', 'Yorrick', 'Zoltan'],
    any: ['Bol', 'Crall', 'Duskmaw', 'Ezzerin', 'Fell-Tongue', 'Hexis', 'Morwen', 'Rhaz', 'Skarn', 'Thessaly', 'Ur-Vakk', 'Ombra', 'Yssa', 'Cinder', 'Zarek', 'Aldreth', 'Anjou', 'Brakka', 'Calavere', 'Corvane', 'Eskarne', 'Fenris', 'Feverfew', 'Halcyon', 'Hemlock', 'Kethry', 'Nettle', 'Noctis', 'Octavane', 'Orsolo', 'Pandrake', 'Peregrine', 'Quorra', 'Rusk', 'Scathe', 'Sorrel', 'Strake', 'Ulthane', 'Umbriel', 'Valerian', 'Veska', 'Wormwood', 'Xerith'],
  },
  epithets: ['the Patient', 'the Hollow', 'the Kind', 'Nine-Fingers', 'the Unburied', 'the Well-Dressed', 'the Quiet', 'the Twice-Crowned', 'the Forgiven', 'Half-Heart', 'the Pale', 'the Punctual', 'of the Long Table', 'the Last', 'the Unthanked', 'Honey-Voice', 'the Grateful', 'the Uninvited', 'the Sleepless', 'Bone-Counter', 'the Gentle', 'the Late', 'of the Empty House', 'the Thirsty', 'the Unsmiling', 'Crow-Friend', 'the Generous', 'the Drowned', 'the Second', 'the Unfinished', 'Salt-Hand', 'the Polite', 'the Borrowed', 'of the Locked Door', 'the Merciful', 'Candle-Eater'],
  titles: ['Lady', 'Sister', 'Mother', 'Lord', 'Brother', 'Father', 'Mister', 'Old', 'Doctor', 'Captain'],
  nicknames: ['Tatter', 'Moth', 'Smile', 'Ash', 'Tally', 'Wick', 'Thimble', 'Marrow', 'Vinegar', 'Sixpence', 'Rag', 'Lantern', 'Needle', 'Gallows', 'Pepper', 'Velvet', 'Bones', 'Lament', 'Teeth', 'Buttons', 'Fathom', 'Mildew', 'Sorrow', 'Plum', 'Hush', 'Tallow', 'Knuckle', 'Winter', 'Mercy', 'Ribbon', 'Cobweb', 'Nightjar', 'Pocket', 'Spindle', 'Gravel', 'Whisper', 'Thorn', 'Magpie', 'Copper', 'Dregs'],
  // What the villain says as the last fight starts, turns and ends.
  speeches: [
    { start: 'You have come all this way to die. Was the view worth it?' },
    { start: 'I wondered which of you would be the brave one. Step forward, so I can start with you.' },
    { start: 'Did {{patron}} send you? Did they tell you everything? No. They never do.' },
    { start: 'Please. I have waited so long for this. Can you not give me one more hour?' },
    { start: 'All this way, and not one of you wiped your feet.' },
    { start: 'There is still a place for you here. There is always a place for people who get this far.' },
    { start: 'You are not the first. You are standing on the first.' },
    { start: 'Quietly, please. We are nearly finished.' },
  ],
  // Something the party can find out and use in the last fight.
  secrets: [
    { text: 'they cannot finish without {{patron}}. Tell them where {{patron}} is and they will stop to bargain' },
    { text: 'it is already going wrong, and they know it. A DC {{dc}} Insight check spots it, and one good argument could make them stop' },
    { text: 'they are afraid of what happens if it works. Once the fight is going badly, a DC {{dc}} Persuasion check makes them surrender' },
    { text: 'they control the {{factionLower}} with a silver whistle. Taking or breaking it sends half of the others running' },
    { text: 'they have a way out ready behind them. A DC {{dc}} Perception check finds it in time to block it' },
    { text: 'they owe {{patron}} their life. Saying the name gives advantage on any check to talk to them' },
    { text: 'the plan depends on one small object in their left hand. Break it, and there is nothing left to fight for' },
    { text: 'they have promised every lieutenant the same reward. Say so out loud, and one of the enemies stops fighting', wits: true },
  ],
};
