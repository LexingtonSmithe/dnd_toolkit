// The villain's side of the story. Who they are comes from the NPC maker, in public/npcs/, and this is what the plot adds.
export default {
  // Why each kind of villain wants what the quest is about. Each follows the goal and has to suit any of them.
  plans: [
    { id: 'noble', why: 'so that the people who cast them out have to come and beg' },
    { id: 'prophet', why: 'because they said it would happen, and everybody laughed' },
    { id: 'general', why: 'because it could still win the war everyone else gave up on' },
    { id: 'collector', why: 'in exchange for the one thing missing from their collection' },
    { id: 'hero', why: 'in exchange for the chance to undo one terrible day' },
    { id: 'scholar', why: 'because their teacher told them it could never be done' },
    { id: 'parent', why: 'in exchange for getting their child back' },
    { id: 'survivor', why: 'so that nobody can ever hurt them again' },
    { id: 'entertainer', why: 'so that everybody finally has to watch' },
    { id: 'cursed', why: 'in exchange for an end to their curse' },
    { id: 'criminal', why: 'because nobody for miles would dare to refuse them after that' },
    { id: 'servant', why: 'because their master asked them to, long ago, and never took it back' },
  ],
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
