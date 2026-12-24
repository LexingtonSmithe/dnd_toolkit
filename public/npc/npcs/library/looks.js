// What somebody looks like, one part at a time. Any two parts can come up together, so each keeps to its own subject:
// clothes leave out gloves and shoes (somebody may be missing a leg) and any armour or weapons, which are in gear.js, and only `grooming` says how clean they are.
// A good part of each list is plain on purpose, so that the odd ones stand out.
// `ages` limits an entry to those ages, and `not` leaves out those ancestries.
const upTo = (...ages) => (text) => ({ text, ages });
const young = upTo('young');
const adult = upTo('adult');
const middle = upTo('middle-aged');
const elderly = upTo('elderly');
const notOld = upTo('young', 'adult');
const older = upTo('middle-aged', 'elderly');
const skin = (text) => ({ text, not: ['dragonborn'] });

export default {
  // Shortest and tallest in inches, and how long they live in years.
  bodies: {
    human: { height: [58, 76], lifespan: 80 }, elf: { height: [58, 74], lifespan: 750 }, dwarf: { height: [46, 57], lifespan: 350 },
    halfling: { height: [31, 40], lifespan: 150 }, gnome: { height: [34, 44], lifespan: 400 }, 'half-elf': { height: [59, 75], lifespan: 180 },
    'half-orc': { height: [62, 80], lifespan: 78 }, orc: { height: [66, 84], lifespan: 78 }, goliath: { height: [80, 98], lifespan: 85 },
    tiefling: { height: [58, 76], lifespan: 90 }, dragonborn: { height: [70, 86], lifespan: 80 }, goblin: { height: [36, 46], lifespan: 78 },
  },
  // Where each age falls in a lifespan.
  spans: { young: [0.23, 0.31], adult: [0.35, 0.5], 'middle-aged': [0.55, 0.7], elderly: [0.8, 0.97] },
  // Reads after how old they are and a comma, half of the time.
  years: [
    young('and hoping to pass for older'), young('and often asked where {{their}} parents are'), young('and still growing into {{their}} ears'), young('and tired of being called promising'),
    adult('and look{{s}} it'), adult('though most people guess younger'), adult('though a hard life makes it look like more'), adult('with the first lines around the eyes'),
    middle('and wearing it well'), middle('and starting to feel the stairs'), middle('though {{they}} say{{s}} five years less'), middle('with every year of it showing'),
    elderly('and proud of every one of them'), elderly('and still quick on {{their}} feet'), elderly('with a face like a folded map'), elderly('and frail, until somebody offers to help'),
  ],
  // Reads after "a" or "an", before the age and the ancestry.
  builds: ['stocky', 'wiry', 'broad-shouldered', 'thin', 'long-limbed', 'heavy-set', 'round', 'bony', 'muscular', 'slight', 'barrel-chested', 'stooping', 'graceful', 'solid', 'lanky', 'soft-bodied', 'upright', 'narrow-shouldered'],
  // The shape of it, or the look on it. Scars and anything else that people would remember are in `looks`.
  // From here on they all read on their own, and `looks` and `clothes` are also read out, after "with" and "wearing".
  faces: [
    'round', 'square', 'long', 'narrow', 'plain', 'broad', 'thin', 'soft', 'bony', 'friendly', 'stern', 'heavy-jawed', 'sharp-featured', 'handsome', 'tired', 'oval', 'angular', 'full-cheeked', 'high cheekbones', skin('freckled'), skin('weathered'), skin('wrinkled'),
    'round and open, and bad at hiding anything', 'long and serious', 'square, with a jaw like a shovel', 'narrow, and sharp as an axe', 'plain, and very easy to forget', 'handsome, and well aware of it',
    'heavy, with a frown worn into it', 'lopsided, as if halfway through a joke',
    'delicate, like something painted on a plate', 'a wide mouth that is always about to laugh', 'hollow, as if from too many missed meals', 'perfectly still, whatever is being said', 'a chin held a little too high',
    'kind, in a worn-out sort of way', 'strong bones and a stubborn mouth',
    skin('freckled all over'), skin('weathered, and creased by the sun'), skin('sunburnt, and peeling at the nose'), skin('dimples that spoil every attempt to look stern'), skin('flushed, as if from running'),
  ],
  eyes: [
    'brown', 'dark brown', 'blue', 'green', 'grey', 'hazel', 'black', 'amber', 'pale blue', 'light brown', 'narrow', 'deep-set', 'tired', 'wears spectacles',
    'dark and steady', 'pale grey, and rarely blinking', 'one green and one brown', 'one silver, and it does not move with the other', 'warm brown, and quick to crinkle', 'bright, and always on the move', 'heavy-lidded, as if half asleep',
    'red-rimmed, from too little sleep', 'amber, and a bit like a cat\'s', 'small, and set very close together', 'very large, which makes everything seem like news', 'a patch over one, embroidered with an eye', 'squinting, as {{they}} will not admit to needing spectacles',
    'behind spectacles mended with gold wire', 'behind spectacles as thick as bottle ends', 'watering, whatever the weather', 'black, with no telling where they are looking', 'one clouded over, and the other twice as sharp', notOld('far too old for the rest of {{them}}'), older('young, whatever the rest says'),
  ],
  hair: [
    'short', 'long and loose', 'tied back', 'shaved', 'curly', 'cropped close', 'in a single plait', 'shoulder length', 'under a cap', notOld('black'), notOld('dark brown'), notOld('light brown'), notOld('red'), notOld('blonde'), middle('going grey'), older('grey'), older('short and grey'), elderly('white'), elderly('thin and white'), elderly('gone'),
    'full of tiny braided charms', 'cut short with what must have been a knife', 'shaved at the sides and long on top', 'tied back with a bit of string', 'pinned up with two pencils', 'curls that have beaten every comb', 'parted so straight it could be a ruled line',
    'under a headscarf, and none of it showing', 'so long that {{they}} tuck{{s}} it into {{their}} belt', 'shaved to the scalp', 'sticking up at the back',
    notOld('black, in one thick plait'), notOld('copper red, and visible from a long way off'), notOld('straw blonde, and just as easy to manage'), notOld('brown, and falling into the eyes'), notOld('dyed blue, some time ago'),
    { text: 'dark, with one white streak', ages: ['young', 'adult', 'middle-aged'] }, middle('going grey at the temples'), middle('thinning, and combed to hide it'),
    older('iron grey, and cropped close'), older('a long grey plait down to the waist'), elderly('white, and fine as thistledown'), elderly('gone, except for two proud tufts'),
  ],
  // For ancestries without any.
  hairless: {
    dragonborn: ['none', 'none, but a pair of horns', 'none, but a crest of short horns', 'none, but long spines swept back like a mane', 'none, but two curling horns, one of them chipped', 'none, but a frill that lifts when {{they}} {{are}} cross', 'none, but thin plaited cords hung from the horns', 'none, but copper bands around every spine'],
    goblin: ['none', 'none, but a woollen cap', 'none, but long ears full of rings', 'none, but a knitted cap with holes for the ears', 'none, but a tattoo of a crown around the scalp', 'none, but a very bad wig', 'none, but ears that droop when {{they}} {{are}} sad', 'none, but one ear folded over like a page'],
  },
  // What their work puts them in, which comes up along with anything from `clothes`.
  workClothes: {
    craft: ['an apron', 'a leather apron', 'a leather apron with tools in every pocket', 'a linen shirt and a waistcoat with a tape measure in it', 'a canvas smock with patches on the patches', 'a good wool waistcoat with a pencil behind the lapel', 'a striped apron tied twice around'],
    labour: ['a rough wool tunic', 'patched work clothes', 'a rough wool tunic and a rope for a belt', 'a sleeveless leather jerkin and patched trousers', 'three old shirts, one on top of the other', 'a canvas coat stiff with age', 'overalls held up with one good button'],
    arms: ['a uniform', 'an old uniform', 'a padded jacket with the badge cut off', 'a plain cloak pinned with an old regimental badge', 'an old uniform, let out at the waist', 'a quilted coat with mended cuts in it', 'a red tabard, faded to pink'],
    learning: ['a long robe', 'a dark robe', 'a long robe with burn marks at the hem', 'a velvet cap and a gown that drags on the floor', 'a cardigan buttoned up one button wrong', 'a dark coat with notes pinned inside it', 'a robe with stars on it, several of them falling off'],
    faith: ['a grey robe', 'a plain habit', 'a plain grey habit', 'an undyed wool robe and a cord with three knots', 'a white apron over a dark dress coat', 'a hooded robe with a holy symbol sewn at the collar', 'vestments made for somebody larger'],
    crime: ['a dark cloak', 'a black coat', 'a grey cloak that is hard to describe afterwards', 'a dark coat with far too many pockets', 'a very fine jacket that was clearly made for somebody else', 'a silk waistcoat and a hat pulled low', 'black from head to foot, even at noon'],
    land: ['an oilskin coat', 'a sheepskin jerkin', 'an oilskin coat and a wide straw hat', 'a sheepskin jerkin and a knitted scarf', 'green wool and a hood with a feather in it', 'a coat made of several animals', 'a thick jumper with one enormous darn'],
    court: ['a velvet coat', 'a fine dark coat', 'a dark velvet coat with silver buttons', 'a stiff collar and a chain of office', 'black wool, very plain and very expensive', 'a brocade coat a few years out of fashion', 'a dark coat with a sash of office'],
    stage: ['a bright cloak', 'a striped coat', 'a bright red coat with one black button', 'a patchwork coat of old costumes', 'a purple cloak with a torn gold lining', 'a ruff, a doublet and mismatched stockings', 'a green coat with bells sewn along the hem'],
  },
  clothes: [
    'a plain shirt and trousers', 'a wool tunic', 'a long coat', 'a simple robe', 'a linen shirt and a waistcoat', 'a brown cloak', 'a grey cloak', 'a dark coat', 'plain work clothes', 'travelling clothes', 'a hooded cloak', 'a green tunic', 'good, plain wool',
    'a cloak that is much too big', 'a plain brown coat and a scarf wound round four times', 'a coat with somebody else\'s initials on the collar', 'a faded blue coat and a hat with a very sad feather', 'a jacket with a fresh flower in the buttonhole', 'a travelling cloak held shut with a fork',
    'a long coat with odd buttons', 'clothes ten years out of date, and carefully mended', 'everything in the same shade of brown', 'a festival shirt, though there is no festival', 'a long coat with a fur collar, in all weathers', 'dull grey, and a yellow shawl that can be seen from the next street',
  ],
  // How clean and tidy they are.
  grooming: [
    'clean', 'clean and tidy', 'neat', 'tidy enough', 'a bit dusty', 'a bit scruffy', 'grubby', 'unwashed', 'muddy', 'rumpled', 'dirty hands', 'well groomed',
    'spotless, down to the fingernails', 'scrubbed pink', 'neat, apart from the ink on every finger', 'tidy from the front, and not from the back', 'clean enough, with yesterday\'s dinner on one cuff', 'dusty from the road', 'mud up to the knees', 'has not washed this week, and knows it',
    'filthy, and completely at ease with it', 'grime in every crease of the hands', 'freshly washed, and still a bit damp', 'rumpled, as if from sleeping in a chair', 'covered in pet hair', 'flour, mud or ash on every edge', 'clean hands and a dirty neck', 'carefully turned out, on very little money',
    'crumbs down the front', 'paint under the fingernails, in several colours', 'immaculate, and checks it often', 'twigs and leaves caught here and there',
  ],
  workSmells: {
    craft: ['hot metal', 'sawdust and glue', 'fresh bread'], labour: ['wet earth', 'hard work', 'tar and rope'], arms: ['oiled leather', 'metal polish', 'horses'],
    learning: ['old paper and candle wax', 'something recently on fire', 'ink'], faith: ['incense', 'dried herbs', 'beeswax'], crime: ['cheap wine', 'lamp oil', 'somebody else\'s perfume'],
    land: ['sheep', 'salt and fish', 'pine needles'], court: ['rose water', 'sealing wax', 'expensive soap'], stage: ['greasepaint', 'violets and gin', 'hair oil'],
  },
  smells: [
    'nothing much', 'soap', 'sweat', 'leather', 'smoke', 'ale', 'bread', 'herbs', 'dust',
    'woodsmoke', 'onions', 'wet dog', 'peppermint', 'pipe tobacco', 'strong coffee', 'lavender, laid on thickly', 'cloves', 'nothing at all, which is odd', 'damp wool', 'apples', 'the inside of an old cupboard', 'garlic', 'rain', 'cheese, faintly', 'mothballs',
  ],
  // The one thing people remember afterwards.
  looks: [
    'a scar on one hand', 'a walking stick', 'a silver ring', 'a tattoo on one arm', 'a slight limp', 'an earring', 'a gold tooth', 'a pipe', 'a missing finger', 'a pendant', 'a bandaged hand', 'a large satchel', 'a scar across one eyebrow', 'a scar on one cheek', 'a missing front tooth', skin('a crooked nose'), skin('a birthmark on one cheek'), skin('pockmarked cheeks'), 'a red scarf', 'a wooden leg', 'a bad cough',
    skin('a nose that has been broken twice'), 'a scar that turns one side of the mouth into a smile', 'a thin scar from ear to chin', skin('a piece missing from one ear'),
    'a burn scar shaped like a hand', 'a heavy ring worn on a chain', 'a tattoo of a map on one forearm', 'one sleeve much longer than the other', 'a walking stick carved like a snake', 'rings on every finger but one', 'a mouse asleep in one top pocket',
    'a wooden leg covered in carved names', 'a belt hung with dozens of keys', 'fingers wrapped in bandages', 'the tooth of some large animal worn as an earring', 'a limp that changes sides', 'a jackdaw on one shoulder', 'a row of tally marks tattooed on the neck',
    'a hand that never stops shaking', 'a gold tooth on a string around the neck', 'two fingers missing from one hand', 'a black ribbon tied around one wrist', 'a rope burn around the neck', 'a very large book under one arm',
    'a brass ear trumpet on a cord', 'a tattoo of a name, crossed out', 'an umbrella, held like a sword', 'a lantern that is lit in broad daylight', 'one shoe much newer than the other', 'a shadow that seems a little slow',
  ],
};
