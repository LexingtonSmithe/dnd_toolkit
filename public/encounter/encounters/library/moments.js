// How a fight begins, what the enemies want out of it, and what happens part way through.
// `wits` needs a leader who can talk, `group` needs three or more, and `notFor` lists groups that it makes no sense with. `drop` needs somewhere to fall, and `indoors` needs a roof.
// `say` is read out, and what matters goes in [[double brackets]]. `hidden` means that nobody sees the enemies, so they aren't in it.
const NOT_ALIVE = ['constructs', 'plants', 'skeletons', 'ghouls'];

export const starts = [
  { id: 'on-guard', name: 'On guard', say: 'Ahead of you {{are}} {{enemies}}, [[watching the way through]]. They have not seen you yet.', text: 'They start 60 feet away. A DC {{dc}} Stealth check from everybody gets the party close enough to surprise them.' },
  { id: 'ambush', name: 'Ambush', hidden: true, say: 'There is nobody else to be seen. But [[it has gone very quiet]], and you have the feeling that you are not alone.', text: 'They are hiding, 30 feet away. Anyone with a passive Perception under {{dc}} is surprised. This makes it a harder fight.' },
  { id: 'dice-game', name: 'Off guard', wits: true, group: true, say: 'Ahead of you {{are}} {{enemies}}, in the middle of [[a heated dice game]].', text: 'Nobody is keeping watch. A DC {{dc}} Stealth check from one person in front is enough to surprise them. This makes it an easier fight.' },
  { id: 'meal', name: 'Mealtime', notFor: ['constructs', 'mephits', 'plants', 'skeletons'], say: 'Ahead of you {{are}} {{enemies}}, busy [[eating something]] that you would rather not look at.', text: 'They have disadvantage on Perception checks while they eat. They start close together, which suits a spell that covers an area.' },
  { id: 'quarrel', name: 'Quarrel', wits: true, group: true, say: 'You hear shouting. Ahead of you {{are}} {{enemies}}, and [[they are arguing]] with each other.', text: 'Two of them are close to blows. A DC {{dc}} Deception or Performance check keeps those two busy with each other for the first round.' },
  { id: 'toll', name: 'Toll', wits: true, say: 'Ahead of you {{are}} {{enemies}}, standing across your way. [[One hand is held out]], palm up.', text: 'They want paying, and will let the party by for a fair price. A DC {{dc}} Persuasion or Intimidation check halves it. An insult starts the fight.' },
  { id: 'chase', name: 'Chase', say: 'Somebody runs past you, [[looking back over their shoulder]]. Behind them {{are}} {{enemies}}, and now they have seen you as well.', text: 'They start 40 feet away and coming fast. The runner is a commoner, and hides behind whoever looks strongest.' },
  { id: 'chance-meeting', name: 'Chance meeting', say: 'Coming the other way {{are}} {{enemies}}. You all see each other at [[the same moment]].', text: 'They start 60 feet away, and nobody is surprised. There is time for one sentence each before anybody draws.' },
  { id: 'expected', name: 'Expected', wits: true, say: 'Ahead of you {{are}} {{enemies}}, already in position. [[They do not look surprised]].', text: 'They knew the party was coming. All of them start in cover, 40 feet away, on the best ground there is.' },
  { id: 'body', name: 'Over a body', say: 'Ahead of you {{are}} {{enemies}}, standing over [[somebody on the ground]].', text: 'They start 30 feet away, close together. The person is alive, just, and any healing or a DC {{dc}} Medicine check keeps them that way.' },
  { id: 'asleep', name: 'Asleep', group: true, notFor: NOT_ALIVE, say: 'Ahead of you {{are}} {{enemies}}. [[Only one of them is awake]].', text: 'A DC {{dc}} Stealth check from everybody gets the party past, or in among them. Whoever wakes up starts prone. This makes it an easier fight.' },
  { id: 'both-sides', name: 'Both sides', group: true, say: 'You hear them first. Then you see {{enemies}}, and [[they are coming from two sides]].', text: 'They start in two groups, each 40 feet away, with the party in the middle.' },
  { id: 'challenge', name: 'Challenge', wits: true, say: 'Ahead of you {{are}} {{enemies}}. They look you over, and then [[one of you is pointed at]].', text: 'They want one champion from each side. If the party’s champion wins, or first impresses them with a DC {{dc}} Performance check, the rest will let the party by.' },
];

