// What the DM reads out. Words in {{double braces}} are filled in by oneshot.js.
export default {
  intro: 'Welcome, everyone. Tonight\'s story is called "{{title}}". {{toneOpen}}\n\n{{timeLight}} {{hook}}\n\n{{aside}} "{{ask}}"\n\nBefore we go any further, let\'s go round the table. Tell us your character\'s name, what we see when we look at them, and why they said yes.',
  outro: {
    success: 'And with that, it is over. {{goalSuccess}}\n\nYou step out of {{setting}} and breathe clean air again. Behind you, {{villain}} will trouble nobody else.\n\n{{patron}} is waiting. They count you once, then again to be sure. "You did it," they say, and hand over {{gold}} gold pieces.{{payoff}}\n\n{{toneClose}} But one thing stays with you. {{rewardHook}}\n\nLet\'s go round the table one last time. What does your character do tonight, now that it is done?\n\nThank you all for playing "{{title}}".',
    failure: 'And with that, it is over. {{goalFailure}}\n\nThose of you who can still walk get clear of {{setting}}. Behind you, {{villain}} is laughing.\n\n{{patron}} is waiting. They count you once, then again, and do not ask. "You tried," they say. "That\'s more than anyone else did."\n\nOne thing stays with you. {{villain}} is still out there, and now they know your names.\n\nLet\'s go round the table one last time. What does your character carry away from tonight?\n\nThank you all for playing "{{title}}".',
  },
  rooms: {
    guardian: 'The journey is short, and nobody says much. Then you are there. {{entrance}}\n\n{{senses}}\n\nAnd you are not alone.',
    obstacle: 'The noise of the entrance fades behind you. {{inner}}\n\n{{read}}',
    puzzle: 'The noise of the entrance fades behind you. {{inner}}\n\nThere is only one way on, and it is shut. Nobody is guarding it. Whoever built this did not think they needed to.',
    roleplay: 'The noise of the entrance fades behind you. {{inner}}\n\nSomebody is already here: {{npcOccupationA}} with {{npcLook}}. They look you over before they speak.',
    setback: '{{passage}}\n\nFor a moment, it seems easy. You can hear the {{factionLower}} somewhere ahead, close now. Then something changes.',
    climax: '{{arena}}\n\nThe {{factionLower}} turn to look at you. Behind them stands {{villain}}, who does not seem surprised.\n\n"{{speechStart}}"',
    reward: 'The last echo dies away. For the first time tonight, nobody is trying to kill you.\n\nThere is time to catch your breath, and to look around.',
  },
  titles: ['The {{villainShort}} Bargain', 'Five Rooms in the {{settingName}}', 'Trouble at the {{settingName}}', 'What {{villainShort}} Wanted', "{{villainShort}}'s Last Stand", "{{villainShort}}'s Reckoning", 'The {{settingName}} Job', 'Before {{villainShort}} Wins', 'No Way Out of the {{settingName}}', 'The Night {{villainShort}} Fell'],
};
