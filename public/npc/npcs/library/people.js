// The choices. Left blank, each one is rolled.
export default {
  // `moods` suit the role. `asked` means never at random, only when a story asks for one. `occupations` replace the local ones.
  roles: [
    { id: 'patron', name: 'Quest giver', moods: ['friendly', 'worried', 'formal', 'frantic', 'angry', 'suspicious'], power: 'harmless' },
    { id: 'ally', name: 'Ally', moods: ['friendly', 'cheerful', 'worried'], power: 'capable' },
    { id: 'neutral', name: 'Bystander', moods: ['wary', 'frightened', 'cheerful', 'grieving', 'suspicious'], power: 'harmless' },
    { id: 'rival', name: 'Rival', moods: ['smug', 'formal', 'hostile'], power: 'capable' },
    { id: 'goon', name: 'Goon', moods: ['hostile', 'smug', 'suspicious', 'wary'], power: 'capable',
      occupations: { arms: ['hired muscle', 'gang bodyguard', 'disgraced guard'], crime: ['enforcer', 'lookout', 'debt collector', 'getaway driver'], labour: ['tavern bouncer', 'dockside thug', 'discreet porter'] } },
    { id: 'villain', name: 'Villain', moods: ['calm', 'smug', 'hostile', 'charming'], power: 'dangerous', asked: true },
  ],
  // `they` fits any name. The words fill in {{they}}, {{their}} and so on, and {{s}} and {{es}} are the endings of verbs.
  pronouns: [
    { id: 'she', name: 'She/her', words: { they: 'she', them: 'her', their: 'her', theirs: 'hers', themself: 'herself', are: 'is', have: 'has', were: 'was', s: 's', es: 'es' } },
    { id: 'he', name: 'He/him', words: { they: 'he', them: 'him', their: 'his', theirs: 'his', themself: 'himself', are: 'is', have: 'has', were: 'was', s: 's', es: 'es' } },
    { id: 'they', name: 'They/them', words: { they: 'they', them: 'them', their: 'their', theirs: 'theirs', themself: 'themself', are: 'are', have: 'have', were: 'were', s: '', es: '' } },
  ],
  ages: [
    { id: 'young', name: 'Young' },
    { id: 'adult', name: 'Adult' },
    { id: 'middle-aged', name: 'Middle-aged' },
    { id: 'elderly', name: 'Elderly' },
  ],
  // Which of a trade's three stat blocks they use.
  powers: [
    { id: 'harmless', name: 'Harmless' },
    { id: 'capable', name: 'Capable' },
    { id: 'dangerous', name: 'Dangerous' },
  ],
  // `text` is for the DM, and `greets` is the first thing they say.
  moods: [
    { id: 'friendly', name: 'Friendly', text: 'Glad of the company and quick to share what {{they}} know{{s}}', greets: ['Sit down, sit down. You look like you have walked a long way.', 'There you are! I was hoping somebody interesting would turn up.', 'You are new. Good. I have told everybody else all of my stories.'] },
    { id: 'cheerful', name: 'Cheerful', text: 'In oddly good spirits, given everything', greets: ['Lovely day for it! Whatever it is you are doing.', 'Well, nobody has died yet, so I am calling it a good morning.', 'Do you know, I was just thinking that things could be worse.'] },
    { id: 'formal', name: 'Formal', text: 'Polite and precise, and watching how the party behaves', greets: ['Good day. I do not believe we have been introduced.', 'You may have a few minutes of my time. Please use them well.', 'Kindly wipe your feet. Then we can begin.'] },
    { id: 'wary', name: 'Wary', text: 'Keeps {{their}} distance until somebody earns {{their}} trust', greets: ['That is close enough. Say what you want from there.', 'I have seen you looking over here. What is it?', 'If you are selling something, I have already got one.'] },
    { id: 'worried', name: 'Worried', text: 'Trying to hide it, and in a hurry to get this settled', greets: ['Is it about the noise? Please tell me it is only about the noise.', 'I am fine. Everything is fine. Did somebody send you?', 'Quickly, please. I should not be away for long.'] },
    { id: 'frightened', name: 'Frightened', text: 'Jumps at every sound and wants to be anywhere else', greets: ['Do not creep up on people like that!', 'Keep your voice down. Did you hear it too?', 'I did not see anything. I was not even looking.'] },
    { id: 'grieving', name: 'Grieving', text: 'Quiet, distracted and slow to answer', greets: ['Sorry. Were you speaking to me?', 'I keep laying a place for them. Silly, really.', 'If you came for the funeral, it was yesterday.'] },
    { id: 'angry', name: 'Angry', text: 'Short of patience, and not only with the enemy', greets: ['What now?', 'If one more person asks me to calm down, I will scream.', 'You are late. I do not care who you are, you are late.'] },
    { id: 'frantic', name: 'Frantic', text: 'Talks too fast, cannot sit still and wants the party gone already', greets: ['Good, you have hands. Hold this. No, the other way up.', 'There is no time! I will explain. No, there is no time to explain.', 'Yes, hello, what, who are you, never mind, can you run?'] },
    { id: 'suspicious', name: 'Suspicious', text: 'Sure that everybody is lying, and mostly right', greets: ['Who told you I would be here?', 'Funny. The last people who asked me that were also just passing through.', 'You first. Names, and then the truth.'] },
    { id: 'smug', name: 'Smug', text: 'Certain {{they}} know{{s}} better than everyone here', greets: ['Oh, it is you. I had heard you were taller.', 'Let me guess. You have a plan, and it is not a good one.', 'Take your time. I worked it out an hour ago.'] },
    { id: 'hostile', name: 'Hostile', text: 'Looking for a reason to end the conversation, or start a fight', greets: ['You have until I finish this to be somewhere else.', 'I do not like your face, and I have only seen the front of it.', 'Go on. Say something clever.'] },
    { id: 'calm', name: 'Calm', text: 'Unhurried and utterly certain, whatever happens', greets: ['I wondered when you would come. Do sit.', 'There is no need to shout. I can hear you perfectly well.', 'You are tired. We can do this tomorrow, if you prefer.'] },
    { id: 'charming', name: 'Charming', text: 'Warm, funny and very hard to dislike', greets: ['At last, somebody with good boots. Tell me everything.', 'I have already decided that we are going to be friends.', 'You must be the ones everybody is talking about. They were far too polite about you.'] },
  ],
};