/** What they want, and when they have had enough. A fight that can end early is a better fight. */
export const aims = [
  { id: 'robbery', name: 'Robbery', wits: true, text: 'They want whatever looks most expensive. They run as soon as they have it, or when half of them are down.' },
  { id: 'territory', name: 'Territory', text: 'They want the party gone. They won’t follow anybody who backs away, and stop when nobody is left on their ground.' },
  { id: 'hunger', name: 'Hunger', notFor: ['constructs', 'mephits', 'skeletons', 'nobles', 'bandits', 'pirates'], text: 'They want one body to drag away, and it doesn’t have to be a person. Once anything is down, they take it and go.' },
  { id: 'orders', name: 'Orders', text: 'They have been told that nobody gets past. They hold their ground, don’t chase anybody, and fight to the last.' },
  { id: 'prisoner', name: 'A prisoner', wits: true, text: 'They want one of the party alive. They knock people out instead of killing them, and leave once they have somebody.' },
  { id: 'delay', name: 'Time', wits: true, text: 'They only have to keep the party here for five rounds. They fight carefully, block the way on, and then slip off.' },
  { id: 'revenge', name: 'Revenge', wits: true, text: 'The party, or somebody just like them, hurt one of their own. They all go for the same person, and only an apology or a death will do.' },
  { id: 'young', name: 'Something to protect', notFor: ['constructs', 'skeletons', 'ghouls'], text: 'There is a nest, a child or a hurt friend just behind them. They attack whoever goes near it, and let anybody else leave.' },
  { id: 'fear', name: 'A way out', notFor: ['constructs', 'skeletons', 'ghouls', 'plants'], text: 'They are running from something worse, and the party is in the way. They stop fighting as soon as they see a clear way out.' },
  { id: 'sport', name: 'Sport', notFor: ['constructs', 'plants', 'skeletons', 'ghouls'], text: 'They are doing this for fun, and it stops being fun when it hurts. They leave when {{leader}} is down to half its hit points.' },
  { id: 'mistake', name: 'The wrong people', wits: true, text: 'They have taken the party for somebody else. A DC {{dc}} Persuasion check on anybody’s turn stops the fight, if nobody has died yet.' },
];

/** These change the fight without making it harder for one side. Anything that does make a difference says so. */
export const twists = [
  { id: 'none', name: 'None' },
  { id: 'late-arrivals', name: 'Late arrivals', group: true, text: 'Keep about a third of the enemies back. They come in at the end of round 2, from behind the party.' },
  { id: 'bystander', name: 'Bystander', text: 'A child is hiding close by, and comes out at the end of round 1. Anything that covers an area might hit them as well.' },
  { id: 'breaking-ground', name: 'Breaking ground', text: 'At the start of round 3, part of the place breaks apart. Everyone moves at least 15 feet on their turn, or is knocked prone at the end of it.' },
  { id: 'lights-out', name: 'Lights out', indoors: true, text: 'At the start of round 3, every light goes out. It is dark until somebody spends an action on making a new one.' },
  { id: 'fire', name: 'Fire', text: 'Something catches light in round 2. The fire covers a 5-foot square and doubles each round, and burns whoever is in it for {{damage}} fire damage.' },
  { id: 'the-prize', name: 'The prize', wits: true, text: 'One of them is carrying something worth having, and passes it to somebody else each round. Whoever holds it can’t use that hand.' },
  { id: 'not-all-loyal', name: 'Not all loyal', wits: true, group: true, text: 'One of them doesn’t want to be here. A DC {{dc}} Insight check spots which, and a DC {{dc}} Persuasion check makes them leave. This makes it an easier fight.' },
  { id: 'second-wind', name: 'Second wind', group: true, text: 'When {{leader}} first drops to half its hit points, all the rest can move at once without provoking attacks.' },
  { id: 'the-mark', name: 'The mark', wits: true, text: 'At the start of each round, {{leader}} points at one character. The first attack against them that round has advantage. This makes it a harder fight.' },
  { id: 'the-edge', name: 'The edge', drop: true, text: 'The fight moves towards the drop. A shove within 10 feet of it sends somebody over: DC {{dc}} Dexterity save to hang on, and an action to climb back.' },
  { id: 'nerve', name: 'Losing their nerve', group: true, notFor: NOT_ALIVE, text: 'When the first enemy falls, the rest hesitate. The next attack against each of them has advantage. This makes it an easier fight.' },
  { id: 'something-bigger', name: 'Something bigger', text: 'In round 3, everybody hears something very large coming. It arrives at the end of round 6. Nobody on either side wants to be here when it does.' },
];
