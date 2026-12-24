// Kinds of villain. `past` is how they got here. What they are planning is in drives.js, unless the story using them has its own.
export default {
  types: [
    { id: 'noble', name: 'Disgraced noble', trade: 'court', past: 'lost a title, a house and every friend in a single evening' },
    { id: 'prophet', name: 'Self-made prophet', trade: 'faith', past: 'started by guessing the weather, and people began to kneel' },
    { id: 'general', name: 'Exiled general', trade: 'arms', past: 'won every battle, and was sent away before the peace was signed' },
    { id: 'collector', name: 'Collector of forbidden things', trade: 'learning', past: 'bought one cursed book at an auction, and has not been outbid since' },
    { id: 'hero', name: 'Former hero', trade: 'arms', past: 'saved a town once. There is still a statue, and it is not a good likeness' },
    { id: 'scholar', name: 'Bitter scholar', trade: 'learning', past: 'was laughed out of a lecture hall, and kept the notes' },
    { id: 'parent', name: 'Grieving parent', trade: 'labour', past: 'did everything the priests asked, and it changed nothing' },
    { id: 'survivor', name: 'Only survivor', trade: 'land', past: 'walked out of the ruins alone, and was never asked how' },
    { id: 'entertainer', name: 'Jealous entertainer', trade: 'stage', past: 'was second on the bill for twenty years' },
    { id: 'cursed', name: 'Cursed immortal', trade: 'court', years: 'Nobody living knows, and the portraits go back centuries', past: 'made a bargain so long ago that nobody else remembers the language' },
    { id: 'criminal', name: 'Crime lord', trade: 'crime', past: 'began as a lookout, and remembers everybody who was rude about it' },
    { id: 'servant', name: 'Faithful servant', trade: 'court', past: 'buried the last master, and carries on as if nothing had changed' },
  ],
  // These stand in for what their trade would give them.
  doing: ['pouring a drink for each of the visitors, unasked', 'finishing a meal, in no hurry at all', 'moving pieces on a map', 'feeding something in a covered cage', 'writing a letter, and holding up one finger for quiet', 'pulling off a pair of gloves, one finger at a time'],
  reasons: ['whatever {{they}} need{{s}} next is within a mile of here', 'nobody here has heard of {{them}} yet', '{{they}} came to see the party in person, out of curiosity', 'somebody here owes {{them}}, and does not know it', 'it began here, and {{they}} mean{{s}} to finish it here', '{{they}} {{were}} invited in, and that was the mistake'],
  offers: ['to let one of the party walk away, and the party can choose which', 'a place at {{their}} side, and {{they}} mean{{s}} it', 'the truth about who hired the party', 'whatever the party came for, in exchange for leaving now', 'an hour of truce, and {{they}} will keep to it', 'a very large sum of money, already counted'],
  carries: ['a list of names, with the party\'s at the bottom', 'a small portrait, turned to face the wall', 'a vial with one dose of something in it', 'the key to a room {{they}} never mention{{s}}', 'a child\'s toy, much mended', 'a contract with a signature that is still wet'],
  knows: ['exactly who the party spoke to on the way here', 'which one of the party would be the easiest to buy', 'the real name of the person who sent the party', 'a secret about the local ruler that would end two careers', 'what is buried under the oldest building in the area', 'who will take over if {{they}} fall{{s}}'],
};
