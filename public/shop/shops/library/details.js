// Lines that suit any shop. {{they}}, {{their}} and the rest are the shopkeeper's, and {{last}} is their last name.
export default {
  // How big the place is that it is in, smallest first. `shelves` is how many things it sells, `most` is the dearest magic item and `purse` is the gold it has to buy things with.
  sizes: [
    { id: 'village', name: 'Village', shelves: 9, magic: { none: 0, few: 2, many: 5 }, rarities: ['Common', 'Uncommon'], most: 600, purse: [20, 120] },
    { id: 'town', name: 'Town', shelves: 13, magic: { none: 0, few: 3, many: 7 }, rarities: ['Common', 'Uncommon', 'Rare'], most: 6000, purse: [150, 700] },
    { id: 'city', name: 'City', shelves: 18, magic: { none: 0, few: 4, many: 10 }, rarities: ['Common', 'Uncommon', 'Rare', 'Very rare'], most: 40000, purse: [700, 3500] },
  ],
  prices: [
    { id: 'bargain', name: 'Cheap (−20%)', times: 0.8 }, { id: 'fair', name: 'Fair', times: 1 }, { id: 'dear', name: 'Dear (+25%)', times: 1.25 }, { id: 'robbery', name: 'Robbery (+50%)', times: 1.5 },
  ],
  // How good a tavern is, from the bottom up. It decides what is on the menu.
  standings: [{ id: 'rough', name: 'Rough' }, { id: 'modest', name: 'Modest' }, { id: 'comfortable', name: 'Comfortable' }, { id: 'grand', name: 'Grand' }],
  magic: [{ id: 'none', name: 'None' }, { id: 'few', name: 'A little' }, { id: 'many', name: 'Plenty' }],

  adjectives: ['Rusty', 'Golden', 'Crooked', 'Lucky', 'Last', 'Honest', 'Sleepy', 'Broken', 'Silver', 'Merry', 'Second', 'Blue', 'Wandering', 'Hungry', 'Gilded', 'Nervous', 'Old', 'Laughing', 'Red', 'Upside-Down', 'Quiet', 'Borrowed', 'Grumpy', 'Polished'],
  families: ['Daughters', 'Sons', 'Sisters', 'Family', 'Company', 'Nephew', 'Mother', 'Partners'],

  // Reads out before what is inside.
  front: [
    'The sign has been painted over so many times that the letters stand out like carvings.', 'A bell over the door rings a moment after you have come in, as if it had to think about it.', 'The step is worn into a dip in the middle, by a great many boots.',
    'The door sticks. A small card says "push harder", and it means it.', 'Somebody has scrubbed the front until it shines. The buildings on either side look embarrassed.', 'The window has one thing in it, on a velvet cushion, under a thick layer of dust.',
    'There is a queue of two outside, and they are not speaking to each other.', 'A dog lies across the doorway. It has no plans to move.', 'The shutters are painted bright yellow, and you could find the place in fog.',
    'A price list is nailed up by the door. Everything on it has been crossed out and made dearer.', 'The whole building leans to the left, and the door has been cut at an angle to match.', 'The sign says "open", "closed" and "back soon", all at once.',
    'Flowers grow in an old helmet beside the door.', 'New wood shows where the lock used to be. The new lock is much bigger.',
  ],
  rule: [
    'No credit. The last person who asked is painted on the wall.', 'Weapons go in the barrel by the door.', 'If you break it, you name it, and then you buy it.', 'Nobody touches the cat.', 'No whistling, for reasons that {{they}} will not go into.',
    'One customer at the counter at a time, and that includes twins.', 'Boots are wiped, twice.', 'Every sale is written down in the big book, with a name.', 'Coins are weighed before they are counted.', 'Nothing is sold after dark.',
    'Anybody who says "it is cheaper across the road" has to go there.', 'Spells are cast outside.', 'Children get a sweet, and so do adults who ask nicely.', 'The door behind the counter stays shut.',
  ],
  haggle: [
    'Loves it. A tenth off for a DC 13 Persuasion check, and a tenth more if it fails badly.', 'Never. Asking twice adds a tenth to the bill.', 'Only for whoever buys three things or more, and then a tenth off without a check.', 'A tenth off for a good story. DC 12 Performance, or a true one.',
    'Hates it, but gives in. DC 15 Persuasion for a tenth off.', 'Will toss a coin for it: a tenth off, or a tenth on.', 'Only knows what things cost by a list. A DC 14 Deception check finds a page of last year\'s prices.', 'A fifth off for anybody who takes a small parcel to the next town.',
    'Gives a tenth off to anybody who guesses {{their}} age too low.', 'Starts at double the price and expects to be argued with.', 'Swaps more happily than {{they}} sell{{s}}. Something useful counts for its whole price.', 'A DC 13 Insight check shows which things {{they}} {{are}} sick of looking at. Those are a fifth off.',
  ],
  guard: [
    'A very old crossbow under the counter. It is loaded.', 'A big dog that has never bitten anybody, and a small one that has.', 'The city guard drinks here for nothing, and comes when it is called.', 'A cousin called Tiny, who sits by the door and is not.',
    'Good locks (DC 17) and a bell on a string across the back room.', 'Nothing at all, which {{they}} mention{{s}} rather too often.', 'A bear trap behind the counter. {{They}} {{have}} stepped in it twice.', 'An Alarm spell every night, from a friend who owes {{them}} money.',
    'The dearest things are glued to the shelf until they are paid for.', 'A painted eye on the ceiling. Everybody is told that it is real.', 'A strongbox (DC 20) bolted to the floor, with the takings somewhere else.', 'The neighbours, who miss nothing.',
  ],
  customer: [
    'Somebody bringing back a thing that is clearly broken, and swearing that it came like that.', 'Two old friends who come in every day and have never bought anything.', 'A nervous young noble, buying something for "a friend".', 'A child with one copper and a very long list.',
    'Somebody in a hood who puts everything back exactly where it was.', 'A cook, arguing about a bill from last spring.', 'A soldier selling a sword, and not letting go of it.', 'Somebody who looks at the party, then at a poster on the wall, then at the party.',
    'A rival shopkeeper in a false beard, writing down prices.', 'A priest, choosing between two of the same thing.', 'An adventurer with one arm in a sling, buying a lot of rope.', 'Nobody, which seems to be normal.',
  ],
  special: [
    'A locked box, left here to be mended eleven years ago. The ticket is still tied to it.', 'A better one of anything on the shelves, for twice the price, if {{they}} like{{s}} the look of you.', 'A map with a hole burnt in it. {{They}} will sell it to somebody who is going that way.',
    'A sword that {{they}} will not sell, because of what it says at night.', 'A ledger of who bought what, going back forty years.', 'A back door that opens on to a street nobody else seems to know.', 'A crate marked "do not", with the rest of the words worn off.',
    'Something that belonged to a dead hero, or so {{they}} say{{s}}. It did, but not to that one.', 'An egg, in warm sand. It moved last week.', 'A key that fits nothing in the building. {{They}} {{have}} checked.', 'Letters for people who never came to collect them.', 'A portrait of somebody in the party, or of somebody very like them. It is a hundred years old.',
  ],
  trouble: [
    'The last delivery never came. The cart was found, but not the driver, and nothing had been taken.', 'Somebody is selling bad copies of {{their}} work, and people have been hurt.', 'A gang wants money every week. This week {{they}} said no.', 'Things move in the shop at night. They are never missing, only moved.',
    'The landlord has doubled the rent, and has a buyer who wants the cellar.', 'One thing on the shelves was stolen, and the owner is on the way.', 'An apprentice went to fetch something from the woods two days ago.', 'A customer paid with coins that nobody has minted for three hundred years.',
    'The new shop across the road sells everything for half as much, and nobody has seen it buy anything.', 'Somebody bought all of one ordinary thing, in every shop in the area, in a single morning.', 'A rich customer will not pay, and has friends in the city guard.', 'Whoever bought from the top shelf last month has had terrible luck. {{They}} want{{s}} it all back.',
    'There is a tunnel under the shop. {{They}} found it on Tuesday, and it was dug from the other end.', 'The tax collector is coming, and the big book is missing.',
  ],
  talk: [
    'The well at the crossroads has started to taste of iron.', 'Somebody is buying old bones, and paying in gold.', 'The bridge toll went up, and then the toll collector went missing.', 'There were lights in the ruined tower again, but blue this time.',
    'The mayor has not been seen without gloves for a month.', 'A knight came through and asked the way to a village that burnt down years ago.', 'The wolves have gone quiet. Everybody knows that is worse.', 'There is a wedding coming, and neither family wants it.',
    'Somebody dug up the wrong grave.', 'A ship came in last week with nobody on it, and its supper still hot.', 'The old mine is open again, but nobody will say who owns it.', 'The bells rang on their own, thirteen times.',
  ],
};
