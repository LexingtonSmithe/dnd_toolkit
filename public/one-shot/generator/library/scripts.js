// What the DM reads out. Words in {{double braces}} are filled in by oneshot.js.
export default {
  intro: 'Welcome, everyone. Tonight\'s story is called "{{title}}".\n\n{{timeLight}} {{hook}}\n\n{{aside}} "{{ask}}"',
  outro: {
    success: 'And with that, it is over. {{goalSuccess}}\n\nYou leave {{setting}} behind you, and nobody tries to stop you.{{hazardAfter}} {{villain}} will not trouble anybody else.\n\n{{goalWin}}\n\n{{patron}} is waiting. They count you once, then again to be sure. "You did it," they say, and hand over {{gold}} gold pieces.{{payoff}}\n\nOne thing stays with you. {{rewardHook}}\n\nLet\'s go round the table. What does your character do tonight, now that it is done?\n\nThank you all for playing "{{title}}".',
    // Losing goes one of three ways, depending on the goal's `fate`.
    failure: {
      die: 'And with that, it is over. {{goalFailure}}\n\n{{goalLose}}\n\n{{patron}} keeps the {{gold}} gold pieces in a drawer, and never spends them. They still look up whenever somebody comes along the road.\n\nLet\'s go round the table. What is the last thing that your character thinks about?\n\nThank you all for playing "{{title}}".',
      watch: 'And with that, it is over. {{goalFailure}}\n\n{{goalLose}}\n\nYou were there, and there was nothing left to do but watch.\n\nLet\'s go round the table. What does your character still see when they close their eyes?\n\nThank you all for playing "{{title}}".',
      live: 'And with that, it is over. {{goalFailure}}\n\nThose of you who can still walk get clear of {{setting}}. Behind you, {{villain}} is laughing. {{patron}} is waiting. They count you once, then again, and do not ask.\n\n{{goalLose}}\n\nYou could have stopped it. Most people will never know that, but you will.\n\nLet\'s go round the table. Where is your character a year from now, and who have they told?\n\nThank you all for playing "{{title}}".',
    },
  },
  rooms: {
    guardian: 'The journey is short, and nobody says much. Then you are there. {{entrance}}\n\n{{senses}}{{hazardSeen}}\n\n{{questNear}}\n\n{{arrival}}{{push}}',
    challenge: 'You leave the entrance behind you. {{inner}}{{hazardSeen}}\n\nThen you have to stop. {{read}}{{push}}',
    setback: 'You carry on. {{passage}}{{hazardSeen}}\n\nThe way ahead leads to {{routeEnd}}, and you can hear the {{factionLower}} there. {{questClose}}\n\n{{read}}',
    climax: '{{arena}}{{hazardSeen}}\n\n{{questHere}}\n\n{{arrival}}\n\n"{{speechStart}}"{{speechMore}}',
    reward: 'The last echo dies away. For the first time since you got here, nobody is in your way.\n\nThere is time to catch your breath, and to look around. You find {{items}}.\n\n{{read}}',
  },
  // What it is all for, at the end of rooms 1 and 2, unless somebody in the room has just had the last word.
  push: {
    guardian: '\n\nBehind them, the way leads on to {{routeMiddle}}. You have to get past them if you are going to {{questStop}} in time.',
    entrance: '\n\nOn the other side is {{routeMiddle}}, and you have to get there if you are going to {{questStop}} in time.',
    challenge: '\n\nYou have to get past this if you are going to {{questStop}} in time.',
    choice: '\n\nYou cannot stand here for long if you are going to {{questStop}} in time.',
  },
  titles: ['The {{villainShort}} Bargain', 'Into the {{settingName}}', 'Trouble at the {{settingName}}', 'What {{villainShort}} Wanted', "{{villainShort}}'s Last Stand", "{{villainShort}}'s Reckoning", 'The {{settingName}} Job', 'Before {{villainShort}} Wins', 'No Way Out of the {{settingName}}', 'How {{villainShort}} Fell'],
};
